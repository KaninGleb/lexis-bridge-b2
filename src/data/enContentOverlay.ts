import { UiLanguage } from '../context/PreferencesContext';

export interface WeekEnOverlay {
  goalEn: string;
  grammarGuideEn: string;
  trapFocusEn: string;
  checklistEn: string[];
  spotlightEn: Record<string, { gloss: string; usageNote: string }>;
  missionsEn: Record<string, string>;
}

export const CURRICULUM_EN_OVERLAY: Record<number, WeekEnOverlay> = {
  1: {
    goalEn:
      'Close the biggest L1 accuracy gap: cleanly separate finished past events (Past Simple), present relevance (Present Perfect), and earlier-past causes (Past Perfect), while eliminating high-frequency false friends.',
    grammarGuideEn:
      'Any closed past time marker (yesterday, in 2023, two hours ago) strictly requires Past Simple, whereas life experience or a current result without a closed timestamp uses Present Perfect (have fixed). When explaining why an earlier event caused a later past problem ("the service crashed because someone had deleted a key"), step back into Past Perfect (had removed).',
    trapFocusEn:
      'Avoid "I have finished it yesterday" (closed time = Past Simple) and never use "actual" to mean "currently relevant"—in B2 English, "actual" means "real/in fact", while "relevant/current" covers timeliness.',
    checklistEn: [
      'Complete the 2 core past-tense modules (Present Perfect & Past Perfect)',
      'Review 25–30 flashcards from Everyday Upgrade & False Friends decks',
      'Finish 1 B1+ reading article and 1 listening scenario with comprehension check',
    ],
    spotlightEn: {
      eventually: { gloss: 'in the end (after delay)', usageNote: 'Used for a final outcome after waiting, not "possibly".' },
      relevant: { gloss: 'closely connected / timely', usageNote: 'Replaces misused "actual" in professional updates.' },
      exhausted: { gloss: 'completely drained (B2)', usageNote: 'Strong single-word upgrade over "very tired".' },
      accurate: { gloss: 'exact and error-free', usageNote: 'Distinct from "neat" or "tidy" for physical appearance.' },
    },
    missionsEn: {
      'list-02-spaced-rep': 'Listening: Why Passive Reading Fails at Intermediate Level',
      'read-01-plateau': 'Reading B1+: Breaking Through the Intermediate Plateau',
    },
  },
  2: {
    goalEn:
      'Move beyond generic "will" for every future sentence and activate 30+ high-frequency phrasal verbs used in stand-ups, planning calls, and everyday life.',
    grammarGuideEn:
      'B2 precision depends on matching intention: spontaneous decisions or promises use "will"; prior intentions use "be going to"; fixed calendar arrangements use Present Continuous; timetables use Present Simple. Add Future Continuous ("will be deploying at 5 p.m.") for actions in progress and Future Perfect ("will have shipped by Friday") for completed deadlines.',
    trapFocusEn:
      'Never use "will" inside time or condition clauses (when, if, until, as soon as): say "When the build finishes" instead of "when the build will finish".',
    checklistEn: [
      'Complete Future Forms and Phrasal Verbs Separability modules',
      'Study core items in the Essential B2 Phrasal Verbs deck',
      'Run at least 1 spoken stand-up roleplay session with AI feedback',
    ],
    spotlightEn: {
      'figure out': { gloss: 'solve / find the root cause', usageNote: 'Much more natural in speech than "find the solution".' },
      'follow up': { gloss: 'check back / send a reminder', usageNote: 'Essential verb for async status threads.' },
      'put off': { gloss: 'postpone / delay', usageNote: 'Spoken B2 alternative to formal "postpone".' },
      'carry out': { gloss: 'execute / conduct', usageNote: 'Collocates with an audit, test, or experiment.' },
    },
    missionsEn: {
      'list-01-standup': 'Listening: Sprint Stand-up & Solving a Caching Bottleneck',
      'sp-02-standup': 'Speaking: Roleplay Stand-up with an AI Tech Lead',
    },
  },
  3: {
    goalEn:
      'Eliminate verb-pattern errors (enjoy doing, avoid making, suggest doing) and lock in natural B2 verb-noun collocations instead of word-for-word translation.',
    grammarGuideEn:
      'Every preposition is followed by a gerund (-ing): "look forward to meeting", "succeed in building", "instead of waiting". Five chameleon verbs shift meaning completely depending on form: remember to lock (future task) vs remember locking (past memory); stop smoking (quit) vs stop to smoke (pause in order to).',
    trapFocusEn:
      '"Suggest" and "recommend" never take "someone to do": use "I suggest reviewing the logs" or "I suggest that we review".',
    checklistEn: [
      'Master gerund/infinitive meaning shifts and dependent prepositions',
      'Review 25+ expressions in High-Frequency B2 Collocations',
      'Practice real-life negotiation in the Speaking Lab',
    ],
    spotlightEn: {
      'make progress': { gloss: 'advance steadily (uncountable)', usageNote: '"Progress" never takes "a" or plural "-s".' },
      'take into account': { gloss: 'consider a factor', usageNote: 'Polished alternative to "think about" in essays.' },
      'meet a deadline': { gloss: 'finish on time', usageNote: 'Opposite collocation is "miss a deadline".' },
      'pose a risk': { gloss: 'create a potential danger', usageNote: 'Replaces unnatural "give/make a risk".' },
    },
    missionsEn: {
      'list-03-relocation': 'Listening: Renting an Apartment & Lease Terms',
      'sp-04-apartment': 'Speaking: Negotiating Repairs and Deposit Terms',
    },
  },
  4: {
    goalEn:
      'Describe systems and workflows naturally with Passive Voice and Causative ("have something done"), refine article control (a / the / zero), and write clear semi-formal work emails.',
    grammarGuideEn:
      'In technical updates, focus on the system rather than the actor: "The patch was deployed automatically." When an external contractor or tool performs work on your behalf, use Causative: "We had the security audit conducted externally." Remember that generalizations with uncountable or plural nouns take zero article ("Latency matters").',
    trapFocusEn:
      'Uncountable nouns like advice, information, feedback, equipment, and research never take "a/an" or plural "-s".',
    checklistEn: [
      'Complete Passive & Causative alongside Articles & Uncountables',
      'Review Software Engineering & Nuanced Debate vocabulary decks',
      'Submit a B2 business email for 4-criteria rubric feedback',
    ],
    spotlightEn: {
      bottleneck: { gloss: 'point slowing a workflow', usageNote: 'Identify or resolve a bottleneck.' },
      'trade-off': { gloss: 'balance between pros and cons', usageNote: 'Core term when defending technical designs.' },
      clarify: { gloss: 'make a point crystal clear', usageNote: '"Let me clarify my main concern."' },
      'reach a consensus': { gloss: 'agree as a group', usageNote: 'Stronger and more formal than "agree together".' },
    },
    missionsEn: {
      'list-04-code-review': 'Listening: Navigating a Tough Code Review Diplomatically',
      'wr-02-email-deadline': 'Writing B2: Proposing a Staged Release via Email',
    },
  },
  5: {
    goalEn:
      'Express past certainty, speculation, and hindsight criticism (must have done, could have avoided, shouldn’t have shipped) and report colleagues’ arguments accurately.',
    grammarGuideEn:
      'Standard modals assess the present ("It might be a race condition"). To deduce or critique past events in incident reviews and B2 exams, attach "have + V3": "The cache must have expired" (95% sure), "They can’t have tested this" (impossible), "We should have added alerts" (missed precaution).',
    trapFocusEn:
      'The negative opposite of deduction "must have been" is "can’t have been"—never "mustn’t have been".',
    checklistEn: [
      'Master Past Modals of Deduction and Reporting Verbs',
      'Expand analytical vocabulary in Decision Making & Problem Solving',
      'Complete a B2 reading with Use of English and an architecture debate',
    ],
    spotlightEn: {
      assume: { gloss: 'suppose without proof', usageNote: '"I assumed the endpoint was idempotent."' },
      evaluate: { gloss: 'assess impact or quality', usageNote: 'Academic upgrade over "check".' },
      feasible: { gloss: 'practical and achievable', usageNote: '"Is this migration feasible in two sprints?"' },
      overlook: { gloss: 'fail to notice an important detail', usageNote: 'Stronger and more precise than "miss".' },
    },
    missionsEn: {
      'read-02-async-teams': 'Reading B2: The Craft of Asynchronous Engineering Communication',
      'sp-03-codereview': 'Speaking: Code Review Debate (Simplicity vs Abstractions)',
    },
  },
  6: {
    goalEn:
      'Build fluent hypothetical scenarios (2nd, 3rd, and Mixed Conditionals), express regrets with wish / if only, and articulate cause-and-effect dynamics.',
    grammarGuideEn:
      'Mixed Conditionals are a hallmark of B2 fluency: connect an unreal past choice ("If we had written tests earlier") to its ongoing present consequence ("we wouldn’t be fixing bugs tonight"). Use "I wish + Past Simple / Past Perfect" to express present or past regrets concisely.',
    trapFocusEn:
      'Never place "would" inside an "if" clause or in "I wish I would have..."—shift the verb one tense back instead ("If I knew", "I wish I had").',
    checklistEn: [
      'Practice 2nd, 3rd, Mixed Conditionals and Wish / Would Rather',
      'Study Cause, Impact & Change alongside Emotions & Attitudes decks',
      'Roleplay a production postmortem using would have / should have',
    ],
    spotlightEn: {
      trigger: { gloss: 'set off a chain reaction', usageNote: 'Trigger a cascade failure or debate.' },
      inevitable: { gloss: 'impossible to avoid', usageNote: 'Pairs naturally with outcome or consequence.' },
      reluctant: { gloss: 'hesitant / unwilling', usageNote: '"Be reluctant to adopt a new workflow."' },
      mitigate: { gloss: 'reduce severity or harm', usageNote: '"Mitigate the impact of downtime."' },
    },
    missionsEn: {
      'list-06-travel': 'Listening: Resolving a Cancelled Flight Calmly',
      'sp-08-incident': 'Speaking: Production Incident Postmortem Call',
    },
  },
  7: {
    goalEn:
      'Link ideas into smooth, complex B2 sentences using Non-Defining Relative Clauses and contrast connectors (despite, whereas, nevertheless) for essays and proposals.',
    grammarGuideEn:
      'Moving from B1 to B2 shows up in how clauses connect: contrast "Although + subject + verb" against "Despite + noun / -ing", and add mid-sentence commentary using ", which" (never put "that" after a comma in a non-defining relative clause!).',
    trapFocusEn:
      '"Despite of" is always ungrammatical—say either "Despite the delay" or "In spite of the delay".',
    checklistEn: [
      'Complete Relative Clauses and Complex Discourse Linking modules',
      'Review Connectors and Society & Media B2 vocabulary decks',
      'Write a 140–190 word Opinion Essay and review AI feedback',
    ],
    spotlightEn: {
      nevertheless: { gloss: 'even so / in spite of that', usageNote: 'Followed by a comma at the start of a contrast.' },
      whereas: { gloss: 'while on the contrary', usageNote: 'Ideal for comparing two approaches in one sentence.' },
      consequently: { gloss: 'as a direct result', usageNote: 'Formal B2 replacement for "so" in essays.' },
      ubiquitous: { gloss: 'present everywhere', usageNote: 'High-value B2+ adjective for tech and media topics.' },
    },
    missionsEn: {
      'read-03-attention': 'Reading B2: The Attention Economy & Calm Interfaces',
      'wr-01-essay-ai': 'Writing B2: Opinion Essay on AI Assistants in Learning',
    },
  },
  8: {
    goalEn:
      'Consolidate high-B2 style markers: emphatic inversion (Not only did..., Rarely have I...), Cambridge Word Formation patterns, and idiomatic fluency in discussions.',
    grammarGuideEn:
      'At the top of the B2 bridge, emphasis changes word order: fronting negative or restrictive adverbials (Not only, Seldom, Never, Little, Under no circumstances) triggers auxiliary inversion: "Not only does this save time, it also prevents regressions." In Word Formation, scan sentence slots for noun, verb, adjective, or negative-prefix cues.',
    trapFocusEn:
      'Watch vowel and consonant shifts in key word families (efficient -> efficiency, maintain -> maintenance, succeed -> success).',
    checklistEn: [
      'Complete Word Formation & B2 Affixes and Inversion & Emphasis',
      'Activate Practical Idioms for meetings and structured debates',
      'Finish a technical proposal, reading check, and 2-minute B2 monologue',
    ],
    spotlightEn: {
      'on the same page': { gloss: 'sharing the same understanding', usageNote: '"Let’s make sure we’re on the same page."' },
      'cut corners': { gloss: 'skip quality to save effort', usageNote: '"We cannot afford to cut corners on security."' },
      'rule of thumb': { gloss: 'practical guiding principle', usageNote: 'Handy when summarizing engineering heuristics.' },
      'in the long run': { gloss: 'over an extended period', usageNote: 'Polished concluding phrase for essays and talks.' },
    },
    missionsEn: {
      'read-04-sleep-memory': 'Reading B2: How Sleep Consolidates New Vocabulary',
      'wr-03-proposal': 'Writing B2: Technical Proposal for Automated Testing',
      'sp-06-mono-ai': 'Speaking: 2-Minute B2 Monologue on AI in Engineering',
    },
  },
};

