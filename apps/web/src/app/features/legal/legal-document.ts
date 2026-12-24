export interface LegalFact {
  label: string;
  value: string;
  href?: string;
}

/** Parts of a section appear in this order; a section uses only what it needs. */
export interface LegalSection {
  heading: string;
  facts?: LegalFact[];
  paragraphs?: string[];
  items?: string[];
  links?: { label: string; href: string }[];
}

/**
 * The text of a legal page. German only and kept apart from the translations:
 * the German wording is the one that counts, so there is nothing to translate.
 */
export interface LegalDocument {
  title: string;
  lead?: string;
  sections: LegalSection[];
}
