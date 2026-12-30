import { Link } from 'react-router-dom'
import { ArrowUpRight, Compass, Gamepad2, HelpCircle, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { QuboMascot } from '../components/mascot/QuboMascot'
import {
  DrawnUnderline,
  MaskingTape,
  PushPin,
  StickyNote,
} from '../components/sketchbook/SketchbookProps'

export function AboutPage() {
  const { language } = useApp()
  const vi = language === 'vi'

  const pillars = [
    {
      icon: Gamepad2,
      tone: 'bg-[var(--accent)] text-[#fcf8ef]',
      title: vi ? 'Chơi ngay trên trình duyệt' : 'Instant Browser Play',
      desc: vi
        ? 'Không cần cài đặt hay tải file nặng. Nhấp vào thẻ game là có thể thử nghiệm ngay trong khung chơi tích hợp hoặc mở toàn màn hình.'
        : 'No installers or heavy downloads. Click any game card to play directly inside the detail stage or expand into full theater mode.',
    },
    {
      icon: Compass,
      tone: 'bg-[var(--accent-blue)] text-[#fcf8ef]',
      title: vi ? 'Tuyển chọn có bản sắc' : 'Curated Indie Craft',
      desc: vi
        ? 'Mỗi trò chơi có phong cách nghệ thuật, bảng điều khiển trực quan và thông số kỹ thuật riêng biệt — không nhồi nhét quảng cáo hay feed rác.'
        : 'Every title has its own visual identity, tailored controls guide, and clean technical dossier—free of ad clutter and noisy feeds.',
    },
    {
      icon: Sparkles,
      tone: 'bg-[var(--accent-ochre)] text-[#26201b]',
      title: vi ? 'Một nhân vật xuyên suốt' : 'One Shared Identity',
      desc: vi
        ? 'Tạo nhân vật đại diện một lần trong Character Studio và mang theo hồ sơ, danh sách yêu thích cùng lịch sử chơi qua mọi thế giới game.'
        : 'Craft your avatar once in Character Studio and carry your identity, favorites, and play history across the entire QAStudio catalog.',
    },
  ]

  return (
    <div className="min-h-screen pt-24 pb-20 doodle-bg">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        {/* Studio Manifesto Header */}
        <section className="relative ink-card p-6 sm:p-9 notebook-bg">
          <MaskingTape className="absolute -top-3 left-8" rotate="-2deg" />
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-3">
              <StickyNote tone="mustard">
                {vi ? 'Sổ tay Studio · QAStudio' : 'Studio Notebook · QAStudio'}
              </StickyNote>
              <h1 className="font-display font-bold text-3xl sm:text-5xl text-[var(--text-primary)] leading-[1.12]">
                {vi
                  ? 'Những thế giới indie vẽ tay, mở ra chỉ với một cú nhấp.'
                  : 'Handcrafted indie worlds, ready to play in one click.'}
              </h1>
              <DrawnUnderline />
              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed pt-1">
                {vi
                  ? 'QAStudio là nền tảng chơi game trực tuyến cá nhân kết hợp tinh thần xưởng game độc lập, xem trước gameplay trực tiếp và trải nghiệm điều hướng gọn gàng.'
                  : 'QAStudio is a personal indie gaming platform built around editorial curation, live gameplay hover previews, and distraction-free browser play.'}
              </p>
            </div>

            <div className="md:col-span-4 flex flex-col items-center text-center">
              <div className="die-cut-sticker">
                <QuboMascot mood="welcoming" size="lg" />
              </div>
              <span className="font-hand text-lg font-bold text-[var(--text-primary)] mt-2">
                {vi ? 'Xin chào, mình là Pip!' : 'Hi there, I am Pip!'}
              </span>
            </div>
          </div>
        </section>

        {/* Three Studio Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pillars.map((item) => {
            const Icon = item.icon
            return (
              <div key={item.title} className="ink-card p-5 space-y-3">
                <div
                  className={`w-10 h-10 rounded-xl border-2 border-[#26201b] shadow-[2px_3px_0_#26201b] flex items-center justify-center ${item.tone}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-display font-bold text-lg text-[var(--text-primary)]">
                  {item.title}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            )
          })}
        </section>

        {/* Prototype Scope + Quick Links */}
        <section className="relative corkboard-surface rounded-2xl border-[3px] border-[#26201b] shadow-[6px_7px_0_#26201b] p-6 sm:p-8">
          <PushPin color="#e05a38" className="absolute top-3.5 left-4" />
          <PushPin color="#3465a4" className="absolute top-3.5 right-4" />

          <div className="bg-[var(--bg-surface)] border-2 border-[#26201b] shadow-[3px_4px_0_#26201b] rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display font-bold text-xl text-[var(--text-primary)]">
                {vi ? 'Thiết kế cho trải nghiệm thuần túy' : 'Built for Pure Play'}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {vi
                  ? 'Mọi chuyển động, trang phục nhân vật và bộ sưu tập yêu thích đều được lưu gọn nhẹ ngay trên trình duyệt để bạn quay lại chơi tiếp bất cứ lúc nào.'
                  : 'Your customized character, favorites, and play history stay ready in your browser so you can jump back into any world anytime.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/faq"
                className="ink-btn inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-bold"
              >
                <HelpCircle className="w-4 h-4" />
                <span>{vi ? 'Hỏi đáp & Hỗ trợ' : 'FAQ & Support'}</span>
              </Link>
              <Link
                to="/explore"
                className="ink-btn inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold"
              >
                <span>{vi ? 'Khám phá kho game' : 'Explore Catalog'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
