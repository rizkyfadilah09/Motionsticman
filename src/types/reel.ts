export type EnvTheme =
  | 'sunny_sky'
  | 'ocean'
  | 'space'
  | 'lab'
  | 'volcano'
  | 'forest'
  | 'weather'
  | 'human_body'
  | 'garden_underground'
  | 'desert_dinosaurs'
  | 'rainbow_meadow'
  | 'polar_ice'
  | 'city_street'
  | 'kitchen_science'
  | 'river_water_cycle'
  | 'outer_solar_system'
  | 'microscopic_world'
  | 'music_sound_waves';

export type DiagramType =
  | 'none'
  | 'water_cycle'
  | 'light_prism'
  | 'volcano_cross_section'
  | 'photosynthesis'
  | 'atom_orbit'
  | 'solar_orbit'
  | 'sound_wave'
  | 'magnet_field'
  | 'convection_heat'
  | 'food_chain'
  | 'heart_circulation'
  | 'scale_comparison';

export type PropType =
  | 'planet_saturn'
  | 'earth'
  | 'moon'
  | 'sun'
  | 'star'
  | 'rocket'
  | 'atom'
  | 'dna'
  | 'flask_bubbling'
  | 'beaker'
  | 'test_tube'
  | 'microscope'
  | 'telescope'
  | 'magnifying_glass'
  | 'lightbulb'
  | 'volcano_mini'
  | 'cloud'
  | 'raindrop'
  | 'lightning'
  | 'rainbow'
  | 'heart'
  | 'leaf'
  | 'seed'
  | 'magnet'
  | 'battery'
  | 'thermometer'
  | 'apple'
  | 'fish'
  | 'book'
  | 'clock'
  | 'gear'
  | 'bubble'
  | 'snowflake'
  | 'penguin';

export type PropAnimation = 'float' | 'bounce' | 'spin' | 'pulse' | 'wobble' | 'rise';

export type SfxType =
  | 'pop'
  | 'whoosh'
  | 'boing'
  | 'sparkle'
  | 'wow'
  | 'boom'
  | 'ding'
  | 'bubbles'
  | 'zap'
  | 'chime';

export type Expression =
  | 'happy'
  | 'curious'
  | 'amazed'
  | 'thinking'
  | 'shocked'
  | 'laugh'
  | 'proud'
  | 'sleepy'
  | 'excited'
  | 'idea'
  | 'confused'
  | 'wink'
  | 'determined';

export type HatType =
  | 'none'
  | 'scientist_hair'
  | 'goggles'
  | 'cap'
  | 'explorer'
  | 'astronaut'
  | 'glasses'
  | 'crown'
  | 'bow'
  | 'headband'
  | 'wizard';

export type CharacterPose =
  | 'wave'
  | 'point_up'
  | 'point_right'
  | 'jump'
  | 'think'
  | 'cheer'
  | 'explain'
  | 'hold'
  | 'walk'
  | 'surprised'
  | 'high_five'
  | 'point_at_friend'
  | 'shrug'
  | 'salute'
  | 'listen'
  | 'run'
  | 'celebrate'
  | 'look_up';

export type InteractionType =
  | 'none'
  | 'high_five'
  | 'debate'
  | 'show_and_tell'
  | 'celebrate'
  | 'compare';

export type BubbleType = 'none' | 'exclaim' | 'question' | 'idea' | 'star' | 'music' | 'heart';

export type CameraMove =
  | 'push_in'
  | 'pull_out'
  | 'pan_left'
  | 'pan_right'
  | 'bounce_zoom'
  | 'float';

export type TransitionType = 'whip' | 'cut';

export type VoiceActor = 'Puck' | 'Kore' | 'Zephyr' | 'Fenrir' | 'Charon';

export interface StickCharacter {
  id: string;
  name: string;
  x: number; // 0..1 of 1080 width
  y: number; // 0..1 of 1920 height (ground anchor)
  scale: number;
  shirtColor: string;
  shoeColor: string;
  hat: HatType;
  expression: Expression;
  pose: CharacterPose;
  facing: 'left' | 'right';
  bubble?: BubbleType;
  speaking?: boolean;
}

export interface SceneProp {
  id: string;
  type: PropType;
  x: number; // 0..1
  y: number; // 0..1
  scale: number;
  animation: PropAnimation;
  label?: string;
}

export interface SfxCue {
  id: string;
  type: SfxType;
  offsetRatio: number; // 0..1 within scene
}

export interface WordTiming {
  word: string;
  start: number; // seconds relative to scene start
  end: number;   // seconds relative to scene start
}

export interface ReelScene {
  id: string;
  title: string;
  narration: string;
  says: string[];
  env: EnvTheme;
  diagram?: DiagramType;
  interaction?: InteractionType;
  illustrationSubject?: string;
  illustrationSvg?: string;
  cameraMove: CameraMove;
  transition: TransitionType;
  kineticTag: string;
  impactAt: number; // 0 = none, 0.1..0.9 fraction
  accentColor: string;
  start?: number;
  end?: number;
  duration: number;
  characters: StickCharacter[];
  props: SceneProp[];
  sfx: SfxCue[];
  audioBase64?: string;
  audioDuration?: number;
  wordTimings?: WordTiming[];
}

export interface ReelProject {
  id: string;
  title: string;
  hookQuestion: string;
  fullNarration?: string;
  followCta?: string;
  scienceFactSummary: string;
  language: 'id' | 'en';
  ageGroup: '5-7' | '8-10' | '10-12';
  targetDuration?: number;
  transcript?: string;
  uploadedAudioName?: string;
  uploadedAudioDuration?: number;
  isAudioAligned?: boolean;
  voice: VoiceActor;
  musicVolume: number; // 0..1
  sfxVolume: number;   // 0..1
  voiceVolume: number; // 0..1
  autoSfx: boolean;
  showCaptions: boolean;
  updatedAt: number;
  scenes: ReelScene[];
}

export interface TimedSceneSpan {
  scene: ReelScene;
  index: number;
  start: number;
  end: number;
}

export interface QaIssue {
  id: string;
  level: 'pass' | 'warn' | 'fail';
  rule: string;
  detail: string;
  sceneIndex?: number;
}