export interface GrammarEnOverlay {
  summaryEn: string;
  coreIdeaEn: string;
  trapsNotesEn: string[];
  upgradeWhyEn: string[];
}

export const GRAMMAR_EN_OVERLAY: Record<string, GrammarEnOverlay> = {
  'gr-01-perfect': {
    summaryEn: 'Distinguish finished past facts, ongoing life experience, and continuous duration up to now.',
    coreIdeaEn:
      'Ask one core question: is the time window closed in the past like a sealed commit (Past Simple), or still open with present relevance (Present Perfect)? When emphasizing how long an activity itself has been running up to now, switch to Present Perfect Continuous (have/has been + V-ing).',
    trapsNotesEn: [
      'Expressions with since/for meaning "up to now" require Present Perfect, not Present Simple.',
      'Specific finished past markers (yesterday, last week, in 2022, ago) block Present Perfect.',
      'Stative verbs (know, understand, own, believe) are not used in Continuous forms.',
    ],
    upgradeWhyEn: ['"Now that + Present Perfect" sounds crisp and highlights readiness for the next action.'],
  },
  'gr-02-narrative': {
    summaryEn: 'Build clear incident timelines and stories using Past Simple, Past Continuous, and Past Perfect.',
    coreIdeaEn:
      'Main storyline events advance in Past Simple, background actions unfold in Past Continuous, and any flashback explaining what had already happened earlier steps back into Past Perfect (had + V3).',
    trapsNotesEn: [
      'When an event happened BEFORE your arrival, step back into Past Perfect ("had already started").',
      'Stative verbs like "know" stay in Past Simple rather than Past Continuous.',
    ],
    upgradeWhyEn: ['Past Perfect Continuous (had been V-ing) conveys effort and duration leading up to a turning point.'],
  },
  'gr-03-future': {
    summaryEn: 'Move past generic "will" to match intention, calendar plans, schedules, and future deadlines.',
    coreIdeaEn:
      '"Will" handles spontaneous decisions and promises; "going to" marks prior intentions or visible evidence; Present Continuous covers calendar appointments; Future Continuous ("will be V-ing") frames work in progress; Future Perfect ("will have V3") sets completion by a deadline.',
    trapsNotesEn: [
      'Time and condition clauses after when, if, as soon as, until, or before never take "will"—use Present Simple.',
      'Predictions based on immediate visible evidence call for "going to".',
    ],
    upgradeWhyEn: ['Pairing "By + future point + Future Perfect" is a signature B2 milestone expression.'],
  },
  'gr-04-conditionals': {
    summaryEn: 'Master real conditions, hypotheticals, past regrets, and B2 Mixed Conditionals.',
    coreIdeaEn:
      'Keep "will/would" out of standard "if" clauses. Use 2nd Conditional for unreal present situations, 3rd Conditional for unreal past outcomes, and Mixed Conditionals ("If + had V3, would + V1 now") to connect a past decision to a present result.',
    trapsNotesEn: [
      'The "if" clause of a 2nd Conditional uses Past Simple ("If I had"), not "would".',
      'A past condition ("yesterday") affecting today requires Past Perfect ("hadn’t forgotten").',
    ],
    upgradeWhyEn: ['Replacing "if... not" with "unless", "provided that", and "as long as" elevates precision to B2.'],
  },
  'gr-05-passive': {
    summaryEn: 'Use Passive forms across tenses alongside Causative ("have something done") for delegated work.',
    coreIdeaEn:
      'Use Passive (be + V3) when the system, artifact, or outcome matters more than the actor. Use Causative ("have/get + object + V3") when you arrange for a specialist or service to perform work for you.',
    trapsNotesEn: [
      'If a technician or service did the work for you, say "I had my car repaired", not "I repaired it".',
      'Intransitive verbs (happen, occur, appear, arrive) can never be passive.',
    ],
    upgradeWhyEn: ['Impersonal passives ("is widely considered to be") carry formal B2 authority.'],
  },
  'gr-06-modals': {
    summaryEn: 'Express present certainty, past deduction, and constructive hindsight criticism.',
    coreIdeaEn:
      'Add "have + V3" after modals to evaluate the past: "must have" (95% logical certainty), "might/could have" (possibility), "can’t have" (logical impossibility), and "should (not) have" (regret or critique).',
    trapsNotesEn: [
      'The opposite of "must be" for logical deduction is "can’t be"—never "mustn’t be".',
      'Past advice or criticism requires "should have + V3", including the past participle.',
    ],
    upgradeWhyEn: ['"Might have + V3" makes postmortem hypotheses sound measured and accurate.'],
  },
  'gr-07-gerund': {
    summaryEn: 'Control verb patterns and master the 5 verbs whose meaning flips between -ing and to-infinitive.',
    coreIdeaEn:
      'Prepositions and completion/enjoyment verbs (enjoy, avoid, suggest, look forward to) take -ing. Intention verbs (decide, hope, manage) take "to V". Watch meaning shifts on remember, forget, stop, try, and regret.',
    trapsNotesEn: [
      'In "look forward to", "to" is a preposition, so it must be followed by -ing ("hearing").',
      'Never use "suggest someone to do"—say "suggest doing" or "suggest that someone do".',
    ],
    upgradeWhyEn: ['Distinguishing "stop V-ing" (quit) from "stop to V" (pause for a purpose) sharpens storytelling.'],
  },
  'gr-08-relative': {
    summaryEn: 'Know when pronouns drop, where commas lock in "which", and how to comment on whole clauses.',
    coreIdeaEn:
      'Defining clauses need no commas and allow dropping object pronouns ("the library we chose"). Non-defining clauses sit inside commas, forbid "that", and let ", which" comment on the entire preceding clause.',
    trapsNotesEn: [
      'Never put "that" after a comma in a non-defining clause—use "which" or "who".',
      'Use "who" or "that" for people, never "which".',
    ],
    upgradeWhyEn: ['Clause-commenting ", which + verb" cleanly connects a cause to its impact.'],
  },
  'gr-09-reported': {
    summaryEn: 'Go beyond "he said that" using reporting verbs, indirect question order, and tense backshifts.',
    coreIdeaEn:
      'Past reporting shifts verbs one step back and restores normal subject-verb order in indirect questions (drop do/does/did). Replace repetitive "said" with exact reporting patterns: deny/admit/suggest + -ing; advise/remind/warn + someone + to V.',
    trapsNotesEn: [
      'Indirect questions use statement word order ("where I lived"), never auxiliary inversion.',
      '"Tell" requires a listener ("told me"), whereas "say" cannot take a direct personal object without "to".',
    ],
    upgradeWhyEn: ['Prepositional reporting verbs (apologize for, blame for, accuse of) immediately lift fluency to B2.'],
  },
  'gr-10-articles': {
    summaryEn: 'Avoid uncountable traps (advice, feedback, research) and contrast "few/little" vs "a few/a little".',
    coreIdeaEn:
      'Uncountable nouns never take "a/an" or plural "-s". Note the tone split: "a few / a little" means a small but sufficient amount (positive), whereas "few / little" signals scarcity (negative).',
    trapsNotesEn: [
      'Both "advice" and "feedback" are strictly uncountable in English.',
      'Generalizations with abstract or plural nouns ("Computers are fast", "Life is short") take zero article.',
    ],
    upgradeWhyEn: ['"Little + uncountable noun" and "a great deal of" deliver crisp academic precision.'],
  },
  'gr-11-inversion': {
    summaryEn: 'Front negative adverbials and build cleft sentences to spotlight key points in essays and talks.',
    coreIdeaEn:
      'Fronting restrictive or negative phrases (Not only, Never, Seldom, Rarely, Only after, Under no circumstances) flips subject and auxiliary ("Not only did it fix..."). Cleft patterns ("What I appreciate is...", "It was X that...") anchor listener focus.',
    trapsNotesEn: [
      'Fronted "Not only" requires auxiliary inversion ("Not only did he write...").',
      'After "Only after / Only when / Only by", invert the MAIN clause, not the first one.',
    ],
    upgradeWhyEn: ['"What we truly need is..." sounds decisive and persuasive in team meetings.'],
  },
  'gr-12-phrasals': {
    summaryEn: 'Decode particle logic (up, out, off, over) and enforce pronoun placement rules.',
    coreIdeaEn:
      'When a separable phrasal verb takes a pronoun object (it, them, him), the pronoun MUST sit in the middle ("turn it off", "sort it out"). Inseparable and 3-part verbs keep the object at the end ("look into it", "put up with it").',
    trapsNotesEn: [
      'Never place "it/them" after the particle in separable verbs ("turn it off", never "turn off it").',
      'Three-part phrasals ending in a preposition (look forward to, put up with) take a noun or -ing.',
    ],
    upgradeWhyEn: ['Three-part phrasals (put up with, live up to, catch up on) give speech idiomatic range.'],
  },
  'gr-13-linking': {
    summaryEn: 'Contrast clause conjunctions (Although, Because) with noun/gerund prepositions (Despite, Due to).',
    coreIdeaEn:
      'Match grammar to slot type: conjunctions (Although, Even though, Because) introduce full S+V clauses, while prepositions (Despite, In spite of, Due to, Owing to) take a noun phrase or -ing form.',
    trapsNotesEn: [
      'Never add "of" after "despite"—use either "despite" alone or "in spite of".',
      '"Although" requires a clause with a verb; before a noun phrase, switch to "Despite".',
    ],
    upgradeWhyEn: ['Nominalization after "Despite" keeps technical and essay prose compact.'],
  },
  'gr-14-wordform': {
    summaryEn: 'Build nouns, verbs, adverbs, and negative prefixes reliably for reading and Use of English.',
    coreIdeaEn:
      'Master B2 affixes: verb endings (-ify, -ize, -en), noun endings (-tion, -ment, -ity, -ness, -ance/-ence), and assimilated negative prefixes: im- before m/p, il- before l, ir- before r, plus mis- for wrong actions.',
    trapsNotesEn: [
      'Match negative prefixes phonetically: impossible, illogical, irregular.',
      'Watch root vowel shifts in nouns like explanation and maintenance.',
    ],
    upgradeWhyEn: ['Verbs ending in -en and -ify (shorten, strengthen, clarify) tighten wordy descriptions.'],
  },
  'gr-15-wishes': {
    summaryEn: 'Express present wishes, past regrets, polite requests about others, and annoyance naturally.',
    coreIdeaEn:
      'Verbs after "wish" and "if only" shift back: Past Simple for present wishes, Past Perfect for past regrets, and "would + V1" for wanting someone else or external conditions to change. With a second subject, "would rather" also shifts to Past Simple.',
    trapsNotesEn: [
      'Do not use "would" with yourself or stative verbs in "I wish I..."—use Past Simple ("I wish I had").',
      'When "would rather" introduces another person ("you"), use Past Simple ("I’d rather you didn’t").',
    ],
    upgradeWhyEn: ['"If only + Past Perfect" sounds natural and expressive in everyday reflection.'],
  },
  'gr-16-prepositions': {
    summaryEn: 'Fix L1 preposition interference and transitive verbs that drop prepositions completely.',
    coreIdeaEn:
      'Certain high-frequency verbs take NO preposition in English (discuss, enter, attend, affect), while others lock onto specific pairs: depend ON, rely ON, insist ON, succeed IN, responsible FOR, capable OF, explain something TO someone.',
    trapsNotesEn: [
      'Never add "about" directly after "discuss" ("discuss this issue", though "have a discussion about").',
      'Always use "depend on"—never "from" or "of".',
      '"Explain" requires "to" before a person ("explain the bug to me").',
    ],
    upgradeWhyEn: ['Accurate dependent prepositions ("anxious about", "capable of") mark solid B2 control.'],
  },
};

