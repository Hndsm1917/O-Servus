import type { Translations } from './types';

export const de: Translations = {
  footer: {
    tagline: 'Deutsch für das Leben in Österreich.',
    madeIn: 'Gemacht in Oberösterreich',
    projectName: 'Ö-Servus'
  },
  legal: {
    navLabel: 'Rechtliches',
    imprint: 'Impressum',
    privacy: 'Datenschutz',
    germanOnly: 'Diese Seite gibt es nur auf Deutsch.'
  },
  aside: {
    today: 'Heute',
    words: 'Wörter',
    course: 'Kurs',
    profile: 'Profil'
  },
  today: {
    title: 'Heute',
    loading: 'Wird geladen…',
    known: {
      translation: 'Wörter, die Sie können:',
      gender: 'Wörter, deren Genus Sie können:',
      plural: 'Wörter, deren Plural Sie können:'
    },
    due: 'Heute zu wiederholen:',
    start: 'Starten',
    continue: 'Weiterlernen',
    others: 'Etwas anderes wählen',
    doneToday: 'Für heute fertig.'
  },
  themeToggle: {
    dark: 'Dunkel',
    contrast: 'Kontrast'
  },
  languageSwitcher: {
    ariaLabel: 'Sprachauswahl'
  },
  unitsPage: {
    title: 'Einheiten',
    text: 'Thematische Einheiten nach Lerntagen.',
    weekPrefix: 'Woche',
    dayPrefix: 'Tag',
    loadError: 'Die Tage des Kurses konnten nicht geladen werden. Bitte versuchen Sie es später noch einmal.'
  },
  unitPage: {
    backToUnits: 'Zur Einheitenliste',
    theoryHeading: 'Grammatik',
    wordsHeading: 'Wörter des Tages',
    exercisesHeading: 'Übungen',
    progressLabel: 'Abgeschlossen: ',
    completed: 'Abgeschlossen',
    allDone: 'Alle Übungen geschafft. Gut gemacht!',
    resetDay: 'Tagesfortschritt zurücksetzen',
    exercisesLoadError: 'Die Übungen konnten nicht geladen werden. Bitte versuchen Sie es später noch einmal.',
    exercisesComingSoon: 'Die Übungen für diesen Tag folgen in Kürze.',
    unsupportedExercise: 'Dieser Übungstyp wird noch nicht unterstützt.',
    notFound: 'Tag nicht gefunden'
  },
  exercises: {
    check: 'Prüfen',
    allCorrect: 'Alles richtig!',
    incorrectHint: 'Es gibt Fehler — korrigieren Sie die markierten Antworten und prüfen Sie erneut.',
    emptyHint: 'Einige Antworten fehlen noch. Ergänzen Sie sie und prüfen Sie noch einmal.',
    correctLabel: 'Richtig: ',
    verdictCorrect: 'Richtig',
    verdictIncorrect: 'Noch nicht ganz',
    verdictEmpty: 'Noch keine Antwort',
    checklistMissing: 'Haken Sie zuerst alle Punkte ab.',
    sentencesMissing: 'Schreiben Sie zuerst noch ein paar Sätze.',
    showSamples: 'Beispiele anzeigen',
    hideSamples: 'Beispiele ausblenden',
    checklistHeading: 'Selbstkontrolle',
    promptsHeading: 'Vorlagen',
    markDone: 'Als erledigt markieren',
    done: 'Erledigt',
    sentencesLabel: 'Sätze: ',
    freeTextPlaceholder: 'Ein Satz pro Zeile',
    answerPlaceholder: 'Ihre Antwort'
  },
  profilePage: {
    title: 'Profil',
    text: 'Ihr Niveau und das Aussehen der Website. Alles hier bleibt in diesem Browser.',
    levelHeading: 'Ihr Niveau',
    levelHint: 'Bestimmt, was das Lexikon zeigt: dieses Niveau und alles darunter. Später kommt es aus der Einstufung — vorerst wird es hier gesetzt.',
    languageHeading: 'Sprache der Menüs',
    displayHeading: 'Darstellung'
  },
  roadmapPage: {
    title: 'Roadmap',
    text: 'Der Weg von A1 bis C1 nach ÖIF-Materialien. Klicken Sie ein Thema an, um Details zu sehen.',
    loadError: 'Die Roadmap konnte nicht geladen werden. Bitte versuchen Sie es später noch einmal.'
  },
  roadmap: {
    goalLabel: 'Ziel der Stufe',
    topicsProgress: 'Abgeschlossene Themen: ',
    examHeading: 'Prüfung der Stufe',
    modulesHeading: 'Module',
    statusDone: 'Abgeschlossen',
    statusInProgress: 'In Arbeit',
    statusAvailable: 'Verfügbar',
    statusPlanned: 'Noch kein Material',
    skillsHeading: 'Das können Sie danach',
    daysHeading: 'Tage zum Thema',
    noDays: 'Für dieses Thema sind noch keine Tage geplant.',
    exercisesLabel: 'Übungen'
  },
  trainerPage: {
    title: 'Trainer',
    leave: 'Zurück zu „Heute“',
    gone: 'Diese Wörter gibt es hier nicht mehr.',
    loadError: 'Diese Wörter konnten nicht geladen werden. Bitte versuchen Sie es später noch einmal.',
    noMistakes: 'In diesem Modus sind keine Fehler mehr übrig.',
    nothingDue: 'In diesem Modus gibt es heute nichts zu wiederholen.',
    toWords: 'Zu den Wörtern'
  },
  playlistsPage: {
    title: 'Wortlisten',
    lead: 'Eigene Listen — Wörter aus dem Lexikon und jede Wendung, die Ihnen begegnet ist.',
    empty: 'Noch keine Listen. Legen Sie eine an und sammeln Sie, was Sie behalten wollen.',
    train: 'Üben',
    load: 'Aus Datei laden',
    loaded: 'Liste hinzugefügt:',
    save: 'Als Datei speichern',
    saved: 'Datei erstellt:',
    missing: 'Wörter aus dem Lexikon, die gerade nicht verfügbar sind und in der Datei fehlen:',
    skipped: 'Zeilen der Datei, die sich nicht wieder laden lassen, weil ein Text fehlt, zu lang ist oder doppelt vorkommt:',
    notLoadable: 'In der Datei steht alles, aber sie lässt sich hier nicht wieder laden.'
  },
  // Loading a list has to know these names, see `word-list-file.ts`.
  wordListFile: {
    columns: {
      term: 'Wort',
      article: 'Artikel',
      plural: 'Plural',
      translation: 'Übersetzung',
      example: 'Beispiel',
      exampleTranslation: 'Übersetzung des Beispiels',
      isAustrian: 'Österreichisch'
    },
    yes: 'ja'
  },
  wordListImport: {
    title: 'Wortliste aus einer Datei',
    lead: 'Speichern Sie Ihre Tabelle als CSV, das geht in Excel, Google Sheets und LibreOffice. Die erste Zeile enthält die Namen der Spalten.',
    required: 'Nötig:',
    requiredColumns: 'Wort, Übersetzung',
    optional: 'Falls vorhanden:',
    optionalColumns: 'Artikel, Plural, Beispiel, Übersetzung des Beispiels, Österreichisch (ja)',
    excelHint: 'Wählen Sie in Excel beim Speichern „CSV UTF-8“. Bei anderen CSV-Arten können Buchstaben verloren gehen.',
    privacy: 'Die Datei wird in Ihrem Browser gelesen und nirgendwohin gesendet.',
    choose: 'Datei auswählen',
    sample: 'Beispieldatei herunterladen',
    row: 'Zeile',
    problems: 'Zeilen zum Prüfen:',
    problemsHeading: 'Zeilen zum Prüfen',
    encoding: 'Diese Datei ist nicht in UTF-8 gespeichert. Wenn Buchstaben unten falsch aussehen, speichern Sie die Datei noch einmal als „CSV UTF-8“.',
    noNames: 'Es wurden keine Spaltennamen gefunden, daher wird auch die erste Zeile als Wort übernommen.',
    unused: 'Nicht verwendete Spalten:',
    preview: 'Das wird hinzugefügt',
    more: 'Weitere Wörter:',
    add: 'Liste hinzufügen',
    noRoom: 'Ihr Browser hat keinen Platz für diese Liste. Löschen Sie eine alte Liste oder laden Sie eine kleinere Datei.',
    fileProblems: {
      'too-big': 'Die Datei ist größer als 2 MB.',
      workbook: 'Das ist eine ganze Arbeitsmappe. Speichern Sie die Tabelle als „CSV UTF-8“ und wählen Sie diese Datei.',
      unreadable: 'Diese Datei ist keine Tabelle in Textform.',
      empty: 'Die Datei ist leer.',
      columns: 'Die Spalten „Wort“ und „Übersetzung“ wurden nicht gefunden. Ihre Namen gehören in die erste Zeile.',
      json: 'Das sieht nach JSON aus, enthält aber einen Fehler.',
      'too-many': 'Die Datei hat mehr als 2000 Wörter. Teilen Sie sie auf mehrere Listen auf.'
    },
    rowProblems: {
      term: 'übersprungen, das Wort fehlt',
      translation: 'übersprungen, die Übersetzung fehlt',
      'too-long': 'übersprungen, einer der Texte ist zu lang',
      extra: 'übersprungen, sie hat mehr Zellen, als es Spalten gibt. Setzen Sie Texte mit Komma oder Strichpunkt in Anführungszeichen',
      names: 'übersprungen, sie wiederholt die Namen der Spalten',
      duplicate: 'übersprungen, dasselbe Wort steht schon da',
      article: 'ohne Artikel hinzugefügt, er ist nicht der, die oder das',
      austrian: 'ohne den Hinweis „Österreichisch“ hinzugefügt, in der Zelle steht weder ja noch nein',
      example: 'das Beispiel selbst fehlt, daher zeigt der Trainer die Übersetzung nicht',
      lines: 'eine Zelle geht über mehrere Zeilen. Prüfen Sie, ob ein Wort fehlt',
      articles: 'der Artikel vor dem Wort ist ein anderer als der in der Spalte. Es gilt die Spalte',
      nested: 'einer der Werte ist kein Text und wurde weggelassen'
    }
  },
  lexicon: {
    title: 'Lexikon',
    lead: 'Wörter und fertige Wendungen für Ihr Niveau. Tippen Sie einen Eintrag an für Formen und ein Beispiel.',
    levelLabel: 'Niveau',
    allLevels: 'Alle freigeschalteten',
    yourLevel: 'Ihr Niveau:',
    kindLabel: 'Art des Eintrags',
    tabWords: 'Wörter',
    tabPhrases: 'Wendungen',
    loading: 'Lexikon wird geladen…',
    loadError: 'Das Lexikon konnte nicht geladen werden. Bitte versuchen Sie es später noch einmal. Ihre eigenen Wortlisten funktionieren weiter.',
    empty: 'Für dieses Niveau ist hier noch nichts.',
    austrian: 'Österreichisch',
    close: 'Schließen',
    standardVariant: 'Standarddeutsch:',
    formsHeading: 'Formen',
    article: 'Artikel',
    plural: 'Plural',
    noPlural: 'kein Plural',
    genitive: 'Genitiv',
    presentHeading: 'Präsens',
    praeteritum: 'Präteritum',
    perfekt: 'Perfekt',
    irregular: 'unregelmäßig',
    separable: 'trennbar',
    degreesHeading: 'Steigerung',
    comparative: 'Komparativ',
    superlative: 'Superlativ',
    examplesHeading: 'Im Satz',
    noExamples: 'Noch kein Beispielsatz.',
    partsOfSpeech: {
      noun: 'Nomen',
      verb: 'Verb',
      adjective: 'Adjektiv',
      adverb: 'Adverb',
      pronoun: 'Pronomen',
      preposition: 'Präposition',
      conjunction: 'Konjunktion',
      numeral: 'Numerale',
      particle: 'Partikel',
      interjection: 'Interjektion',
      expression: 'Wendung'
    }
  },
  notFoundPage: {
    title: 'Seite nicht gefunden',
    text: 'Unter dieser Adresse gibt es keine Seite. Vielleicht ist der Link alt, oder die Adresse enthält einen Tippfehler.',
    toLearning: 'Zum Lernbereich',
    toHome: 'Zur Startseite'
  },
  saveStatus: {
    title: 'Nicht alles ist gespeichert.',
    text: 'Der Browser ist voll oder speichert hier nichts. Nach dem Neuladen fehlen die letzten Änderungen. Löschen Sie eine alte Liste, um Platz zu schaffen. Listen können Sie auch als Datei speichern.'
  },
  courseEmpty: {
    title: 'Wir bauen den Kurs neu auf.',
    text: 'Neue Wörter und Lektionen mit Erklärungen auf Englisch sind in Arbeit. Bis dahin können Sie mit eigenen Wörtern üben.',
    link: 'Wortliste anlegen'
  },
  wordsShared: {
    noWordsYet: 'Noch keine Wörter.'
  },
  wordsTrainer: {
    modeTranslation: 'Übersetzung',
    modeGender: 'Genus',
    modePlural: 'Plural',
    modeGroup: 'Trainer-Modus',
    pluralPrompt: 'Pluralform',
    pluralMissing: 'Geben Sie zuerst die Pluralform ein.',
    umlautsLabel: 'Umlaut einfügen',
    check: 'Prüfen',
    incorrect: 'Falsch',
    noWordsForMode: 'Für diesen Modus gibt es keine passenden Wörter.',
    correct: 'Richtig',
    next: 'Weiter',
    showTranslation: 'Übersetzung anzeigen',
    knewIt: 'Wusste es',
    didNotKnow: 'Wusste es nicht',
    scoreLabel: 'Punktzahl: ',
    remainingLabel: ' · Noch zu wiederholen: ',
    allDone: 'Hier ist für heute alles erledigt.',
    comesBack: { before: 'Die nächsten Wörter kommen', after: ' wieder.' },
    resetProgress: 'Fortschritt dieser Wörter zurücksetzen'
  },
  decks: {
    groupPlaylists: 'Meine Listen',
    groupDays: 'Nach Kurstag',
    groupLevels: 'Nach Niveau',
    groupFilters: 'Besondere',
    filterTitles: {
      due: 'Wiederholen',
      all: 'Alle Wörter',
      nouns: 'Nomen',
      austrian: 'Austriazismen',
      hard: 'Schwierige'
    },
    filterSubtitles: {
      due: 'gelernte Wörter und Fehler',
      all: 'der ganze Wortschatz',
      nouns: 'alles mit Genus',
      austrian: 'statt Standarddeutsch',
      hard: 'wo Sie Fehler gemacht haben'
    },
    wordsLabel: { one: 'Wort', other: 'Wörter' },
    knownLabel: 'gekonnt',
    dueLabel: 'zu wiederholen',
    createPlaylist: 'Liste anlegen',
    edit: 'Bearbeiten',
    editAria: 'Liste bearbeiten '
  },
  playlistEditor: {
    title: 'Wortliste',
    nameLabel: 'Name',
    newPlaylistName: 'Neue Liste',
    gone: 'Diese Liste wurde in einem anderen Tab gelöscht.',
    wordsHeading: 'Wörter',
    colArticle: 'Artikel',
    colTerm: 'Wort',
    colPlural: 'Plural',
    colTranslation: 'Übersetzung',
    termPlaceholder: 'neues Wort',
    addRow: 'Wort hinzufügen',
    addHint: 'Neue Zeile: „Wort hinzufügen“ oder einfach die Taste „+“.',
    articleHint: 'Artikel und Plural sind nötig, damit das Wort in diesen beiden Modi vorkommt.',
    details: 'Beispiel und Hinweis „Österreichisch“',
    detailsHint: 'Der Pfeil in einer Zeile öffnet das Beispiel und den Hinweis „Österreichisch“. Im Modus „Übersetzung“ zeigt der Trainer beides mit der Lösung.',
    exampleMissing: 'Ohne Beispiel zeigt der Trainer diese Übersetzung nicht.',
    example: 'Beispiel',
    exampleTranslation: 'Übersetzung des Beispiels',
    austrian: 'Das Wort ist österreichisch',
    addExistingHeading: 'Aus dem Wortschatz wählen',
    searchLabel: 'Nach Wort oder Übersetzung suchen',
    noWords: 'Noch leer — fügen Sie das erste Wort hinzu.',
    removeAria: 'Wort entfernen ',
    deletePlaylist: 'Liste löschen'
  },
  landing: {
    siteTitle: 'das Deutsch, das Sie in Österreich hören',
    cta: 'Auf die Liste',
    hero: {
      eyebrow: 'Früher Zugang · gebaut in Oberösterreich',
      title: 'Das Deutsch, das Sie in Österreich wirklich hören',
      lead: 'Wörter aus dem Alltag und ein Trainer für eigene Wortlisten.'
    },
    quiz: {
      label: 'Drei Sätze aus einem ganz normalen Tag',
      stepLabel: 'Satz',
      rounds: [
        {
          place: 'An der Kassa',
          question: 'Was werden Sie gefragt?',
          answer: 'Brauchen Sie eine Tüte?',
          wrong: ['Sammeln Sie Punkte?', 'Möchten Sie den Beleg?'],
          meaning: 'eine kleine Tragetasche'
        },
        {
          place: 'In der Arbeit',
          question: 'Was schlägt die Kollegin vor?',
          answer: 'Eine Kleinigkeit essen',
          wrong: ['Nach Hause gehen', 'Eine Besprechung beginnen'],
          meaning: 'eine Kleinigkeit zu essen'
        },
        {
          place: 'An der Haltestelle',
          question: 'Was hat die Nachbarin gerade gesagt?',
          answer: 'Tschüss, bis morgen!',
          wrong: ['Papa kommt morgen!', 'Guten Morgen, Baby!'],
          meaning: 'ein Gruß zum Abschied'
        }
      ],
      right: 'Genau!',
      wrong: 'Diesmal nicht.',
      germanyLabel: 'In Deutschland',
      next: 'Nächster Satz',
      finish: 'Fertig',
      doneTitle: 'Sie haben gerade drei österreichische Wörter gelernt.',
      again: 'Noch einmal'
    },
    words: {
      heading: 'Gleiche Sache, anderes Wort',
      lead: 'Beide Wörter sind richtig. Das große ist österreichisch.',
      germanyLabel: 'In Deutschland',
      meanings: {
        apricot: 'orangefarbene Steinfrucht',
        bag: 'Tragetasche',
        calendar: 'erster Monat im Jahr',
        potato: 'essbare Knolle',
        roll: 'kleines rundes Gebäck',
        tomato: 'rotes Fruchtgemüse'
      }
    },
    day: {
      heading: 'Jeden Tag ein bisschen',
      items: [
        {
          title: 'Jedes Nomen mit Artikel',
          text: 'Vom ersten Tag an, damit Sie kein Wort doppelt lernen.'
        },
        { title: 'Antworten sofort geprüft', text: 'Sie wissen gleich, ob es stimmt.' },
        { title: 'Ihre eigene Wortliste', text: 'In der Bim gehört? Gleich speichern.' }
      ],
      open: 'Trainer öffnen',
      openNote: 'Ohne Konto. Üben Sie mit unseren ersten Wörtern oder mit eigenen.'
    },
    path: {
      heading: 'Vom ersten „Servus“ bis zur Prüfung',
      choose: 'Niveau wählen',
      examLabel: 'Prüfung',
      levels: [
        { canDo: 'Sich vorstellen und einfache Fragen stellen.', exam: 'ÖIF oder ÖSD, A1' },
        { canDo: 'Arzt, Amt, Arbeit und Einkauf meistern.', exam: 'ÖIF-Integrationsprüfung A2' },
        { canDo: 'Über Vertrautes sprechen und Gründe nennen.', exam: 'ÖIF-Integrationsprüfung B1' },
        { canDo: 'Über abstrakte Themen diskutieren und klare Texte schreiben.', exam: 'ÖSD-Zertifikat B2' },
        { canDo: 'Deutsch genau einsetzen, im Beruf und an der Uni.', exam: 'ÖSD-Zertifikat C1' }
      ]
    },
    faq: {
      heading: 'Gut zu wissen',
      items: [
        {
          question: 'Was funktioniert schon?',
          answer:
            'Der Worttrainer mit eigenen Wortlisten. Den Kurs bauen wir neu auf: Wörter, tägliche Lektionen und die Karte von A1 bis C1 kommen Schritt für Schritt zurück.'
        },
        {
          question: 'Was kostet es?',
          answer: 'Im Moment nichts, und wir fragen nicht nach Kartendaten. Spätere Preise stehen noch nicht fest.'
        },
        {
          question: 'In welcher Sprache sind die Erklärungen?',
          answer:
            'Die Menüs gibt es auf Deutsch und Englisch. Der neue Kurs erklärt auf Englisch, weitere Sprachen folgen später.'
        },
        {
          question: 'Wann geht es los?',
          answer: 'Einen Termin gibt es noch nicht. Den Trainer können Sie schon heute ausprobieren.'
        }
      ]
    },
    signup: {
      heading: 'Von Anfang an dabei',
      lead: 'Wir bauen noch. Jeder Name sagt uns: weitermachen.',
      nameLabel: 'Name',
      emailLabel: 'E-Mail',
      messageToggle: 'Wunsch hinzufügen (freiwillig)',
      messageLabel: 'Was würde Ihnen am meisten helfen?',
      privacy: 'Eine E-Mail zum Start. Sonst nichts, und nichts an Dritte.',
      notConnected: 'Vorschau: Dieses Formular ist noch nicht angeschlossen. Ihre Eingaben bleiben in Ihrem Browser.',
      errorName: 'Bitte geben Sie Ihren Namen an.',
      errorEmail: 'Bitte geben Sie Ihre E-Mail-Adresse an.',
      errorEmailFormat: 'Diese E-Mail-Adresse sieht nicht richtig aus.',
      errorSend: 'Das hat nicht geklappt. Bitte versuchen Sie es noch einmal.',
      successHeading: 'Sie stehen auf der Liste.',
      successText: 'Wir schreiben Ihnen einmal, wenn Ö-Servus startet.',
      storedHeading: 'Danke fürs Ausprobieren.',
      storedText:
        'Das Formular ist noch nicht angeschlossen. Ihr Eintrag liegt nur in diesem Browser, wir haben ihn nicht erhalten.',
      addAnother: 'Noch jemanden eintragen'
    }
  },
  demoTask: {
    legend: 'Welcher Artikel passt?',
    correct: 'Richtig',
    correctText: 'Nach „mit“ steht der Dativ: der Bus → dem Bus.',
    incorrect: 'Noch nicht ganz',
    incorrectText: 'Nach „mit“ steht der Dativ. Welche Form bekommt „der Bus“?',
    empty: 'Bitte zuerst eine Antwort auswählen.',
    correctOption: 'richtig',
    incorrectOption: 'falsch',
    check: 'Prüfen',
    again: 'Noch einmal'
  },
  styleGuide: {
    lead: 'Eine Marke, zwei Oberflächen. Die Startseite muss Menschen gewinnen, der Lernbereich darf ihnen nicht im Weg stehen. Zum Vergleichen umschalten: Das Markup bleibt gleich, die Tokens wechseln.',
    surfaceLabel: 'Oberfläche',
    surfaceLanding: 'Startseite',
    surfaceLearning: 'Lernbereich',
    appearanceLabel: 'Darstellung',
    landingIntro: 'Startseite: warm, groß, ein wenig Bühne',
    learningIntro: 'Lernbereich: ruhig, vorhersehbar, sofort verständlich',
    landingPrinciples: [
      'Eine ruhige, warme Seite mit wenigen roten Bühnen. Wenn alles leuchtet, leuchtet nichts.',
      'Das Markenrot gehört der einen Aktion, die wir uns wünschen. Altrosa ist nur Licht: ein Hauch oder eine weiche Kante.',
      'Die Überschrift wirkt durch Größe, nicht durch Fettung. Einfache Sätze, kein Entwickler-Look.',
      'Das Produkt zeigen, nicht ein Bild davon: Oben steht ein kleines Spiel.'
    ],
    learningPrinciples: [
      'Eine einzige Aktionsfarbe. Petrol heißt: Hier kann man drücken.',
      'Grün heißt richtig, Rot heißt falsch. Für anderes stehen beide nicht.',
      'Jeder Zustand ist auch an einem Symbol, einer Form oder einem Wort erkennbar.',
      'Keine Verläufe, keine Schatten, keine Bewegung außer dem kurzen Zustandswechsel.'
    ],
    foundations: {
      rolesHeading: 'Farbrollen',
      rolesLead: 'Komponenten verwenden Rollen, nie rohe Farben. Ein Skript prüft jedes Paar in jedem Modus auf WCAG AA.',
      paletteHeading: 'Palette',
      paletteLandingLead: 'Markenrot, warme Weintöne und ein Altrosa.',
      paletteLearningLead: 'Schiefergrau und Petrol. Das Markenrot bleibt im Logo.',
      typographyHeading: 'Typografie',
      typographyLead: 'Manrope auf beiden Oberflächen, mit Umlauten, ß und Kyrillisch. Die Startseite wächst mit dem Fenster, der Lernbereich hat eine kurze, feste Skala.',
      spacingHeading: 'Abstände',
      spacingLead: 'Kleine Schritte in der Komponente, große zwischen den Abschnitten. Beides wird nie gemischt.',
      microLabel: 'In Komponenten',
      macroLabel: 'Zwischen Abschnitten und in Flächen',
      shapeHeading: 'Form',
      shapeLead: 'Ecken nach Rolle: Bedienelement, Fläche, Bühne.'
    },
    controls: {
      buttonsHeading: 'Schaltflächen',
      buttonsLead: 'Eine Hauptaktion pro Ansicht. Mindestens 44 px hoch, der kleine nur neben anderem Inhalt.',
      togglesHeading: 'Umschalter',
      togglesLead: 'Filter und Modi. Der gedrückte Zustand unterscheidet sich in der Helligkeit, nicht nur im Farbton.',
      badgesHeading: 'Badges',
      badgesLead: 'Ein Etikett benennt etwas. Grün, Gelb und Rot bewerten es.',
      badgeLabel: 'Österreichisch',
      badgeSuccess: 'Richtig',
      badgeWarning: 'Fast',
      badgeDanger: 'Falsch',
      badgeNeutral: 'Nomen',
      fieldsHeading: 'Eingabefelder',
      fieldsLead: 'Die Beschriftung bleibt sichtbar, der Rand ist mit 3:1 erkennbar, ein Fehler wird in Worten erklärt.',
      nameLabel: 'Name',
      namePlaceholder: 'Namen eingeben',
      nameHint: 'So, wie Sie begrüßt werden möchten.',
      emailLabel: 'E-Mail',
      emailError: 'Nach dem @ fehlt noch etwas.',
      commentLabel: 'Kommentar',
      commentPlaceholder: 'Ihr Text',
      regionLabel: 'Region',
      cardsHeading: 'Karten',
      cardsLead: 'Die rosa Karte ist Hintergrundlicht für eine Randnotiz, keine Handlungsaufforderung.',
      cardTitle: 'Einfache Karte',
      cardText: 'Eine Fläche, ein dünner Rand, überall derselbe Innenabstand.',
      cardRoseTitle: 'Rosa Karte',
      cardRoseText: 'Auf der Startseite ein zarter Farbton, im Lernbereich eine neutrale Tönung.',
      sliderHeading: 'Regler und Punkte',
      sliderLead: 'Klein anzusehen, groß genug zum Treffen.',
      sliderLabel: 'Wörter pro Tag',
      slideAriaLabel: 'Folie'
    },
    landing: {
      stageHeading: 'Bühne',
      stageLead: 'Die Fläche ganz oben. Weißer Text bleibt auch auf dem hellsten Rot lesbar. Das Spiel rechts funktioniert und bringt seine eigene Oberfläche mit.',
      pairsHeading: 'Wortpaare',
      pairsLead: 'Die Zeichnung sagt, was es ist, zuerst kommt das österreichische Wort. Beides ist richtiges Deutsch, deshalb ist nichts durchgestrichen.',
      germanyLabel: 'In Deutschland',
      longPairNote: 'Beilage aus Erdäpfeln',
      growHeading: 'Wachsende Bühne',
      growLead: 'Wird beim Scrollen etwas breiter. Bei reduzierter Bewegung, am Handy oder in älteren Browsern hat sie einfach die volle Breite.',
      growTitle: 'In kleinen Schritten bis zur Prüfung',
      offsetHeading: 'Versetztes Raster',
      offsetLead: 'Für Nebenabschnitte wie den Early Access. Auf kleinen Bildschirmen einfach untereinander.'
    },
    learning: {
      taskHeading: 'Übung',
      taskLead: 'Eine Frage, eine Aktion, die Rückmeldung genau dort, wo man hinsieht. Auch nur mit der Tastatur bedienbar.',
      progressLabel: 'Heute erledigte Übungen',
      panelHeading: 'Fläche mit Zeilen',
      panelLead: 'Ein getönter Abschnitt, weiße Zeilen. Links die Bezeichnung, rechts der Wert, immer an derselben Stelle.',
      wordTitle: 'Zu diesem Wort',
      wordArticle: 'Artikel',
      wordPlural: 'Plural',
      wordMeaning: 'Bedeutung',
      wordMeaningValue: 'kleine Tragetasche',
      noticesHeading: 'Hinweise',
      noticesLead: 'Symbol, Ergebnis, nächster Schritt.',
      noticeInfoTitle: 'Neues Thema',
      noticeInfoText: 'Heute geht es um den Dativ nach Präpositionen.',
      noticeSuccessTitle: 'Alles richtig',
      noticeSuccessText: 'Weiter geht es mit der nächsten Übung.',
      noticeWarningTitle: 'Fast',
      noticeWarningText: 'Nomen beginnen mit einem Großbuchstaben.',
      noticeDangerTitle: 'Zwei Antworten sind falsch',
      noticeDangerText: 'Bitte die markierten Antworten korrigieren und noch einmal prüfen.',
      linkText: 'Regel noch einmal lesen',
      choicesHeading: 'Antwortmöglichkeiten',
      choicesLead: 'Eine Antwort oder mehrere. Kurze Optionen stehen nebeneinander, anklickbar ist die ganze Zeile.',
      choicesArticle: 'Welchen Artikel hat „Sackerl“?',
      choicesCheck: 'Vor dem Sprechen',
      choicesCheckItems: ['Verb an zweiter Stelle', 'Artikel im Dativ'],
      drawerHeading: 'Seitenleiste',
      drawerLead: 'Details, ohne die Seite zu verlassen. Esc schließt sie, der Fokus kehrt zum Button zurück.',
      drawerOpen: 'Leiste öffnen'
    }
  },
  a11y: {
    skipToContent: 'Zum Inhalt springen',
    asideNavLabel: 'Navigation der Lernbereiche'
  }
};
