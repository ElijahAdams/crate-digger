import { Camelot } from './types';

// Create a map of the key and scale related to the camelot value. Ab-minor = 1A
const KEYMAP = new Map<string, Camelot>();
const MINOR = ['Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
const MAJOR = ['B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E'];

for (let i = 0; i < MINOR.length; i++) {
  const camelotValue = `${i + 1}A`;
  KEYMAP.set(`${MINOR[i].toLowerCase()}-minor`, camelotValue as Camelot);
}

for (let i = 0; i < MAJOR.length; i++) {
  const camelotValue = `${i + 1}B`;
  KEYMAP.set(`${MAJOR[i].toLowerCase()}-major`, camelotValue as Camelot);
}

// In music the black keys can be denoted differently depending on the scale. i.e. A# = Bb
KEYMAP.set('g#-minor', '1A');
KEYMAP.set('d#-minor', '2A');
KEYMAP.set('a#-minor', '3A');
KEYMAP.set('gb-minor', '11A');
KEYMAP.set('db-minor', '12A');

KEYMAP.set('gb-major', '2B');
KEYMAP.set('c#-major', '3B');
KEYMAP.set('g#-major', '4B');
KEYMAP.set('d#-major', '5B');
KEYMAP.set('a#-major', '6B');

export function toCamelot(key: string): Camelot | undefined {
  return KEYMAP.get(key.toLowerCase().trim());
}

export function getCompatibleKeys(currentKey: Camelot): Camelot[] {
  const camelotMax = 12;
  const response: Camelot[] = [currentKey];

  // current key's letter and nunmber for finding adjacent keys
  const camelotKeyNumber = parseInt(currentKey);
  const camelotKeyLetter = currentKey.at(-1);

  const leftKeyNumber = ((camelotKeyNumber + 10) % camelotMax) + 1;
  const rightKeyNumber = (camelotKeyNumber % camelotMax) + 1;
  const oppositeLetter = camelotKeyLetter === 'A' ? 'B' : 'A';

  const leftKey: Camelot = `${leftKeyNumber}${camelotKeyLetter}` as Camelot;
  const rightKey: Camelot = `${rightKeyNumber}${camelotKeyLetter}` as Camelot;

  response.push(leftKey, rightKey, `${camelotKeyNumber}${oppositeLetter}` as Camelot);
  return response;
}
