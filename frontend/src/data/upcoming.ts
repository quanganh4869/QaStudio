import type { GameGenre } from '../types'

export interface UpcomingProject {
  id: string
  title: string
  titleVi: string
  genre: GameGenre
  tagline: string
  taglineVi: string
  description: string
  descriptionVi: string
  /** ISO 8601 launch timestamp with timezone */
  releaseAtIso: string
  releaseDateLabel: string
  releaseDateLabelVi: string
  poster: string
  trailerUrl: string
  platforms: string[]
}

export const UPCOMING_PROJECTS: UpcomingProject[] = [
  {
    id: 'hollow-meridian-upcoming',
    title: 'HOLLOW MERIDIAN',
    titleVi: 'HOLLOW MERIDIAN',
    genre: 'Adventure',
    tagline: 'Subterranean Observatory & Light Cartography',
    taglineVi: 'Đài thiên văn ngầm & Hành trình vẽ bản đồ ánh sáng',
    description:
      'Descend into a silent limestone observatory carved centuries ago. Align giant brass astrolabes, guide lantern beams through clockwork chambers, and uncover lost star charts.',
    descriptionVi:
      'Bước xuống đài thiên văn đá vôi bị lãng quên dưới lòng đất. Xoay những chiếc kính thiên văn đồng thau khổng lồ, dẫn luồng sáng qua các gian phòng cơ khí cổ và giải mã bản đồ sao.',
    releaseAtIso: '2027-06-15T20:00:00+07:00',
    releaseDateLabel: 'June 15, 2027 · 20:00 (GMT+7)',
    releaseDateLabelVi: '15 Tháng 6, 2027 · 20:00 (GMT+7)',
    poster: '/art/hollow_meridian.jpg',
    trailerUrl: '/games/upcoming/hollow-meridian-teaser.mp4',
    platforms: ['Desktop', 'Gamepad'],
  },
]
