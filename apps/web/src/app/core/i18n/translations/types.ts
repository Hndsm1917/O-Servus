/** Plural categories a dictionary can supply; 'other' is the required fallback. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/**
 * Explicit `string` (not literal) leaf types so ru/en/de each get an
 * excess/missing-property check against the exact same key set — a typo or
 * a locale falling behind fails the build instead of silently rendering
 * blank text.
 */
export interface Translations {
  header: {
    navHome: string;
  };
  footer: {
    languagesHeading: string;
    tagline: string;
    madeIn: string;
    projectName: string;
  };
  aside: {
    menu: string;
    navLexicon: string;
    navTrainer: string;
    navPlaylists: string;
    navUnits: string;
    navProfile: string;
    navRoadmap: string;
  };
  themeToggle: {
    dark: string;
    contrast: string;
  };
  languageSwitcher: {
    ariaLabel: string;
  };
  landingPage: {
    title: string;
    text: string;
  };
  unitsPage: {
    title: string;
    text: string;
    weekPrefix: string;
    dayPrefix: string;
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
  };
  roadmapPage: {
    title: string;
    text: string;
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
  };
  playlistsPage: {
    title: string;
    lead: string;
    empty: string;
    train: string;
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
    resetProgress: string;
  };
  decks: {
    groupPlaylists: string;
    groupDays: string;
    groupLevels: string;
    groupFilters: string;
    filterTitles: { all: string; nouns: string; austrian: string; hard: string };
    filterSubtitles: { all: string; nouns: string; austrian: string; hard: string };
    wordsLabel: PluralForms;
    knownLabel: string;
    nothingForMode: string;
    noPlaylists: string;
    createPlaylist: string;
    createHint: string;
    edit: string;
    editAria: string;
    changeDeck: string;
  };
  playlistEditor: {
    title: string;
    nameLabel: string;
    newPlaylistName: string;
    wordsHeading: string;
    colArticle: string;
    colTerm: string;
    colPlural: string;
    colTranslation: string;
    termPlaceholder: string;
    addRow: string;
    addHint: string;
    articleHint: string;
    addExistingHeading: string;
    searchLabel: string;
    noWords: string;
    removeAria: string;
    deletePlaylist: string;
  };
  landing: {
    ctaInterested: string;
    ctaSecondary: string;
    hero: {
      eyebrow: string;
      title: string;
      lead: string;
      note: string;
    };
    features: {
      eyebrow: string;
      heading: string;
      lead: string;
      items: { title: string; text: string }[];
    };
    austria: {
      eyebrow: string;
      heading: string;
      lead: string;
      austriaLabel: string;
      germanyLabel: string;
      pairs: { austrian: string; german: string; meaning: string }[];
      note: string;
    };
    status: {
      eyebrow: string;
      heading: string;
      lead: string;
      body: string;
      builtHeading: string;
      built: string[];
      nextHeading: string;
      next: string[];
    };
    path: {
      heading: string;
      lead: string;
      stats: { value: string; label: string }[];
    };
    perks: {
      heading: string;
      items: { title: string; text: string }[];
    };
    signup: {
      eyebrow: string;
      heading: string;
      lead: string;
      nameLabel: string;
      namePlaceholder: string;
      emailLabel: string;
      emailPlaceholder: string;
      messageLabel: string;
      messageOptional: string;
      messagePlaceholder: string;
      submit: string;
      privacy: string;
      errorName: string;
      errorEmail: string;
      errorEmailFormat: string;
      successBadge: string;
      successHeading: string;
      successText: string;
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
      austriaLabel: string;
      germanyLabel: string;
      longPairNote: string;
      growHeading: string;
      growLead: string;
      growTitle: string;
      stats: { value: string; label: string }[];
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
    headerNavLabel: string;
    asideNavLabel: string;
  };
}
