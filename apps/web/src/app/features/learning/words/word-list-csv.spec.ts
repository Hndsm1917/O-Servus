import { de } from '../../../core/i18n/translations/de';
import { en } from '../../../core/i18n/translations/en';
import type { OwnWordDraft } from './playlists.service';
import { wordListCsv, wordListFileName } from './word-list-csv';
import { readWordList } from './word-list-file';

const semmel: OwnWordDraft = {
  term: 'Semmel',
  article: 'die',
  plural: 'die Semmeln',
  translation: 'bread roll',
  example: 'Eine Semmel, bitte.',
  exampleTranslation: 'A roll, please.',
  isAustrian: true
};
const plain = (term: string, translation: string): OwnWordDraft => ({
  term,
  translation,
  article: null,
  plural: null,
  example: null,
  exampleTranslation: null,
  isAustrian: false
});
const read = (csv: string): ReturnType<typeof readWordList> => readWordList(new TextEncoder().encode(csv).buffer);

describe('wordListCsv', () => {
  it('writes a table that Excel opens with umlauts and columns', () => {
    expect(wordListCsv([semmel, plain('Tür', 'door')], de.wordListFile)).toBe(
      '﻿Wort;Artikel;Plural;Übersetzung;Beispiel;Übersetzung des Beispiels;Österreichisch\r\n' +
        'Semmel;die;die Semmeln;bread roll;Eine Semmel, bitte.;A roll, please.;ja\r\n' +
        'Tür;;;door;;;\r\n'
    );
  });

  it.each([
    ['English', en.wordListFile],
    ['German', de.wordListFile]
  ])('can be loaded again without a loss, with the names in %s', (_, names) => {
    const words = [
      semmel,
      plain('Sag "Servus"; bitte', 'say, "hi"'),
      plain('"Zoll"', '24"'),
      plain('-chen', '=small'),
      plain('+43', '@home'),
      plain("'-s", "'n Kaffee"),
      plain('Tür', 'ușă, ajtó, двері, باب')
    ];
    expect(read(wordListCsv(words, names))).toEqual({
      words,
      problems: [],
      unused: [],
      named: true,
      guessedEncoding: false
    });
  });

  it('gives a spreadsheet no formula to calculate', () => {
    const csv = wordListCsv([plain(' =1+1', '=HYPERLINK("x";"y")')], en.wordListFile);
    expect(csv.split('\r\n')[1]).toBe(`'=1+1;;;"'=HYPERLINK(""x"";""y"")";;;`);
  });

  it('keeps words that are not finished, and words from before there were examples', () => {
    const old: OwnWordDraft = { term: 'Tag', translation: '', article: 'der', plural: null };
    expect(wordListCsv([old], en.wordListFile).split('\r\n')[1]).toBe('Tag;der;;;;;');
  });
});

describe('wordListFileName', () => {
  it.each([
    ['An der Kassa', 'An der Kassa.csv'],
    ['Lager 1/2: "Wareneingang"?', 'Lager 1 2 Wareneingang.csv'],
    ['..\\..\\geheim. ', 'geheim.csv'],
    [' / ', 'List.csv'],
    ['ü'.repeat(150), `${'ü'.repeat(100)}.csv`]
  ])('makes a file name of "%s"', (title, name) => {
    expect(wordListFileName(title, 'List')).toBe(name);
  });
});
