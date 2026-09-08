import type { Translations } from './types';

export const ru: Translations = {
  header: {
    navHome: 'Главная'
  },
  footer: {
    languagesHeading: 'Языки сайта:'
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
