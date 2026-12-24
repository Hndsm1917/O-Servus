import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { hasErrors } from '@o-servus/lexeme-rules';
import {
  type AdminLexeme,
  type GermanArticle,
  type GermanAuxiliary,
  type LexemeDraft,
  type LexemeExample,
  type LexemeIssueCode,
  LEVELS,
  type NounDraft,
  type PartOfSpeech,
  type VerbDraft
} from '@o-servus/shared';

import { AdminApi, type Failure, failureOf } from '../../../core/admin-api.service';
import { SelectField } from '../../../core/select-field/select-field';
import { TextField } from '../../../core/text-field/text-field';
import { TEXTS } from '../../../core/texts';
import { WordsStore } from '../../../core/words.store';
import { isFiltered, nextMatch, oneOf, parseFilter } from '../word-filter';
import { displayTitle, LEVEL_OPTIONS, PART_OPTIONS, PERSONS } from '../word-options';
import { WordPreview } from '../word-preview/word-preview';
import { EMPTY_DRAFT, EMPTY_NOUN, EMPTY_VERB, findTwins, isMediaUrl, issuesOf, newExample } from './draft';

const NEW = 'new';
const ARTICLES: readonly GermanArticle[] = ['der', 'die', 'das'];
const AUXILIARIES: readonly GermanAuxiliary[] = ['haben', 'sein'];
const PARTS = Object.keys(TEXTS.partsOfSpeech) as PartOfSpeech[];

type Outcome = keyof typeof TEXTS.editor.outcomes;

