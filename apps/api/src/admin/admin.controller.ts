import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { AdminLexeme, ContentRelease, LexemeDraft, ReleasePreview } from '@o-servus/shared';
import { errorSchema } from '../common/openapi-schemas.js';
import { AdminAccessGuard } from './admin-access.guard.js';
import {
  adminLexemeSchema,
  blockedErrorSchema,
  createBody,
  incompleteErrorSchema,
  malformedErrorSchema,
  noteBody,
  previewSchema,
  releaseSchema,
  saveBody,
  versionBody,
} from './admin.openapi.js';
import { BodyPipe, createSchema, LexemeIdPipe, publishSchema, saveSchema, versionSchema } from './admin.schemas.js';
import { AdminService } from './admin.service.js';

const conflict = { description: 'The word was changed elsewhere since it was read.', schema: errorSchema };
const notFound = { description: 'No such word.', schema: errorSchema };
const malformed = { description: 'Malformed id or body; the message names the fields.', schema: malformedErrorSchema };

@ApiTags('admin')
@ApiForbiddenResponse({ description: 'Called from another page or by another host name.', schema: errorSchema })
@ApiServiceUnavailableResponse({ description: 'Database down or content not loaded.', schema: errorSchema })
@UseGuards(AdminAccessGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly service: AdminService) {}

  @Get('lexemes')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ description: 'Every word with its draft and gaps.', schema: { type: 'array', items: adminLexemeSchema } })
  findLexemes(): Promise<AdminLexeme[]> {
    return this.service.findLexemes();
  }

  @Get('lexemes/:id')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ schema: adminLexemeSchema })
  @ApiBadRequestResponse(malformed)
  @ApiNotFoundResponse(notFound)
  findLexeme(@Param('id', LexemeIdPipe) id: string): Promise<AdminLexeme> {
    return this.service.findLexeme(id);
  }

  @Post('lexemes')
  @ApiBody({ schema: createBody })
  @ApiCreatedResponse({ description: 'A new word, as a draft.', schema: adminLexemeSchema })
  @ApiBadRequestResponse(malformed)
  createDraft(@Body(new BodyPipe(createSchema)) body: { content: LexemeDraft }): Promise<AdminLexeme> {
    return this.service.createDraft(body.content);
  }

  @Put('lexemes/:id/draft')
  @ApiBody({ schema: saveBody })
  @ApiOkResponse({ schema: adminLexemeSchema })
  @ApiBadRequestResponse(malformed)
  @ApiNotFoundResponse(notFound)
  @ApiConflictResponse(conflict)
  saveDraft(
    @Param('id', LexemeIdPipe) id: string,
    @Body(new BodyPipe(saveSchema)) body: { content: LexemeDraft; version: number },
  ): Promise<AdminLexeme> {
    return this.service.saveDraft(id, body.version, body.content);
  }

  @Delete('lexemes/:id/draft')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'The draft is gone; a word that was never ready is gone with it.' })
  @ApiBadRequestResponse(malformed)
  @ApiNotFoundResponse(notFound)
  @ApiConflictResponse(conflict)
  discardDraft(
    @Param('id', LexemeIdPipe) id: string,
    @Query('version', ParseIntPipe) version: number,
  ): Promise<void> {
    return this.service.discardDraft(id, version);
  }

  @Post('lexemes/:id/ready')
  @HttpCode(200)
  @ApiBody({ schema: versionBody })
  @ApiOkResponse({ description: 'The word goes into the next release.', schema: adminLexemeSchema })
  @ApiBadRequestResponse(malformed)
  @ApiNotFoundResponse(notFound)
  @ApiConflictResponse(conflict)
  @ApiUnprocessableEntityResponse({ description: 'The word is not complete; `issues` says why.', schema: incompleteErrorSchema })
  markReady(
    @Param('id', LexemeIdPipe) id: string,
    @Body(new BodyPipe(versionSchema)) body: { version: number },
  ): Promise<AdminLexeme> {
    return this.service.markReady(id, body.version);
  }

  @Get('releases')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ description: 'Newest first.', schema: { type: 'array', items: releaseSchema } })
  findReleases(): Promise<ContentRelease[]> {
    return this.service.findReleases();
  }

  @Get('releases/preview')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ description: 'What the next release would change on the site.', schema: previewSchema })
  previewRelease(): Promise<ReleasePreview> {
    return this.service.previewRelease();
  }

  @Post('releases')
  @ApiBody({ schema: noteBody })
  @ApiCreatedResponse({ description: 'Published: the site shows this release now.', schema: releaseSchema })
  @ApiBadRequestResponse(malformed)
  @ApiConflictResponse({ description: 'Nothing has changed since the last release.', schema: errorSchema })
  @ApiUnprocessableEntityResponse({ description: 'Some words are not complete; `blocked` lists them.', schema: blockedErrorSchema })
  publish(@Body(new BodyPipe(publishSchema)) body: { note: string }): Promise<ContentRelease> {
    return this.service.publish(body.note);
  }
}
