import { CurriculumWeekPlan } from '../types/learning';

export const CURRICULUM_8_WEEKS: CurriculumWeekPlan[] = [
  {
    week: 1,
    titleRu: 'Неделя 1. Временная ось прошлого и избавление от «кальки»',
    titleEn: 'Week 1 · Perfect vs Narrative Past & Accuracy Foundations',
    cefrStage: 'A2+ → B1',
    hoursEstimate: 4,
    goalRu:
      'Закрыть главный барьер русскоязычных: научиться чётко разделять факт в прошлом (Past Simple), связь с настоящим (Present Perfect) и предпрошедшее действие (Past Perfect), а также убрать частых «ложных друзей переводчика».',
    grammarGuideRu:
      'В русском языке фраза «Я уже пофиксил баг» одинаково звучит и как результат сейчас, и как вчерашний факт. В английском наличие закрытого времени (yesterday, in 2023, two hours ago) жёстко требует Past Simple, а опыт или актуальный результат без даты — Present Perfect (have fixed). Для объяснения причины в прошлом («код упал, потому что кто-то удалил ключ») используйте Past Perfect (had removed).',
    russianTrapFocusRu:
      'Не говорите "I have finished it yesterday" и не переводите "actual" как «актуальный» (в B2 это «фактический/реальный», а «актуальный» — relevant).',
    grammarModuleIds: ['gr-01-perfect', 'gr-02-narrative'],
    vocabDeckIds: ['deck-everyday-nuance', 'deck-false-friends'],
    spotlightWords: [
      { word: 'eventually', translationRu: 'в конце концов (не «возможно»)', usageNoteRu: 'Синоним in the end после долгого ожидания.' },
      { word: 'relevant', translationRu: 'актуальный, уместный', usageNoteRu: 'Заменяет ошибочное actual в деловом контексте.' },
      { word: 'exhausted', translationRu: 'вымотанный (вместо very tired)', usageNoteRu: 'Точный уровень B2 вместо усилителя very.' },
      { word: 'accurate', translationRu: 'точный, безошибочный', usageNoteRu: 'Не путайте с neat/tidy («аккуратный»).' },
    ],
    practiceMissions: [
      {
        labelRu: 'Аудирование: почему пассивное чтение не выводит на B2',
        section: 'audio-speaking',
        subTab: 'listening',
        targetId: 'list-02-spaced-rep',
      },
      {
        labelRu: 'Чтение B1+: как преодолеть среднее плато',
        section: 'reading-writing',
        subTab: 'reading',
        targetId: 'read-01-plateau',
      },
    ],
    weeklyChecklistRu: [
      'Освоить 2 базовых модуля времён (Present Perfect и Past Perfect)',
      'Повторить 25–30 карточек из колод повседневной лексики и ложных друзей',
      'Разобрать 1 текст уровня B1+ и 1 аудирование с проверкой понимания',
    ],
  },
  {
    week: 2,
    titleRu: 'Неделя 2. Точные формы будущего и живые фразовые глаголы',
    titleEn: 'Week 2 · Future Nuances & Core Phrasal Verbs',
    cefrStage: 'B1',
    hoursEstimate: 4,
    goalRu:
      'Перестать использовать will для любых ситуаций будущего и внедрить 30+ высокочастотных фразовых глаголов для стендапов, созвонов и повседневного общения.',
    grammarGuideRu:
      'Уровень B2 отличается выбором правильного оттенка будущего: спонтанное решение или обещание — will; уже обдуманное намерение — be going to; договорённость по календарю — Present Continuous; расписание — Present Simple. Чтобы звучать естественно, добавьте Future Continuous (will be deploying at 5 PM — действие в процессе) и Future Perfect (will have shipped by Friday — завершённый дедлайн).',
    russianTrapFocusRu:
      'В придаточных времени и условия (when, if, until, as soon as) будущее время will не ставится: "When the build finishes" (не will finish).',
    grammarModuleIds: ['gr-03-future', 'gr-12-phrasals'],
    vocabDeckIds: ['deck-phrasal-core'],
    spotlightWords: [
      { word: 'figure out', translationRu: 'разобраться, выяснить причину', usageNoteRu: 'Намного естественнее в речи, чем find the solution.' },
      { word: 'follow up', translationRu: 'вернуться с уточнением, проконтролировать', usageNoteRu: 'Ключевой глагол для рабочих переписок.' },
      { word: 'put off', translationRu: 'отложить на потом', usageNoteRu: 'Разговорная замена postpone.' },
      { word: 'carry out', translationRu: 'провести (тест, исследование)', usageNoteRu: 'Carry out an experiment / audit.' },
    ],
    practiceMissions: [
      {
        labelRu: 'Аудирование: Sprint Stand-up и узкое место в кэше',
        section: 'audio-speaking',
        subTab: 'listening',
        targetId: 'list-01-standup',
      },
      {
        labelRu: 'Говорение: ролевой стендап с AI-тимлидом',
        section: 'audio-speaking',
        subTab: 'speaking',
        targetId: 'sp-02-standup',
      },
    ],
    weeklyChecklistRu: [
      'Пройти модули Future Forms и Phrasal Verbs (порядок местоимений)',
      'Выучить базовые фразовые глаголы колоды Essential B2 Phrasal Verbs',
      'Провести минимум 1 устную сессию стендапа с обратной связью',
    ],
  },
  {
    week: 3,
    titleRu: 'Неделя 3. Герундий, предлоги и естественные коллокации',
    titleEn: 'Week 3 · Gerund vs Infinitive & Collocation Precision',
    cefrStage: 'B1 → B1+',
    hoursEstimate: 4.5,
    goalRu:
      'Избавиться от ошибок в управлении глаголов (enjoy doing, avoid making, suggest doing) и освоить устойчивые словосочетания вместо дословного перевода с русского.',
    grammarGuideRu:
      'После всех предлогов в английском всегда идёт герундий (-ing): look forward to meeting (не to meet!), succeed in building, instead of waiting. Часть глаголов меняет смысл: remember to lock (не забыть сделать впереди) vs remember locking (помнить факт из прошлого); stop smoking (бросить курить) vs stop to smoke (остановиться, чтобы покурить).',
    russianTrapFocusRu:
      'Глаголы suggest и recommend не требуют "me to do": правильно "I suggest reviewing the logs" или "I suggest that we review".',
    grammarModuleIds: ['gr-07-gerund', 'gr-16-prepositions'],
    vocabDeckIds: ['deck-collocations'],
    spotlightWords: [
      { word: 'make progress', translationRu: 'делать успехи (без артикля a!)', usageNoteRu: 'Слово progress всегда неисчисляемое.' },
      { word: 'take into account', translationRu: 'принять во внимание', usageNoteRu: 'Синоним consider для эссе и митингов.' },
      { word: 'meet a deadline', translationRu: 'уложиться в дедлайн', usageNoteRu: 'Антоним — miss a deadline.' },
      { word: 'pose a risk', translationRu: 'представлять риск', usageNoteRu: 'Заменяет кальку «give/make a risk».' },
    ],
    practiceMissions: [
      {
        labelRu: 'Аудирование: согласование условий аренды жилья',
        section: 'audio-speaking',
        subTab: 'listening',
        targetId: 'list-03-relocation',
      },
      {
        labelRu: 'Говорение: переговоры по аренде и ремонту',
        section: 'audio-speaking',
        subTab: 'speaking',
        targetId: 'sp-04-apartment',
      },
    ],
    weeklyChecklistRu: [
      'Разобрать смысловые сдвиги герундий/инфинитив и зависимые предлоги',
      'Закрепить 25+ коллокаций в колоде High-Frequency B2 Collocations',
      'Потренировать бытовые переговоры в разговорной студии',
    ],
  },
  {
    week: 4,
    titleRu: 'Неделя 4. Пассивный залог, артикли и рабочая коммуникация',
    titleEn: 'Week 4 · Passive, Causative, Articles & Tech Communication',
    cefrStage: 'B1+',
    hoursEstimate: 5,
    goalRu:
      'Научиться говорить о процессах и системах через Passive Voice и Causative (have something done), выровнять артикли a/the/zero и уверенно писать полуофициальные рабочие письма.',
    grammarGuideRu:
      'В технических описаниях фокус почти всегда на объекте, а не на исполнителе: "The patch was deployed automatically". Если работу за вас делает подрядчик или сервис, используйте Causative: "We had the security audit conducted externally". В артиклях B2 проверяют: абстракции и множественное число в общем смысле идут без артикля ("Latency matters"), а конкретная вещь или уже упомянутый объект — с the.',
    russianTrapFocusRu:
      'Неисчисляемые слова advice, information, feedback, equipment, research никогда не принимают множественное число -s и артикль a/an.',
    grammarModuleIds: ['gr-05-passive', 'gr-10-articles'],
    vocabDeckIds: ['deck-tech-work', 'deck-communication'],
    spotlightWords: [
      { word: 'bottleneck', translationRu: 'узкое место (в системе/процессе)', usageNoteRu: 'Resolve/identify a bottleneck.' },
      { word: 'trade-off', translationRu: 'компромисс между плюсом и минусом', usageNoteRu: 'Ключевое слово при защите архитектуры.' },
      { word: 'clarify', translationRu: 'прояснить, уточнить', usageNoteRu: 'Let me clarify my point.' },
      { word: 'reach a consensus', translationRu: 'прийти к единому решению', usageNoteRu: 'Звучит намного точнее, чем agree together.' },
    ],
    practiceMissions: [
      {
        labelRu: 'Аудирование: дипломатичный Code Review',
        section: 'audio-speaking',
        subTab: 'listening',
        targetId: 'list-04-code-review',
      },
      {
        labelRu: 'Письмо B2: деловое письмо о поэтапном релизе',
        section: 'reading-writing',
        subTab: 'writing',
        targetId: 'wr-02-email-deadline',
      },
    ],
    weeklyChecklistRu: [
      'Освоить Passive Voice во всех временах, Causative и логику артиклей',
      'Проработать рабочую лексику для IT-команд и вежливой дискуссии',
      'Написать деловой email и получить разбор по 4 критериям CEFR B2',
    ],
  },
  {
    week: 5,
    titleRu: 'Неделя 5. Модальные догадки, косвенная речь и анализ решений',
    titleEn: 'Week 5 · Modals of Deduction & Reported Speech',
    cefrStage: 'B1+ → B2',
    hoursEstimate: 5,
    goalRu:
      'Овладеть конструкциями вероятности и критики прошлого (must have done, could have avoided, shouldn’t have shipped) и научиться точно пересказывать аргументы коллег.',
    grammarGuideRu:
      'Обычные модальные глаголы оценивают настоящее: "It might be a race condition". Чтобы оценить или проанализировать прошлое (критично для постмортемов и B2-экзаменов), ставьте modal + have + V3: "The cache must have expired" (я почти уверен), "They can’t have tested this" (не может быть, чтобы тестировали), "We should have added monitoring" (зря не добавили).',
    russianTrapFocusRu:
      'Обратный антоним к "must have been" для отрицательной уверенности — "can’t have been", а НЕ "mustn’t have been".',
    grammarModuleIds: ['gr-06-modals', 'gr-09-reported'],
    vocabDeckIds: ['deck-cognition'],
    spotlightWords: [
      { word: 'assume', translationRu: 'предполагать без доказательств', usageNoteRu: 'I assumed the endpoint was idempotent.' },
      { word: 'evaluate', translationRu: 'оценивать качество / эффект', usageNoteRu: 'Более академичный синоним check/assess.' },
      { word: 'feasible', translationRu: 'осуществимый, реалистичный', usageNoteRu: 'Is this migration feasible in two sprints?' },
      { word: 'overlook', translationRu: 'упустить из виду, не заметить', usageNoteRu: 'Сильнее простого miss.' },
    ],
    practiceMissions: [
      {
        labelRu: 'Чтение B2: асинхронная культура в распределённых командах',
        section: 'reading-writing',
        subTab: 'reading',
        targetId: 'read-02-async-teams',
      },
      {
        labelRu: 'Говорение: дискуссия на Code Review (простота vs абстракции)',
        section: 'audio-speaking',
        subTab: 'speaking',
        targetId: 'sp-03-codereview',
      },
    ],
    weeklyChecklistRu: [
      'Освоить модальные глаголы догадки в прошлом и согласование времён',
      'Пополнить лексику анализа и принятия решений (Decision Making)',
      'Пройти текст с Use of English и дискуссию по архитектуре',
    ],
  },
  {
    week: 6,
    titleRu: 'Неделя 6. Гипотезы, смешанные условия (Mixed Conditionals) и причины',
    titleEn: 'Week 6 · Conditionals, Wishes & Cause-Impact Lexis',
    cefrStage: 'B2',
    hoursEstimate: 5,
    goalRu:
      'Свободно строить гипотетические сценарии (2nd, 3rd и Mixed Conditionals), выражать сожаления через wish / if only и описывать причинно-следственные связи.',
    grammarGuideRu:
      'Визитная карточка уровня B2 — умение смешивать времена в условных предложениях (Mixed Conditionals): если бы в прошлом приняли другое решение (If + had V3), то сейчас ситуация была бы иной (would + V1). Например: "If we had written tests earlier, we wouldn’t be fixing bugs tonight". Конструкция I wish + Past Simple / Past Perfect передаёт сожаление о настоящем или прошлом.',
    russianTrapFocusRu:
      'После "I wish" и внутри "If"-части условного предложения никогда не ставится would (кроме вежливой просьбы / раздражения): "If I knew" (не would know).',
    grammarModuleIds: ['gr-04-conditionals', 'gr-15-wishes'],
    vocabDeckIds: ['deck-cause-effect', 'deck-emotions'],
    spotlightWords: [
      { word: 'trigger', translationRu: 'вызвать цепную реакцию, запустить', usageNoteRu: 'Trigger a cascade failure / discussion.' },
      { word: 'inevitable', translationRu: 'неизбежный', usageNoteRu: 'Часто используется с consequence / outcome.' },
      { word: 'reluctant', translationRu: 'неохотный, сомневающийся', usageNoteRu: 'Be reluctant to adopt a new tool.' },
      { word: 'mitigate', translationRu: 'смягчить (риск, последствия)', usageNoteRu: 'Mitigate the impact of downtime.' },
    ],
    practiceMissions: [
      {
        labelRu: 'Аудирование: решение проблемы с отменённым рейсом',
        section: 'audio-speaking',
        subTab: 'listening',
        targetId: 'list-06-travel',
      },
      {
        labelRu: 'Говорение: разбор продакшн-инцидента (Postmortem Call)',
        section: 'audio-speaking',
        subTab: 'speaking',
        targetId: 'sp-08-incident',
      },
    ],
    weeklyChecklistRu: [
      'Довести до автоматизма 2nd, 3rd, Mixed Conditionals и I wish',
      'Изучить лексику причин, последствий и точных оттенков эмоций',
      'Отыграть разбор инцидента с использованием would have / should have',
    ],
  },
  {
    week: 7,
    titleRu: 'Неделя 7. Сложный синтаксис B2, связки текста и эссе-аргументация',
    titleEn: 'Week 7 · Relative Clauses, Discourse Linking & B2 Essays',
    cefrStage: 'B2',
    hoursEstimate: 5,
    goalRu:
      'Собирать длинные, гладкие предложения с помощью Relative Clauses и контрастных связок (despite, whereas, nevertheless), чтобы уверенно писать статьи и эссе B2.',
    grammarGuideRu:
      'Переход от B1 к B2 виден в связности речи: вместо однотипных "and / but / because" используйте уступительные связки (Although + подлежащее-глагол vs Despite + существительное/герундий) и уточняющие придаточные с запятой (Non-defining Relative Clauses с which — никогда не ставьте that после запятой!).',
    russianTrapFocusRu:
      'Конструкция "Despite of" — частая ошибка: правильно либо "Despite the delay", либо "In spite of the delay" (без of после despite).',
    grammarModuleIds: ['gr-08-relative', 'gr-13-linking'],
    vocabDeckIds: ['deck-connectors', 'deck-society'],
    spotlightWords: [
      { word: 'nevertheless', translationRu: 'тем не менее', usageNoteRu: 'Выделяется запятой в начале предложения.' },
      { word: 'whereas', translationRu: 'тогда как, в то время как', usageNoteRu: 'Идеально для противопоставления двух фактов.' },
      { word: 'consequently', translationRu: 'следовательно, как результат', usageNoteRu: 'Формальная замена so для писем и эссе.' },
      { word: 'ubiquitous', translationRu: 'вездесущий, повсеместный', usageNoteRu: 'Сильная лексика B2+ для тем технологий и медиа.' },
    ],
    practiceMissions: [
      {
        labelRu: 'Чтение B2: экономика внимания и спокойные интерфейсы',
        section: 'reading-writing',
        subTab: 'reading',
        targetId: 'read-03-attention',
      },
      {
        labelRu: 'Письмо B2: Opinion Essay об AI-ассистентах в обучении',
        section: 'reading-writing',
        subTab: 'writing',
        targetId: 'wr-01-essay-ai',
      },
    ],
    weeklyChecklistRu: [
      'Разобрать Defining/Non-defining Relative Clauses и связки уступки/контраста',
      'Активировать связки аргументации и общественно-технологическую лексику',
      'Написать полноценное эссе на 140–190 слов с проверкой AI',
    ],
  },
  {
    week: 8,
    titleRu: 'Неделя 8. Стилистика B2: инверсия, словообразование и свободная речь',
    titleEn: 'Week 8 · Inversion, Word Formation, Idioms & B2 Synthesis',
    cefrStage: 'B2 Mastery',
    hoursEstimate: 5,
    goalRu:
      'Закрепить маркеры высокого B2: эмфатическую инверсию (Not only did..., Rarely have I...), экзаменационное словообразование (Use of English) и разговорные идиомы в дебатах.',
    grammarGuideRu:
      'На финише моста к B2 вы добавляете выразительность: если предложение начинается с ограничительного или отрицательного оборота (Not only, Seldom, Never, Little, Under no circumstances), порядок слов меняется как в вопросе: "Not only does this approach save time, but it also reduces bugs". В словообразовании учитесь по контексту мгновенно определять часть речи и отрицательные префиксы (un-, in-, im-, dis-, ir-).',
    russianTrapFocusRu:
      'Не путайте глагольный и именной суффикс и не забывайте удваивать согласную / менять основу в частых корнях (efficient → efficiency, succeed → success).',
    grammarModuleIds: ['gr-14-wordform', 'gr-11-inversion'],
    vocabDeckIds: ['deck-idioms'],
    spotlightWords: [
      { word: 'on the same page', translationRu: 'одинаково понимать задачу/контекст', usageNoteRu: 'Let’s make sure we’re on the same page.' },
      { word: 'cut corners', translationRu: 'схалтурить ради экономии времени', usageNoteRu: 'We shouldn’t cut corners on security.' },
      { word: 'rule of thumb', translationRu: 'практическое эмпирическое правило', usageNoteRu: 'Полезно при объяснении инженерных подходов.' },
      { word: 'in the long run', translationRu: 'в долгосрочной перспективе', usageNoteRu: 'Идиоматичный финал любого аргумента B2.' },
    ],
    practiceMissions: [
      {
        labelRu: 'Чтение B2: как сон закрепляет новый словарь',
        section: 'reading-writing',
        subTab: 'reading',
        targetId: 'read-04-sleep-memory',
      },
      {
        labelRu: 'Письмо B2: Technical Proposal по автоматизации тестов',
        section: 'reading-writing',
        subTab: 'writing',
        targetId: 'wr-03-proposal',
      },
      {
        labelRu: 'Говорение: 2-минутный монолог B2 о роли AI в разработке',
        section: 'audio-speaking',
        subTab: 'speaking',
        targetId: 'sp-06-mono-ai',
      },
    ],
    weeklyChecklistRu: [
      'Освоить инверсию и схемы словообразования уровня B2 (FCE Part 3)',
      'Изучить разговорные идиомы носителей для встреч и дебатов',
      'Завершить техническое предложение, чтение статьи и итоговый монолог B2',
    ],
  },
];