@Component({
  selector: 'app-word-editor',
  imports: [RouterLink, SelectField, TextField, WordPreview],
  templateUrl: './word-editor.html',
  styleUrl: './word-editor.scss',
  host: { '(window:beforeunload)': 'holdUnload($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WordEditor {
  private readonly api = inject(AdminApi);
  private readonly store = inject(WordsStore);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly result = viewChild<ElementRef<HTMLElement>>('result');
  private readonly add = viewChild<ElementRef<HTMLElement>>('add');

  /** From the address: the id of a word, or "new". */
  readonly id = input.required<string>();

  protected readonly texts = TEXTS;
  protected readonly displayTitle = displayTitle;
  protected readonly levels = LEVEL_OPTIONS;
  protected readonly parts = PART_OPTIONS;
  protected readonly kinds = Object.entries(TEXTS.editor.kinds).map(([value, label]) => ({ value, label }));
  protected readonly auxiliaries = AUXILIARIES.map((value) => ({ value, label: value }));
  protected readonly articles = ARTICLES;
  protected readonly persons = PERSONS;

  /** The word as the API last sent it; null for a new one and while loading. */
  protected readonly word = signal<AdminLexeme | null>(null);
  protected readonly content = signal(EMPTY_DRAFT);
  /** What the API has, to tell whether something is unsaved. */
  private readonly saved = signal(EMPTY_DRAFT);

  protected readonly failure = signal<Failure | null>(null);
  protected readonly outcome = signal<Outcome | null>(null);
  /** Set by the first try to finish: until then an empty field is not a mistake. */
  protected readonly checked = signal(false);
  private readonly mediaChecked = signal(false);
  protected readonly busy = signal(false);
  /** The editor itself moves on: a new word gets its address, a deleted one is left. */
  private settling = false;

  private readonly filter = toSignal(inject(ActivatedRoute).queryParams, { initialValue: {} });
  protected readonly inSelection = computed(() => isFiltered(parseFilter(this.filter())));
  protected readonly next = computed(() =>
    this.word() ? nextMatch(this.store.words() ?? [], this.id(), parseFilter(this.filter())) : null
  );

  protected readonly isNew = computed(() => this.id() === NEW);
  protected readonly loaded = computed(() => this.isNew() || this.word() !== null);
  protected readonly dirty = computed(() => JSON.stringify(this.content()) !== JSON.stringify(this.saved()));
  protected readonly title = computed(() => displayTitle(this.content()));
  protected readonly state = computed(() => {
    const word = this.word();
    if (!word?.ready) return 'fresh';
    return word.hasDraft ? 'edited' : 'ready';
  });

  protected readonly canDiscard = computed(() => {
    const word = this.word();
    return word !== null && (this.dirty() || word.hasDraft);
  });

  protected readonly noun = computed(() => this.content().noun ?? EMPTY_NOUN);
  protected readonly verb = computed(() => this.content().verb ?? EMPTY_VERB);
  protected readonly adjective = computed(
    () => this.content().adjective ?? { comparative: null, superlative: null }
  );

  /** The word of the API about what is on the screen; it says nothing about unsaved text. */
  private readonly answered = computed(() => (this.dirty() ? [] : (this.word()?.issues ?? [])));
  protected readonly twins = computed(() => {
    const words = this.store.words() ?? [];
    const twins = findTwins(words, this.id(), this.content());
    // A ready word that is being renamed in a draft still holds its old spelling, which only the API knows.
    const named = words.filter(
      (word) => !twins.includes(word) && this.answered().some(({ lexemeId }) => lexemeId === word.id)
    );
    return [...twins, ...named];
  });
  private readonly issues = computed(() => {
    const own = issuesOf(this.content(), this.word()?.dayIds ?? [], this.twins());
    const missed = this.answered().filter(
      ({ code, severity }) => !own.some((issue) => issue.code === code && issue.severity === severity)
    );
    return [...own, ...missed];
  });
  protected readonly errors = computed(() => this.issues().filter(({ severity }) => severity === 'error'));
  protected readonly warnings = computed(() => this.issues().filter(({ severity }) => severity === 'warning'));

  constructor() {
    if (!this.store.words()) void this.store.load();
    effect(() => {
      const id = this.id();
      untracked(() => void this.open(id));
    });
  }

  // ---- Leaving ----

  /** Not while a change is on its way either: its answer belongs to this word. */
  canLeave(): boolean {
    if (this.settling) return true;
    return !this.busy() && (!this.dirty() || confirm(TEXTS.editor.confirmLeave));
  }

  protected holdUnload(event: BeforeUnloadEvent): void {
    if (this.dirty()) event.preventDefault();
  }

  // ---- Typing ----

  protected patch(part: Partial<LexemeDraft>): void {
    this.content.update((content) => ({ ...content, ...part }));
    this.outcome.set(null);
  }

  protected patchNoun(part: Partial<NounDraft>): void {
    this.patch({ noun: { ...this.noun(), ...part } });
  }

  protected patchVerb(part: Partial<VerbDraft>): void {
    this.patch({ verb: { ...this.verb(), ...part } });
  }

  protected patchPresent(person: keyof VerbDraft['present'], form: string): void {
    this.patchVerb({ present: { ...this.verb().present, [person]: form } });
  }

  protected patchDegrees(part: Partial<NonNullable<LexemeDraft['adjective']>>): void {
    this.patch({ adjective: { ...this.adjective(), ...part } });
  }

  protected setKind(value: string): void {
    const kind = value === 'phrase' ? 'phrase' : 'word';
    // Nearly every phrase is one, and the field can still be changed.
    const partOfSpeech = this.content().partOfSpeech ?? (kind === 'phrase' ? 'expression' : null);
    this.patch({ kind, partOfSpeech });
  }

  protected setLevel(value: string): void {
    this.patch({ level: oneOf(value, LEVELS) ?? null });
  }

  protected setPartOfSpeech(value: string): void {
    const partOfSpeech = oneOf(value, PARTS) ?? null;
    // With its forms in place from the start, a noun shows all it needs at once.
    this.patch(partOfSpeech === 'noun' ? { partOfSpeech, noun: this.noun() } : { partOfSpeech });
  }

  protected setAuxiliary(value: string): void {
    this.patchVerb({ auxiliary: oneOf(value, AUXILIARIES) ?? null });
  }

  protected setNoPlural(noPlural: boolean): void {
    this.patchNoun(noPlural ? { noPlural, plural: null } : { noPlural });
  }

  protected addExample(): void {
    this.patch({ examples: [...this.content().examples, newExample()] });
  }

  protected patchExample(id: string, part: Partial<LexemeExample>): void {
    this.patch({
      examples: this.content().examples.map((example) => (example.id === id ? { ...example, ...part } : example))
    });
  }

  /** `box` is the moved example: its buttons may be gone in the new place, so it takes the focus itself. */
  protected moveExample(index: number, by: 1 | -1, box: HTMLElement): void {
    const examples = [...this.content().examples];
    const [example] = examples.splice(index, 1);
    if (!example) return;
    examples.splice(index + by, 0, example);
    this.patch({ examples });
    this.focusLater(() => box);
  }

  protected removeExample(id: string): void {
    this.patch({ examples: this.content().examples.filter((example) => example.id !== id) });
    this.focusLater(() => this.add()?.nativeElement);
  }

  /** The message for a field: only after a try, and only while it is true. */
  protected errorOf(code: LexemeIssueCode): string | null {
    return this.checked() && this.errors().some((issue) => issue.code === code) ? TEXTS.issues[code] : null;
  }

  protected mediaError(url: string | null): string | null {
    return this.mediaChecked() && !isMediaUrl(url) ? TEXTS.editor.mediaInvalid : null;
  }

  // ---- Saving ----

  protected save(): Promise<void> {
    return this.run(async () => {
      if (!this.dirty()) return 'unchanged';
      if (!this.mediaIsValid()) return 'media';
      await this.persist();
      // Typed while it was being saved: that part is still unsaved.
      return this.dirty() ? null : 'saved';
    });
  }

  protected markReady(): Promise<void> {
    return this.run(async () => {
      const before = this.word();
      if (!this.dirty() && !before?.hasDraft) {
        // An empty form is not worth a word in the database, but it may say what it needs.
        if (!before) this.checked.set(true);
        return 'unchanged';
      }
      if (!this.mediaIsValid()) return 'media';

      const word = before && !this.dirty() ? await this.recheck(before) : await this.persist();
      this.checked.set(true);
      if (hasErrors(word.issues)) {
        // The API may know a duplicate that was added since the list was loaded.
        void this.store.load();
        return 'incomplete';
      }
      this.accept(await this.api.markReady(word.id, word.version), this.saved());
      this.checked.set(false);
      return this.dirty() ? null : 'ready';
    });
  }

  protected discard(): Promise<void> {
    const word = this.word();
    const question = word && !word.ready ? TEXTS.editor.confirmDelete : TEXTS.editor.confirmDiscard;
    if (!confirm(question)) return Promise.resolve();

    return this.run(async () => {
      if (word?.hasDraft) await this.api.discardDraft(word.id, word.version);
      if (!word?.ready) {
        if (word) this.store.remove(word.id);
        await this.moveTo(['/words']);
        return null;
      }
      this.show(await this.api.word(word.id));
      return 'discarded';
    });
  }

  /** Nothing leaves the screen before the answer is there. */
  protected reload(): Promise<void> {
    if (!this.loaded()) return this.open(this.id());
    if (this.dirty() && !confirm(TEXTS.editor.confirmReload)) return Promise.resolve();
    return this.run(async () => {
      this.show(await this.api.word(this.id()));
      return null;
    });
  }

  /** One change at a time, and one place that turns an error into a message. */
  private async run(action: () => Promise<Outcome | null>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.failure.set(null);
    this.outcome.set(null);
    try {
      this.outcome.set(await action());
      // The list of what is missing appears far from the button on a narrow screen.
      if (this.outcome() === 'incomplete' || this.outcome() === 'media') {
        this.focusLater(() => this.result()?.nativeElement);
      }
    } catch (error) {
      this.failure.set(failureOf(error));
    } finally {
      this.busy.set(false);
    }
  }

  /** Mistakes the API found before may be corrected by now: the duplicate was renamed, for example. */
  private async recheck(word: AdminLexeme): Promise<AdminLexeme> {
    if (!hasErrors(word.issues)) return word;
    const now = await this.api.word(word.id);
    // Changed elsewhere: the old version makes the API answer with a conflict.
    if (now.version !== word.version) return { ...word, issues: [] };
    this.accept(now, this.saved());
    return now;
  }

  private async persist(): Promise<AdminLexeme> {
    const sent = this.content();
    const before = this.word();
    const word = before
      ? await this.api.saveDraft(before.id, before.version, sent)
      : await this.api.create(sent);
    this.accept(word, sent);

    if (!before) await this.moveTo(['/words', word.id], true);
    return word;
  }

  private async moveTo(path: string[], replaceUrl = false): Promise<void> {
    this.settling = true;
    await this.router
      // Replaced means the same page: it does not scroll to the top.
      .navigate(path, { replaceUrl, queryParamsHandling: 'preserve', scroll: replaceUrl ? 'manual' : undefined })
      .finally(() => (this.settling = false));
  }

  /** `saved` is what was sent, so text typed in the meantime still counts as unsaved. */
  private accept(word: AdminLexeme, saved: LexemeDraft): void {
    this.word.set(word);
    this.saved.set(saved);
    this.store.replace(word);
  }

  private show(word: AdminLexeme): void {
    this.accept(word, word.content);
    this.content.set(word.content);
    this.checked.set(false);
    this.mediaChecked.set(false);
  }

  private async open(id: string): Promise<void> {
    // A new word that has just got its address is already here.
    if (this.word()?.id === id) return;
    this.word.set(null);
    this.saved.set(EMPTY_DRAFT);
    this.content.set(EMPTY_DRAFT);
    this.failure.set(null);
    this.outcome.set(null);
    this.checked.set(false);
    this.mediaChecked.set(false);
    if (id === NEW) return;

    try {
      const word = await this.api.word(id);
      if (this.id() === id) this.show(word);
    } catch (error) {
      if (this.id() === id) this.failure.set(failureOf(error));
    }
  }

  private mediaIsValid(): boolean {
    this.mediaChecked.set(true);
    const { imageUrl, audioUrl } = this.content();
    return isMediaUrl(imageUrl) && isMediaUrl(audioUrl);
  }

  /** The target is looked up after the page has changed. */
  private focusLater(target: () => HTMLElement | undefined): void {
    afterNextRender(() => target()?.focus(), { injector: this.injector });
  }
}
