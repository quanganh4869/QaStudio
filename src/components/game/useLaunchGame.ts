import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import type { Game } from '../../types'

export function useLaunchGame() {
  const { session, language, openAuthModal } = useApp()
  const navigate = useNavigate()

  return (game: Game) => {
    if (game.status !== 'playable') return navigate('/game/' + game.slug)
    const target = '/play/' + game.slug
    if (!session.isAuthenticated) {
      openAuthModal({
        pendingRedirect: target,
        reason: language === 'vi' ? `Đăng nhập để chơi ${game.title}.` : `Sign in to play ${game.title}.`,
      })
      return
    }
    navigate(session.hasCharacter ? target : '/character-creator?next=' + encodeURIComponent(target))
  }
}
