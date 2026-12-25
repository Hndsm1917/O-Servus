import type { Translations } from './types';

export const en: Translations = {
  footer: {
    tagline: 'German for life in Austria.',
    madeIn: 'Made in Upper Austria',
    projectName: 'Ö-Servus'
  },
  legal: {
    navLabel: 'Legal',
    imprint: 'Impressum',
    privacy: 'Privacy',
    germanOnly: 'This page is in German only.'
  },
  aside: {
    today: 'Today',
    words: 'Words',
    course: 'Course',
    profile: 'Profile'
  },
  today: {
    title: 'Today',
    loading: 'Loading…',
    known: {
      translation: 'Words you know:',
      gender: 'Words whose gender you know:',
      plural: 'Words whose plural you know:'
    },
    due: 'To repeat today:',
    start: 'Start',
    continue: 'Continue',
    others: 'Choose something else',
    doneToday: 'Done for today.'
  },
  themeToggle: {
    dark: 'Dark',
    contrast: 'Contrast'
  },
  languageSwitcher: {
    ariaLabel: 'Language selection'
  },
  unitsPage: {
    title: 'Units',
    text: 'Thematic units by study day.',
    weekPrefix: 'Week',
    dayPrefix: 'Day',
    loadError: 'The days of the course could not be loaded. Please try again later.'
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
    notFound: 'Day not found'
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
    text: 'Your level and how the site looks. Everything here stays in this browser.',
    levelHeading: 'Your level',
    levelHint: 'Decides what the lexicon shows: this level and everything below it. The real level will come from placement once accounts exist — for now it is set here.',
    languageHeading: 'Language of the menus',
    displayHeading: 'Display'
  },
  roadmapPage: {
    title: 'Roadmap',
    text: 'The path from A1 to C1 based on ÖIF materials. Click a topic to see details.',
    loadError: 'The roadmap could not be loaded. Please try again later.'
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
    title: 'Trainer',
    leave: 'Back to Today',
    gone: 'These words are not here any more.',
    loadError: 'These words could not be loaded. Please try again later.',
    noMistakes: 'No mistakes left in this mode.',
    nothingDue: 'Nothing to repeat in this mode today.',
    toWords: 'Go to the words'
  },
  playlistsPage: {
    title: 'Playlists',
    lead: 'Your own lists — words from the lexicon and any phrase you picked up along the way.',
    empty: 'No playlists yet. Create one and add whatever you want to remember.',
    train: 'Train',
    load: 'Load from a file',
    loaded: 'List added:',
    save: 'Save as file',
    saved: 'File created:',
    missing: 'Words of the lexicon that are not available now and not in the file:',
    skipped: 'Rows in the file that cannot be loaded again, because a text is missing, too long or there twice:',
    notLoadable: 'Everything is in the file, but it cannot be loaded here again.'
  },
  // Loading a list has to know these names, see `word-list-file.ts`.
  wordListFile: {
    columns: {
      term: 'Word',
      article: 'Article',
      plural: 'Plural',
      translation: 'Translation',
      example: 'Example',
      exampleTranslation: 'Example translation',
      isAustrian: 'Austrian'
    },
    yes: 'yes'
  },
  wordListImport: {
    title: 'Word list from a file',
    lead: 'Save your table as CSV: Excel, Google Sheets and LibreOffice can do that. The first row names the columns.',
    required: 'Needed:',
    requiredColumns: 'Word, Translation',
    optional: 'If you have them:',
    optionalColumns: 'Article, Plural, Example, Example translation, Austrian (yes)',
    excelHint: 'In Excel choose “CSV UTF-8” when you save. Other kinds of CSV can lose letters.',
    privacy: 'The file is read in your browser and is not sent anywhere.',
    choose: 'Choose a file',
    sample: 'Download a sample',
    row: 'Row',
    problems: 'rows to check:',
    problemsHeading: 'Rows to check',
    encoding: 'This file is not UTF-8. If letters look wrong below, save it again as “CSV UTF-8”.',
    noNames: 'No names of columns were found, so the first row is taken as a word too.',
    unused: 'Columns that are not used:',
    preview: 'What will be added',
    more: 'More words:',
    add: 'Add the list',
    noRoom: 'Your browser has no room for this list. Delete an old list or load a smaller file.',
    fileProblems: {
      'too-big': 'The file is larger than 2 MB.',
      workbook: 'This is a whole workbook. Save the table as “CSV UTF-8” and choose that file.',
      unreadable: 'This file is not a table in text form.',
      empty: 'The file is empty.',
      columns: 'The columns “Word” and “Translation” were not found. Their names belong in the first row.',
      json: 'This looks like JSON but has a mistake in it.',
      'too-many': 'The file has more than 2000 words. Split it into several lists.'
    },
    rowProblems: {
      term: 'skipped, the word is missing',
      translation: 'skipped, the translation is missing',
      'too-long': 'skipped, one of the texts is too long',
      extra: 'skipped, it has more cells than there are columns. Put a text with a comma or semicolon in quotation marks',
      names: 'skipped, it repeats the names of the columns',
      duplicate: 'skipped, the same word is there already',
      article: 'added without the article, it is not der, die or das',
      austrian: 'added without the mark “Austrian”, the cell says neither yes nor no',
      example: 'the example itself is missing, so the trainer does not show its translation',
      lines: 'one cell covers several lines. Check that no word is missing',
      articles: 'the article before the word is not the one in its column. The column counts',
      nested: 'one of the values is not a text and was left out'
    }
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
    loadError: 'The lexicon could not be loaded. Please try again later. Your own word lists still work.',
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
  notFoundPage: {
    title: 'Page not found',
    text: 'There is no page at this address. It may be an old link or a typing mistake.',
    toLearning: 'Go to learning',
    toHome: 'Go to the start page'
  },
  saveStatus: {
    title: 'Not everything is saved.',
    text: 'The browser is full or stores nothing here. After a reload the latest changes are gone. Delete an old list to make room. Lists can also be saved as files.'
  },
  courseEmpty: {
    title: 'We are rebuilding the course.',
    text: 'New words and lessons, explained in English, are on the way. Until then you can practise with your own words.',
    link: 'Make a word list'
  },
  wordsShared: {
    noWordsYet: 'No words yet.'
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
    allDone: 'All done here for today.',
    comesBack: { before: 'The next words come back', after: '.' },
    resetProgress: 'Reset the progress of these words'
  },
  decks: {
    groupPlaylists: 'My playlists',
    groupDays: 'By course day',
    groupLevels: 'By level',
    groupFilters: 'Special',
    filterTitles: {
      due: 'Repeat',
      all: 'All words',
      nouns: 'Nouns',
      austrian: 'Austrian variants',
      hard: 'Hard ones'
    },
    filterSubtitles: {
      due: 'learned words and mistakes',
      all: 'the whole dictionary',
      nouns: 'everything with a gender',
      austrian: 'used instead of standard German',
      hard: 'the ones you got wrong'
    },
    wordsLabel: { one: 'word', other: 'words' },
    knownLabel: 'known',
    dueLabel: 'to repeat',
    createPlaylist: 'Create playlist',
    edit: 'Edit',
    editAria: 'Edit playlist '
  },
  playlistEditor: {
    title: 'Playlist',
    nameLabel: 'Name',
    newPlaylistName: 'New playlist',
    gone: 'This playlist was deleted in another tab.',
    wordsHeading: 'Words',
    colArticle: 'Article',
    colTerm: 'Word',
    colPlural: 'Plural',
    colTranslation: 'Translation',
    termPlaceholder: 'neues Wort',
    addRow: 'Add a word',
    addHint: 'New row: “Add a word”, or just press “+”.',
    articleHint: 'The article and plural are what let a word appear in those two trainer modes.',
    details: 'Example and Austrian mark',
    detailsHint: 'The arrow in a row opens the example and the mark “Austrian”. In the mode “Translation” the trainer shows both with the answer.',
    exampleMissing: 'Without an example the trainer does not show this translation.',
    example: 'Example',
    exampleTranslation: 'Translation of the example',
    austrian: 'This word is Austrian',
    addExistingHeading: 'Take from the dictionary',
    searchLabel: 'Search by word or translation',
    noWords: 'Empty so far — add the first word.',
    removeAria: 'Remove word ',
    deletePlaylist: 'Delete playlist'
  },
  landing: {
    siteTitle: 'the German you hear in Austria',
    cta: 'Join the list',
    hero: {
      eyebrow: 'Early access · built in Upper Austria',
      title: 'The German you actually hear in Austria',
      lead: 'Everyday words and a trainer for your own word lists.'
    },
    quiz: {
      label: 'Three phrases from an ordinary day',
      stepLabel: 'Phrase',
      rounds: [
        {
          place: 'At the checkout',
          question: 'What are you being asked?',
          answer: 'Do you need a bag?',
          wrong: ['Do you collect points?', 'Would you like the receipt?'],
          meaning: 'a bag'
        },
        {
          place: 'At work',
          question: 'What does your colleague suggest?',
          answer: 'Time for a snack',
          wrong: ['Time to go home', 'Time for a meeting'],
          meaning: 'a snack between meals'
        },
        {
          place: 'At the tram stop',
          question: 'What did your neighbour just say?',
          answer: 'Bye, see you tomorrow!',
          wrong: ['Dad is coming tomorrow!', 'Good morning, baby!'],
          meaning: 'bye'
        }
      ],
      right: 'Exactly!',
      wrong: 'Not this time.',
      germanyLabel: 'In Germany',
      next: 'Next phrase',
      finish: 'Finish',
      doneTitle: 'You just learned three Austrian words.',
      again: 'Play again'
    },
    words: {
      heading: 'Same thing, different word',
      lead: 'Both words are correct. The big one is Austrian.',
      germanyLabel: 'In Germany',
      meanings: {
        apricot: 'apricot',
        bag: 'bag',
        calendar: 'January',
        potato: 'potato',
        roll: 'bread roll',
        tomato: 'tomato'
      }
    },
    day: {
      heading: 'A little every day',
      items: [
        {
          title: 'Every noun with its article',
          text: 'From the first day, so you never learn a word twice.'
        },
        { title: 'Answers checked right away', text: 'You know at once if it was right.' },
        { title: 'Your own word list', text: 'Heard it on the tram? Save it.' }
      ],
      open: 'Open the trainer',
      openNote: 'No account needed. Try our first words or bring your own.'
    },
    path: {
      heading: 'From the first “Servus” to the exam',
      choose: 'Choose a level',
      examLabel: 'Exam',
      levels: [
        { canDo: 'Introduce yourself and ask simple questions.', exam: 'ÖIF or ÖSD, A1' },
        { canDo: 'Manage the doctor, the office, work and shopping.', exam: 'ÖIF integration exam A2' },
        { canDo: 'Talk about familiar topics and make your case.', exam: 'ÖIF integration exam B1' },
        { canDo: 'Discuss abstract topics and write clear texts.', exam: 'ÖSD certificate B2' },
        { canDo: 'Use German precisely, at work and at university.', exam: 'ÖSD certificate C1' }
      ]
    },
    faq: {
      heading: 'Good to know',
      items: [
        {
          question: 'What already works?',
          answer:
            'The word trainer with your own word lists. We are rebuilding the course: words, daily lessons and the map from A1 to C1 come back step by step.'
        },
        {
          question: 'What does it cost?',
          answer: 'Nothing right now, and we do not ask for card details. Later prices are not decided yet.'
        },
        {
          question: 'Which language are the explanations in?',
          answer: 'The menus are in English and German. The new course will be explained in English, other languages come later.'
        },
        { question: 'When does it open?', answer: 'There is no date yet. You can try the trainer today.' }
      ]
    },
    signup: {
      heading: 'Be one of the first',
      lead: 'We are still building. Every name tells us to keep going.',
      nameLabel: 'Name',
      emailLabel: 'Email',
      messageToggle: 'Add a wish (optional)',
      messageLabel: 'What would help you most?',
      privacy: 'One email when we open. Nothing else, shared with no one.',
      notConnected: 'Preview: this form is not connected yet. What you enter stays in your browser.',
      errorName: 'Please add your name.',
      errorEmail: 'Please add your email.',
      errorEmailFormat: "That email address doesn't look right.",
      errorSend: 'That did not go through. Please try again.',
      successHeading: 'You are on the list.',
      successText: 'We will write to you once, when Ö-Servus opens.',
      storedHeading: 'Thank you for trying the form.',
      storedText: 'It is not connected yet, so your entry is saved only in this browser. We have not received it.',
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
      'Show the product, not a picture of it: the first screen is a small game.'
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
      stageLead: 'The hero panel. White text stays readable on its brightest red. The game on the right is live and brings its own surface.',
      pairsHeading: 'Word pairs',
      pairsLead: 'The drawing says what it is, the Austrian word comes first. Both words are correct German, so nothing is crossed out.',
      germanyLabel: 'In Germany',
      longPairNote: 'mashed potatoes',
      growHeading: 'Growing stage',
      growLead: 'Widens a little as it scrolls into view. With reduced motion, on a phone or in an older browser it is simply full width.',
      growTitle: 'Small steps, all the way to the exam',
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
    asideNavLabel: 'Learning section navigation'
  }
};
