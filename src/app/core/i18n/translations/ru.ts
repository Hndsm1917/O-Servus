import { en } from './en';
import type { Translations } from './types';

export const ru: Translations = {
  header: {
    navHome: 'Главная'
  },
  footer: {
    languagesHeading: 'Языки сайта:',
    tagline: 'Тренажёр немецкого для экзаменов ÖIF и ÖSD — с австрийской лексикой, а не учебной.',
    madeIn: 'Сделано в Линце',
    projectName: 'Ö-Servus'
  },
  aside: {
    navWords: 'Слова',
    navUnits: 'Юниты',
    navProfile: 'Профиль',
    navRoadmap: 'Дорожная карта'
  },
  themeToggle: {
    light: 'Светлая',
    dark: 'Тёмная',
    contrast: 'Контраст'
  },
  languageSwitcher: {
    ariaLabel: 'Выбор языка'
  },
  landingPage: {
    title: 'О продукте',
    text: 'наш продукт умеет то и то'
  },
  unitsPage: {
    title: 'Юниты',
    text: 'Тематические юниты по дням изучения.',
    weekPrefix: 'Неделя',
    dayPrefix: 'День'
  },
  unitPage: {
    backToUnits: 'К списку юнитов',
    theoryHeading: 'Грамматика',
    wordsHeading: 'Слова дня',
    exercisesHeading: 'Упражнения',
    progressLabel: 'Пройдено: ',
    completed: 'Пройдено',
    notFound: 'Юнит не найден.'
  },
  exercises: {
    check: 'Проверить',
    allCorrect: 'Всё верно!',
    incorrectHint: 'Есть ошибки — исправьте отмеченные ответы и проверьте снова.',
    showSamples: 'Показать образцы',
    hideSamples: 'Скрыть образцы',
    checklistHeading: 'Проверьте себя',
    promptsHeading: 'Шаблоны',
    markDone: 'Отметить выполненным',
    done: 'Выполнено',
    sentencesLabel: 'Предложений: ',
    freeTextPlaceholder: 'Каждое предложение — с новой строки',
    answerPlaceholder: 'Ваш ответ'
  },
  profilePage: {
    title: 'Профиль',
    text: 'Заготовка: раздел о пользователе появится здесь позже.'
  },
  roadmapPage: {
    title: 'Дорожная карта',
    text: 'Путь от A1 до C1 по материалам ÖIF. Нажмите на тему, чтобы посмотреть подробности.'
  },
  roadmap: {
    goalLabel: 'Цель уровня',
    topicsProgress: 'Тем пройдено: ',
    examHeading: 'Экзамен уровня',
    modulesHeading: 'Модули',
    statusDone: 'Пройдено',
    statusInProgress: 'В работе',
    statusAvailable: 'Доступно',
    statusPlanned: 'Нет материала',
    skillsHeading: 'Что вы сможете',
    daysHeading: 'Дни по теме',
    noDays: 'Дни по этой теме ещё не расписаны.',
    exercisesLabel: 'упражнений',
    openDay: 'Открыть',
    close: 'Закрыть',
    detailHint: 'Выберите тему на карте, чтобы увидеть подробности.'
  },
  wordsPage: {
    title: 'Слова',
    tabTable: 'Таблица',
    tabTrainer: 'Тренажёр'
  },
  wordsShared: {
    noWordsYet: 'Слов пока нет — запустите синхронизацию с Notion.'
  },
  wordsTable: {
    colTerm: 'Слово',
    colGender: 'Род',
    colTranslation: 'Перевод',
    colPartOfSpeech: 'Часть речи',
    colUnit: 'Юнит'
  },
  wordsTrainer: {
    modeTranslation: 'Перевод',
    modeGender: 'Род',
    modePlural: 'Множественное',
    modeGroup: 'Режим тренажёра',
    pluralPrompt: 'Множественное число',
    umlautsLabel: 'Вставить умляут',
    check: 'Проверить',
    incorrect: 'Неверно',
    noWordsForMode: 'Для этого режима подходящих слов нет.',
    correct: 'Верно',
    incorrectPrefix: 'Неверно — ',
    next: 'Далее',
    showTranslation: 'Показать перевод',
    knewIt: 'Знал',
    didNotKnow: 'Не знал',
    scoreLabel: 'Счёт: ',
    remainingLabel: ' · Осталось повторить: ',
    allDone: 'Все слова в этом режиме уже пройдены.',
    resetProgress: 'Сбросить прогресс'
  },
  decks: {
    groupPlaylists: 'Мои плейлисты',
    groupDays: 'По дням курса',
    groupLessons: 'По темам словаря',
    groupFilters: 'Особые',
    filterTitles: {
      all: 'Все слова',
      nouns: 'Существительные',
      austrian: 'Австрицизмы',
      hard: 'Трудные'
    },
    filterSubtitles: {
      all: 'весь словарь целиком',
      nouns: 'всё, у чего есть род',
      austrian: 'вместо стандартного немецкого',
      hard: 'те, где вы ошибались'
    },
    wordsLabel: { one: 'слово', few: 'слова', many: 'слов', other: 'слова' },
    knownLabel: 'знаю',
    nothingForMode: 'Нет слов для этого режима',
    noPlaylists: 'Плейлистов пока нет — создайте первый.',
    createPlaylist: 'Создать плейлист',
    createHint: 'свои слова и переводы',
    edit: 'Править',
    editAria: 'Редактировать плейлист ',
    changeDeck: 'Сменить набор'
  },
  playlistEditor: {
    title: 'Плейлист',
    nameLabel: 'Название',
    newPlaylistName: 'Новый плейлист',
    wordsHeading: 'Слова',
    colArticle: 'Артикль',
    colTerm: 'Слово',
    colPlural: 'Мн. число',
    colTranslation: 'Перевод',
    termPlaceholder: 'neues Wort',
    addRow: 'Добавить слово',
    addHint: 'Новая строка — кнопкой + или клавишей «+».',
    articleHint: 'Артикль и множественное нужны, чтобы слово попало в эти два режима тренажёра.',
    addExistingHeading: 'Взять из словаря',
    searchLabel: 'Поиск по слову или переводу',
    noWords: 'Пока пусто — добавьте первое слово.',
    removeAria: 'Убрать слово ',
    deletePlaylist: 'Удалить плейлист'
  },
  // TODO: перевести — лендинг пока только на английском.
  landing: en.landing,
  styleGuide: {
    lead: 'Референс компонентов O-Servus: цвет, типографика и базовые UI-элементы.',
    colorHeading: 'Цвет',
    typographyHeading: 'Типографика',
    typeBodyLargeDesc: 'текст среднего размера для лидов',
    typeBodyDesc: 'основной текст интерфейса',
    typeCaptionDesc: 'подписи и вспомогательный текст',
    buttonsHeading: 'Кнопки',
    cardsHeading: 'Карточки',
    flatCardDesc: 'Обычная карточка на белой поверхности с тонкой границей и мягкой тенью.',
    glassCardDesc: 'Полупрозрачная карточка с блюром поверх градиентной подложки.',
    badgesHeading: 'Бейджи',
    fieldsHeading: 'Поля ввода',
    nameLabel: 'Имя',
    namePlaceholder: 'Введите имя',
    commentLabel: 'Комментарий',
    commentPlaceholder: 'Ваш текст',
    regionLabel: 'Регион',
    sliderHeading: 'Слайдер',
    slideAriaLabel: 'Слайд'
  },
  a11y: {
    skipToContent: 'Перейти к содержимому',
    headerNavLabel: 'Основная навигация',
    asideNavLabel: 'Навигация по разделам обучения'
  }
};
