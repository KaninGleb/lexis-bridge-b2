import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getAiClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  const ttsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return { ai, ttsAi };
}

function getClientErrorStatus(err: unknown): { status: number; message: string } {
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  if (message.includes('GEMINI_API_KEY')) {
    return { status: 503, message: 'Сервис AI временно недоступен: не настроен ключ GEMINI_API_KEY в Settings > Secrets.' };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return { status: 429, message: 'Превышен лимит запросов к AI. Повторите попытку через несколько секунд.' };
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    return { status: 403, message: 'Ошибка доступа к Gemini API. Проверьте ключ в Settings > Secrets.' };
  }
  return { status: 500, message };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Free Dictionary API + Datamuse API + optional Russian gloss
  app.get('/api/dictionary/:word', async (req, res) => {
    try {
      const rawWord = String(req.params.word || '').trim();
      if (!/^[a-zA-Z\s'-]{1,50}$/.test(rawWord)) {
        return res.status(400).json({ error: 'Введите корректное английское слово (до 50 латинских символов).' });
      }
      const cleanWord = rawWord.toLowerCase();

      const [dictResp, datamuseResp] = await Promise.all([
        fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`),
        fetch(`https://api.datamuse.com/words?ml=${encodeURIComponent(cleanWord)}&max=8`),
      ]);

      let dictData: any[] = [];
      if (dictResp.ok) {
        dictData = await dictResp.json();
      }
      let relatedWords: string[] = [];
      if (datamuseResp.ok) {
        const dmJson = (await datamuseResp.json()) as Array<{ word: string }>;
        relatedWords = dmJson.map((d) => d.word).filter((w) => w !== cleanWord).slice(0, 6);
      }

      const firstEntry = dictData[0];
      let ipa = firstEntry?.phonetic || '';
      let audioUrl = '';
      if (Array.isArray(firstEntry?.phonetics)) {
        for (const p of firstEntry.phonetics) {
          if (!ipa && p.text) ipa = p.text;
          if (!audioUrl && p.audio) {
            audioUrl = p.audio.startsWith('//') ? `https:${p.audio}` : p.audio;
          }
        }
      }

      const meanings = Array.isArray(firstEntry?.meanings)
        ? firstEntry.meanings.slice(0, 3).map((m: any) => ({
            partOfSpeech: m.partOfSpeech || '',
            definitions: (m.definitions || []).slice(0, 2).map((d: any) => ({
              definition: d.definition || '',
              example: d.example || '',
            })),
            synonyms: (m.synonyms || []).slice(0, 5),
          }))
        : [];

      // Enrich with Russian or English learner gloss if Gemini key is available
      const uiLang = req.query.uiLang === 'en' ? 'en' : 'ru';
      let translationRu = '';
      let b2TipRu = '';
      let b2Example = meanings[0]?.definitions?.[0]?.example || '';
      let cefrHint = 'B1–B2';

      if (process.env.GEMINI_API_KEY) {
        try {
          const { ai } = getAiClients();
          const promptTarget =
            uiLang === 'en'
              ? `Provide concise English B2 learner metadata for the English word or phrase "${cleanWord}".`
              : `Provide concise Russian learner metadata for the English word or phrase "${cleanWord}".`;
          const glossDesc =
            uiLang === 'en'
              ? '1-3 crisp English synonyms or short B2 paraphrase'
              : '1-3 accurate Russian translations';
          const tipDesc =
            uiLang === 'en'
              ? 'Short English usage or collocation tip (1 sentence)'
              : 'Short Russian usage or collocation tip (1 sentence)';

          const aiRes = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: promptTarget,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  translationRu: { type: Type.STRING, description: glossDesc },
                  ipa: { type: Type.STRING, description: 'IPA transcription if known' },
                  cefrHint: { type: Type.STRING, description: 'Estimated CEFR level like A2, B1, B2, C1' },
                  b2Example: { type: Type.STRING, description: 'Natural B2-level English sentence using the word' },
                  b2TipRu: { type: Type.STRING, description: tipDesc },
                },
                required: ['translationRu', 'cefrHint', 'b2Example', 'b2TipRu'],
              },
            },
          });
          const parsed = JSON.parse((aiRes.text || '{}').trim());
          translationRu = parsed.translationRu || '';
          if (!ipa && parsed.ipa) ipa = parsed.ipa;
          cefrHint = parsed.cefrHint || cefrHint;
          if (!b2Example && parsed.b2Example) b2Example = parsed.b2Example;
          b2TipRu = parsed.b2TipRu || '';
        } catch {
          // Dictionary still returns open API data even if optional AI enrichment fails
        }
      }

      if (!firstEntry && !translationRu) {
        return res.status(404).json({ error: `Слово "${rawWord}" не найдено в словаре.` });
      }

      res.json({
        word: firstEntry?.word || cleanWord,
        ipa,
        audioUrl,
        meanings,
        relatedWords,
        translationRu,
        b2Example,
        b2TipRu,
        cefrHint,
      });
    } catch (err) {
      const { status, message } = getClientErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  // Translate and enrich clicked word from reading/listening transcript
  app.post('/api/ai/translate-word', async (req, res) => {
    try {
      const word = String(req.body?.word || '').trim();
      const contextSentence = String(req.body?.contextSentence || '').slice(0, 400);
      const uiLang = req.body?.uiLang === 'en' ? 'en' : 'ru';
      if (!/^[a-zA-Z\s'-]{1,60}$/.test(word)) {
        return res.status(400).json({ error: 'Некорректное слово для перевода.' });
      }

      const { ai } = getAiClients();
      const promptMsg =
        uiLang === 'en'
          ? `Word: "${word}"\nContext sentence: "${contextSentence}"\nReturn a concise English-only CEFR B2 study card. Put a crisp 1-3 word English synonym/paraphrase into "translationRu".`
          : `Word: "${word}"\nContext sentence: "${contextSentence}"\nReturn a concise English-Russian study card entry tailored for a Russian learner aiming for CEFR B2.`;
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptMsg,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              ipa: { type: Type.STRING },
              partOfSpeech: { type: Type.STRING },
              translationRu: {
                type: Type.STRING,
                description:
                  uiLang === 'en'
                    ? 'Concise 1-3 word English synonym or paraphrase'
                    : 'Accurate Russian translation',
              },
              definitionEn: { type: Type.STRING },
              b2Example: { type: Type.STRING },
              collocations: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['word', 'ipa', 'partOfSpeech', 'translationRu', 'definitionEn', 'b2Example', 'collocations'],
          },
        },
      });

      res.json(JSON.parse((response.text || '{}').trim()));
    } catch (err) {
      const { status, message } = getClientErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  // Gemini TTS for Listening Studio & Flashcard audio
  app.post('/api/ai/tts', async (req, res) => {
    try {
      const mode = req.body?.mode === 'dialogue' ? 'dialogue' : 'single';
      const { ttsAi } = getAiClients();

      if (mode === 'dialogue') {
        const lines = Array.isArray(req.body?.lines) ? req.body.lines.slice(0, 14) : [];
        if (lines.length < 2) {
          return res.status(400).json({ error: 'Для диалога необходимо минимум 2 реплики.' });
        }

        const speakers: string[] = [];
        for (const l of lines) {
          const sp = String(l.speaker || 'Speaker').trim().slice(0, 24);
          if (!speakers.includes(sp)) speakers.push(sp);
        }
        const speakerA = speakers[0] || 'Alex';
        const speakerB = speakers[1] || 'Sam';

        const parts = lines.map((l: any, idx: number) => {
          const sp = idx % 2 === 0 ? speakerA : speakerB;
          const cleanSpeaker = speakers.includes(String(l.speaker || '').trim())
            ? String(l.speaker).trim() === speakerA
              ? speakerA
              : speakerB
            : sp;
          const cleanText = String(l.text || '').trim().slice(0, 600);
          return {
            text: `${cleanSpeaker}: ${cleanText}`,
            speechMetadata: {
              speaker: cleanSpeaker,
              style: String(l.style || 'Clear natural Upper-Intermediate English speaker'),
            },
          };
        });

        const response = await ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: [{ role: 'user', parts }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              multiSpeakerVoiceConfig: {
                speakerVoiceConfigs: [
                  {
                    speaker: speakerA,
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } },
                  },
                  {
                    speaker: speakerB,
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
                  },
                ],
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          return res.status(502).json({ error: 'Не удалось синтезировать диалог.' });
        }
        return res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
      }

      const text = String(req.body?.text || '').trim().slice(0, 2500);
      if (!text) {
        return res.status(400).json({ error: 'Текст для озвучивания не может быть пустым.' });
      }
      const allowedVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
      const voiceName = allowedVoices.includes(req.body?.voice) ? req.body.voice : 'Kore';
      const style = String(req.body?.style || 'Clear, articulate British/International English tutor').slice(0, 140);

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: { style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: 'Не удалось синтезировать аудио.' });
      }
      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      const { status, message } = getClientErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  // Audio Transcription via v1beta gemini-3.5-transcribe with multimodal fallback to gemini-4-hydrogen
  app.post('/api/ai/transcribe', async (req, res) => {
    try {
      const audioBase64 = String(req.body?.audioBase64 || '');
      const mimeType = String(req.body?.mimeType || 'audio/webm');
      const allowedMimes = [
        'audio/webm',
        'audio/mp3',
        'audio/mpeg',
        'audio/wav',
        'audio/ogg',
        'audio/mp4',
        'audio/aac',
        'audio/x-m4a',
        'audio/flac',
      ];
      const baseMime = mimeType.split(';')[0].trim().toLowerCase();

      if (!audioBase64 || audioBase64.length > 10_000_000 || !allowedMimes.includes(baseMime)) {
        return res.status(400).json({ error: 'Некорректный формат или размер аудиозаписи.' });
      }

      const { ai, ttsAi } = getAiClients();
      const contents = {
        parts: [
          {
            inlineData: {
              mimeType: baseMime,
              data: audioBase64,
            },
          },
          {
            text: 'Transcribe the spoken English accurately with proper punctuation. Output only the spoken transcript without commentary.',
          },
        ],
      };

      let transcript = '';
      try {
        const response = await ttsAi.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents,
        });
        transcript = (response.text || '').trim();
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        if (msg.includes('NOT_FOUND') || msg.includes('404') || msg.includes('not found') || msg.includes('not supported')) {
          const fallbackResponse = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
          transcript = (fallbackResponse.text || '').trim();
        } else {
          throw primaryErr;
        }
      }

      res.json({ transcript });
    } catch (err) {
      const { status, message } = getClientErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  // Speaking Lab: Roleplay + CEFR B2 Feedback
  app.post('/api/ai/speaking', async (req, res) => {
    try {
      const scenarioTitle = String(req.body?.scenarioTitle || '').slice(0, 150);
      const scenarioContext = String(req.body?.scenarioContext || '').slice(0, 600);
      const mode = req.body?.mode === 'monologue' ? 'monologue' : 'roleplay';
      const uiLang = req.body?.uiLang === 'en' ? 'en' : 'ru';
      const userMessage = String(req.body?.userMessage || '').trim().slice(0, 2000);
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];

      if (!userMessage) {
        return res.status(400).json({ error: 'Ответ не может быть пустым.' });
      }

      const conversationText = history
        .map((h: any) => `${h.role === 'user' ? 'Learner' : 'Partner'}: ${String(h.text || '').slice(0, 500)}`)
        .join('\n');

      const sysInstruction =
        uiLang === 'en'
          ? 'You are an expert English tutor and speaking examiner helping a learner bridge from A2-B1 to confident CEFR B2. In "reply", continue the conversation naturally in English at B2 level (or ask one engaging follow-up question in monologue mode). Write ALL feedback fields ("grammarFeedbackRu", "corrections[].reasonRu", and "suggestedVocab[].translationRu" as a concise English synonym/gloss) strictly in clear English.'
          : 'You are an expert English tutor and speaking examiner helping a Russian-speaking learner bridge from A2-B1 to confident CEFR B2. In "reply", continue the conversation naturally in English at B2 level (or ask one engaging follow-up question in monologue mode). In the feedback fields, explain mistakes clearly in Russian and provide natural B2 upgrades.';

      const { ai } = getAiClients();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Scenario: ${scenarioTitle}\nContext: ${scenarioContext}\nMode: ${mode}\n\nPrevious turns:\n${conversationText || '(none)'}\n\nLatest Learner utterance:\n"${userMessage}"`,
        config: {
          systemInstruction: sysInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING, description: 'Natural English response continuing the dialogue or asking a follow-up.' },
              cefrEstimate: { type: Type.STRING, description: 'A2, B1, B1+, B2, or B2+' },
              score: { type: Type.INTEGER, description: '0 to 100 communicative & accuracy score' },
              grammarFeedbackRu: {
                type: Type.STRING,
                description:
                  uiLang === 'en'
                    ? 'Constructive feedback in clear English on grammar, tenses, and clarity.'
                    : 'Constructive feedback in Russian on grammar, tenses, and clarity.',
              },
              corrections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    corrected: { type: Type.STRING },
                    reasonRu: {
                      type: Type.STRING,
                      description: uiLang === 'en' ? 'Reason in English' : 'Reason in Russian',
                    },
                  },
                  required: ['original', 'corrected', 'reasonRu'],
                },
              },
              nativeB2Upgrade: { type: Type.STRING, description: 'How a confident B2 speaker would express the same thought naturally.' },
              suggestedVocab: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    ipa: { type: Type.STRING },
                    translationRu: {
                      type: Type.STRING,
                      description: uiLang === 'en' ? 'Concise 2-4 word English meaning gloss' : 'Russian translation',
                    },
                    example: { type: Type.STRING },
                  },
                  required: ['word', 'ipa', 'translationRu', 'example'],
                },
              },
            },
            required: ['reply', 'cefrEstimate', 'score', 'grammarFeedbackRu', 'corrections', 'nativeB2Upgrade', 'suggestedVocab'],
          },
        },
      });

      res.json(JSON.parse((response.text || '{}').trim()));
    } catch (err) {
      const { status, message } = getClientErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  // Writing Studio: B2 Rubric Grading & Line-by-Line Editing
  app.post('/api/ai/writing', async (req, res) => {
    try {
      const taskTitle = String(req.body?.taskTitle || '').slice(0, 150);
      const taskType = String(req.body?.taskType || '').slice(0, 80);
      const promptText = String(req.body?.promptText || '').slice(0, 800);
      const userEssay = String(req.body?.userEssay || '').trim().slice(0, 5000);
      const uiLang = req.body?.uiLang === 'en' ? 'en' : 'ru';

      if (userEssay.length < 25) {
        return res.status(400).json({ error: 'Напишите хотя бы 25 символов для проверки.' });
      }

      const writingSys =
        uiLang === 'en'
          ? 'You are a Cambridge B2 First (FCE) writing examiner coaching an English learner. Evaluate the submission fairly against CEFR B2 criteria, write clear feedback in English (including summaryRu, strengthsRu, improvementsRu, and explanationRu fields), highlight exact grammar/style fixes, and provide a concise B2 model rewrite of their weakest paragraph.'
          : 'You are a Cambridge B2 First (FCE) writing examiner coaching a Russian-speaking learner. Evaluate the submission fairly against CEFR B2 criteria, write clear feedback in Russian, highlight exact grammar/style fixes, and provide a concise B2 model rewrite of their weakest paragraph.';

      const { ai } = getAiClients();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Task: ${taskTitle} (${taskType})\nPrompt: ${promptText}\n\nStudent submission:\n${userEssay}`,
        config: {
          systemInstruction: writingSys,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              cefrLevel: { type: Type.STRING },
              overallScore: { type: Type.INTEGER },
              criteria: {
                type: Type.OBJECT,
                properties: {
                  taskAchievement: { type: Type.INTEGER, description: '0 to 25' },
                  coherence: { type: Type.INTEGER, description: '0 to 25' },
                  lexicalResource: { type: Type.INTEGER, description: '0 to 25' },
                  grammaticalRange: { type: Type.INTEGER, description: '0 to 25' },
                },
                required: ['taskAchievement', 'coherence', 'lexicalResource', 'grammaticalRange'],
              },
              summaryRu: { type: Type.STRING },
              strengthsRu: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvementsRu: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctedSentences: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    improved: { type: Type.STRING },
                    explanationRu: { type: Type.STRING },
                  },
                  required: ['original', 'improved', 'explanationRu'],
                },
              },
              b2RewriteSample: { type: Type.STRING },
            },
            required: [
              'cefrLevel',
              'overallScore',
              'criteria',
              'summaryRu',
              'strengthsRu',
              'improvementsRu',
              'correctedSentences',
              'b2RewriteSample',
            ],
          },
        },
      });

      res.json(JSON.parse((response.text || '{}').trim()));
    } catch (err) {
      const { status, message } = getClientErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  // Dynamic Grammar Drill Generator
  app.post('/api/ai/grammar-drill', async (req, res) => {
    try {
      const topicTitle = String(req.body?.topicTitle || '').slice(0, 150);
      const grammarRuleSummary = String(req.body?.grammarRuleSummary || '').slice(0, 800);
      const uiLang = req.body?.uiLang === 'en' ? 'en' : 'ru';

      if (!topicTitle) {
        return res.status(400).json({ error: 'Не указана тема грамматики.' });
      }

      const drillSys =
        uiLang === 'en'
          ? 'Create unambiguous B1->B2 exercises with clear English hints and explanations (in hintRu and explanationRu fields). For "choice" type, provide 4 options where answer exactly matches one option. For "gap" type, put ___ in the prompt and provide the exact short answer. For "transform" type, ask to rewrite using a keyword in brackets.'
          : 'Create unambiguous B1->B2 exercises with Russian explanations. For "choice" type, provide 4 options where answer exactly matches one option. For "gap" type, put ___ in the prompt and provide the exact short answer. For "transform" type, ask to rewrite using a keyword in brackets.';

      const { ai } = getAiClients();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate 4 fresh, practical CEFR B1-to-B2 English grammar exercises for the topic: "${topicTitle}". Rule focus: ${grammarRuleSummary}. Include realistic software engineering, everyday adult life, and work contexts.`,
        config: {
          systemInstruction: drillSys,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    type: { type: Type.STRING, description: 'choice, gap, or transform' },
                    prompt: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    answer: { type: Type.STRING },
                    hintRu: { type: Type.STRING },
                    explanationRu: { type: Type.STRING },
                  },
                  required: ['id', 'type', 'prompt', 'answer', 'hintRu', 'explanationRu'],
                },
              },
            },
            required: ['items'],
          },
        },
      });

      res.json(JSON.parse((response.text || '{}').trim()));
    } catch (err) {
      const { status, message } = getClientErrorStatus(err);
      res.status(status).json({ error: message });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LexisBridge B2 server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
