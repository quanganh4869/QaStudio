import { Link } from 'react-router-dom'
import { ArrowUpRight, Mail } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { QuboMascot } from '../components/mascot/QuboMascot'
import { MaskingTape } from '../components/sketchbook/SketchbookProps'

export function AboutPage() {
  const { games } = useApp()
  const { language, localizeGame } = useApp()
  const vi = language === 'vi'

  const notes: Record<string, string> = {
    'chieu-nay-da-bong': vi
      ? 'Mình muốn gói cả một buổi chiều ngoài sân đình vào một trận bóng 5 người. Chỉ cần một khoảng sân đất và vài đứa bạn là đủ.'
      : 'I wanted a five-a-side match to feel like an afternoon outside with friends. A patch of dirt is all the pitch you need.',
    'da-nang-3586': vi
      ? 'Nếu những con đường quen thuộc ven sông Hàn bỗng vắng tanh, bạn sẽ đi đâu? Mình để một tín hiệu vô tuyến dẫn bạn qua Hải Châu.'
      : 'Where would you go if the streets along the Hàn River fell silent? I left a radio signal to guide you through Hải Châu.',
    'neo-arcadia': vi
      ? 'Ở Neo Arcadia, mình muốn bạn cảm nhận tốc độ qua khoảng cách giữa hai tòa tháp khi chiếc Raven lách qua.'
      : 'In Neo Arcadia, I wanted you to feel the speed of the Raven in the narrow gap between two towers.',
  }

  return (
    <div className="min-h-screen pt-28 doodle-bg">
      <div className="max-w-6xl mx-auto px-5 sm:px-10 space-y-14">
        <section className="relative ink-card p-6 sm:p-10 lg:p-14 grid md:grid-cols-[1fr_auto] gap-8 items-center">
          <MaskingTape className="absolute -top-3 left-10" rotate="-3deg" />
          <div className="space-y-5">
            <p className="text-sm font-bold text-[var(--accent-blue)]">
              {vi ? 'Về mình' : 'About me'} · QAStudio
            </p>
            <h1 className="font-display font-bold text-3xl sm:text-5xl leading-[1.16] text-balance">
              {vi ? 'Chào bạn, mình là người đứng sau QAStudio.' : 'Hi, I’m the creator of QAStudio.'}
            </h1>
            <p className="max-w-2xl leading-7 text-[var(--text-secondary)]">
              {vi
                ? 'Mình làm game indie cho trình duyệt. QAStudio là nơi mình chia sẻ những trò mình làm, từ một trận bóng trên sân đình đến một chuyến bay giữa thành phố tương lai.'
                : 'I make indie games for the browser. QAStudio is where I share them, from a kickabout in a village square to a flight over a city of the future.'}
            </p>
            <p className="max-w-2xl leading-7 text-[var(--text-secondary)]">
              {vi
                ? 'Mình thích ý tưởng chỉ cần gửi một đường dẫn là bạn bè có thể vào chơi. Bởi vậy, mình đặt các game ở cùng một chỗ để bạn dùng chung một tài khoản và đổi trò bất cứ lúc nào.'
                : 'I love being able to send a friend a link and have them jump straight into a game. That’s why I keep everything here, where you can switch games with a single account.'}
            </p>
          </div>
          <figure className="mx-auto rotate-3 rounded-xl border-2 border-[#26201b] bg-[#ffda83] text-[#26201b] p-5 text-center shadow-[4px_5px_0_#26201b]">
            <QuboMascot mood="holding-gamepad" size="lg" animate={false} />
            <figcaption className="font-hand text-xl font-bold">{vi ? 'Pip, linh vật của mình' : 'Pip, my mascot'}</figcaption>
          </figure>
        </section>

        <section>
          <h2 className="font-display text-2xl sm:text-3xl font-bold mb-6">
            {vi ? 'Chuyện sau mỗi trò chơi' : 'Behind each game'}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {games.filter((game) => notes[game.id]).map((game) => {
              const { title } = localizeGame(game)
              return (
                <Link key={game.id} to={`/game/${game.slug}`} className="ink-card ink-card-hover p-3">
                  <img src={game.thumbnail} alt="" className="aspect-video w-full rounded-lg object-cover" />
                  <div className="p-2 pt-4 space-y-2">
                    <h3 className="flex justify-between items-start gap-2 font-display font-bold">
                      {title} <ArrowUpRight size={18} className="shrink-0" />
                    </h3>
                    <p className="text-sm leading-6 text-[var(--text-secondary)]">{notes[game.id]}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>

        <section className="pt-8 border-t-2 border-dashed border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-2xl font-bold">
              {vi ? 'Bạn nhớ nhất khoảnh khắc nào?' : 'Which moment stayed with you?'}
            </h2>
            <p className="text-[var(--text-secondary)]">
              {vi ? 'Kể mình nghe về một bàn thắng, một pha thoát hiểm hay một chỗ khiến bạn mắc kẹt nhé.' : 'Tell me about a goal, a close escape or a spot where you got stuck.'}
            </p>
          </div>
          <Link to="/faq" className="ink-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#ffce69] text-[#26201b] font-bold">
            <Mail size={18} /> {vi ? 'Gửi lời nhắn' : 'Send me a note'}
          </Link>
        </section>
      </div>
    </div>
  )
}
