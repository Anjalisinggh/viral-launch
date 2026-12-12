// The storyboard.json schema. Field-by-field docs: references/storyboard-format.md.

export type Transition = 'cut' | 'fade' | 'push' | 'slide' | 'scale-up' | 'circle' | 'whip' | 'zoom' | 'wipe';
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

// ---------------------------------------------------------------- scene (3D camera + keyframed layers)
export type Ease =
  | 'linear' | 'in' | 'out' | 'inOut' | 'outQuint' | 'inOutQuint'
  | 'outExpo' | 'inExpo' | 'inOutExpo' | 'outBack' | 'spring' | 'hold';
/** [seconds from the shot's start, value, ease of the move arriving at this key (default inOut)] */
export type Key = [t: number, v: number, ease?: Ease];
/** A fixed value, or keyframes. */
export type Track = number | Key[];

export interface Camera {
  /** perspective distance in px (default 1800); lower = wider lens, stronger depth */
  persp?: Track;
  /** pan (px) */
  x?: Track;
  y?: Track;
  /** dolly: positive moves the camera into the scene (px) */
  z?: Track;
  /** orbit around the point the camera looks at (deg) */
  rx?: Track;
  ry?: Track;
  rz?: Track;
  /** handheld wobble amplitude (px) */
  shake?: Track;
}

export type TextAnim = 'rise' | 'fall' | 'flip' | 'blur' | 'scale' | 'track' | 'slide' | 'type' | 'fade';

export interface SceneLayer {
  type: 'media' | 'text' | 'box' | 'html' | 'group' | 'field';
  /** visible only between these local times */
  on?: [number, number];
  /** stays put while the camera moves (titles over a 3D scene); drawn above the world */
  fixed?: boolean;
  /** position from the frame centre (px); z towards the viewer */
  x?: Track; y?: Track; z?: Track;
  /** rotation (deg) */
  rx?: Track; ry?: Track; rz?: Track;
  /** scale, and per-axis scale */
  s?: Track; sx?: Track; sy?: Track;
  /** opacity 0–1 */
  o?: Track;
  /** blur (px) */
  blur?: Track;
  /** reveal 0 → 1 from one edge */
  clip?: Track;
  clipFrom?: 'left' | 'right' | 'top' | 'bottom' | 'center';
  w?: number; h?: number; radius?: number;
  /** soft drop shadow */
  shadow?: boolean;
  /** fill (box), text colour (text) */
  color?: string;
  /** extra CSS on the layer box */
  style?: string;
  cls?: string;
  // media
  src?: string;
  fit?: 'cover' | 'contain';
  focus?: string;
  frame?: 'none' | 'phone' | 'browser' | 'laptop';
  url?: string;
  start?: number;
  rate?: number;
  // text
  text?: string;
  size?: number;
  weight?: number;
  font?: 'sans' | 'serif';
  tracking?: number;
  leading?: number;
  align?: 'left' | 'center' | 'right';
  anim?: TextAnim;
  split?: 'char' | 'word' | 'line';
  at?: number;
  dur?: number;
  stagger?: number;
  ease?: Ease;
  outAt?: number;
  outAnim?: TextAnim;
  count?: { from?: number; to: number; dur?: number; decimals?: number; prefix?: string; suffix?: string; ease?: Ease };
  // html
  html?: string;
  // group
  layers?: SceneLayer[];
  // field: cards scattered through a 3D volume
  items?: (string | { src: string; wide?: boolean })[];
  /** number of cards (default: one per item; items repeat) */
  cards?: number;
  /** volume the cards fill: width, height, depth (px) */
  area?: [number, number, number];
  seed?: number;
  tilt?: number;
  float?: number;
  dof?: number;
  dofMax?: number;
  focusZ?: number;
}

export interface SceneShot extends ShotBase {
  kind: 'scene';
  bg?: string;
  camera?: Camera;
  layers: SceneLayer[];
}

export type Shot = CardShot | ChatShot | MediaShot | GridShot | MontageShot | LogoShot | HtmlShot | SceneShot;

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
  /** sub-frames blended per frame for real motion blur (1 = off; 3–4 looks filmic) */
  motionBlur?: number;
  /** shutter as a fraction of a frame (0.5 = 180°) */
  shutter?: number;
  /** film look over everything */
  look?: { grain?: number; vignette?: number };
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
