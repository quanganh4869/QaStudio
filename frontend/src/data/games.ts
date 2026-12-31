import type { Game, GameArtStyle, GameGenre, GameMood } from '../types'
import { daNang } from './daNang'
import { chieuNayDaBong } from './chieuNayDaBong'
import { neoArcadia } from './neoArcadia'

export const GENRES: GameGenre[] = [
  'Action',
  'Adventure',
  'Strategy',
  'Puzzle',
  'Racing',
  'Roguelike',
  'Survival',
  'Experimental',
]

export const ART_STYLES: GameArtStyle[] = [
  'Hand-drawn Indie',
  'Vintage Cartoon',
  'Cozy Watercolor',
  'Pixel Art',
  'Stylized 3D',
  'Neo-Noir Graphic',
]

export const MOODS: GameMood[] = [
  'Relaxing',
  'Cozy',
  'Nostalgic',
  'Atmospheric',
  'Challenging',
  'Story-rich',
  'Fast-paced',
  'Creative',
  'Exploration',
]

export function bundledGames(vi: boolean): Game[] {
  return [neoArcadia(vi), daNang(vi), chieuNayDaBong(vi)]
}

export type CatalogGame = Pick<
  Game,
  'id' | 'title' | 'slug' | 'genre' | 'version' | 'studio' | 'subtitle' | 'thumbnail'
> & {
  runtimeUrl: string | null
  createdAt: string
}

export function uploadedGame(g: CatalogGame, cover: string): Game {
  return {
    id: g.id,
    slug: g.slug,
    studio: g.studio,
    title: g.title,
    subtitle: g.subtitle,
    genre: g.genre,
    version: g.version,
    shortDescription: g.subtitle,
    fullDescription: [g.subtitle],
    thumbnail: cover,
    heroArt: cover,
    runtime: {
      type: 'iframe',
      url: g.runtimeUrl!,
      platform: 'desktop',
      requiresWebGL2: false,
      requiresPointerLock: false,
    },
    releaseDate: g.createdAt.slice(0, 10),
    releaseYear: Number(g.createdAt.slice(0, 4)),
    gameMode: 'HTML5',
    categories: [],
    moods: [],
    previewTheme: null,
    languages: [],
    browserReq: 'HTML5',
    status: 'playable',
    devices: ['Desktop'],
    inputMethods: ['Keyboard', 'Mouse'],
    screenshots: [],
    controls: [],
    accentColor: '#6355df',
    durationNote: '—',
    theme: {
      primaryAccent: '#6355df',
      secondaryAccent: '#0baf91',
      texture: 'grid',
      hudStyle: 'pixel',
      mascotLoadingMood: 'searching',
    },
    about: { role: '', setting: '', goal: '', highlight: '' },
    gameplayOverview: { loop: '', objectives: [], mechanics: [], progression: '' },
    howToPlay: [],
    features: [],
    loadingTip: g.subtitle,
  }
}
