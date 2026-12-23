import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { OptionalLocalePipe, UnitIdPipe } from './pipes.js';

describe('OptionalLocalePipe', () => {
  const pipe = new OptionalLocalePipe();

  it.each(['ru', 'en', 'de', 'pt-BR'])('accepts %s', (value) => {
    expect(pipe.transform(value)).toBe(value);
  });

  it('passes undefined through', () => {
    expect(pipe.transform(undefined)).toBeUndefined();
  });

  it.each(['', 'english', 'EN', 'e', 'en_US', 'ru;drop', 'en-br'])('rejects %j', (value) => {
    expect(() => pipe.transform(value)).toThrow(BadRequestException);
  });
});

describe('UnitIdPipe', () => {
  const pipe = new UnitIdPipe();

  it('accepts unit ids', () => {
    expect(pipe.transform('day-15')).toBe('day-15');
  });

  it.each(['', '-x', 'a b', 'a/b', '../x', 'x'.repeat(65)])('rejects %j', (value) => {
    expect(() => pipe.transform(value)).toThrow(BadRequestException);
  });
});
