import type { Game } from '../types'

const base = '/games/neo-arcadia/'

export function neoArcadia(vi = false): Game {
  const copy = (en: string, vn: string) => (vi ? vn : en)
  const setting = copy(
    'Neon-drenched skyscrapers, holographic avenues and stormy skies of Neo Arcadia in 2099.',
    'Những tòa tháp chọc trời rực ánh đèn neon, đại lộ hologram và bầu trời bão tố của Neo Arcadia năm 2099.',
  )
  const goal = copy(
    'Pilot the VX-01 Raven interceptor to hunt hostile squadrons and defend city towers from heavy bombardment.',
    'Điều khiển tiêm kích VX-01 Raven truy kích phi đội địch và bảo vệ các tòa tháp thành phố trước các đợt oanh tạc hạng nặng.',
  )
  const loop = copy(
    'Steer effortlessly with one-hand Mouse Aim, lock onto bandits, unleash Vulcan bursts and guided missile salvos, and pop flares through collapsing skyscrapers.',
    'Lái mượt mà chỉ bằng chuột với Mouse Aim tự cân bằng, khóa mục tiêu, xả pháo Vulcan, phóng loạt tên lửa dẫn đường và tung pháo sáng giữa những tòa nhà rực lửa.',
  )
  const desktop = copy('Desktop · Mouse & Keyboard', 'Máy tính · Chuột & Bàn phím')

  return {
    id: 'neo-arcadia',
    slug: 'neo-arcadia',
    title: copy('NEON SKY FIGHTER', 'KHÔNG CHIẾN NEON'),
    subtitle: copy(
      'Cyberpunk Arcade Jet Dogfight',
      'Lái Chiến Đấu Cơ · Bảo Vệ Thành Phố Tương Lai',
    ),
    studio: 'QAStudio',
    genre: 'Action',
    artStyle: 'Stylized 3D',
    moods: ['Fast-paced', 'Atmospheric', 'Challenging'],
    difficulty: 'Balanced',
    playtimeBucket: 'Short Session',
    gameMode: copy('Singleplayer · Arcade Dogfight', 'Chơi đơn · Không chiến Arcade'),
    categories: ['Singleplayer', 'Fast-Paced', 'Atmospheric'],
    shortDescription: copy(
      'Fly the VX-01 Raven between neon towers and intercept enemy squadrons before they reach the heart of Neo Arcadia.',
      'Lái chiếc VX-01 Raven len giữa những tòa tháp rực sáng. Chặn phi đội địch trước khi chúng tiến vào trung tâm Neo Arcadia.',
    ),
    fullDescription: [setting + ' ' + goal, loop],
    thumbnail: base + 'logo-cover.webp',
    heroArt: base + 'logo-cover.webp',
    previewTheme: 'redline',
    previewVideoUrl: base + 'trailer.mp4',
    releaseDate: copy('v1.2.0 · 2026', 'v1.2.0 · 2026'),
    releaseYear: 2026,
    version: 'v1.2.0',
    languages: ['Tiếng Việt', 'English'],
    browserReq: desktop + ' · WebGL 2 · Pointer Lock',
    status: 'playable',
    devices: ['Desktop'],
    inputMethods: ['Mouse', 'Keyboard'],
    controls: [
      {
        keys: ['Mouse'],
        action: copy('Steer & aim aircraft', 'Điều khiển hướng bay & ngắm bắn'),
        group: 'Movement',
        inputType: 'Mouse',
      },
      {
        keys: ['W', 'S'],
        action: copy('Accelerate / High-G slow turn', 'Tăng tốc / Giảm tốc quay đầu gấp'),
        group: 'Movement',
      },
      {
        keys: ['A', 'D'],
        action: copy('Gentle bank & turn', 'Nghiêng cánh & rẽ trái/phải'),
        group: 'Movement',
      },
      {
        keys: ['Shift'],
        action: copy('Afterburner boost', 'Kích hoạt Afterburner tăng tốc'),
        group: 'Movement',
      },
      {
        keys: ['LMB'],
        action: copy('Fire Vulcan cannon (Aim Assist)', 'Bắn pháo chính Vulcan (có hỗ trợ ngắm)'),
        group: 'Combat',
        inputType: 'Mouse',
      },
      {
        keys: ['RMB'],
        action: copy('Hold to track & lock target', 'Giữ để bám đuôi & khóa mục tiêu'),
        group: 'Combat',
        inputType: 'Mouse',
      },
      {
        keys: ['Space'],
        action: copy('Launch missile', 'Phóng tên lửa'),
        group: 'Combat',
      },
      {
        keys: ['F'],
        action: copy('Guided multi-missile salvo', 'Loạt tên lửa dẫn đường (Salvo)'),
        group: 'Special',
      },
      {
        keys: ['Q'],
        action: copy('Deploy countermeasure flares', 'Thả pháo sáng Flare né tên lửa'),
        group: 'Special',
      },
      {
        keys: ['E'],
        action: copy('Cycle next hostile target', 'Chuyển mục tiêu tiếp theo'),
        group: 'Combat',
      },
      {
        keys: ['R'],
        action: copy('Auto-stabilize wings & horizon', 'Tự động cân bằng máy bay'),
        group: 'Vehicle',
      },
      {
        keys: ['C'],
        action: copy('Switch camera (Chase / Cockpit / Flyby)', 'Đổi góc nhìn (Thứ ba / Buồng lái / Điện ảnh)'),
        group: 'Camera',
      },
      {
        keys: [',', '.'],
        action: copy('Switch Cyberpunk FM radio track', 'Đổi bài nhạc đài FM Cyberpunk'),
        group: 'Interaction',
      },
      {
        keys: ['Esc'],
        action: copy('Pause & release cursor', 'Tạm dừng & mở khóa chuột'),
        group: 'Menu',
      },
    ],
    screenshots: [
      {
        id: 'na-dogfight',
        src: base + 'cover.webp',
        caption: copy('Neon Skyline Dogfight', 'Không chiến trên bầu trời Neon'),
        kind: 'gameplay',
      },
      {
        id: 'na-cockpit',
        src: base + 'cockpit.webp',
        caption: copy('First-Person VX-01 Cockpit & MFD', 'Buồng lái góc nhìn thứ nhất & màn hình MFD'),
        kind: 'gameplay',
      },
      {
        id: 'na-city-fire',
        src: base + 'city-fire.webp',
        caption: copy('Major Attack — Destructible City Towers', 'Báo động tấn công lớn — Tòa nhà bốc cháy sụp đổ'),
        kind: 'environment',
      },
      {
        id: 'na-skyline',
        src: base + 'banner.webp',
        caption: copy('Afterburner Over Neo Arcadia', 'Bật Afterburner lướt qua Neo Arcadia'),
        kind: 'environment',
      },
    ],
    featuredIn: 'trending',
    runtime: {
      type: 'iframe',
      url: base + 'index.html',
      platform: 'desktop',
      requiresWebGL2: true,
      requiresPointerLock: true,
    },
    accentColor: '#38D6FF',
    durationNote: copy('3–10 min sorties', 'Phi vụ 3–10 phút'),
    theme: {
      primaryAccent: '#38D6FF',
      secondaryAccent: '#FF5E3A',
      texture: 'grid',
      hudStyle: 'racing',
      mascotLoadingMood: 'playing',
    },
    about: {
      role: copy('VX-01 Raven Interceptor Pilot', 'Phi công tiêm kích VX-01 Raven'),
      setting,
      goal,
      highlight: loop,
    },
    gameplayOverview: {
      loop,
      objectives: [
        goal,
        copy(
          'Master smooth Mouse Aim in 30 seconds or press K to jump straight into City Defense waves.',
          'Làm quen lái chuột mượt mà trong 30 giây hoặc nhấn K để vào thẳng các đợt bảo vệ thành phố.',
        ),
      ],
      mechanics: [
        copy(
          'Anti-dizziness horizon-stabilized camera & auto-leveling wings',
          'Camera cân bằng đường chân trời chống chóng mặt & tự cân bằng cánh',
        ),
        copy(
          'Dynamic aircraft damage % affecting thrust & gun spread, plus destructible skyscrapers',
          'Độ hư hỏng máy bay (%) ảnh hưởng lực đẩy & độ chụm đạn, cùng hiệu ứng tòa nhà sụp đổ khói lửa',
        ),
      ],
      progression: copy(
        'Survive escalating interceptor waves, protect city towers for bonus points and climb your high score.',
        'Sống sót qua các đợt không kích leo thang, cứu các tòa tháp để nhận điểm thưởng và phá kỷ lục.',
      ),
    },
    howToPlay: [
      {
        title: copy('Easy Mouse Aim & Pursuit', 'Lái chuột dễ dàng & Bám đuôi'),
        detail: copy(
          'Move the mouse to point where you want to fly—the jet banks and levels itself automatically. Hold Right Mouse Button (RMB) to track and lock onto the selected bandit.',
          'Di chuyển chuột về hướng muốn bay — máy bay tự nghiêng và cân bằng cánh. Giữ Chuột phải (RMB) để tự động bám đuôi và khóa mục tiêu.',
        ),
      },
      {
        title: copy('Firepower & City Defense', 'Hỏa lực & Bảo vệ thành phố'),
        detail: copy(
          'Hold Left Mouse Button (LMB) for aim-assisted Vulcan bursts, press Space or F for homing missiles, and tap Q to pop flares when the warning siren sounds.',
          'Giữ Chuột trái (LMB) để bắn pháo Vulcan có hỗ trợ ngắm, nhấn Space hoặc F phóng tên lửa dẫn đường, và nhấn Q thả Flare khi còi báo động vang lên.',
        ),
      },
    ],
    features: [
      {
        title: copy('Horizon-Stabilized Arcade Flight', 'Bay Arcade chống chóng mặt'),
        description: loop,
        image: base + 'cover.webp',
      },
      {
        title: copy('First-Person Cockpit & Destructible Skyline', 'Buồng lái thứ nhất & Thành phố sụp đổ'),
        description: setting,
        image: base + 'cockpit.webp',
      },
    ],
    tips: {
      beginner: [
        copy(
          'Hold S while turning to trigger a High-G turn and whip around behind enemies in under 2 seconds.',
          'Giữ phím S khi rẽ để kích hoạt High-G Turn giúp ngoặt gấp ra sau lưng địch trong chưa đầy 2 giây.',
        ),
        copy(
          'Press K anytime during the 5-step flight intro to jump immediately into live city-defense combat.',
          'Nhấn phím K bất kỳ lúc nào trong phần hướng dẫn bay đầu trận để vào thẳng chiến đấu bảo vệ thành phố.',
        ),
      ],
      advanced: [
        copy(
          'Watch your DMG % bar—heavy hull damage reduces top speed and widens Vulcan spread until the wave ends.',
          'Chú ý chỉ số DMG % — hư hỏng nặng sẽ làm máy bay yếu dần và tâm bắn nở rộng cho tới khi qua đợt.',
        ),
        copy(
          'Press . or , to cycle through 8 international Cyberpunk & Darksynth radio tracks mid-dogfight.',
          'Nhấn phím . hoặc , để chuyển qua lại 8 bản nhạc Cyberpunk & Darksynth nước ngoài ngay giữa trận không chiến.',
        ),
      ],
    },
    changelog: [
      {
        version: 'v1.2.0',
        date: '2026-12',
        notes: [
          copy(
            'Redesigned Easy Arcade Mouse Aim, anti-dizziness chase & smooth 1st-person cockpit camera.',
            'Thiết kế lại hoàn toàn Easy Arcade Mouse Aim, camera chống chóng mặt & góc nhìn buồng lái thứ nhất siêu mượt.',
          ),
          copy(
            'Added Major Attack siren, aircraft DMG % degradation, destructible towers & 8 Cyberpunk FM tracks.',
            'Bổ sung còi báo động tấn công lớn, cơ chế hư hỏng máy bay (%), hiệu ứng sập tòa nhà khói lửa & 8 bài nhạc Cyberpunk FM.',
          ),
        ],
      },
    ],
    loadingTip: copy(
      'Move Mouse to steer · Hold RMB to track & lock · LMB Vulcan · Space/F Missiles · Q Flare',
      'Di chuột để lái · Giữ Chuột phải bám & khóa mục tiêu · Chuột trái bắn pháo · Space/F Tên lửa · Q Flare',
    ),
  }
}