export const DECK_DESCRIPTION_EN: Record<string, string> = {
  'deck-connectors': 'Discourse connectors that immediately upgrade spoken reasoning and essays from B1 to B2.',
  'deck-tech-work': 'Core workplace vocabulary for stand-ups, code reviews, debugging, deadlines, and trade-offs.',
  'deck-phrasal-core': 'High-frequency spoken phrasal verbs for work and daily life instead of stiff textbook synonyms.',
  'deck-collocations': 'Natural verb-noun and adjective-noun pairings that eliminate awkward literal translations.',
  'deck-cognition': 'Precise verbs and adjectives for evaluating risks, hypotheses, pros, and cons.',
  'deck-communication': 'How to disagree politely, clarify your stance, persuade peers, and summarize decisions.',
  'deck-everyday-nuance': 'Replace overused A2 words (good, bad, big, very) with expressive, accurate B2 vocabulary.',
  'deck-idioms': 'Practical native expressions heard regularly in meetings, podcasts, and everyday conversations.',
  'deck-society': 'Essential vocabulary for reading essays, listening to podcasts, and discussing modern B2 themes.',
  'deck-emotions': 'Nuanced words for feelings, motivation, hesitation, and personality traits.',
  'deck-cause-effect': 'Verbs and structures for describing growth, decline, root causes, and outcomes.',
  'deck-false-friends': 'Deceptive cognates where learners frequently slip (actual, eventually, accurate, pretend).',
};

