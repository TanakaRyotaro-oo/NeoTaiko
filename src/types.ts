export type GameScreen = 'TITLE' | 'SONG_SELECT' | 'PLAYING' | 'RESULTS';

export type DifficultyLevel = 'EASY' | 'NORMAL' | 'HARD';

export type NoteType = 'DON' | 'KAT' | 'BIG_DON' | 'BIG_KAT' | 'DRUMROLL';

export interface Note {
  id: string;
  time: number; // Target timestamp in milliseconds from song start
  type: NoteType;
  hit: boolean;
  hitQuality: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS' | null;
  duration?: number; // for DRUMROLL, length in milliseconds
  drumrollHits?: number; // counts hits for drumroll
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  size: number;
  life: number;
}

export interface KeyState {
  pressed: boolean;
  pulse: number; // for animations
}

export interface Song {
  id: string;
  title: string;
  subtitle: string;
  genre: string;
  bpm: number;
  duration: number; // seconds
  color: string; // Theme color (neon pink, neon blue, neon green etc.)
  composer: string;
}

export interface GameStats {
  score: number;
  highScore: number;
  maxCombo: number;
  currentCombo: number;
  perfectCount: number;
  greatCount: number;
  goodCount: number;
  missCount: number;
  totalNotes: number;
  soulGauge: number; // 0 to 100, above 75 is "Cleared" (soul status equivalent)
}

export interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
}
