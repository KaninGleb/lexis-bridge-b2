import { ReadingArticle } from '../types/learning';

export const READING_ARTICLES_PART3: ReadingArticle[] = [
  {
    id: 'read-11-slow-travel',
    titleEn: 'Slow Travel: Why Staying Longer Beats Country-Hopping',
    titleRu: 'Осознанные путешествия: почему одна неделя в одном городе лучше пяти перелётов',
    level: 'B1',
    topic: 'Travel & Culture',
    readTimeMin: 4,
    paragraphs: [
      'When planning a two-week vacation, it is tempting to pack five capital cities into a single itinerary so you can check off famous landmarks on social media. Yet travelers who rush from airport to train station often return home more exhausted than when they left, remembering little beyond security queues and blurry snapshots.',
      'An alternative philosophy—slow travel—encourages spending a full week in one neighborhood instead. By shopping at the morning bakery, learning how local buses work, and chatting with a barista twice, you stop feeling like an outsider rushing past glass windows. Even rainy afternoons become pleasant when you have time to read in a quiet courtyard without watching a departure clock.',
      'In the long run, travel memories rarely come from ticking off monuments; they come from unhurried conversations and small surprises along ordinary streets.',
    ],
    keyWords: [
      { word: 'itinerary', translationRu: 'подробный маршрут поездки', noteRu: 'Произносится /aɪˈtɪnərəri/.' },
      { word: 'courtyard', translationRu: 'уютный внутренний дворик', noteRu: 'Часто при описании жилья и кафе.' },
      { word: 'unhurried', translationRu: 'неторопливый, спокойный', noteRu: 'Синоним relaxed / leisurely.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r11-q1',
        question: 'What is a common downside of packing too many cities into one short trip?',
        options: [
          'Train stations close early',
          'Travelers return exhausted and mainly remember rushing through transit',
          'Local bakeries refuse tourists',
          'Hotels cost less per night',
        ],
        answerIndex: 1,
        explanationRu: 'Первый абзац: люди возвращаются уставшими и помнят в основном очереди и переезды.',
      },
    ],
    wordFormation: [
      {
        id: 'r11-wf1',
        sentenceWithBlank: 'Packing five cities into ten days leaves travelers utterly ___ (EXHAUST).',
        baseWord: 'EXHAUST',
        answer: 'exhausted',
        explanationRu: 'Чувство человека («измотанный») -> -ed прилагательное exhausted.',
      },
    ],
    openCloze: [
      {
        id: 'r11-oc1',
        sentenceWithBlank: 'Spending a week in one district lets you live ___ a local rather than a rushed tourist.',
        answer: 'like',
        hintRu: 'Предлог сравнения «как / словно»',
        explanationRu: '"live like a local" = жить как местный житель.',
      },
    ],
    keyTransformations: [
      {
        id: 'r11-kt1',
        originalSentence: 'I would prefer to explore one town slowly rather than rush through four capitals.',
        keyword: 'RATHER',
        targetTemplate: 'I ___ one town slowly than rush through four capitals.',
        answer: "would rather explore",
        acceptedAnswers: ["would rather explore", "'d rather explore"],
        explanationRu: '"would rather + V1 ... than + V1".',
      },
    ],
  },
  {
    id: 'read-12-book-exchange',
    titleEn: 'Micro-Libraries & Why Print Books Still Connect Neighbors',
    titleRu: 'Культура и общество: маленькие уличные библиотеки и бумажные книги',
    level: 'B1+',
    topic: 'Culture & Society',
    readTimeMin: 3,
    paragraphs: [
      'Walk down residential streets in many European or North American towns and you may spot a wooden box mounted on a post—a neighborhood micro-library. Anyone can leave a paperback they have finished and borrow another free of charge, with zero registration cards or overdue fines.',
      'In an era of instant digital downloads, these modest wooden cabinets might seem quaint. Nevertheless, readers regularly leave brief handwritten notes inside the front cover explaining why a novel moved them or which passage made them laugh. Picking up a slightly worn book carrying someone else’s enthusiasm creates a quiet sense of connection among strangers.',
      'Furthermore, micro-libraries invite serendipity: instead of following an algorithm designed to keep you clicking, you discover topics you would never have searched for deliberately.',
    ],
    keyWords: [
      { word: 'overdue fines', translationRu: 'штрафы за просроченный возврат', noteRu: 'Overdue = просроченный (и о книгах, и о платежах).' },
      { word: 'quaint', translationRu: 'мило-старомодный, очаровательный', noteRu: 'Очень популярное B2-слово для описаний.' },
      { word: 'serendipity', translationRu: 'счастливая случайная находка', noteRu: 'Открытие полезного без целенаправленного поиска.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r12-q1',
        question: 'How do micro-libraries differ from digital recommendation algorithms?',
        options: [
          'They charge higher monthly fees',
          'They encourage unexpected discoveries without algorithmic tracking',
          'They only carry textbooks for students',
          'They require a library card',
        ],
        answerIndex: 1,
        explanationRu: 'Последний абзац: они дарят случайные открытия (serendipity), а не подстраиваются под алгоритмы кликов.',
      },
    ],
    wordFormation: [
      {
        id: 'r12-wf1',
        sentenceWithBlank: 'Handwritten notes add warmth and ___ (ENTHUSIASTIC) to borrowed paperbacks.',
        baseWord: 'ENTHUSIASTIC',
        answer: 'enthusiasm',
        explanationRu: 'enthusiastic -> enthusiasm.',
      },
    ],
    openCloze: [
      {
        id: 'r12-oc1',
        sentenceWithBlank: 'Anyone can borrow a novel free ___ charge.',
        answer: 'of',
        hintRu: 'Устойчивое выражение «бесплатно»',
        explanationRu: '"free of charge" = бесплатно.',
      },
    ],
    keyTransformations: [
      {
        id: 'r12-kt1',
        originalSentence: 'They didn’t need to sign up to borrow a book.',
        keyword: 'HAVE',
        targetTemplate: 'They ___ sign up to borrow a book.',
        answer: "didn't have to",
        acceptedAnswers: ["didn't have to", 'did not have to'],
        explanationRu: 'Отсутствие необходимости в прошлом -> "didn’t have to".',
      },
    ],
  },
  {
    id: 'read-13-morning-light',
    titleEn: 'Why Morning Daylight Resets Your Internal Clock',
    titleRu: 'Здоровье и ритм дня: роль утреннего света для сна и бодрости',
    level: 'B1+',
    topic: 'Health & Biology',
    readTimeMin: 4,
    paragraphs: [
      'Many remote workers wonder why they still feel groggy after eight hours in bed and three cups of espresso. Often, the missing ingredient is not stronger coffee, but natural morning light. Specialized photoreceptors in the eye measure outdoor brightness and signal the brain’s master clock to shut off melatonin—the hormone of sleep—and start a clean sixteen-hour countdown toward bedtime.',
      'Indoor ceiling lamps typically emit far fewer lux than even an overcast sky outside. Therefore, stepping onto a balcony or walking for ten minutes without sunglasses shortly after waking makes afternoon alertness noticeably steadier.',
      'Equally important, dimming overhead screens in the late evening prevents artificial blue light from tricking the brain into thinking noon has returned.',
    ],
    keyWords: [
      { word: 'groggy', translationRu: 'сонный, разбитый после пробуждения', noteRu: 'Разговорное и очень точное слово.' },
      { word: 'overcast', translationRu: 'пасмурный, затянутый облаками', noteRu: 'An overcast sky.' },
      { word: 'alertness', translationRu: 'собранность, ясность внимания', noteRu: 'От alert.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r13-q1',
        question: 'Why is stepping outside better than staying under indoor office bulbs in the morning?',
        options: [
          'Outdoor daylight is vastly brighter even on cloudy days',
          'Espresso works faster outdoors',
          'Indoor lights produce melatonin',
          'Sunglasses block oxygen',
        ],
        answerIndex: 0,
        explanationRu: 'Второй абзац: комнатный свет намного слабее даже пасмурного неба на улице.',
      },
    ],
    wordFormation: [
      {
        id: 'r13-wf1',
        sentenceWithBlank: 'Bright ___ (ARTIFICIALITY) screens late at night delay sleep.',
        baseWord: 'ARTIFICIALITY',
        answer: 'artificial',
        explanationRu: 'Прилагательное «искусственный» -> artificial.',
      },
    ],
    openCloze: [
      {
        id: 'r13-oc1',
        sentenceWithBlank: 'Stepping outside helps your brain switch ___ melatonin production.',
        answer: 'off',
        hintRu: 'Фразовый глагол «выключить»',
        explanationRu: '"switch off / shut off" = отключить.',
      },
    ],
    keyTransformations: [
      {
        id: 'r13-kt1',
        originalSentence: 'A short walk outside works much better than a third espresso.',
        keyword: 'NEARLY',
        targetTemplate: 'A third espresso does not work ___ a short walk outside.',
        answer: 'nearly as well as',
        explanationRu: 'Усиленное сравнение с отрицанием: "not nearly as well as".',
      },
    ],
  },
  {
    id: 'read-14-right-to-repair',
    titleEn: 'The Right-to-Repair Movement and Longer-Lasting Devices',
    titleRu: 'Технологии и экология: право на ремонт ноутбуков и смартфонов',
    level: 'B2',
    topic: 'Tech & Sustainability',
    readTimeMin: 5,
    paragraphs: [
      'Twenty years ago, replacing a worn-out laptop battery took thirty seconds with a single thumb latch. Over the past decade, however, sleek ultra-thin designs increasingly relied on proprietary screws and industrial glue, turning a twenty-dollar battery replacement into an expensive trip to an authorized center—or forcing owners to discard an otherwise capable machine.',
      'In response, consumer advocates and independent repair shops have pushed for "right-to-repair" legislation across Europe and North America. These rules require manufacturers to provide spare parts, standard diagnostics, and clear repair manuals for several years after a device leaves the shelf.',
      'Forward-thinking hardware makers have begun discovering an unexpected benefit: modular, repairable laptops earn extraordinary customer loyalty, proving that durability and modern engineering need not be mutually exclusive.',
    ],
    keyWords: [
      { word: 'proprietary', translationRu: 'проприетарный, закрытый патентом бренда', noteRu: 'Proprietary screws / software.' },
      { word: 'discard', translationRu: 'выбросить за ненадобностью', noteRu: 'Формальнее и точнее, чем throw away.' },
      { word: 'mutually exclusive', translationRu: 'взаимоисключающие', noteRu: 'Устойчивая академическая связка B2.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r14-q1',
        question: 'What do right-to-repair laws ask electronics manufacturers to supply?',
        options: [
          'Free laptops every two years',
          'Spare parts, diagnostic tools, and repair manuals',
          'Thicker batteries with proprietary glue',
          'Mandatory cloud subscriptions',
        ],
        answerIndex: 1,
        explanationRu: 'Второй абзац: запчасти, стандартную диагностику и понятные руководства по ремонту.',
      },
    ],
    wordFormation: [
      {
        id: 'r14-wf1',
        sentenceWithBlank: 'High ___ (DURABLE) builds lasting trust with buyers.',
        baseWord: 'DURABLE',
        answer: 'durability',
        explanationRu: 'durable -> durability (долговечность, износостойкость).',
      },
    ],
    openCloze: [
      {
        id: 'r14-oc1',
        sentenceWithBlank: 'Modern design and easy repair need not be mutually ___.',
        answer: 'exclusive',
        hintRu: 'mutually ___',
        explanationRu: '"mutually exclusive" = взаимоисключающие.',
      },
    ],
    keyTransformations: [
      {
        id: 'r14-kt1',
        originalSentence: 'Manufacturers must offer spare parts for seven years under the new law.',
        keyword: 'REQUIRED',
        targetTemplate: 'Manufacturers ___ spare parts for seven years under the new law.',
        answer: 'are required to offer',
        acceptedAnswers: ['are required to offer', 'are required to provide'],
        explanationRu: 'Пассивная структура обязанности -> "are required to + V1".',
      },
    ],
  },
  {
    id: 'read-15-bilingual-decisions',
    titleEn: 'How Thinking in a Second Language Sharpens Decisions',
    titleRu: 'Когнитивная наука: почему второй язык помогает принимать взвешенные решения',
    level: 'B2',
    topic: 'Cognitive Science',
    readTimeMin: 4,
    paragraphs: [
      'Conventional wisdom holds that thinking in a second language simply slows your brain down. Surprisingly, behavioral experiments reveal an intriguing advantage known as the "foreign language effect." When bilingual participants evaluate tricky financial risks or ethical dilemmas in their non-native tongue, they tend to make calmer, less emotionally biased choices.',
      'Researchers believe the reason lies in emotional distance. Native words spoken since childhood carry powerful subconscious associations and gut reactions. By contrast, processing the exact same scenario in English requires slightly more deliberate analytical effort, dampening impulsive fear or overconfidence.',
      'For developers negotiating contracts, weighing career moves, or writing incident analyses in English, that subtle cognitive distance can actually become a practical superpower.',
    ],
    keyWords: [
      { word: 'biased', translationRu: 'предвзятый, искажённый эмоциями', noteRu: 'Unbiased = беспристрастный.' },
      { word: 'gut reaction', translationRu: 'мгновенная интуитивная реакция', noteRu: 'Gut feeling.' },
      { word: 'dampen', translationRu: 'ослаблять, приглушать (эмоции)', noteRu: 'Буквально «увлажнять», перен. «смягчать».' },
    ],
    comprehensionQuestions: [
      {
        id: 'r15-q1',
        question: 'Why does using a second language reduce emotional bias in decisions?',
        options: [
          'Foreign words lack deep childhood emotional triggers and invite deliberate thought',
          'Bilingual speakers ignore numbers completely',
          'Grammar rules prevent people from feeling fear',
          'English has fewer adjectives than other languages',
        ],
        answerIndex: 0,
        explanationRu: 'Второй абзац: иностранные слова создают эмоциональную дистанцию и включают аналитическое мышление.',
      },
    ],
    wordFormation: [
      {
        id: 'r15-wf1',
        sentenceWithBlank: 'Excessive ___ (CONFIDENT) often hides subtle risks.',
        baseWord: 'CONFIDENT',
        answer: 'overconfidence',
        acceptedAnswers: ['overconfidence', 'confidence'],
        explanationRu: 'По контексту риска ("overconfidence" — самоуверенность, или "confidence").',
      },
    ],
    openCloze: [
      {
        id: 'r15-oc1',
        sentenceWithBlank: 'Native words carry emotional weight; ___ contrast, a second language feels calmer.',
        answer: 'by',
        acceptedAnswers: ['by', 'in'],
        hintRu: '___ contrast («напротив»)',
        explanationRu: '"by contrast / in contrast".',
      },
    ],
    keyTransformations: [
      {
        id: 'r15-kt1',
        originalSentence: 'People rarely regret pausing to verify facts before answering.',
        keyword: 'SELDOM',
        targetTemplate: 'Seldom ___ pausing to verify facts before answering.',
        answer: 'do people regret',
        hintRu: 'Отрицательная инверсия после Seldom в начале фразы.',
        explanationRu: '"Seldom + вспомогательный глагол (do) + подлежащее + глагол".',
      },
    ],
  },
  {
    id: 'read-16-impostor-mentorship',
    titleEn: 'Outgrowing Impostor Syndrome Through Open Mentorship',
    titleRu: 'Карьера и психология: синдром самозванца в IT и сила открытой обратной связи',
    level: 'B2',
    topic: 'Career & Psychology',
    readTimeMin: 4,
    paragraphs: [
      'Even seasoned engineers occasionally worry that colleagues will discover they do not know every framework detail by heart. Because software ecosystems shift rapidly, nobody can possibly master every tool simultaneously—yet silent social pressure often tempts developers to hide gaps instead of asking straightforward questions.',
      'This reluctance is amplified when working in a second language. A developer who explains algorithms effortlessly in Russian may stay quiet on an English call out of fear that minor grammar slips will sound unprofessional. In reality, international engineering teams value clarity, honesty about unknowns, and willingness to verify assumptions far more than textbook accent.',
      'Teams that normalize phrases like "Let me double-check that edge case and follow up" unlock psychological safety, enabling everyone to learn faster together.',
    ],
    keyWords: [
      { word: 'seasoned', translationRu: 'опытный, закалённый практикой', noteRu: 'A seasoned engineer.' },
      { word: 'reluctance', translationRu: 'нежелание, внутренняя скованность', noteRu: 'Прилагательное: reluctant to speak.' },
      { word: 'assumptions', translationRu: 'допущения, предположения', noteRu: 'Verify assumptions.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r16-q1',
        question: 'What do international teams value most during technical discussions in English?',
        options: [
          'Memorizing every single framework syntax rule',
          'Having a native British accent',
          'Clarity, honesty about unknowns, and checking assumptions',
          'Speaking without ever pausing to verify details',
        ],
        answerIndex: 2,
        explanationRu: 'Второй абзац: ясность, честность в том, чего вы не знаете, и готовность перепроверить гипотезы важнее акцента.',
      },
    ],
    wordFormation: [
      {
        id: 'r16-wf1',
        sentenceWithBlank: 'Developers should feel ___ (RELUCTANT) no longer when asking clarifying questions.',
        baseWord: 'RELUCTANT',
        answer: 'reluctance',
        explanationRu: 'В данном случае после feel можно сказать "no reluctance" или существительное reluctance.',
      },
    ],
    openCloze: [
      {
        id: 'r16-oc1',
        sentenceWithBlank: 'Clarifying questions are far more valuable ___ pretending to know everything.',
        answer: 'than',
        hintRu: 'Сравнение more valuable ___',
        explanationRu: 'Сравнительный союз "than".',
      },
    ],
    keyTransformations: [
      {
        id: 'r16-kt1',
        originalSentence: 'Nobody expects you to know every API by heart.',
        keyword: 'EXPECTED',
        targetTemplate: 'You ___ every API by heart.',
        answer: 'are not expected to know',
        acceptedAnswers: ['are not expected to know', "aren't expected to know"],
        explanationRu: 'Пассивная конструкция ожидания -> "are not expected to know".',
      },
    ],
  },
];
