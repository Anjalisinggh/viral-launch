// The storyboard.json schema. Field-by-field docs: references/storyboard-format.md.

export type Transition = 'cut' | 'fade' | 'push' | 'slide' | 'scale-up' | 'circle';
export type MusicMode = 'silence' | 'ticks' | 'sparse' | 'build' | 'full' | 'pad' | 'drums';
export type Cue = [time: number, sound: string, gain: number];

export interface Brand {
  bg?: string;
  dark?: string;
  ink?: string;
  onDark?: string;
  accent?: string;
  bubble?: string;
  font?: string;
  accentFont?: string;
  fontsCss?: string;
}

interface ShotBase {
  at: number;
  theme?: string;
  in?: Transition;
  circleAt?: string;
  hit?: boolean;
  background?: string;
  pixelated?: boolean;
  silent?: boolean;
}

export interface CardShot extends ShotBase {
  kind: 'card';
  text?: string;
  steps?: string[];
  stepEvery?: number;
  wordEvery?: number;
  zoom?: [number, number];
}

export interface ChatMessage {
  from: 'them' | 'me';
  text: string;
  at: number;
  typing?: number;
}

export interface ChatShot extends ShotBase {
  kind: 'chat';
  name?: string;
  messages: ChatMessage[];
  push?: { at: number; dur?: number; scale?: number; lift?: number };
}

export interface MediaShot extends ShotBase {
  kind: 'media';
  src: string;
  window?: boolean;
  aspect?: string;
  fit?: 'cover' | 'contain';
  zoom?: [number, number];
  focus?: string;
  label?: string;
  start?: number;
  rate?: number;
}

export interface Item {
  src?: string;
  text?: string;
  label?: string;
  start?: number;
  sound?: string;
}

export interface GridShot extends ShotBase {
  kind: 'grid';
  items: (string | Item)[];
  cols?: number;
  rows?: number;
  gap?: number;
  radius?: number;
}

export interface MontageShot extends ShotBase {
  kind: 'montage';
  items: (string | Item)[];
  each?: number;
  full?: boolean;
}

export interface LogoShot extends ShotBase {
  kind: 'logo';
  src?: string;
  text?: string;
  sub?: string;
  subAt?: number;
}

export interface HtmlShot extends ShotBase {
  kind: 'html';
  html: string;
}

export type Shot = CardShot | ChatShot | MediaShot | GridShot | MontageShot | LogoShot | HtmlShot;

export interface VoiceLine {
  at: number;
  say: string;
  caption?: string;
  dur?: number;
  speed?: number;
}

export interface Storyboard {
  title?: string;
  size?: [number, number];
  fps?: number;
  duration?: number;
  bpm?: number;
  drift?: number;
  brand?: Brand;
  shots: Shot[];
  cues?: [number, string, number?][];
  music?: { sections?: { at: number; mode: MusicMode }[]; file?: string | null };
  voice?: VoiceLine[];
}

/** One caption line, as voiceover.py writes it to out/vo.json. */
export interface VoTiming {
  start: number;
  dur: number;
  show: string;
}
