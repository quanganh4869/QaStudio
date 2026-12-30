import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Mail, Send } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { QuboMascot } from '../components/mascot/QuboMascot'
import { DrawnUnderline, MaskingTape, StickyNote } from '../components/sketchbook/SketchbookProps'

export function FaqPage() {
  const { language } = useApp()
  const vi = language === 'vi'

  const [openIdx, setOpenIdx] = useState<number | null>(0)
  const [topic, setTopic] = useState('bug')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const faqs = [
    {
      q: vi
        ? 'Làm sao để chơi game trực tiếp trên QAStudio?'
        : 'How do I play games directly on QAStudio?',
      a: vi
        ? 'Nhấp vào bất kỳ thẻ game nào trên Trang chủ hoặc trang Khám phá. Ở đầu trang chi tiết game, bấm "Chơi ngay tại đây" để chạy trực tiếp trong khung, hoặc chọn "Chơi toàn màn hình" để mở không gian chơi tập trung.'
        : 'Click any game card from Home or Explore. On the game page, press "Play Right Here" to start inside the embedded stage, or switch to Fullscreen Theater for distraction-free play.',
    },
    {
      q: vi
        ? 'Tại sao game DA NANG 3586 yêu cầu máy tính và chuột?'
        : 'Why does DA NANG 3586 require Desktop & Pointer Lock?',
      a: vi
        ? 'DA NANG 3586 là bản dựng FPS 3D chạy qua WebGL 2 với cơ chế khóa con trỏ chuột (Pointer Lock) để xoay góc nhìn và ngắm bắn, nên hoạt động tốt nhất trên trình duyệt máy tính.'
        : 'DA NANG 3586 is a 3D WebGL 2 first-person shooter that uses browser Pointer Lock for camera look and aiming, so it is built specifically for desktop keyboard + mouse.',
    },
    {
      q: vi
        ? 'Nhân vật và danh sách game yêu thích được lưu ở đâu?'
        : 'Where are my character and favorites saved?',
      a: vi
        ? 'Nhân vật đại diện, game yêu thích, giao diện Sáng/Tối và ngôn ngữ được lưu tự động ngay trên trình duyệt bạn đang sử dụng.'
        : 'Your customized character, favorite titles, theme preference, and language choice are saved automatically in your browser.',
    },
    {
      q: vi
        ? 'Tôi có thể đổi giao diện Sáng/Tối và Tiếng Việt/Tiếng Anh không?'
        : 'Can I switch Light/Dark themes and English/Vietnamese?',
      a: vi
        ? 'Có! Bạn có thể bấm nút ngôn ngữ (EN/VI) và biểu tượng Mặt trời / Mặt trăng ở góc phải thanh điều hướng trên cùng bất kỳ lúc nào.'
        : 'Yes! Use the EN/VI pill and the Sun/Moon toggle at the top-right of the navigation bar at any time.',
    },
  ]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return
    setSubmitted(true)
    setMessage('')
  }

  return (
    <div className="min-h-screen pt-24 pb-20 doodle-bg">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <header className="space-y-3">
          <StickyNote tone="mint">
            {vi ? 'Hỗ trợ người chơi' : 'Player Support'}
          </StickyNote>
          <h1 className="font-display font-bold text-3xl sm:text-5xl text-[var(--text-primary)] leading-tight">
            {vi ? 'Câu hỏi thường gặp & Liên hệ' : 'Frequently Asked Questions'}
          </h1>
          <DrawnUnderline />
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Accordion FAQ */}
          <div className="lg:col-span-7 space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openIdx === idx
              return (
                <div key={item.q} className="ink-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[var(--bg-elevated)]/60 transition-colors"
                  >
                    <span className="font-display font-bold text-sm sm:text-base text-[var(--text-primary)]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[var(--accent)] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 text-sm text-[var(--text-secondary)] leading-relaxed border-t border-dashed border-[var(--border-subtle)]">
                      {item.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Demo Contact / Bug Report Card */}
          <div className="lg:col-span-5 relative ink-card p-6 space-y-4">
            <MaskingTape className="absolute -top-2.5 right-8" rotate="2deg" />

            {submitted ? (
              <div className="py-4 text-center space-y-3">
                <div className="flex justify-center">
                  <QuboMascot mood="celebrating" size="md" />
                </div>
                <h2 className="font-display font-bold text-lg text-[var(--text-primary)]">
                  {vi ? 'Đã ghi nhận góp ý!' : 'Feedback Received!'}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {vi
                    ? 'Cảm ơn bạn đã chia sẻ với QAStudio. Pip sẽ chuyển ghi chú này tới đội ngũ phát triển.'
                    : 'Thanks for reaching out to QAStudio. Pip has noted your feedback for the studio team.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="ink-btn h-9 px-4 rounded-xl bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs font-bold cursor-pointer"
                >
                  {vi ? 'Gửi tin nhắn khác' : 'Send another note'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[var(--accent)]" />
                  <h2 className="font-display font-bold text-lg text-[var(--text-primary)]">
                    {vi ? 'Gửi góp ý hoặc báo lỗi' : 'Send Feedback or Bug Report'}
                  </h2>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                    {vi ? 'Chủ đề' : 'Topic'}
                  </label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg bg-[var(--bg-base)] border border-[var(--border-strong)] text-[var(--text-primary)]"
                  >
                    <option value="bug">{vi ? 'Báo lỗi game / giao diện' : 'Game or UI Bug'}</option>
                    <option value="idea">{vi ? 'Đề xuất tính năng mới' : 'Feature Suggestion'}</option>
                    <option value="studio">{vi ? 'Liên hệ studio' : 'Studio Inquiry'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                    {vi ? 'Email (không bắt buộc)' : 'Email (optional)'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="player@qastudio.play"
                    className="w-full h-9 px-3 text-xs rounded-lg bg-[var(--bg-base)] border border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-[var(--text-faint)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                    {vi ? 'Nội dung' : 'Message'}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      vi ? 'Mô tả ngắn điều bạn gặp phải...' : 'Describe what happened or share an idea...'
                    }
                    className="w-full p-3 text-xs rounded-lg bg-[var(--bg-base)] border border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-[var(--text-faint)] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="ink-btn w-full h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{vi ? 'Gửi phản hồi' : 'Submit Note'}</span>
                </button>
              </form>
            )}

            <div className="pt-2 border-t border-dashed border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>hello@qastudio.play</span>
              <Link to="/about" className="font-semibold text-[var(--accent)] hover:underline">
                {vi ? 'Về QAStudio' : 'About QAStudio'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
