import type { LegalDocument } from './legal-document';
import { LEGAL } from './legal.config';

/**
 * For a private, free project: name and place of residence (§ 25 Abs. 5 MedienG).
 * A registered business has to show more (full address, trade authority, chamber),
 * so revisit this page before the first paid feature.
 */
export const IMPRINT: LegalDocument = {
  title: 'Impressum',
  sections: [
    {
      heading: 'Offenlegung gemäß § 25 Mediengesetz',
      facts: [
        { label: 'Medieninhaber', value: LEGAL.ownerName },
        { label: 'Wohnort', value: LEGAL.cityLine },
        { label: 'E-Mail', value: LEGAL.contactEmail, href: `mailto:${LEGAL.contactEmail}` }
      ]
    },
    {
      heading: 'Über diese Website',
      paragraphs: [
        `${LEGAL.siteName} ist derzeit ein privates, kostenloses und nicht kommerzielles Pilotprojekt ohne Werbung.`,
        'Grundlegende Richtung: Informationen und Übungen zum Deutsch, wie es in Österreich gesprochen wird.'
      ]
    }
  ]
};
