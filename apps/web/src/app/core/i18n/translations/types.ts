/** Plural categories a dictionary can supply; 'other' is the required fallback. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/**
 * Explicit `string` (not literal) leaf types so ru/en/de each get an
 * excess/missing-property check against the exact same key set — a typo or
 * a locale falling behind fails the build instead of silently rendering
 * blank text.
 */
export interface Translations {
  footer: {
    tagline: string;
    madeIn: string;
    projectName: string;
  };
  legal: {
    navLabel: string;
    imprint: string;
    privacy: string;
    germanOnly: string;
  };
  aside: {
    today: string;
    words: string;
    course: string;
    profile: string;
  };
  today: {
    title: string;
    loading: string;
    known: { translation: string; gender: string; plural: string };
    due: string;
    start: string;
    continue: string;
    others: string;
    doneToday: string;
  };
  themeToggle: {
    dark: string;
    contrast: string;
  };
  languageSwitcher: {
    ariaLabel: string;
  };
  unitsPage: {
    title: string;
    text: string;
    weekPrefix: string;
    dayPrefix: string;
    loadError: string;
  };
  unitPage: {
    backToUnits: string;
    theoryHeading: string;
    wordsHeading: string;
    exercisesHeading: string;
    progressLabel: string;
    completed: string;
    allDone: string;
    resetDay: string;
    exercisesComingSoon: string;
    exercisesLoadError: string;
    unsupportedExercise: string;
    notFound: string;
  };
  exercises: {
    check: string;
    allCorrect: string;
    incorrectHint: string;
    emptyHint: string;
    correctLabel: string;
    verdictCorrect: string;
    verdictIncorrect: string;
    verdictEmpty: string;
    checklistMissing: string;
    sentencesMissing: string;
    showSamples: string;
    hideSamples: string;
    checklistHeading: string;
    promptsHeading: string;
    markDone: string;
    done: string;
    sentencesLabel: string;
    freeTextPlaceholder: string;
    answerPlaceholder: string;
  };
  profilePage: {
    title: string;
    text: string;
    levelHeading: string;
    levelHint: string;
    languageHeading: string;
    displayHeading: string;
  };
  roadmapPage: {
    title: string;
    text: string;
    loadError: string;
  };
  roadmap: {
    goalLabel: string;
    topicsProgress: string;
    examHeading: string;
    modulesHeading: string;
    statusDone: string;
    statusInProgress: string;
    statusAvailable: string;
    statusPlanned: string;
    skillsHeading: string;
    daysHeading: string;
    noDays: string;
    exercisesLabel: string;
  };
  trainerPage: {
    title: string;
    leave: string;
    gone: string;
    loadError: string;
    noMistakes: string;
    nothingDue: string;
    toWords: string;
  };
  playlistsPage: {
    title: string;
    lead: string;
    empty: string;
    train: string;
    load: string;
    loaded: string;
    save: string;
    saved: string;
    missing: string;
    skipped: string;
    notLoadable: string;
  };
  wordListFile: {
    columns: Record<
      'term' | 'article' | 'plural' | 'translation' | 'example' | 'exampleTranslation' | 'isAustrian',
      string
    >;
    yes: string;
  };
  wordListImport: {
    title: string;
    lead: string;
    required: string;
    requiredColumns: string;
    optional: string;
    optionalColumns: string;
    excelHint: string;
    privacy: string;
    choose: string;
    sample: string;
    row: string;
    problems: string;
    problemsHeading: string;
    encoding: string;
    noNames: string;
    unused: string;
    preview: string;
    more: string;
    add: string;
    noRoom: string;
    fileProblems: Record<
      'too-big' | 'workbook' | 'unreadable' | 'empty' | 'columns' | 'json' | 'too-many',
      string
    >;
    rowProblems: Record<
      | 'names'
      | 'term'
      | 'translation'
      | 'too-long'
      | 'extra'
      | 'duplicate'
      | 'article'
      | 'articles'
      | 'austrian'
      | 'example'
      | 'lines'
      | 'nested',
      string
    >;
  };
  lexicon: {
    title: string;
    lead: string;
    levelLabel: string;
    allLevels: string;
    yourLevel: string;
    kindLabel: string;
    tabWords: string;
    tabPhrases: string;
    loading: string;
    loadError: string;
    empty: string;
    austrian: string;
    close: string;
    standardVariant: string;
    formsHeading: string;
    article: string;
    plural: string;
    noPlural: string;
    genitive: string;
    presentHeading: string;
    praeteritum: string;
    perfekt: string;
    irregular: string;
    separable: string;
    degreesHeading: string;
    comparative: string;
    superlative: string;
    examplesHeading: string;
    noExamples: string;
    partsOfSpeech: {
      noun: string;
      verb: string;
      adjective: string;
      adverb: string;
      pronoun: string;
      preposition: string;
      conjunction: string;
      numeral: string;
      particle: string;
      interjection: string;
      expression: string;
    };
  };
  notFoundPage: { title: string; text: string; toLearning: string; toHome: string };
  saveStatus: { title: string; text: string };
  /** In place of course content while there is none. */
  courseEmpty: {
    title: string;
    text: string;
    link: string;
  };
  wordsShared: {
    noWordsYet: string;
  };
  wordsTrainer: {
    modeTranslation: string;
    modeGender: string;
    modePlural: string;
    modeGroup: string;
    pluralPrompt: string;
    pluralMissing: string;
    umlautsLabel: string;
    check: string;
    incorrect: string;
    noWordsForMode: string;
    correct: string;
    next: string;
    showTranslation: string;
    knewIt: string;
    didNotKnow: string;
    scoreLabel: string;
    remainingLabel: string;
    allDone: string;
    /** Around "tomorrow" or "in 3 days". */
    comesBack: { before: string; after: string };
    resetProgress: string;
  };
  decks: {
    groupPlaylists: string;
    groupDays: string;
    groupLevels: string;
    groupFilters: string;
    filterTitles: { due: string; all: string; nouns: string; austrian: string; hard: string };
    filterSubtitles: { due: string; all: string; nouns: string; austrian: string; hard: string };
    wordsLabel: PluralForms;
    knownLabel: string;
    dueLabel: string;
    createPlaylist: string;
    edit: string;
    editAria: string;
  };
  playlistEditor: {
    title: string;
    nameLabel: string;
    newPlaylistName: string;
    gone: string;
    wordsHeading: string;
    colArticle: string;
    colTerm: string;
    colPlural: string;
    colTranslation: string;
    termPlaceholder: string;
    addRow: string;
    addHint: string;
    articleHint: string;
    details: string;
    detailsHint: string;
    exampleMissing: string;
    example: string;
    exampleTranslation: string;
    austrian: string;
    addExistingHeading: string;
    searchLabel: string;
    noWords: string;
    removeAria: string;
    deletePlaylist: string;
  };
  landing: {
    /** After the name of the site in the browser tab. */
    siteTitle: string;
    cta: string;
    hero: {
      eyebrow: string;
      title: string;
      lead: string;
    };
    quiz: {
      label: string;
      stepLabel: string;
      rounds: {
        place: string;
        question: string;
        answer: string;
        wrong: [string, string];
        meaning: string;
      }[];
      right: string;
      wrong: string;
      germanyLabel: string;
      next: string;
      finish: string;
      doneTitle: string;
      again: string;
    };
    words: {
      heading: string;
      lead: string;
      germanyLabel: string;
      meanings: {
        apricot: string;
        bag: string;
        calendar: string;
        potato: string;
        roll: string;
        tomato: string;
      };
    };
    day: {
      heading: string;
      items: { title: string; text: string }[];
      open: string;
      openNote: string;
    };
    path: {
      heading: string;
      choose: string;
      examLabel: string;
      levels: { canDo: string; exam: string }[];
    };
    faq: {
      heading: string;
      items: { question: string; answer: string }[];
    };
    signup: {
      heading: string;
      lead: string;
      nameLabel: string;
      emailLabel: string;
      messageToggle: string;
      messageLabel: string;
      privacy: string;
      notConnected: string;
      errorName: string;
      errorEmail: string;
      errorEmailFormat: string;
      errorSend: string;
      successHeading: string;
      successText: string;
      storedHeading: string;
      storedText: string;
      addAnother: string;
    };
  };
  demoTask: {
    legend: string;
    correct: string;
    correctText: string;
    incorrect: string;
    incorrectText: string;
    empty: string;
    correctOption: string;
    incorrectOption: string;
    check: string;
    again: string;
  };
  styleGuide: {
    lead: string;
    surfaceLabel: string;
    surfaceLanding: string;
    surfaceLearning: string;
    appearanceLabel: string;
    landingIntro: string;
    learningIntro: string;
    landingPrinciples: string[];
    learningPrinciples: string[];
    foundations: {
      rolesHeading: string;
      rolesLead: string;
      paletteHeading: string;
      paletteLandingLead: string;
      paletteLearningLead: string;
      typographyHeading: string;
      typographyLead: string;
      spacingHeading: string;
      spacingLead: string;
      microLabel: string;
      macroLabel: string;
      shapeHeading: string;
      shapeLead: string;
    };
    controls: {
      buttonsHeading: string;
      buttonsLead: string;
      togglesHeading: string;
      togglesLead: string;
      badgesHeading: string;
      badgesLead: string;
      badgeLabel: string;
      badgeSuccess: string;
      badgeWarning: string;
      badgeDanger: string;
      badgeNeutral: string;
      fieldsHeading: string;
      fieldsLead: string;
      nameLabel: string;
      namePlaceholder: string;
      nameHint: string;
      emailLabel: string;
      emailError: string;
      commentLabel: string;
      commentPlaceholder: string;
      regionLabel: string;
      cardsHeading: string;
      cardsLead: string;
      cardTitle: string;
      cardText: string;
      cardRoseTitle: string;
      cardRoseText: string;
      sliderHeading: string;
      sliderLead: string;
      sliderLabel: string;
      slideAriaLabel: string;
    };
    landing: {
      stageHeading: string;
      stageLead: string;
      pairsHeading: string;
      pairsLead: string;
      germanyLabel: string;
      longPairNote: string;
      growHeading: string;
      growLead: string;
      growTitle: string;
      offsetHeading: string;
      offsetLead: string;
    };
    learning: {
      taskHeading: string;
      taskLead: string;
      progressLabel: string;
      panelHeading: string;
      panelLead: string;
      wordTitle: string;
      wordArticle: string;
      wordPlural: string;
      wordMeaning: string;
      wordMeaningValue: string;
      noticesHeading: string;
      noticesLead: string;
      noticeInfoTitle: string;
      noticeInfoText: string;
      noticeSuccessTitle: string;
      noticeSuccessText: string;
      noticeWarningTitle: string;
      noticeWarningText: string;
      noticeDangerTitle: string;
      noticeDangerText: string;
      linkText: string;
      choicesHeading: string;
      choicesLead: string;
      choicesArticle: string;
      choicesCheck: string;
      choicesCheckItems: string[];
      drawerHeading: string;
      drawerLead: string;
      drawerOpen: string;
    };
  };
  a11y: {
    skipToContent: string;
    asideNavLabel: string;
  };
}
