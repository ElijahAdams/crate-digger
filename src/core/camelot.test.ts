import { describe, expect, test } from 'vitest';
import { getCompatibleKeys, toCamelot } from './camelot';

describe('getCompatibleKeys', () => {
  test.each([
    ['1A', ['1A', '12A', '2A', '1B']], // wraps left
    ['12A', ['12A', '11A', '1A', '12B']], // wraps right
    ['8A', ['8A', '7A', '9A', '8B']], // middle
    ['1B', ['1B', '12B', '2B', '1A']], // major ring, wraps left
    ['12B', ['12B', '11B', '1B', '12A']] // major ring, wraps right
  ] as const)('%s', (key, expected) => {
    expect(getCompatibleKeys(key)).toEqual(expected);
  });
});

describe('toCamelot', () => {
  test.each([
    // minor
    ['Ab-minor', '1A'],
    ['Eb-minor', '2A'],
    ['Bb-minor', '3A'],
    ['F-minor', '4A'],
    ['C-minor', '5A'],
    ['G-minor', '6A'],
    ['D-minor', '7A'],
    ['A-minor', '8A'],
    ['E-minor', '9A'],
    ['B-minor', '10A'],
    ['F#-minor', '11A'],
    ['C#-minor', '12A'],
    // major
    ['B-major', '1B'],
    ['F#-major', '2B'],
    ['Db-major', '3B'],
    ['Ab-major', '4B'],
    ['Eb-major', '5B'],
    ['Bb-major', '6B'],
    ['F-major', '7B'],
    ['C-major', '8B'],
    ['G-major', '9B'],
    ['D-major', '10B'],
    ['A-major', '11B'],
    ['E-major', '12B'],
    // twin spellings
    ['G#-minor', '1A'],
    ['D#-minor', '2A'],
    ['A#-minor', '3A'],
    ['Gb-minor', '11A'],
    ['Db-minor', '12A'],
    ['Gb-major', '2B'],
    ['C#-major', '3B'],
    ['G#-major', '4B'],
    ['D#-major', '5B'],
    ['A#-major', '6B'],
    // casing and whitespace
    ['ab-MINOR', '1A'],
    ['  C-major  ', '8B']
  ])('%s → %s', (input, expected) => {
    expect(toCamelot(input)).toBe(expected);
  });

  test.each(['', 'h-minor', 'c-dorian', 'C'])('returns undefined for %j', (input) => {
    expect(toCamelot(input)).toBeUndefined();
  });
});
