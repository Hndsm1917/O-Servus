import { type FileError, MAX_WORDS, readWordList, type WordListFile } from './word-list-file';

const utf8 = (text: string): ArrayBuffer => new TextEncoder().encode(text).buffer;
const bytes = (...values: number[]): ArrayBuffer => new Uint8Array(values).buffer;
/** One byte for each character, as Excel in Western Europe writes it. */
const latin = (text: string): ArrayBuffer => bytes(...[...text].map((char) => char.charCodeAt(0)));

const read = (file: string | ArrayBuffer): WordListFile | FileError =>
  readWordList(typeof file === 'string' ? utf8(file) : file);

function load(file: string | ArrayBuffer): WordListFile {
  const result = read(file);
  if ('error' in result) throw new Error(result.error);
  return result;
}

const pairs = (file: string): string[][] =>
  load(file).words.map(({ term, translation }) => [term, translation]);

describe('readWordList', () => {
  it('reads every column, whatever their order and language', () => {
    const word = {
      term: 'Semmel',
      article: 'die',
      plural: 'die Semmeln',
      translation: 'bread roll',
      example: 'Eine Semmel, bitte.',
      exampleTranslation: 'A roll, please.',
      isAustrian: true
    };
    const english =
      'Word;Article;Plural;Translation;Example;Example translation;Austrian\r\n' +
      'Semmel;die;die Semmeln;bread roll;Eine Semmel, bitte.;A roll, please.;yes\r\n';
    const german =
      'Österreichisch,ÜBERSETZUNG,Übersetzung des Beispiels,Beispiel,Mehrzahl,Artikel,Wort\n' +
      'ja,bread roll,"A roll, please.","Eine Semmel, bitte.",die Semmeln,die,Semmel';
    expect(load(english).words).toEqual([word]);
    expect(load(german).words).toEqual([word]);
  });

  it.each([
    ['semicolons', 'Wort;Übersetzung\nTür;door, gate'],
    ['commas', 'Wort,Übersetzung\nTür,"door, gate"'],
    ['tabs', 'Wort\tÜbersetzung\nTür\tdoor, gate'],
    ['the line Excel writes for itself', 'sep=|\r\nWort|Übersetzung\r\nTür|door, gate']
  ])('finds out how the columns are separated: %s', (_, text) => {
    expect(pairs(text)).toEqual([['Tür', 'door, gate']]);
  });

  it('keeps umlauts in the encodings of Excel, and says when it had to guess', () => {
    const text = 'Wort;Übersetzung\nTür;door';
    const utf16 = [...text].flatMap((char) => [char.charCodeAt(0) & 0xff, char.charCodeAt(0) >> 8]);
    const known = { words: [{ term: 'Tür' }], guessedEncoding: false };
    expect(load(bytes(0xef, 0xbb, 0xbf, ...new TextEncoder().encode(text)))).toMatchObject(known);
    expect(load(bytes(0xff, 0xfe, ...utf16))).toMatchObject(known);
    expect(load(latin(text))).toMatchObject({ words: [{ term: 'Tür' }], guessedEncoding: true });
  });

  it('understands cells in quotes', () => {
    expect(pairs('Wort;Übersetzung\n"Sag ""Servus""";"two\nlines; one cell"')).toEqual([
      ['Sag "Servus"', 'two lines; one cell']
    ]);
    // A quotation mark in the middle is only a character.
    expect(pairs('Wort;Übersetzung\n24" Monitor;screen')).toEqual([['24" Monitor', 'screen']]);
  });

  it('takes two columns without names, as vocabulary apps export them', () => {
    expect(pairs('die Tür\tdoor\ndas Fenster\twindow')).toEqual([
      ['Tür', 'door'],
      ['Fenster', 'window']
    ]);
  });

  it('takes the article out of the word, but leaves phrases whole', () => {
    const { words } = load(
      'Wort;Artikel;Übersetzung\ndie Tür;;door\ndas Tor;n;gate\ndas passt schon;;never mind\nLeiter;f;ladder'
    );
    expect(words.map(({ article, term }) => [article, term])).toEqual([
      ['die', 'Tür'],
      ['das', 'Tor'],
      [null, 'das passt schon'],
      ['die', 'Leiter']
    ]);
  });

  it('names the rows it could not use as a spreadsheet counts them', () => {
    const rows = ['Wort;Artikel;Übersetzung', ';;door', '', 'Tür;die;', 'Tor;den;gate', 'Tor;;gate', `${'x'.repeat(121)};;y`];
    const { words, problems } = load(rows.join('\n'));
    expect(problems).toEqual([
      { row: 2, code: 'term' },
      { row: 4, code: 'translation' },
      { row: 5, code: 'article' },
      { row: 6, code: 'duplicate' },
      { row: 7, code: 'too-long' }
    ]);
    expect(words).toMatchObject([{ term: 'Tor', article: null }]);
  });

  it('keeps two meanings of one word', () => {
    expect(pairs('Wort;Übersetzung\nBank;bench\nBank;bank')).toHaveLength(2);
  });

  it('cleans what copying leaves behind, and reads a dash as nothing', () => {
    const [softHyphen, noBreakSpace, zeroWidthSpace] = [0xad, 0xa0, 0x200b].map((code) => String.fromCharCode(code));
    const term = ` Halte${softHyphen}stelle${noBreakSpace} Mitte${zeroWidthSpace}`;
    const { words } = load(`Wort;Plural;Übersetzung;Beispiel;Übersetzung des Beispiels\n${term};–;stop;;left over`);
    expect(words).toEqual([
      {
        term: 'Haltestelle Mitte',
        article: null,
        plural: null,
        translation: 'stop',
        example: null,
        exampleTranslation: null,
        isAustrian: false
      }
    ]);
  });

  it('says which columns it does not use', () => {
    expect(load('Nr.;Deutsch;Ungarisch;Englisch\n1;Tür;ajtó;door')).toMatchObject({
      words: [{ term: 'Tür', translation: 'ajtó' }],
      unused: ['Nr.', 'Englisch']
    });
  });

  it('reads JSON and counts its entries from one', () => {
    expect(load('[{"word":"Tür","translation":"door"},{"word":"Tor"}]')).toMatchObject({
      words: [{ term: 'Tür', translation: 'door' }],
      problems: [{ row: 2, code: 'translation' }]
    });
  });

  const tooMany = Array.from({ length: MAX_WORDS + 1 }, (_, index) => `w${index};t`).join('\n');
  it.each<[string, string | ArrayBuffer, FileError]>([
    ['nothing in it', '', { error: 'empty' }],
    ['only separators', ';;\n;;', { error: 'empty' }],
    ['no translation', 'Wort;Notiz\nTür;x', { error: 'columns' }],
    ['three columns without names', 'Tür;Tor;Fenster', { error: 'columns' }],
    ['an open quotation mark', 'Wort;Übersetzung\nTür;door\n"Tor;gate\nWand;wall', { error: 'open-quote', row: 3 }],
    ['broken JSON', '[{"word":', { error: 'json' }],
    ['other JSON', '{"version":9}', { error: 'columns' }],
    ['a workbook', bytes(0x50, 0x4b, 3, 4, 0), { error: 'workbook' }],
    ['a picture', bytes(0x89, 0x50, 0x4e, 0x47, 0, 0), { error: 'unreadable' }],
    ['too many bytes', new ArrayBuffer(2_000_001), { error: 'too-big' }],
    ['too many words', `Wort;Übersetzung\n${tooMany}`, { error: 'too-many' }]
  ])('refuses a file with %s', (_, file, error) => {
    expect(read(file)).toEqual(error);
  });
});
