import type { Translations } from './types';

export const en: Translations = {
  header: {
    navHome: 'Home'
  },
  footer: {
    languagesHeading: 'Site languages:',
    tagline: 'A German trainer for the ÖIF and ÖSD exams — built on Austrian usage, not textbook German.',
    madeIn: 'Made in Linz',
    projectName: 'Ö-Servus'
  },
  aside: {
    navLexicon: 'Lexicon',
    navTrainer: 'Trainer',
    navPlaylists: 'Playlists',
    navUnits: 'Units',
    navProfile: 'Profile',
    navRoadmap: 'Roadmap'
  },
  themeToggle: {
    light: 'Light',
    dark: 'Dark',
    contrast: 'Contrast'
  },
  languageSwitcher: {
    ariaLabel: 'Language selection'
  },
  landingPage: {
    title: 'About the product',
    text: 'our product can do this and that'
  },
  unitsPage: {
    title: 'Units',
    text: 'Thematic units by study day.',
    weekPrefix: 'Week',
    dayPrefix: 'Day'
  },
  unitPage: {
    backToUnits: 'Back to units',
    theoryHeading: 'Grammar',
    wordsHeading: 'Words of the day',
    exercisesHeading: 'Exercises',
    progressLabel: 'Completed: ',
    completed: 'Completed',
    allDone: 'All exercises done. Well done!',
    resetDay: 'Reset day progress',
    exercisesLoadError: 'Could not load the exercises. Please try again later.',
    exercisesComingSoon: 'Exercises for this day are coming soon.',
    unsupportedExercise: 'This exercise type is not supported yet.',
    notFound: 'Unit not found.'
  },
  exercises: {
    check: 'Check',
    allCorrect: 'All correct!',
    incorrectHint: 'There are mistakes — fix the marked answers and check again.',
    showSamples: 'Show samples',
    hideSamples: 'Hide samples',
    checklistHeading: 'Check yourself',
    promptsHeading: 'Prompts',
    markDone: 'Mark as done',
    done: 'Done',
    sentencesLabel: 'Sentences: ',
    freeTextPlaceholder: 'One sentence per line',
    answerPlaceholder: 'Your answer'
  },
  profilePage: {
    title: 'Profile',
    text: 'Draft: a section about the user will appear here later.',
    levelHeading: 'Your level',
    levelHint: 'Decides what the lexicon shows: this level and everything below it. The real level will come from placement once accounts exist — for now it is set here.'
  },
  roadmapPage: {
    title: 'Roadmap',
    text: 'The path from A1 to C1 based on ÖIF materials. Click a topic to see details.'
  },
  roadmap: {
    goalLabel: 'Level goal',
    topicsProgress: 'Topics completed: ',
    examHeading: 'Level exam',
    modulesHeading: 'Modules',
    statusDone: 'Completed',
    statusInProgress: 'In progress',
    statusAvailable: 'Available',
    statusPlanned: 'No material yet',
    skillsHeading: 'What you will be able to do',
    daysHeading: 'Days for this topic',
    noDays: 'Days for this topic have not been planned yet.',
    exercisesLabel: 'exercises',
    openDay: 'Open',
    close: 'Close',
    detailHint: 'Pick a topic on the map to see details.'
  },
  trainerPage: {
    title: 'Trainer'
  },
  playlistsPage: {
    title: 'Playlists',
    lead: 'Your own lists — words from the lexicon and any phrase you picked up along the way.',
    empty: 'No playlists yet. Create one and add whatever you want to remember.',
    train: 'Train'
  },
  lexicon: {
    title: 'Lexicon',
    lead: 'Words and ready-made phrases for your level. Pick any entry to see its forms and an example.',
    levelLabel: 'Level',
    allLevels: 'All unlocked',
    lockedHint: 'Opens at a higher level',
    yourLevel: 'Your level:',
    kindLabel: 'Entry type',
    tabWords: 'Words',
    tabPhrases: 'Phrases',
    loading: 'Loading the lexicon…',
    empty: 'Nothing here for this level yet.',
    austrian: 'Austrian',
    close: 'Close',
    imagePlaceholder: 'Image coming later',
    audioPlaceholder: 'Audio coming later',
    standardVariant: 'Standard German:',
    formsHeading: 'Forms',
    article: 'Article',
    plural: 'Plural',
    noPlural: 'no plural',
    genitive: 'Genitive',
    presentHeading: 'Present tense',
    praeteritum: 'Präteritum',
    perfekt: 'Perfekt',
    irregular: 'irregular',
    separable: 'separable',
    degreesHeading: 'Comparison',
    comparative: 'Comparative',
    superlative: 'Superlative',
    examplesHeading: 'In a sentence',
    noExamples: 'No example sentence yet.',
    partsOfSpeech: {
      noun: 'noun',
      verb: 'verb',
      adjective: 'adjective',
      adverb: 'adverb',
      pronoun: 'pronoun',
      preposition: 'preposition',
      conjunction: 'conjunction',
      numeral: 'numeral',
      particle: 'particle',
      interjection: 'interjection',
      expression: 'expression'
    }
  },
  wordsShared: {
    noWordsYet: 'No words yet — run the Notion sync.'
  },
  wordsTrainer: {
    modeTranslation: 'Translation',
    modeGender: 'Gender',
    modePlural: 'Plural',
    modeGroup: 'Trainer mode',
    pluralPrompt: 'Plural form',
    umlautsLabel: 'Insert umlaut',
    check: 'Check',
    incorrect: 'Wrong',
    noWordsForMode: 'No words fit this mode.',
    correct: 'Correct',
    incorrectPrefix: 'Incorrect — ',
    next: 'Next',
    showTranslation: 'Show translation',
    knewIt: 'Knew it',
    didNotKnow: "Didn't know",
    scoreLabel: 'Score: ',
    remainingLabel: ' · Left to review: ',
    allDone: 'All words in this mode have been completed.',
    resetProgress: 'Reset progress'
  },
  decks: {
    groupPlaylists: 'My playlists',
    groupDays: 'By course day',
    groupLevels: 'By level',
    groupFilters: 'Special',
    filterTitles: {
      all: 'All words',
      nouns: 'Nouns',
      austrian: 'Austrian variants',
      hard: 'Hard ones'
    },
    filterSubtitles: {
      all: 'the whole dictionary',
      nouns: 'everything with a gender',
      austrian: 'used instead of standard German',
      hard: 'the ones you got wrong'
    },
    wordsLabel: { one: 'word', other: 'words' },
    knownLabel: 'known',
    nothingForMode: 'Nothing to drill in this mode',
    noPlaylists: 'No playlists yet — create your first.',
    createPlaylist: 'Create playlist',
    createHint: 'your own words and translations',
    edit: 'Edit',
    editAria: 'Edit playlist ',
    changeDeck: 'Change deck'
  },
  playlistEditor: {
    title: 'Playlist',
    nameLabel: 'Name',
    newPlaylistName: 'New playlist',
    wordsHeading: 'Words',
    colArticle: 'Article',
    colTerm: 'Word',
    colPlural: 'Plural',
    colTranslation: 'Translation',
    termPlaceholder: 'neues Wort',
    addRow: 'Add a word',
    addHint: 'New row: the + button, or just press "+".',
    articleHint: 'The article and plural are what let a word appear in those two trainer modes.',
    addExistingHeading: 'Take from the dictionary',
    searchLabel: 'Search by word or translation',
    noWords: 'Empty so far — add the first word.',
    removeAria: 'Remove word ',
    deletePlaylist: 'Delete playlist'
  },
  landing: {
    ctaInterested: "I'm interested",
    ctaSecondary: "See what we're building",
    hero: {
      eyebrow: 'Early access · built in Linz',
      title: 'Learn the German that Austria actually speaks',
      lead: 'Ö-Servus is a study companion for the ÖIF and ÖSD exams: vocabulary drills that know gender and plural, day-by-day units, and a full A1 to C1 roadmap — built around Austrian usage, not textbook German.',
      note: "We're still building. Adding your name tells us to keep going."
    },
    features: {
      eyebrow: 'What it does',
      heading: "What we're building",
      lead: 'Four pieces, already taking shape.',
      items: [
        {
          title: 'A trainer that knows gender and plural',
          text: 'Der, die, das and the plural form get their own drills, because those are the two things that never stick on their own.'
        },
        {
          title: 'Day-by-day units',
          text: 'Grammar, vocabulary and exercises grouped the way a course actually runs, so you always know what today\u2019s work is.'
        },
        {
          title: 'A roadmap from A1 to C1',
          text: 'Every topic on one map, with the ÖIF exam at the end of each level, so progress is something you can see.'
        },
        {
          title: 'Your own word lists',
          text: 'Heard a word on the tram? Write it down in a playlist and drill it alongside everything else.'
        }
      ]
    },
    austria: {
      eyebrow: 'Austrian, not German',
      heading: 'Made for Austria, not for Germany',
      lead: 'A standard German course will not teach you the words you actually hear at the Amt, in the Greißler or on an ÖBB platform. Ö-Servus marks the Austrian variant everywhere it matters.',
      pairs: [
        { austrian: 'Jänner', german: 'Januar', meaning: 'January' },
        { austrian: 'Erdapfel', german: 'Kartoffel', meaning: 'potato' },
        { austrian: 'Sackerl', german: 'Tüte', meaning: 'bag' },
        { austrian: 'Paradeiser', german: 'Tomate', meaning: 'tomato' }
      ],
      note: 'The exam track follows the ÖIF modules, Werte- und Orientierungswissen included.'
    },
    status: {
      eyebrow: 'Where we stand',
      heading: "We're early. That's exactly why we're asking.",
      lead: 'Ö-Servus is in active development. There is no launch date yet, and nothing to pay.',
      body: 'What we do have is a decision to make about what to build first — and the list of people who want this is how we make it. Every name on it tells the team this is worth finishing. Leave a note with yours and it goes straight into the planning.',
      builtHeading: 'Already working',
      built: [
        'Vocabulary trainer with gender and plural modes',
        'Daily units with exercises',
        'A1 to C1 roadmap',
        'Personal word playlists'
      ],
      nextHeading: 'Coming next',
      next: [
        'Listening and speaking practice',
        'Full exam simulations',
        'Progress that follows you across devices'
      ]
    },
    perks: {
      eyebrow: 'Early access',
      heading: 'For signing early',
      lead: 'Three things that only exist for the people who were here before launch.',
      items: [
        {
          title: 'One of the first',
          text: 'A permanent badge on your profile. It never expires, and it cannot be bought later.'
        },
        {
          title: 'A launch discount',
          text: 'A unique code, reserved for the people who signed before we opened.'
        },
        {
          title: 'A say in what gets built',
          text: 'Your suggestions reach the team directly and shape what we work on first.'
        }
      ]
    },
    signup: {
      eyebrow: 'Two fields, one minute',
      heading: 'Add your name',
      lead: 'A name and an email is all we need. The note is optional, and it is the part we read most carefully.',
      nameLabel: 'Name',
      namePlaceholder: 'Anna Berger',
      emailLabel: 'Email',
      emailPlaceholder: 'anna@example.com',
      messageLabel: 'Anything you want us to build?',
      messageOptional: 'optional',
      messagePlaceholder: 'The one thing that would make this useful for me is…',
      submit: 'Count me in',
      privacy: 'One email when Ö-Servus opens. Nothing else, and nothing shared with anyone.',
      errorName: 'Please add your name.',
      errorEmail: 'Please add your email.',
      errorEmailFormat: "That email address doesn't look right.",
      successBadge: 'One of the first',
      successHeading: "You're on the list.",
      successText: 'Welcome to the first. We will write once — when Ö-Servus opens — with your discount code.',
      addAnother: 'Add someone else'
    }
  },
  styleGuide: {
    lead: 'O-Servus component reference: color, typography, and basic UI elements.',
    colorHeading: 'Color',
    typographyHeading: 'Typography',
    typeBodyLargeDesc: 'medium-size text for leads',
    typeBodyDesc: 'main interface text',
    typeCaptionDesc: 'captions and auxiliary text',
    buttonsHeading: 'Buttons',
    cardsHeading: 'Cards',
    flatCardDesc: 'A plain card on a white surface with a thin border and a soft shadow.',
    glassCardDesc: 'A translucent card with blur over a gradient background.',
    badgesHeading: 'Badges',
    fieldsHeading: 'Input fields',
    nameLabel: 'Name',
    namePlaceholder: 'Enter your name',
    commentLabel: 'Comment',
    commentPlaceholder: 'Your text',
    regionLabel: 'Region',
    sliderHeading: 'Slider',
    slideAriaLabel: 'Slide'
  },
  a11y: {
    skipToContent: 'Skip to content',
    headerNavLabel: 'Main navigation',
    asideNavLabel: 'Learning section navigation'
  }
};
