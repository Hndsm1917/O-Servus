import type { Translations } from './types';

export const de: Translations = {
  header: {
    navHome: 'Startseite'
  },
  footer: {
    languagesHeading: 'Sprachen der Seite:'
  },
  aside: {
    navWords: 'Wörter',
    navUnits: 'Einheiten',
    navProfile: 'Profil',
    navRoadmap: 'Roadmap'
  },
  themeToggle: {
    light: 'Hell',
    dark: 'Dunkel',
    contrast: 'Kontrast'
  },
  languageSwitcher: {
    ariaLabel: 'Sprachauswahl'
  },
  landingPage: {
    title: 'Über das Produkt',
    text: 'unser Produkt kann dies und das'
  },
  unitsPage: {
    title: 'Einheiten',
    text: 'Thematische Einheiten nach Lerntagen.',
    weekPrefix: 'Woche',
    dayPrefix: 'Tag'
  },
  unitPage: {
    backToUnits: 'Zur Einheitenliste',
    theoryHeading: 'Grammatik',
    wordsHeading: 'Wörter des Tages',
    exercisesHeading: 'Übungen',
    progressLabel: 'Abgeschlossen: ',
    completed: 'Abgeschlossen',
    notFound: 'Einheit nicht gefunden.'
  },
  exercises: {
    check: 'Prüfen',
    allCorrect: 'Alles richtig!',
    incorrectHint: 'Es gibt Fehler — korrigieren Sie die markierten Antworten und prüfen Sie erneut.',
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
    text: 'Entwurf: Ein Bereich über den Benutzer erscheint hier später.'
  },
  roadmapPage: {
    title: 'Roadmap',
    text: 'Der Weg von A1 bis C1 nach ÖIF-Materialien. Klicken Sie ein Thema an, um Details zu sehen.'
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
    exercisesLabel: 'Übungen',
    openDay: 'Öffnen',
    close: 'Schließen',
    detailHint: 'Wählen Sie ein Thema auf der Karte, um Details zu sehen.'
  },
  wordsPage: {
    title: 'Wörter',
    tabTable: 'Tabelle',
    tabTrainer: 'Trainer'
  },
  wordsShared: {
    noWordsYet: 'Noch keine Wörter — Notion-Synchronisierung ausführen.'
  },
  wordsTable: {
    colTerm: 'Wort',
    colGender: 'Genus',
    colTranslation: 'Übersetzung',
    colPartOfSpeech: 'Wortart',
    colUnit: 'Lektion'
  },
  wordsTrainer: {
    modeTranslation: 'Übersetzung',
    modeGender: 'Genus',
    noWordsForMode: 'Für diesen Modus gibt es keine passenden Wörter.',
    correct: 'Richtig',
    incorrectPrefix: 'Falsch — ',
    next: 'Weiter',
    showTranslation: 'Übersetzung anzeigen',
    knewIt: 'Wusste es',
    didNotKnow: 'Wusste es nicht',
    scoreLabel: 'Punktzahl: ',
    remainingLabel: ' · Noch zu wiederholen: ',
    allDone: 'Alle Wörter in diesem Modus wurden abgeschlossen.',
    resetProgress: 'Fortschritt zurücksetzen'
  },
  styleGuide: {
    lead: 'O-Servus-Komponentenreferenz: Farbe, Typografie und grundlegende UI-Elemente.',
    colorHeading: 'Farbe',
    typographyHeading: 'Typografie',
    typeBodyLargeDesc: 'mittelgroßer Text für Anrisstexte',
    typeBodyDesc: 'Haupttext der Oberfläche',
    typeCaptionDesc: 'Beschriftungen und Hilfstext',
    buttonsHeading: 'Schaltflächen',
    cardsHeading: 'Karten',
    flatCardDesc: 'Eine einfache Karte auf weißem Untergrund mit dünnem Rand und weichem Schatten.',
    glassCardDesc: 'Eine durchscheinende Karte mit Unschärfe über einem Farbverlaufshintergrund.',
    badgesHeading: 'Badges',
    fieldsHeading: 'Eingabefelder',
    nameLabel: 'Name',
    namePlaceholder: 'Namen eingeben',
    commentLabel: 'Kommentar',
    commentPlaceholder: 'Ihr Text',
    regionLabel: 'Region',
    sliderHeading: 'Schieberegler',
    slideAriaLabel: 'Folie'
  },
  a11y: {
    skipToContent: 'Zum Inhalt springen',
    headerNavLabel: 'Hauptnavigation',
    asideNavLabel: 'Navigation der Lernbereiche'
  }
};
