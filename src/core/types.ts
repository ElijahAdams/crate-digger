export type Camelot = `${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12}${'A' | 'B'}`;
export type Track = {
  id: string;
  path: string;
  artist: string;
  title: string;
  genre?: string;
  key?: Camelot;
  energy?: number;
  durationSec: number;
  description?: string;
  source: 'analysis' | 'user';
  bpm: number;
  keyStrength: number;
  bpmConfidence: number;
};

export type AnalysisResults = {
  key: string;
  scale: string;
  keyStrength: number;
  camelotKey?: Camelot;
  bpm: number;
  bpmConfidence: number;
};
