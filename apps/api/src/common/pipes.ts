import { BadRequestException, type PipeTransform } from '@nestjs/common';

export const LOCALE_PATTERN = /^[a-z]{2}(-[A-Z]{2})?$/;
export const UNIT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

/** Optional `locale` query parameter: absent -> undefined, malformed -> 400. */
export class OptionalLocalePipe implements PipeTransform<string | undefined, string | undefined> {
  transform(value: string | undefined): string | undefined {
    if (value === undefined) return undefined;
    if (!LOCALE_PATTERN.test(value)) {
      throw new BadRequestException('locale must look like "en" or "pt-BR"');
    }
    return value;
  }
}

/** Path parameter that must look like a unit id (e.g. "day-15"). Existence is checked later (404). */
export class UnitIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!UNIT_ID_PATTERN.test(value)) {
      throw new BadRequestException('unitId is malformed');
    }
    return value;
  }
}
