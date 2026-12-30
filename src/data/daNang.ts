import type { Game } from '../types'

const art = '/games/da-nang-3586/'
const gameUrl = import.meta.env.VITE_ZOMBIE_GAME_URL ||
  (['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:5174/' : '')

export function daNang(vi = false): Game {
  const copy = (en: string, vn: string) => vi ? vn : en
  const setting = copy('Explore the streets of Hải Châu and the Hàn riverfront.', 'Khám phá đường phố Hải Châu và bờ sông Hàn.')
  const goal = copy('Follow the radio signal and survive the outbreak.', 'Lần theo tín hiệu vô tuyến và sống sót giữa đại dịch.')
  const loop = copy('Search for supplies, fight through the streets and reach the next objective.', 'Tìm tiếp tế, chiến đấu trên đường phố và tiến đến mục tiêu tiếp theo.')
  const drive = copy('Take the wheel to cross the city.', 'Lái xe để băng qua thành phố.')
  const defense = copy('Hold your base against waves of zombies.', 'Bảo vệ căn cứ qua từng đợt zombie.')
  const desktop = copy('Desktop · Keyboard and mouse', 'Máy tính · Bàn phím và chuột')
  return {
    id: 'da-nang-3586',
    slug: 'da-nang-3586',
    title: 'DA NANG 3586',
    subtitle: copy('The Last Survivor', 'Người sống sót cuối cùng'),
    studio: 'QAStudio',
    genre: 'Survival',
    artStyle: 'Stylized 3D',
    moods: ['Challenging', 'Exploration', 'Fast-paced'],
    difficulty: 'Challenging',
    playtimeBucket: 'Long Journey',
    gameMode: copy('Singleplayer · FPS', 'Chơi đơn · FPS'),
    categories: ['Singleplayer', 'Fast-Paced'],
    shortDescription: copy('Track a radio signal through zombie-infested Hải Châu. Fight on foot or drive along the Hàn River.', 'Lần theo tín hiệu vô tuyến giữa Hải Châu đầy zombie. Chiến đấu trên đường phố hoặc lái xe dọc bờ sông Hàn.'),
    fullDescription: [setting + ' ' + goal, desktop],
    thumbnail: art + 'cover.webp',
    heroArt: art + 'banner.webp',
    previewTheme: 'ashfall',
    previewVideoUrl: art + 'trailer.mp4',
    releaseDate: copy('Demo · 2026', 'Bản thử nghiệm · 2026'),
    releaseYear: 2026,
    version: 'v0.1.0',
    languages: ['Tiếng Việt', 'English'],
    browserReq: desktop + ' · WebGL 2 · Pointer Lock',
    status: 'playable',
    devices: ['Desktop'],
    inputMethods: ['Keyboard', 'Mouse'],
    controls: [
      { keys: ['W', 'A', 'S', 'D'], action: copy('Move', 'Di chuyển'), group: 'Movement' },
      { keys: ['Shift'], action: copy('Sprint', 'Chạy nhanh'), group: 'Movement' },
      { keys: ['Space'], action: copy('Jump', 'Nhảy'), group: 'Movement' },
      { keys: ['LMB'], action: copy('Fire', 'Bắn'), group: 'Combat', inputType: 'Mouse' },
      { keys: ['RMB'], action: copy('Aim', 'Ngắm'), group: 'Combat', inputType: 'Mouse' },
      { keys: ['R'], action: copy('Reload', 'Thay đạn'), group: 'Combat' },
      { keys: ['F'], action: copy('Enter or exit vehicle', 'Lên hoặc xuống xe'), group: 'Vehicle' },
      { keys: ['Esc'], action: copy('Pause', 'Tạm dừng'), group: 'Menu' },
    ],
    screenshots: [
      {id: 'dn-play', src: art + 'banner.webp', caption: 'Hải Châu', kind: 'gameplay'},
      {id: 'dn-map', src: art + 'map.webp', caption: copy('City map', 'Bản đồ thành phố'), kind: 'gameplay'},
      {id: 'dn-title', src: art + 'title.webp', caption: 'Đà Nẵng', kind: 'environment'},
    ],
    featuredIn: 'trending',
    runtime: { type: 'iframe', url: gameUrl, platform: 'desktop', requiresWebGL2: true, requiresPointerLock: true },
    accentColor: '#DF6A43',
    durationNote: copy('Campaign or waves', 'Chiến dịch hoặc từng đợt'),
    theme: {primaryAccent: '#DF6A43', secondaryAccent: '#D9A756', texture: 'grain', hudStyle: 'survival', mascotLoadingMood: 'playing'},
    about: {role: copy('A survivor', 'Người sống sót'), setting, goal, highlight: drive},
    gameplayOverview: {
      loop,
      objectives: [goal, defense],
      mechanics: [copy('First-person combat', 'Bắn súng góc nhìn thứ nhất'), drive],
      progression: copy('Complete missions and upgrade your weapons.', 'Hoàn thành nhiệm vụ và nâng cấp vũ khí.'),
    },
    howToPlay: [
      {title: copy('Campaign', 'Chiến dịch'), detail: copy('Choose New Game, then Deploy. Follow your minimap.', 'Chọn Chơi mới, sau đó chọn Vào trận. Đi theo bản đồ nhỏ.')},
      {title: copy('Base defense', 'Phòng thủ căn cứ'), detail: defense},
    ],
    features: [
      {title: 'Hải Châu', description: loop, image: art + 'banner.webp'},
      {title: copy('City map', 'Bản đồ thành phố'), description: drive, image: art + 'map.webp'},
    ],
    loadingTip: desktop,
  }
}
