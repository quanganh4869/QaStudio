import type { Game, GameArtStyle, GameGenre, GameMood } from '../types'
import { daNang } from './daNang'
import { chieuNayDaBong } from './chieuNayDaBong'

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

export const GAMES: Game[] = [daNang(), chieuNayDaBong()]

export function getGameBySlug(slug: string): Game | undefined {
  return GAMES.find((g) => g.slug === slug)
}
