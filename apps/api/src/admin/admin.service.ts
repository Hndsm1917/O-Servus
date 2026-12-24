import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type {
  AdminLexeme,
  ContentRelease,
  Lexeme,
  LexemeDraft,
  LexemeIssue,
  LexiconResponse,
  ReleasePreview,
  Unit,
} from '@o-servus/shared';
import { writeLexeme } from '../database/content-writer.js';
import { currentLexicon, currentUnits } from '../database/snapshot.js';
import { LexiconRepository } from '../lexicon/lexicon.repository.js';
import { UnitsRepository } from '../units/units.repository.js';
import { AdminRepository, type StoredDraft, type Trx } from './admin.repository.js';
import { toDraft, toLexeme } from './draft.mapper.js';
import { hasErrors, lexemeIssues } from './lexeme-rules.js';
import { diffById, isEmpty } from './release-diff.js';

/** Everything the editor works on, as one request sees it. */
interface Workspace {
  lexicon: LexiconResponse;
  units: Unit[];
  drafts: StoredDraft[];
  versions: Map<string, number>;
}

const keyOf = (headword: string, partOfSpeech: string | null) => `${headword.trim()}\u0000${partOfSpeech}`;

@Injectable()
export class AdminService {
  constructor(
    private readonly repository: AdminRepository,
    private readonly lexicon: LexiconRepository,
    private readonly units: UnitsRepository,
  ) {}

  findLexemes(): Promise<AdminLexeme[]> {
    return this.repository.read(async (trx) => this.describe(await this.load(trx)));
  }

  findLexeme(id: string): Promise<AdminLexeme> {
    return this.repository.read((trx) => this.describeOne(trx, id));
  }

  createDraft(content: LexemeDraft): Promise<AdminLexeme> {
    return this.change(async (trx) => {
      const id = randomUUID();
      await this.repository.saveDraft(trx, id, content);
      await this.repository.raiseVersion(trx, id);
      return this.describeOne(trx, id);
    });
  }

  saveDraft(id: string, version: number, content: LexemeDraft): Promise<AdminLexeme> {
    return this.change(async (trx) => {
      this.assertVersion(await this.describeOne(trx, id), version);
      await this.repository.saveDraft(trx, id, content);
      await this.repository.raiseVersion(trx, id);
      return this.describeOne(trx, id);
    });
  }

  /** Back to the ready word; a word that was never ready disappears. */
  discardDraft(id: string, version: number): Promise<void> {
    return this.change(async (trx) => {
      this.assertDraft(await this.describeOne(trx, id), version);
      await this.repository.deleteDraft(trx, id);
      await this.repository.raiseVersion(trx, id);
    });
  }

  markReady(id: string, version: number): Promise<AdminLexeme> {
    return this.change(async (trx) => {
      const { lexicon, ...workspace } = await this.load(trx);
      const word = this.pick(this.describe({ lexicon, ...workspace }), id);
      this.assertDraft(word, version);
      if (hasErrors(word.issues)) {
        throw new UnprocessableEntityException({
          statusCode: 422,
          message: 'The word is not complete',
          issues: word.issues,
        });
      }
      const lexeme = toLexeme(id, word.content, word.dayIds);
      if (await this.repository.hasForeignExample(trx, id, lexeme.examples.map((example) => example.id))) {
        throw new BadRequestException('The id of an example belongs to another word');
      }
      await writeLexeme(trx, lexeme, lexicon.locale, await this.repository.findPosition(trx, id));
      await this.repository.deleteDraft(trx, id);
      await this.repository.raiseVersion(trx, id);
      return this.describeOne(trx, id);
    });
  }

  findReleases(): Promise<ContentRelease[]> {
    return this.repository.read((trx) => this.repository.findReleases(trx));
  }

  previewRelease(): Promise<ReleasePreview> {
    return this.repository.read(async (trx) => this.compare(trx, await this.load(trx)));
  }

  publish(note: string): Promise<ContentRelease> {
    return this.change(async (trx) => {
      const workspace = await this.load(trx);
      const { blocked, lexemes, units } = await this.compare(trx, workspace);
      if (blocked.length > 0) {
        throw new UnprocessableEntityException({ statusCode: 422, message: 'Some words are not complete', blocked });
      }
      if (isEmpty(lexemes) && isEmpty(units)) throw new ConflictException('Nothing has changed since the last release');

      await this.repository.insertRelease(trx, note.trim(), workspace.lexicon, workspace.units);
      const [release] = await this.repository.findReleases(trx);
      if (!release) throw new Error('The release was not stored');
      return release;
    });
  }