export const DIAGNOSTIC_EXPLANATION_EN: Record<string, string> = {
  'diag-01': 'The action finished before switching to TypeScript ("before I started"), so Past Simple ("used") or Past Perfect is required.',
  'diag-02': '"Explain" requires "to" before a person: "explain to me".',
  'diag-03': 'Fixed collocation: "make an effort" (never "do an effort").',
  'diag-04': 'Before a gerund ("feeling"), use the preposition "Despite".',
  'diag-05': 'Mixed Conditional: unreal past condition -> ongoing present result ("wouldn’t be").',
  'diag-06': '"Turn out" means to be discovered or revealed in the end.',
  'diag-07': 'Fronted negative/restrictive adverbial "Not only" triggers inversion -> "did she fix".',
  'diag-08': 'Logical impossibility ("that cannot possibly be true") always uses "can’t".',
  'diag-09': '"Actual" means real/existing in fact, whereas "relevant / current" means timely today.',
  'diag-10': 'In "look forward to", "to" is a preposition, so a gerund ("reading") follows.',
  'diag-11': '"Albeit" (meaning "although it be / even though") precedes an adjective or phrase without a finite verb.',
  'diag-12': '"Provided that" introduces a strict necessary condition ("only if").',
};

export function translateExercisePrompt(prompt: string, lang: UiLanguage): string {
  if (lang === 'ru') return prompt;
  return prompt
    .replace(/^Исправьте ошибку в предложении:\s*/i, 'Correct the error in the sentence: ')
    .replace(/^Исправьте ошибку:\s*/i, 'Correct the error: ')
    .replace(/^Перефразируйте с использованием слова\s+([A-Z]+):\s*/i, 'Rewrite using $1: ')
    .replace(/^Объедините предложения, используя\s+([A-Z\s]+):\s*/i, 'Combine the sentences using $1: ')
    .replace(/^Используйте\s+([A-Z\s]+):\s*/i, 'Use $1: ')
    .replace(/^Перепишите в формальный стиль B2 без "If" \(инверсия 3-го типа\):\s*/i, 'Rewrite formally without "If" (3rd Conditional inversion): ')
    .replace(/^Переведите в Causative:\s*/i, 'Rewrite in Causative ("have something done"): ')
    .replace(/^Передайте смысл через модальный глагол:\s*/i, 'Rephrase using a modal of deduction: ')
    .replace(/^Перескажите с глаголом\s+([A-Z]+):\s*/i, 'Report using $1: ')
    .replace(/^Усильте предложение через инверсию с\s+([A-Z]+):\s*/i, 'Add emphasis using inversion with $1: ')
    .replace(/^Замените выделенный глагол на фразовый B2:\s*/i, 'Replace the capitalized verb with a B2 phrasal verb: ')
    .replace(/^Замените "Although" на "Despite":\s*/i, 'Replace "Although" with "Despite": ')
    .replace(/^Образуйте существительное от\s+([A-Z]+):\s*/i, 'Form a noun from $1: ')
    .replace(/^Образуйте отрицательное прилагательное от\s+([A-Z]+):\s*/i, 'Form a negative adjective from $1: ')
    .replace(/^Образуйте слово со значением «неверно поняли» от\s+([A-Z]+):\s*/i, 'Form the word meaning "understood wrongly" from $1: ')
    .replace(/^Образуйте наречие от\s+([A-Z]+):\s*/i, 'Form an adverb from $1: ')
    .replace(/^Какой глагол означает «сделать крепче \/ усилить» от прилагательного "strong"\?$/i, 'Which verb from "strong" means "to make stronger"?')
    .replace(/^Выберите правильную отрицательную форму от "accurate":$/i, 'Choose the correct negative form of "accurate":')
    .replace(/^Передайте сожаление:\s*/i, 'Express past regret: ')
    .replace(/^Объедините в одно B2-предложение:\s*/i, 'Combine into one formal B2 sentence: ');
}

export function cleanCardMetaNote(text: string | undefined, lang: UiLanguage): string | undefined {
  if (!text) return undefined;
  return text;
}
