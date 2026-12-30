import { Link } from 'react-router-dom'
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { DrawnUnderline, MaskingTape } from '../components/sketchbook/SketchbookProps'

interface LegalPageProps {
  mode: 'privacy' | 'terms'
}

export function LegalPage({ mode }: LegalPageProps) {
  const { language } = useApp()
  const vi = language === 'vi'
  const isPrivacy = mode === 'privacy'

  const sections = isPrivacy
    ? [
        {
          title: vi ? '1. Lưu trữ dữ liệu người chơi' : '1. Player Data Storage',
          body: vi
            ? 'Tên nhân vật, trang phục, danh sách game yêu thích, giao diện Sáng/Tối và ngôn ngữ được lưu gọn nhẹ trên trình duyệt để giữ trải nghiệm liền mạch.'
            : 'Your character configuration, favorite games, theme mode, and language choice are stored safely in your browser for seamless continuity.',
        },
        {
          title: vi ? '2. Tôn trọng quyền riêng tư' : '2. Privacy First',
          body: vi
            ? 'QAStudio không theo dõi thao tác bàn phím hay thu thập dữ liệu nhạy cảm ngoài phạm vi trò chơi.'
            : 'QAStudio never tracks raw keystrokes or collects sensitive personal information outside your gameplay session.',
        },
        {
          title: vi ? '3. Quản lý dữ liệu cá nhân' : '3. Manage Your Data Anytime',
          body: vi
            ? 'Bạn có thể đăng xuất từ menu cá nhân hoặc xóa bộ nhớ trình duyệt để đặt lại toàn bộ tùy chọn bất kỳ lúc nào.'
            : 'You can sign out from your player menu or clear browser site storage at any moment to reset your preferences.',
        },
      ]
    : [
        {
          title: vi ? '1. Quyền truy cập & chơi game' : '1. Access & Play',
          body: vi
            ? 'Các trò chơi, hướng dẫn điều khiển và khung chơi tích hợp trên QAStudio được cung cấp miễn phí để bạn khám phá trực tiếp trên trình duyệt.'
            : 'All interactive games, control dossiers, and embedded playports on QAStudio are provided for direct browser play.',
        },
        {
          title: vi ? '2. Tài sản nghệ thuật & bản quyền' : '2. Original Artwork & Builds',
          body: vi
            ? 'Hình minh họa, nhân vật Pip và bố cục thuộc hệ sinh thái QAStudio. Vui lòng không sao chép hoặc phân phối lại các bản build trò chơi khi chưa có sự đồng ý của tác giả.'
            : 'Illustrations, the Pip mascot, and curated game builds belong to QAStudio and their respective indie creators. Please do not redistribute builds without permission.',
        },
        {
          title: vi ? '3. Khả năng tương thích thiết bị' : '3. Device & Browser Compatibility',
          body: vi
            ? 'Một số tựa game 3D hoặc yêu cầu khóa chuột (Pointer Lock) chỉ hỗ trợ trình duyệt máy tính hiện đại và sẽ hiển thị cảnh báo rõ ràng trên thiết bị di động.'
            : 'Certain 3D or Pointer-Lock titles require a modern desktop browser and will clearly indicate device requirements before launch.',
        },
      ]

  return (
    <div className="min-h-screen pt-24 pb-20 doodle-bg">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <div>
          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 font-hand text-base font-bold text-[var(--accent)] hover:underline mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{vi ? 'Quay lại Giới thiệu' : 'Back to About'}</span>
          </Link>

          <div className="flex items-center gap-2.5 mb-2">
            {isPrivacy ? (
              <ShieldCheck className="w-6 h-6 text-[var(--accent-green)]" />
            ) : (
              <FileText className="w-6 h-6 text-[var(--accent)]" />
            )}
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[var(--text-primary)]">
              {isPrivacy
                ? vi
                  ? 'Chính sách quyền riêng tư'
                  : 'Privacy Policy'
                : vi
                  ? 'Điều khoản chơi game'
                  : 'Terms of Play'}
            </h1>
          </div>
          <DrawnUnderline />
        </div>

        <div className="relative ink-card p-6 sm:p-8 space-y-6">
          <MaskingTape className="absolute -top-2.5 left-8" rotate="-2deg" />
          {sections.map((sec) => (
            <section key={sec.title} className="space-y-1.5">
              <h2 className="font-display font-bold text-base sm:text-lg text-[var(--text-primary)]">
                {sec.title}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{sec.body}</p>
            </section>
          ))}

          <div className="pt-4 border-t-2 border-dashed border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[var(--text-muted)]">
              {vi ? 'Cập nhật: Tháng 12, 2026 · QAStudio' : 'Updated: December 2026 · QAStudio'}
            </span>
            <Link
              to={isPrivacy ? '/terms' : '/privacy'}
              className="font-bold text-[var(--accent)] hover:underline"
            >
              {isPrivacy
                ? vi
                  ? 'Xem Điều khoản chơi game →'
                  : 'Read Terms of Play →'
                : vi
                  ? 'Xem Chính sách quyền riêng tư →'
                  : 'Read Privacy Policy →'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
