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
    const bigEndian = utf16.map((_, index) => utf16[index % 2 ? index - 1 : index + 1]);
    expect(load(bytes(0xfe, 0xff, ...bigEndian))).toMatchObject(known);
    expect(load(latin(text))).toMatchObject({ words: [{ term: 'Tür' }], guessedEncoding: true });
  });

  it('understands cells in quotes', () => {
    expect(pairs('Wort;Übersetzung\n"Sag ""Servus""";"two\nlines; one cell"')).toEqual([
      ['Sag "Servus"', 'two lines; one cell']
    ]);
  });

  it('takes a quotation mark that does not hold a cell for what it is', () => {
    expect(pairs('Wort;Übersetzung\n24" Monitor;screen')).toEqual([['24" Monitor', 'screen']]);
    expect(pairs('Wort;Übersetzung\n"Servus" sagen;to say "hi"\n""Ciao"" sagen;x')).toEqual([
      ['"Servus" sagen', 'to say "hi"'],
      ['""Ciao"" sagen', 'x']
    ]);
    // Two of them must not swallow the rows between, and one not the rest of the file.
    expect(pairs('Wort;Übersetzung\n" Zoll;inch\nTor;gate\n" Zeichen;sign')).toEqual([
      ['" Zoll', 'inch'],
      ['Tor', 'gate'],
      ['" Zeichen', 'sign']
    ]);
    expect(pairs('"Tür\tdoor\nTor\tgate')).toEqual([
      ['"Tür', 'door'],
      ['Tor', 'gate']
    ]);
  });

  it('points at a cell that may have swallowed other rows', () => {
    const { words, problems } = load('Wort;Übersetzung\n"Tür;door\nTor";gate\n"zwei\nZeilen";fine');
    expect(words).toHaveLength(2);
    expect(problems).toEqual([{ row: 2, code: 'lines' }]);

    const names = 'Wort;Übersetzung;Beispiel;Notiz';
    expect(load(`${names}\nTür;door;"Zu\nTor;gate;x;y\nWand;wall;24"`).problems).toEqual([{ row: 2, code: 'lines' }]);
    expect(load(`${names}\nTür;door;x;"a\nTor;gate;x;24"`).problems).toEqual([{ row: 2, code: 'lines' }]);
    // Rows of different length: one separator inside a translation is enough.
    expect(load(`${names}\nTür;"door\nTor;gate";x;y`).problems).toEqual([{ row: 2, code: 'lines' }]);
    // The word itself is skipped, the rows inside it are still worth a look.
    expect(load(`${names}\n;"door;x;y\nTor;gate";x;y`).problems.map(({ code }) => code)).toEqual(['lines', 'term']);
    expect(load(`${names}\nTür;door;"Zu;\nauf.";y`).problems).toEqual([]);
  });

  it('allows spaces around cells in quotes', () => {
    expect(pairs('"Tür", "door, gate"\n"Tor" , "gate" \n')).toEqual([
      ['Tür', 'door, gate'],
      ['Tor', 'gate']
    ]);
  });

  it('takes two columns without names, and says that there were none', () => {
    expect(load('die Tür\tdoor\ndas Fenster\twindow')).toMatchObject({
      words: [
        { term: 'Tür', translation: 'door' },
        { term: 'Fenster', translation: 'window' }
      ],
      named: false
    });
    expect(load('Wort;Übersetzung\nTür;door').named).toBe(true);
  });

  it.each(['zurück;back', 'Satz;sentence', 'Wort;word', 'wieder\tagain, back'])(
    'does not mistake a word for the name of a column: %s',
    (first) => {
      const { words, named } = load(`${first}\nTür${first.includes('\t') ? '\t' : ';'}door`);
      expect(words).toHaveLength(2);
      expect(named).toBe(false);
    }
  );

  it.each([
    ['meanings with semicolons', 'sehen\tto see; to look\nTür\tdoor\nTor\tgate', ['sehen', 'to see; to look'], 3],
    ['a first phrase with a comma', "Hallo, wie geht's?\thello, how are you?", ["Hallo, wie geht's?", 'hello, how are you?'], 1],
    ['verb forms with commas', 'gehen, ging, gegangen;to go', ['gehen, ging, gegangen', 'to go'], 1],
    ['a tie with a semicolon', 'Tür; Tor\tdoor', ['Tür; Tor', 'door'], 1],
    ['a tie with a comma', 'Tür, Tor;door', ['Tür, Tor', 'door'], 1],
    ['rows of three', 'gehen; ging; gegangen,to go', ['gehen; ging; gegangen', 'to go'], 1],
    ['commas in one row of many', 'Tür,door\nTor,"gate; goal"\nWand,wall', ['Tür', 'door'], 3]
  ])('is not misled about the separator by %s', (_, text, first, count) => {
    expect(pairs(text)[0]).toEqual(first);
    expect(pairs(text)).toHaveLength(count);
  });

  it('understands the lines at the start of an Anki file', () => {
    expect(load('#separator:tab\n#html:true\nTür\tdoor, gate\nTor\t')).toMatchObject({
      words: [{ term: 'Tür', translation: 'door, gate' }],
      problems: [{ row: 4, code: 'translation' }]
    });
    expect(pairs('#separator:|\r\nTür|door;gate')).toEqual([['Tür', 'door;gate']]);
  });

  it('shows the text of an Anki file and not its HTML', () => {
    const row = '<b>Tür</b>\tdoor<br>gate&nbsp;&amp; more';
    expect(pairs(`#separator:tab\n#html:true\n${row}`)).toEqual([['Tür', 'door gate & more']]);
    // Without that line it is the text itself.
    expect(pairs('kleiner als\t<b>')).toEqual([['kleiner als', '<b>']]);
  });

  it('takes the article out of the word, but leaves phrases whole', () => {
    const { words, problems } = load(
      'Wort;Artikel;Übersetzung\ndie Tür;;door\ndas Tor;n;gate\ndas passt schon;;never mind\nLeiter;f;ladder\nBus;M;bus\ndie See;der;lake'
    );
    expect(words.map(({ article, term }) => [article, term])).toEqual([
      ['die', 'Tür'],
      ['das', 'Tor'],
      [null, 'das passt schon'],
      ['die', 'Leiter'],
      ['der', 'Bus'],
      ['der', 'See']
    ]);
    // Two different articles.
    expect(problems).toEqual([{ row: 7, code: 'articles' }]);
  });

  it('leaves a plural alone whose row says that it has no article', () => {
    expect(load('Wort;Artikel;Übersetzung\ndie Eltern;–;parents').words).toMatchObject([
      { term: 'die Eltern', article: null }
    ]);
  });

  it('takes an apostrophe off only where it protects a text', () => {
    const texts = [`'-chen`, `'-ung' als Endung`, `press '+'`, `'+' drücken`, `'n Kaffee`, `'die Eltern`, `'die Eltern'`];
    expect(pairs(`Wort;Übersetzung\n${texts.map((text) => `${text};${text}`).join('\n')}`)).toEqual([
      ['-chen', '-chen'],
      [`'-ung' als Endung`, `'-ung' als Endung`],
      [`press '+'`, `press '+'`],
      [`'+' drücken`, `'+' drücken`],
      [`'n Kaffee`, `'n Kaffee`],
      // Only in the word an article could be taken for something else.
      ['die Eltern', `'die Eltern`],
      [`'die Eltern'`, `'die Eltern'`]
    ]);
    expect(pairs(`sep=;\r\nWort;Übersetzung\r\n'-chen;small`)).toEqual([['-chen', 'small']]);
    // Nobody protects anything in these two.
    expect(pairs(`#separator:tab\n'-chen\t'=1`)).toEqual([[`'-chen`, `'=1`]]);
    expect(pairs(JSON.stringify([{ term: `'-chen`, translation: `'=1` }]))).toEqual([[`'-chen`, `'=1`]]);
  });

  it('names the rows it could not use as a spreadsheet counts them', () => {
    const rows = ['Wort;Artikel;Übersetzung', ';;door', '', 'Tür;die;', 'Tor;den;gate', 'Tor;den;gate', `${'x'.repeat(121)};;y`];
    const { words, problems } = load(rows.join('\n'));
    // Excel hides its own line, blank rows at the top are counted.
    expect(load(`sep=;\r\n${rows.join('\r\n')}`).problems).toEqual(problems);
    expect(load(`;;\n\n${rows.join('\n')}`).problems[0]).toEqual({ row: 4, code: 'term' });
    expect(problems).toEqual([
      { row: 2, code: 'term' },
      { row: 4, code: 'translation' },
      { row: 5, code: 'article' },
      { row: 6, code: 'duplicate' },
      { row: 7, code: 'too-long' }
    ]);
    expect(words).toMatchObject([{ term: 'Tor', article: null }]);
    expect(load(rows.join('\n')).skipped).toBe(4);
  });

  it('keeps two meanings of one word, and two words that differ in the article', () => {
    expect(pairs('Wort;Übersetzung\nBank;bench\nBank;bank')).toHaveLength(2);
    expect(pairs('Artikel;Wort;Übersetzung\nder;See;water\ndie;See;water')).toHaveLength(2);
    expect(pairs('Wort;Übersetzung;Beispiel\nBank;bank;Sie hat zu.\nBank;bank;Sie hat offen.')).toHaveLength(2);
  });

  it.each([
    ['Plural', 120],
    ['Übersetzung', 200],
    ['Beispiel', 500],
    ['Übersetzung des Beispiels', 500]
  ])('takes a text in "%s" up to its limit', (name, limit) => {
    const file = (length: number): string => {
      const cells = { Wort: 'Tür', Übersetzung: 'door', Beispiel: 'x', [name]: 'x'.repeat(length) };
      return `${Object.keys(cells).join(';')}\n${Object.values(cells).join(';')}`;
    };
    expect(load(file(limit)).problems).toEqual([]);
    expect(load(file(limit + 1)).problems).toEqual([{ row: 2, code: 'too-long' }]);
  });

  it('skips a row with more cells than columns, because the texts are in the wrong places', () => {
    const { words, problems } = load('Wort,Übersetzung,Beispiel\nTür,door, gate,Die Tür ist zu.\nTor,gate,,\n');
    expect(words).toMatchObject([{ term: 'Tor' }]);
    expect(problems).toEqual([{ row: 2, code: 'extra' }]);
  });

  it('skips the names of the columns when they are repeated', () => {
    const { words, problems } = load('Wort;Übersetzung;\nTür;door\nWort;Übersetzung\nTor;gate');
    expect(words).toHaveLength(2);
    expect(problems).toEqual([{ row: 3, code: 'names' }]);
  });

  it('believes only a clear yes about an Austrian word', () => {
    const column = ['ja', 'X', '✓', '1', 'nein', '-', '', 'nem', 'n. a.'];
    const { words, problems } = load(`Wort;Übersetzung;Österreichisch\n${column.map((cell, i) => `w${i};t;${cell}`).join('\n')}`);
    expect(words.map(({ isAustrian }) => isAustrian)).toEqual([true, true, true, true, false, false, false, false, false]);
    expect(problems).toEqual([
      { row: 9, code: 'austrian' },
      { row: 10, code: 'austrian' }
    ]);
    // The Austrian word itself: nothing is marked, and the column is named as not used.
    expect(load('Deutsch;Österreich;Englisch\nTüte;Sackerl;bag')).toMatchObject({
      words: [{ term: 'Tüte', isAustrian: false }],
      unused: ['Österreich']
    });
  });

  it('makes every remark about a row', () => {
    const text = 'Wort;Artikel;Übersetzung;Übersetzung des Beispiels;Österreichisch\nTor;x;gate;left over;?';
    const { words, problems, skipped } = load(text);
    expect(problems.map(({ code }) => code)).toEqual(['article', 'austrian', 'example']);
    expect(words).toMatchObject([{ exampleTranslation: 'left over' }]);
    expect(skipped).toBe(0);
  });

  it('cleans what copying leaves behind, and reads a dash as nothing', () => {
    const [softHyphen, noBreakSpace, zeroWidthSpace] = [0xad, 0xa0, 0x200b].map((code) => String.fromCharCode(code));
    // The "ü" arrives as "u" and a separate mark.
    const term = ` Halte${softHyphen}stelle${noBreakSpace} ${'Süd'.normalize('NFD')}${zeroWidthSpace}`;
    const { words } = load(`Wort;Plural;Übersetzung;Beispiel\n${term};–;stop;—`);
    expect(words).toEqual([
      {
        term: 'Haltestelle Süd',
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
    // Without a name a column has its letter, if there is anything in it.
    expect(load('Wort;Übersetzung;;\nTür;door;;nur Haustür')).toMatchObject({ words: [{ term: 'Tür' }], unused: ['D'] });
  });

  it('knows the names of columns with accents, codes and remarks in brackets', () => {
    expect(pairs('Wort (Deutsch);Română\nTür;ușă')).toEqual([['Tür', 'ușă']]);
    expect(pairs('DE;HU\nTür;ajtó')).toEqual([['Tür', 'ajtó']]);
  });

  it('tells columns apart that differ in their brackets only', () => {
    expect(load('Wort;Beispiel (Englisch);Beispiel (Deutsch);Übersetzung\nTür;Close it.;Mach zu.;door').words).toMatchObject([
      { example: 'Mach zu.', exampleTranslation: 'Close it.' }
    ]);
    expect(load('Wort;Übersetzung [Beispiel];Übersetzung;Beispiel\nTür;Close it.;door;Mach zu.').words).toMatchObject([
      { translation: 'door', exampleTranslation: 'Close it.' }
    ]);
    // Two languages: the first is taken, the second is named.
    expect(load('Wort;Übersetzung (Ungarisch);Übersetzung (Rumänisch)\nTür;ajtó;ușă')).toMatchObject({
      words: [{ translation: 'ajtó' }],
      unused: ['Übersetzung (Rumänisch)']
    });
  });

  it('reads JSON and counts its entries from one', () => {
    expect(load('[{"word":"Tür","translation":"door"},{"word":"Tor"}]')).toMatchObject({
      words: [{ term: 'Tür', translation: 'door' }],
      problems: [{ row: 2, code: 'translation' }]
    });
    expect(load('[{"word":"Tür","translation":"door"},{"word":"Tor","translation":"gate","example":{"text":"x"}}]')).toMatchObject({
      words: [{ term: 'Tür' }, { term: 'Tor', example: null }],
      problems: [{ row: 2, code: 'nested' }]
    });
  });

  const tooMany = Array.from({ length: MAX_WORDS + 1 }, (_, index) => `w${index};t`).join('\n');
  it.each<[string, string | ArrayBuffer, FileError]>([
    ['nothing in it', '', { error: 'empty' }],
    ['only separators', 'sep=;\n;;\n;-;', { error: 'empty' }],
    ['no translation', 'Wort;Artikel;Notiz\nTür;die;x', { error: 'columns' }],
    ['three columns without names', 'Tür;Tor;Fenster', { error: 'columns' }],
    ['broken JSON', '[{"word":', { error: 'json' }],
    ['other JSON', '{"version":9}', { error: 'columns' }],
    ['JSON with other names', '[{"a":"Tür","b":"door"}]', { error: 'columns' }],
    ['JSON without names', '[["Tür","door"]]', { error: 'columns' }],
    ['a workbook', bytes(0x50, 0x4b, 3, 4, 0), { error: 'workbook' }],
    ['an old workbook', bytes(0xd0, 0xcf, 0x11, 0xe0, 0), { error: 'workbook' }],
    ['a picture', bytes(0x89, 0x50, 0x4e, 0x47, 0, 0), { error: 'unreadable' }],
    ['too many bytes', new ArrayBuffer(2_000_001), { error: 'too-big' }],
    ['too many words', `Wort;Übersetzung\n${tooMany}`, { error: 'too-many' }]
  ])('refuses a file with %s', (_, file, error) => {
    expect(read(file)).toEqual(error);
  });
});
