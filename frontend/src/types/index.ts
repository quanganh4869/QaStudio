import type { MascotMood } from '../components/mascot/QuboMascot'

export type GameGenre =
  | 'Action'
  | 'Adventure'
  | 'Strategy'
  | 'Puzzle'
  | 'Racing'
  | 'Roguelike'
  | 'Survival'
  | 'Experimental'

export type GameCategory =
  | 'Singleplayer'
  | 'Atmospheric'
  | 'Fast-Paced'
  | 'Narrative'
  | 'Minimalist'

export type GameArtStyle =
  | 'Hand-drawn Indie'
  | 'Vintage Cartoon'
  | 'Cozy Watercolor'
  | 'Pixel Art'
  | 'Stylized 3D'
  | 'Neo-Noir Graphic'

export type GameMood =
  | 'Relaxing'
  | 'Cozy'
  | 'Funny'
  | 'Nostalgic'
  | 'Atmospheric'
  | 'Challenging'
  | 'Story-rich'
  | 'Fast-paced'
  | 'Creative'
  | 'Exploration'

export type GameDifficulty = 'Relaxed' | 'Balanced' | 'Challenging'
export type PlaytimeBucket = 'Short Session' | 'Medium' | 'Long Journey'
export type InputMethod = 'Keyboard' | 'Mouse' | 'Gamepad' | 'Touch'

export type ControlGroup =
  | 'Movement'
  | 'Camera'
  | 'Interaction'
  | 'Combat'
  | 'Vehicle'
  | 'Menu'
  | 'Special'

export type PreviewTheme =
  | 'velvet'
  | 'hollow'
  | 'kiln'
  | 'harbor'
  | 'redline'
  | 'cinder'
  | 'salt'
  | 'monolith'
  | 'signal'
  | 'paper'
  | 'echo'
  | 'ashfall'

export interface GameTheme {
  primaryAccent: string
  secondaryAccent: string
  texture: 'paper' | 'halftone' | 'grid' | 'grain'
  hudStyle: 'cozy' | 'vintage' | 'pixel' | 'racing' | 'survival'
  mascotLoadingMood: MascotMood
}

export interface ControlBinding {
  keys: string[]
  action: string
  group: ControlGroup
  inputType?: InputMethod
}

export interface GameScreenshot {
  id: string
  src: string
  caption: string
  kind: 'gameplay' | 'concept' | 'environment'
}

export interface GameFeature {
  title: string
  description: string
  image: string
}

export interface GameChangelogEntry {
  version: string
  date: string
  notes: string[]
}

export interface Game {
  runtime?: {
    type: 'iframe'
    url: string
    platform: 'desktop'
    requiresWebGL2: boolean
    requiresPointerLock: boolean
  }
  id: string
  slug: string
  title: string
  subtitle: string
  studio: string
  genre: GameGenre
  artStyle?: GameArtStyle
  moods: GameMood[]
  difficulty?: GameDifficulty
  playtimeBucket?: PlaytimeBucket
  gameMode: string
  categories: GameCategory[]
  shortDescription: string
  fullDescription: string[]
  thumbnail: string
  heroArt: string
  previewTheme: PreviewTheme | null
  previewVideoUrl?: string
  releaseDate: string
  releaseYear: number
  version: string
  languages: string[]
  browserReq: string
  status: 'playable' | 'upcoming'
  devices: ('Desktop' | 'Tablet' | 'Touch' | 'Gamepad')[]
  inputMethods: InputMethod[]
  controls: ControlBinding[]
  screenshots: GameScreenshot[]
  featuredIn?: 'hero' | 'featured' | 'trending' | 'new' | 'upcoming'
  playMode?: 'orbital' | 'runner' | 'signal'
  accentColor: string
  durationNote: string
  theme: GameTheme
  about: {
    role: string
    setting: string
    goal: string
    highlight: string
  }
  gameplayOverview: {
    loop: string
    objectives: string[]
    mechanics: string[]
    progression: string
  }
  howToPlay: {
    title: string
    detail: string
  }[]
  features: GameFeature[]
  tips?: {
    beginner: string[]
    advanced: string[]
    spoilerTip?: string
  }
  changelog?: GameChangelogEntry[]
  loadingTip: string
}

export interface CharacterConfig {
  name: string
  bodyType: 'lean' | 'athletic' | 'broad' | 'armored'
  face: 'sharp' | 'calm' | 'scarred' | 'masked'
  hairstyle: 'cropped' | 'swept' | 'bob' | 'tied' | 'hooded'
  hairColor: string
  skinTone: string
  eyes: 'focused' | 'amber' | 'cyber' | 'narrow'
  outfit: 'drifter-coat' | 'courier-jacket' | 'archivist-robe' | 'pilot-suit'
  accessory: 'none' | 'vermilion-scarf' | 'visor' | 'brass-earring' | 'monocle'
}

export interface PlayHistoryEntry {
  playSeconds?: number
  gameId: string
  lastPlayed: string
  sessions: number
  bestScore?: number
}

export interface UserSession {
  isAuthenticated: boolean
  email: string
  displayName?: string
  isAdmin?: boolean
  restrictedGames?: string[]
  hasCharacter: boolean
  character: CharacterConfig
  level: number
  xpPercent: number
  favorites: string[]
  library: string[]
  history: PlayHistoryEntry[]
}
