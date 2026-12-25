import type { LegalDocument } from './legal-document';
import { LEGAL } from './legal.config';

/**
 * Describes what the code does today. `scripts/legal-pages.test.mjs` fails when
 * the code stores something else, loads something from another host or connects
 * the sign-up form.
 */
export const PRIVACY: LegalDocument = {
  // A soft hyphen: on a phone the word breaks between its two parts.
  title: 'Datenschutz\u00ADerklärung',
  lead: `${LEGAL.siteName} kommt ohne Benutzerkonto, Cookies, Analyse und Werbung aus. Was Sie hier einstellen, lernen oder eingeben, bleibt in Ihrem Browser.`,
  sections: [
    {
      heading: 'Verantwortlicher',
      facts: [
        { label: 'Name', value: LEGAL.ownerName },
        { label: 'Wohnort', value: LEGAL.cityLine },
        { label: 'E-Mail', value: LEGAL.contactEmail, href: `mailto:${LEGAL.contactEmail}` }
      ]
    },
    {
      heading: 'Aufruf der Website',
      paragraphs: [
        'Die Website liegt auf GitHub Pages, einem Dienst von GitHub (GitHub, Inc., USA, und GitHub B.V., Niederlande). Beim Aufruf erhält GitHub technisch notwendige Daten, darunter Ihre IP-Adresse, und speichert die IP-Adresse nach eigenen Angaben aus Sicherheitsgründen. Ich habe keinen Zugriff auf diese Protokolle. Wie lange sie aufbewahrt werden, legt GitHub fest.',
        'Rechtsgrundlage ist mein berechtigtes Interesse, die Website sicher und zuverlässig bereitzustellen (Art. 6 Abs. 1 lit. f DSGVO).',
        'Dabei können Daten in die USA gelangen. GitHub ist nach eigenen Angaben nach dem EU-US Data Privacy Framework zertifiziert. Für zertifizierte Unternehmen gilt ein Angemessenheitsbeschluss der Europäischen Kommission (Art. 45 DSGVO).'
      ],
      links: [
        {
          label: 'Datenschutzerklärung von GitHub (Englisch)',
          href: 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement'
        }
      ]
    },
    {
      heading: 'Speicherung in Ihrem Browser',
      paragraphs: [
        'Damit Einstellungen und Lernstand beim nächsten Besuch noch da sind, legt die Website Einträge im lokalen Speicher Ihres Browsers ab (localStorage). Ein Eintrag entsteht erst, wenn Sie die Funktion benutzen. Die Einträge werden weder an mich noch an Dritte übermittelt.',
        'Die Speicherung ist für die Funktionen erforderlich, die Sie selbst benutzen (§ 165 Abs. 3 TKG 2021). Die Einträge bleiben, bis Sie die Websitedaten in den Einstellungen Ihres Browsers löschen; damit löschen Sie auch Ihren Lernstand und Ihre Wortlisten. Manche Browser entfernen solche Einträge von selbst, wenn Sie die Website länger nicht besuchen.',
        'Diese Einträge gibt es:'
      ],
      items: [
        'o-servus-locale: Sprache der Oberfläche',
        'o-servus-theme: Helles oder dunkles Design',
        'o-servus-contrast: Hoher Kontrast',
        'o-servus-words-known-translation, o-servus-words-known-gender, o-servus-words-known-plural: Gewusste Wörter im Trainer',
        'o-servus-words-missed-translation, o-servus-words-missed-gender, o-servus-words-missed-plural: Schwierige Wörter im Trainer',
        'o-servus-playlists: Eigene Wortlisten',
        'o-servus-current-deck: Zuletzt geöffnete Wörter im Trainer',
        'o-servus-exercise-progress-en: Erledigte Übungen',
        'o-servus-user-level: Gewähltes Sprachniveau',
        'o-servus-signups: Eingaben im Anmeldeformular, dazu Zeitpunkt und Sprache der Seite'
      ]
    },
    {
      heading: 'Anmeldeformular',
      paragraphs: [
        'Das Formular auf der Startseite ist noch nicht angeschlossen. Name, E-Mail-Adresse, Wunsch, Zeitpunkt und Sprache der Seite bleiben in Ihrem Browser. Ich erhalte sie nicht und verschicke keine E-Mails an diese Adressen.',
        'Bevor sich das ändert, ergänze ich hier Zweck, Empfänger und Speicherdauer und bitte Sie im Formular um Ihre Einwilligung.'
      ]
    },
    {
      heading: 'Kontakt per E-Mail',
      paragraphs: [
        'Wenn Sie mir schreiben, verarbeite ich Ihre E-Mail-Adresse und den Inhalt Ihrer Nachricht, um Ihnen zu antworten (Art. 6 Abs. 1 lit. f DSGVO). Ich lösche die Nachricht, sobald sie nicht mehr gebraucht wird.',
        'Das Postfach liegt bei der Proton AG in der Schweiz. Für die Schweiz gilt ein Angemessenheitsbeschluss der Europäischen Kommission (Art. 45 DSGVO).'
      ]
    },
    {
      heading: 'Cookies, Analyse und Inhalte Dritter',
      paragraphs: [
        'Die Website setzt keine Cookies und verwendet keine Analyse- oder Werbedienste. Schriftarten und Bilder kommen von der Website selbst, es werden keine Inhalte Dritter eingebunden. Automatisierte Entscheidungen oder Profiling gibt es nicht.'
      ]
    },
    {
      heading: 'Ihre Rechte',
      paragraphs: [
        'Eine Nachricht an die oben genannte E-Mail-Adresse genügt, wenn Sie eines dieser Rechte ausüben möchten:'
      ],
      items: [
        'Auskunft über Ihre Daten (Art. 15 DSGVO)',
        'Berichtigung (Art. 16 DSGVO)',
        'Löschung (Art. 17 DSGVO)',
        'Einschränkung der Verarbeitung (Art. 18 DSGVO)',
        'Datenübertragbarkeit (Art. 20 DSGVO)'
      ]
    },
    {
      // Art. 21 Abs. 4 DSGVO wants this right apart from the others.
      heading: 'Widerspruchsrecht',
      paragraphs: [
        'Soweit ich Daten auf Grundlage eines berechtigten Interesses verarbeite, können Sie jederzeit aus Gründen widersprechen, die sich aus Ihrer besonderen Situation ergeben (Art. 21 DSGVO).'
      ]
    },
    {
      heading: 'Beschwerde',
      paragraphs: [
        'Wenn Sie meinen, dass die Verarbeitung Ihrer Daten gegen das Datenschutzrecht verstößt, können Sie sich bei der Österreichischen Datenschutzbehörde beschweren: Barichgasse 40–42, 1030 Wien.'
      ],
      links: [{ label: 'Website der Datenschutzbehörde', href: 'https://dsb.gv.at/' }]
    }
  ]
};
