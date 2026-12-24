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
    menu: 'Menu',
    navLexicon: 'Lexicon',
    navTrainer: 'Trainer',
    navPlaylists: 'Playlists',
    navUnits: 'Units',
    navProfile: 'Profile',
    navRoadmap: 'Roadmap'
  },
  themeToggle: {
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
    emptyHint: 'Some answers are still missing. Fill them in and check again.',
    correctLabel: 'Correct: ',
    verdictCorrect: 'Correct',
    verdictIncorrect: 'Not quite',
    verdictEmpty: 'No answer yet',
    checklistMissing: 'Tick every point first.',
    sentencesMissing: 'Write a few more sentences first.',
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
    exercisesLabel: 'exercises'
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
    yourLevel: 'Your level:',
    kindLabel: 'Entry type',
    tabWords: 'Words',
    tabPhrases: 'Phrases',
    loading: 'Loading the lexicon…',
    empty: 'Nothing here for this level yet.',
    austrian: 'Austrian',
    close: 'Close',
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
    pluralMissing: 'Type the plural form first.',
    umlautsLabel: 'Insert umlaut',
    check: 'Check',
    incorrect: 'Wrong',
    noWordsForMode: 'No words fit this mode.',
    correct: 'Correct',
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
    addHint: 'New row: “Add a word”, or just press “+”.',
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
      austriaLabel: 'In Austria',
      germanyLabel: 'In Germany',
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
    path: {
      heading: 'Small steps, all the way to the exam',
      lead: 'Each level ends with its exam, and you can see how far you have come.',
      stats: [
        { value: 'A1–C1', label: 'five levels on one roadmap' },
        { value: '3', label: 'drills per noun: meaning, gender, plural' },
        { value: '6', label: 'kinds of exercises' }
      ]
    },
    perks: {
      heading: 'For signing early',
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
  demoTask: {
    legend: 'Choose the right article.',
    correct: 'Correct',
    correctText: 'After “mit” comes the dative: der Bus → dem Bus.',
    incorrect: 'Not quite',
    incorrectText: 'After “mit” comes the dative. Which form does “der Bus” take?',
    empty: 'Choose an answer first.',
    correctOption: 'correct',
    incorrectOption: 'wrong',
    check: 'Check',
    again: 'Try again'
  },
  styleGuide: {
    lead: 'One brand, two surfaces. The landing has to win people over, the learning area has to stay out of their way. Switch between them: the markup is the same, the tokens change.',
    surfaceLabel: 'Surface',
    surfaceLanding: 'Landing',
    surfaceLearning: 'Learning',
    appearanceLabel: 'Appearance',
    landingIntro: 'Landing: warm, large, a little theatrical',
    learningIntro: 'Learning: quiet, predictable, nothing to figure out',
    landingPrinciples: [
      'A calm warm page with a few red stage panels. If everything glows, nothing does.',
      'The brand red is for the one action we want. Dusty rose is only light: a wash or a soft edge.',
      'Size carries the headline, not weight. Plain sentences, no developer look.',
      'Show the product, not a picture of it: the hero holds a real exercise.'
    ],
    learningPrinciples: [
      'One interactive colour. Petrol means you can press it.',
      'Green means right, red means wrong. Neither is used for anything else.',
      'Every state is also said with an icon, a shape or a word.',
      'No gradients, no shadows, no motion beyond a quick state change.'
    ],
    foundations: {
      rolesHeading: 'Colour roles',
      rolesLead: 'Components use roles, never raw colours. Each pair is checked for WCAG AA in every theme by a script.',
      paletteHeading: 'Palette',
      paletteLandingLead: 'Brand red, warm wine neutrals and one dusty rose.',
      paletteLearningLead: 'Slate neutrals and petrol. The brand red stays in the logo.',
      typographyHeading: 'Typography',
      typographyLead: 'Manrope on both surfaces, with umlauts, ß and Cyrillic. The landing scales with the window, learning keeps one short scale.',
      spacingHeading: 'Spacing',
      spacingLead: 'Small steps inside a component, large ones between sections. The two never mix.',
      microLabel: 'Inside components',
      macroLabel: 'Between sections and in panels',
      shapeHeading: 'Shape',
      shapeLead: 'Corners by role: control, panel, stage.'
    },
    controls: {
      buttonsHeading: 'Buttons',
      buttonsLead: 'One primary action per view. At least 44 px high, the small one only next to other content.',
      togglesHeading: 'Toggles',
      togglesLead: 'Filters and modes. The pressed state differs in lightness, not only in hue.',
      badgesHeading: 'Badges',
      badgesLead: 'A label names a thing. Green, yellow and red judge it.',
      badgeLabel: 'Austrian',
      badgeSuccess: 'Correct',
      badgeWarning: 'Almost',
      badgeDanger: 'Wrong',
      badgeNeutral: 'Noun',
      fieldsHeading: 'Input fields',
      fieldsLead: 'The label stays visible, the edge is findable at 3:1, an error comes with words.',
      nameLabel: 'Name',
      namePlaceholder: 'Enter your name',
      nameHint: 'The way you want to be greeted.',
      emailLabel: 'Email',
      emailError: 'Something is missing after the @.',
      commentLabel: 'Comment',
      commentPlaceholder: 'Your text',
      regionLabel: 'Region',
      cardsHeading: 'Cards',
      cardsLead: 'The rose card is background light for a side note, not a call to act.',
      cardTitle: 'Plain card',
      cardText: 'A surface, a thin edge, the same inner spacing everywhere.',
      cardRoseTitle: 'Rose card',
      cardRoseText: 'A soft wash on the landing. In the learning area it is a plain tint.',
      sliderHeading: 'Slider and dots',
      sliderLead: 'Small to look at, large enough to hit.',
      sliderLabel: 'Words per day',
      slideAriaLabel: 'Slide'
    },
    landing: {
      stageHeading: 'Stage',
      stageLead: 'The hero panel. White text stays readable on its brightest red. The exercise on the right is live and brings its own surface.',
      pairsHeading: 'Word pairs',
      pairsLead: 'Austrian word first, its German counterpart below. Both are correct German, so nothing is crossed out.',
      austriaLabel: 'In Austria',
      germanyLabel: 'In Germany',
      longPairNote: 'chimney sweep',
      growHeading: 'Growing stage',
      growLead: 'Widens a little as it scrolls into view. With reduced motion, on a phone or in an older browser it is simply full width.',
      growTitle: 'Small steps, all the way to the exam',
      stats: [
        { value: 'A1–C1', label: 'five levels on one roadmap' },
        { value: '3', label: 'drills per noun: meaning, gender, plural' },
        { value: '6', label: 'kinds of exercises' }
      ],
      offsetHeading: 'Offset grid',
      offsetLead: 'For secondary sections such as early access. On a small screen it is a plain stack.'
    },
    learning: {
      taskHeading: 'Exercise',
      taskLead: 'One question, one action, the answer right where you look. Works with the keyboard alone.',
      progressLabel: 'Exercises done today',
      panelHeading: 'Panel with rows',
      panelLead: 'A tinted section, white rows. The label on the left, the value on the right, always in the same place.',
      wordTitle: 'About this word',
      wordArticle: 'Article',
      wordPlural: 'Plural',
      wordMeaning: 'Meaning',
      wordMeaningValue: 'bag',
      noticesHeading: 'Notices',
      noticesLead: 'Icon, verdict, what to do next.',
      noticeInfoTitle: 'New topic',
      noticeInfoText: 'Today is about the dative after prepositions.',
      noticeSuccessTitle: 'All correct',
      noticeSuccessText: 'You can move on to the next exercise.',
      noticeWarningTitle: 'Almost',
      noticeWarningText: 'Nouns start with a capital letter.',
      noticeDangerTitle: 'Two answers are wrong',
      noticeDangerText: 'Correct the marked ones and check again.',
      linkText: 'Read the rule again',
      choicesHeading: 'Answer options',
      choicesLead: 'One answer or several. Short options stand side by side, the whole row is clickable.',
      choicesArticle: 'Which article has “Sackerl”?',
      choicesCheck: 'Before you speak',
      choicesCheckItems: ['Verb in second position', 'Article in the dative'],
      drawerHeading: 'Side panel',
      drawerLead: 'Details without leaving the page. Esc closes it, focus returns to the button.',
      drawerOpen: 'Open the panel'
    }
  },
  a11y: {
    skipToContent: 'Skip to content',
    headerNavLabel: 'Main navigation',
    asideNavLabel: 'Learning section navigation'
  }
};
