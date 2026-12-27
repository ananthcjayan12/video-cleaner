/** Plan of a "Miniature story" reel: a real-photo miniature doctor and cartoon friends on toy sets, cut on the spoken words. All times are seconds in the reel. */
export type Cutout = {
  /** Head and body layers (the same picture, split at the neck) and the picture's size. */
  head: string; body: string; w: number; h: number;
  /** Neck point the head wobbles on, as fractions of the picture. */
  neck: [number, number];
  /** The head sits behind the body: a real head whose neck goes into the collar. */
  headBehind?: boolean;
};
export type Enter = 'left' | 'right' | 'up' | 'pop' | 'march' | 'none';
export type Actor = { cut: string; at: number; until?: number; height: number; x: number; bottom?: number; enter?: Enter; flip?: boolean;
  /** Moves with the voice (this one is talking). */
  talks?: boolean;
  /** Moves with this speaker's own voice (a conversation); replaces `talks`. */
  who?: string;
  /** No movement at all from this moment: the deadpan. */
  still?: boolean; shake?: number; tilt?: number; front?: boolean };
export type Big = { text: string; at: number; until?: number; color?: string; size?: number; y?: number; x?: number; tilt?: number; enter?: 'pop' | 'slam' | 'drop'; front?: boolean };
export type Prop = { kind: 'img' | 'tag' | 'stamp' | 'check' | 'hearts' | 'spark' | 'chat' | 'counter' | 'arrow'; at: number; until?: number; x: number; y: number; w?: number; src?: string; text?: string; to?: string; toAt?: number;
  color?: string; tilt?: number; float?: boolean; front?: boolean; /** Simply there, no pop. */ instant?: boolean; items?: Array<{ text: string; at: number; ok: boolean }>; path?: { at: number; x: number; y: number; tilt?: number; seconds?: number }; big?: boolean };
/** A zoom on a point of the picture (px); `snap` cuts to it, otherwise it eases over `seconds`. */
export type Cam = { at: number; scale: number; x: number; y: number; seconds?: number; snap?: boolean };
export type Shot = { at: number; /** No captions: the big word already says it. */ quiet?: boolean; bg?: string; rays?: [string, string]; into?: 'cut' | 'whip' | 'zoom' | 'iris' | 'up'; drift?: number; actors: Actor[]; big?: Big[]; props?: Prop[]; cam?: Cam[] };
export type Caption = { from: number; to: number; /** Colour of the word being said, one per speaker. */ color?: string; words: Array<{ text: string; at: number }> };
export type MiniatureProps = { duration: number; base: string; cutouts: Record<string, Cutout>; shots: Shot[]; captions: Caption[]; /** Loudness of the voice for every frame, 0-1. */ levels: number[]; /** The same for each speaker of a conversation. */ voices?: Record<string, number[]> };
