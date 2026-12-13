import { ReadingArticle } from '../types/learning';

export const READING_ARTICLES_PART2: ReadingArticle[] = [
  {
    id: 'read-05-15min-city',
    titleEn: 'Walkable Neighborhoods and the 15-Minute City',
    titleRu: 'Удобный город: концепция 15-минутного района',
    level: 'B1+',
    topic: 'Urban Life',
    readTimeMin: 4,
    paragraphs: [
      'For decades, urban planners designed cities primarily around private cars, separating residential suburbs from offices, shops, and parks by wide highways. As a result, millions of residents spend two hours a day commuting before they even begin working or relaxing. Recently, however, a growing movement known as the "15-minute city" has challenged that model.',
      'The core idea is straightforward: daily essentials—groceries, cafes, clinics, schools, and green parks—should lie within a fifteen-minute walk or bike ride from home. Neighborhoods built at a human scale not only cut traffic emissions, but also strengthen local community ties because neighbors bump into one another on tree-lined streets rather than sitting behind windshields.',
      'Critics occasionally worry that compact districts might limit economic mobility. Yet supporters emphasize that good rapid transit still connects districts across the metropolis; the goal is simply to make everyday errands effortless rather than exhausting.',
    ],
    keyWords: [
      { word: 'commuting', translationRu: 'ежедневная дорога на работу и обратно', noteRu: 'Существительное и глагол commute.' },
      { word: 'human scale', translationRu: 'соразмерный человеку масштаб', noteRu: 'Термин современной урбанистики.' },
      { word: 'errands', translationRu: 'повседневные бытовые дела и поручения', noteRu: 'Run errands = сходить по делам.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r05-q1',
        question: 'What is the main principle of the 15-minute city?',
        options: [
          'Banning all public buses inside neighborhoods',
          'Placing daily necessities within a short walk or bike ride from home',
          'Building wider highways between suburbs and offices',
          'Requiring everyone to work from home permanently',
        ],
        answerIndex: 1,
        explanationRu: 'Второй абзац: продукты, кафе, клиники, школы и парки находятся в 15 минутах пешком или на велосипеде.',
      },
    ],
    wordFormation: [
      {
        id: 'r05-wf1',
        sentenceWithBlank: 'Compact districts reduce ___ (EXHAUST) daily commutes.',
        baseWord: 'EXHAUST',
        answer: 'exhausting',
        explanationRu: 'Характеристика дороги («утомительный») -> exhausting.',
      },
    ],
    openCloze: [
      {
        id: 'r05-oc1',
        sentenceWithBlank: 'Neighbors often bump ___ one another on pedestrian streets.',
        answer: 'into',
        hintRu: 'Фразовый глагол «случайно встретиться»',
        explanationRu: '"bump into someone" = случайно столкнуться со знакомым.',
      },
    ],
    keyTransformations: [
      {
        id: 'r05-kt1',
        originalSentence: 'Living near a park is much healthier than driving along highways daily.',
        keyword: 'AS',
        targetTemplate: 'Driving along highways daily is not ___ living near a park.',
        answer: 'as healthy as',
        hintRu: 'Сравнение с отрицанием not as ... as.',
        explanationRu: '"not as healthy as" = не так полезно, как.',
      },
    ],
  },
  {
    id: 'read-06-cooking-stress',
    titleEn: 'Why Cooking From Scratch Unwinds a Busy Mind',
    titleRu: 'Быт и отдых: как простая готовка дома снимает стресс после работы',
    level: 'B1',
    topic: 'Everyday & Health',
    readTimeMin: 3,
    paragraphs: [
      'After eight hours of abstract problem-solving on a glowing monitor, many knowledge workers feel mentally wired yet physically restless. Ordering takeaway seems like the easiest relief, whereas spending twenty-five minutes chopping vegetables or simmering soup might sound like another chore. Surprisingly, psychologists find the opposite is often true.',
      'Hands-on tasks with immediate, tangible feedback give the prefrontal cortex a genuine break from screens. Measuring spices, listening to onions sizzle in olive oil, and tasting a sauce engage all five senses in the present moment. Unlike open-ended software bugs, a simple dinner has a clear beginning, middle, and rewarding finish.',
      'Of course, nobody needs gourmet recipes on a rainy Tuesday evening. Keeping a handful of quick, reliable twenty-minute dishes in mind makes cooking affordable, nourishing, and surprisingly calming.',
    ],
    keyWords: [
      { word: 'tangible', translationRu: 'осязаемый, ощутимый', noteRu: 'В отличие от абстрактного кода.' },
      { word: 'chore', translationRu: 'рутинная домашняя обязанность', noteRu: 'Household chores.' },
      { word: 'nourishing', translationRu: 'питательный, полезный', noteRu: 'О здоровой еде.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r06-q1',
        question: 'Why does simple cooking help knowledge workers recover mentally?',
        options: [
          'It takes more than three hours every evening',
          'It offers concrete sensory feedback and a clear finish away from screens',
          'It is always cheaper than buying groceries',
          'It replaces the need for sleep',
        ],
        answerIndex: 1,
        explanationRu: 'В отличие от бесконечных цифровых задач, готовка задействует органы чувств и даёт осязаемый быстрый результат.',
      },
    ],
    wordFormation: [
      {
        id: 'r06-wf1',
        sentenceWithBlank: 'Preparing a meal gives ___ (REWARD) feedback away from a screen.',
        baseWord: 'REWARD',
        answer: 'rewarding',
        explanationRu: 'reward -> rewarding (приносящий удовлетворение).',
      },
    ],
    openCloze: [
      {
        id: 'r06-oc1',
        sentenceWithBlank: 'Ordering food seems easy, ___ cooking actually relaxes the mind.',
        answer: 'whereas',
        acceptedAnswers: ['whereas', 'while'],
        hintRu: 'Союз контраста «тогда как»',
        explanationRu: '"whereas" мягко противопоставляет две ситуации.',
      },
    ],
    keyTransformations: [
      {
        id: 'r06-kt1',
        originalSentence: 'I started cooking dinner at home instead of ordering fast food.',
        keyword: 'RATHER',
        targetTemplate: 'I prefer cooking dinner at home ___ fast food.',
        answer: 'rather than ordering',
        hintRu: 'Конструкция предпочтения prefer ... rather than + -ing.',
        explanationRu: '"prefer doing A rather than doing B".',
      },
    ],
  },
  {
    id: 'read-07-small-habits',
    titleEn: 'The Hidden Power of Ridiculously Small Habits',
    titleRu: 'Психология привычек: почему микро-шаги побеждают амбициозные обещания',
    level: 'B1+',
    topic: 'Psychology',
    readTimeMin: 4,
    paragraphs: [
      'Every January, millions of people commit to dramatic transformations—running ten kilometers daily, reading fifty books, or practicing English for ninety minutes without missing a day. By mid-February, however, most of those heroic resolutions quietly collapse. The culprit is rarely laziness; more often, the initial target demands far more willpower than an ordinary workday allows.',
      'Behavioral researchers emphasize that consistency thrives on low friction. Rather than aiming for an exhaustive hour-long study block, establishing a "minimum viable habit"—such as reviewing ten flashcards right after morning coffee—removes the mental resistance to getting started. Once you sit down and open the notebook, momentum frequently carries you further on high-energy days.',
      'Over a full year, modest daily actions compound remarkably. Missing a single session occasionally does no real harm, provided that you never skip twice in a row.',
    ],
    keyWords: [
      { word: 'culprit', translationRu: 'причина, «виновник» проблемы', noteRu: 'Часто в аналитике: the main culprit.' },
      { word: 'friction', translationRu: 'трение, лишний барьер', noteRu: 'Low friction = минимум усилий для старта.' },
      { word: 'compound', translationRu: 'накапливаться со сложным эффектом', noteRu: 'Как сложный процент.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r07-q1',
        question: 'Why do ambitious New Year’s goals usually fail by February?',
        options: [
          'People forget what they wrote down',
          'The targets require more daily willpower than normal schedules leave',
          'Studying in the morning does not work',
          'Flashcards are ineffective after winter',
        ],
        answerIndex: 1,
        explanationRu: 'Первый абзац: цель требует больше силы воли, чем остаётся в обычный рабочий день.',
      },
    ],
    wordFormation: [
      {
        id: 'r07-wf1',
        sentenceWithBlank: 'Lowering mental ___ (RESIST) makes starting far easier.',
        baseWord: 'RESIST',
        answer: 'resistance',
        explanationRu: 'resist -> resistance (сопротивление).',
      },
    ],
    openCloze: [
      {
        id: 'r07-oc1',
        sentenceWithBlank: 'Small efforts add up, provided ___ you do not quit after one busy day.',
        answer: 'that',
        hintRu: 'provided ___ («при условии что»)',
        explanationRu: '"provided that" = при условии что.',
      },
    ],
    keyTransformations: [
      {
        id: 'r07-kt1',
        originalSentence: 'She became fluent because she practiced for fifteen minutes daily.',
        keyword: 'WOULDN’T',
        targetTemplate: 'If she hadn’t practiced daily, she ___ so fluent.',
        answer: "wouldn't have become",
        acceptedAnswers: ["wouldn't have become", 'would not have become'],
        explanationRu: '3rd Conditional — воображаемый результат в прошлом.',
      },
    ],
  },
  {
    id: 'read-08-modularity',
    titleEn: 'From Monoliths to Modularity in Architecture & Cities',
    titleRu: 'Модульное мышление в инженерии и устройстве систем',
    level: 'B2',
    topic: 'Engineering & Society',
    readTimeMin: 5,
    paragraphs: [
      'Complex systems—whether medieval towns or enterprise software platforms—rarely collapse simply because one component ages. They fail when everything is so tightly entangled that fixing one minor flaw triggers unintended side effects elsewhere. For that reason, experienced architects prize modularity: dividing a large whole into clear, self-contained parts with predictable boundaries.',
      'Nevertheless, modularity carries a subtle trap of its own. Splitting an early-stage project into twenty tiny independent services before understanding user needs creates enormous coordination overhead. Instead of shipping features, teams spend weeks debugging network delays and duplicated schemas.',
      'Wise engineers therefore treat boundaries as evolving hypotheses. Starting with a clean modular monolith allows rapid iteration early on, while still making it feasible to extract heavy components later when real traffic demands it.',
    ],
    keyWords: [
      { word: 'entangled', translationRu: 'переплетённый, жёстко связанный', noteRu: 'Синоним tightly coupled.' },
      { word: 'overhead', translationRu: 'накладные расходы (времени/ресурсов)', noteRu: 'Coordination overhead.' },
      { word: 'feasible', translationRu: 'осуществимый, технически реальный', noteRu: 'Сильнее, чем possible.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r08-q1',
        question: 'What risk comes from splitting a new project into too many tiny services prematurely?',
        options: [
          'It makes code completely unreadable in browsers',
          'It adds heavy coordination and debugging overhead',
          'It prevents teams from using TypeScript',
          'It eliminates all network latency',
        ],
        answerIndex: 1,
        explanationRu: 'Второй абзац: преждевременное дробление создаёт большие накладные расходы на координацию.',
      },
    ],
    wordFormation: [
      {
        id: 'r08-wf1',
        sentenceWithBlank: 'Tight coupling often causes ___ (INTEND) side effects during updates.',
        baseWord: 'INTEND',
        answer: 'unintended',
        explanationRu: 'Непреднамеренные побочные эффекты -> unintended (отрицательная приставка un-).',
      },
    ],
    openCloze: [
      {
        id: 'r08-oc1',
        sentenceWithBlank: 'Systems break down ___ components are overly entangled.',
        answer: 'when',
        acceptedAnswers: ['when', 'if', 'whenever'],
        hintRu: 'Союз времени/условия',
        explanationRu: '"when / whenever" описывает общую закономерность.',
      },
    ],
    keyTransformations: [
      {
        id: 'r08-kt1',
        originalSentence: 'Perhaps they split the database into microservices too early.',
        keyword: 'MAY',
        targetTemplate: 'They ___ the database into microservices too early.',
        answer: 'may have split',
        acceptedAnswers: ['may have split', 'might have split'],
        explanationRu: 'Предположение о прошлом действии -> "may have + V3".',
      },
    ],
  },
  {
    id: 'read-09-active-listening',
    titleEn: 'Why Great Conversationalists Ask Better Questions',
    titleRu: 'Искусство живого общения: как вопросы удерживают внимание собеседника',
    level: 'B1+',
    topic: 'Communication',
    readTimeMin: 4,
    paragraphs: [
      'Many non-native speakers assume that sounding fluent in English means delivering flawless, long monologues without pausing. Yet in real social or professional conversations, listeners feel far more engaged when you ask thoughtful follow-up questions than when you recite a polished speech.',
      'Psychologists call this the "shift vs. support response." Suppose a colleague mentions they had a rough week migrating a legacy server. A shift response immediately pivots back to yourself: "Oh, mine was worse!" A support response keeps the spotlight gently on them: "What turned out to be the trickiest part of the migration?"',
      'Learning three or four natural follow-up phrases takes minimal grammar, yet transforms awkward small talk into memorable dialogue—and gives you extra breathing room while the other person speaks.',
    ],
    keyWords: [
      { word: 'engaged', translationRu: 'вовлечённый, заинтересованный', noteRu: 'Feel engaged in a conversation.' },
      { word: 'pivot', translationRu: 'резко переключить тему/фокус', noteRu: 'Pivot back to yourself.' },
      { word: 'small talk', translationRu: 'лёгкая светская беседа', noteRu: 'Неисчисляемое, без артикля a.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r09-q1',
        question: 'What defines a "support response" in conversation?',
        options: [
          'Speaking louder so nobody interrupts you',
          'Asking a relevant follow-up question that stays on the other person’s topic',
          'Changing the subject to your own achievements',
          'Correcting the speaker’s grammar politely',
        ],
        answerIndex: 1,
        explanationRu: 'Второй абзац: support response удерживает внимание на теме собеседника через уточняющий вопрос.',
      },
    ],
    wordFormation: [
      {
        id: 'r09-wf1',
        sentenceWithBlank: 'Short follow-up questions turn awkward silences into ___ (MEMORY) conversations.',
        baseWord: 'MEMORY',
        answer: 'memorable',
        explanationRu: 'memory -> memorable (запоминающийся).',
      },
    ],
    openCloze: [
      {
        id: 'r09-oc1',
        sentenceWithBlank: 'Asking good questions gives you breathing room ___ the other person talks.',
        answer: 'while',
        acceptedAnswers: ['while', 'as'],
        hintRu: 'Союз одновременности «пока»',
        explanationRu: '"while" = в то время как.',
      },
    ],
    keyTransformations: [
      {
        id: 'r09-kt1',
        originalSentence: '"What part of the migration was hardest?" Liam asked me.',
        keyword: 'ASKED',
        targetTemplate: 'Liam asked me what part of the migration ___ hardest.',
        answer: 'had been',
        acceptedAnswers: ['had been', 'was'],
        explanationRu: 'Косвенный вопрос (Reported Question) со сдвигом времени назад.',
      },
    ],
  },
  {
    id: 'read-10-deep-focus',
    titleEn: 'Deep Focus in an Era of Constant Instant Messaging',
    titleRu: 'Глубокая работа в эпоху мессенджеров и уведомлений',
    level: 'B2',
    topic: 'Work & Focus',
    readTimeMin: 4,
    paragraphs: [
      'A classic workplace study found that once an engineer is interrupted by a chat alert, it takes an average of twenty-three minutes to regain full mental immersion in a complex task. Even when you glance at a message for just ten seconds without replying, part of your working memory lingers on the unresolved thread—a phenomenon known as attention residue.',
      'To protect deep analytical work, high-performing teams distinguish between urgent incidents and routine questions. By establishing explicit response expectations—for instance, checking Slack twice before lunch and once late afternoon—developers preserve unbroken ninety-minute blocks for architecture, writing, or debugging.',
      'Surprisingly, clients and managers rarely complain about slightly slower chat replies provided they receive thoughtful, complete answers rather than rushed half-sentences.',
    ],
    keyWords: [
      { word: 'immersion', translationRu: 'глубокое погружение в задачу', noteRu: 'Глагол: immerse yourself in.' },
      { word: 'linger', translationRu: 'задерживаться, не уходить из мыслей', noteRu: 'Thoughts linger.' },
      { word: 'explicit', translationRu: 'чётко оговорённый, явный', noteRu: 'Антоним implicit.' },
    ],
    comprehensionQuestions: [
      {
        id: 'r10-q1',
        question: 'What is "attention residue"?',
        options: [
          'Closing all browser tabs before lunch',
          'Part of your focus staying stuck on an interrupted chat message',
          'Forgetting passwords after a weekend',
          'Writing overly long technical emails',
        ],
        answerIndex: 1,
        explanationRu: 'Первый абзац: часть рабочей памяти продолжает удерживать отложенное сообщение.',
      },
    ],
    wordFormation: [
      {
        id: 'r10-wf1',
        sentenceWithBlank: 'Frequent ___ (INTERRUPT) destroy deep analytical focus.',
        baseWord: 'INTERRUPT',
        answer: 'interruptions',
        explanationRu: 'Множественное число с глаголом destroy -> interruptions.',
      },
    ],
    openCloze: [
      {
        id: 'r10-oc1',
        sentenceWithBlank: 'It takes over twenty minutes to regain focus ___ an interruption.',
        answer: 'after',
        acceptedAnswers: ['after', 'following'],
        hintRu: 'Предлог «после»',
        explanationRu: '"after an interruption" = после прерывания.',
      },
    ],
    keyTransformations: [
      {
        id: 'r10-kt1',
        originalSentence: 'They managed to ship on time despite constant Slack pings.',
        keyword: 'ALTHOUGH',
        targetTemplate: 'They managed to ship on time ___ constantly pinged on Slack.',
        answer: 'although they were',
        explanationRu: 'После "although" требуется подлежащее и сказуемое.',
      },
    ],
  },
];