  /**
   * The first change keeps the seeded course as a release. From then on learners
   * read releases only, and the next one is compared with what they see now. The
   * releases decide and not the mark of an edit: a step down and up again deletes
   * them and keeps the mark, and without a release nothing could be published.
   */
  private change<T>(work: (trx: Trx) => Promise<T>): Promise<T> {
    return this.repository.change(async (trx) => {
      if ((await this.repository.findReleases(trx)).length === 0) {
        const { lexicon, units } = await this.load(trx);
        await this.repository.insertRelease(trx, 'Before the first edit', lexicon, units);
      }
      return work(trx);
    });
  }

  private async load(trx: Trx): Promise<Workspace> {
    const lexicon = await this.lexicon.readTables(trx);
    if (!lexicon) throw new ServiceUnavailableException('Content not loaded (run db:seed)');
    return {
      lexicon,
      units: await this.units.readTables(trx),
      drafts: await this.repository.findDrafts(trx),
      versions: await this.repository.findVersions(trx),
    };
  }

  private async describeOne(trx: Trx, id: string): Promise<AdminLexeme> {
    return this.pick(this.describe(await this.load(trx)), id);
  }

  private pick(words: AdminLexeme[], id: string): AdminLexeme {
    const word = words.find((candidate) => candidate.id === id);
    if (!word) throw new NotFoundException(`Word "${id}" not found`);
    return word;
  }

  /** Ready words in their order, each with its draft on top, then the new ones. */
  private describe({ lexicon, drafts, versions }: Workspace): AdminLexeme[] {
    const draftById = new Map(drafts.map((draft) => [draft.id, draft]));
    const readyIds = new Set(lexicon.lexemes.map(({ id }) => id));
    const words = [
      ...lexicon.lexemes.map((lexeme) => {
        const draft = draftById.get(lexeme.id);
        return {
          id: lexeme.id,
          content: draft?.content ?? toDraft(lexeme),
          hasDraft: draft !== undefined,
          ready: true,
          dayIds: lexeme.dayIds,
        };
      }),
      ...drafts
        .filter(({ id }) => !readyIds.has(id))
        .map(({ id, content }) => ({ id, content, hasDraft: true, ready: false, dayIds: [] })),
    ];
    const findDuplicate = this.duplicateFinder(lexicon.lexemes, drafts);
    return words.map((word) => ({
      ...word,
      version: versions.get(word.id) ?? 0,
      issues: [...findDuplicate(word.id, word.content), ...lexemeIssues(word.content, word.dayIds)],
    }));
  }

  /**
   * The database takes a word and part of speech only once. Against a ready word
   * that is an error; two drafts with the same word may still go different ways.
   */
  private duplicateFinder(ready: Lexeme[], drafts: StoredDraft[]) {
    const readyIdByKey = new Map(ready.map((word) => [keyOf(word.headword, word.partOfSpeech), word.id]));
    const draftIdsByKey = new Map<string, string[]>();
    for (const { id, content } of drafts) {
      const key = keyOf(content.headword, content.partOfSpeech);
      draftIdsByKey.set(key, [...(draftIdsByKey.get(key) ?? []), id]);
    }
    return (id: string, { headword, partOfSpeech }: LexemeDraft): LexemeIssue[] => {
      if (!headword.trim() || !partOfSpeech) return [];
      const key = keyOf(headword, partOfSpeech);
      const readyId = readyIdByKey.get(key);
      if (readyId && readyId !== id) return [{ code: 'duplicate', severity: 'error', lexemeId: readyId }];
      const draftId = draftIdsByKey.get(key)?.find((other) => other !== id);
      return draftId ? [{ code: 'duplicate', severity: 'warning', lexemeId: draftId }] : [];
    };
  }

  private async compare(trx: Trx, { lexicon, units, drafts }: Workspace): Promise<ReleasePreview> {
    // Before the first edit there is no release: the site shows these very words.
    const [published, publishedUnits] = [await currentLexicon(trx), await currentUnits(trx)];
    return {
      lexemes: diffById((published ?? lexicon).lexemes, lexicon.lexemes, ['dayIds']),
      units: diffById(publishedUnits ?? units, units),
      blocked: lexicon.lexemes
        .map((lexeme) => ({
          id: lexeme.id,
          headword: lexeme.headword,
          issues: lexemeIssues(lexeme, lexeme.dayIds).filter(({ severity }) => severity === 'error'),
        }))
        .filter(({ issues }) => issues.length > 0),
      drafts: drafts.length,
    };
  }

  private assertVersion(word: AdminLexeme, version: number): void {
    if (word.version !== version) {
      throw new ConflictException('The word was changed elsewhere, load it again');
    }
  }

  private assertDraft(word: AdminLexeme, version: number): void {
    this.assertVersion(word, version);
    if (!word.hasDraft) throw new ConflictException('The word has no draft');
  }
}
