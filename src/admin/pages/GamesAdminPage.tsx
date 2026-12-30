import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Search, Upload } from 'lucide-react'
import { GAMES } from '../../data/games'
import { useAdmin } from '../context/AdminContext'
import type { GamePublicationStatus } from '../types'
import { AdminPageHeader, StatusPill } from '../components/AdminPrimitives'

export function GamesAdminPage() {
  const { gameStatuses, builds, density } = useAdmin()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | GamePublicationStatus>('all')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return GAMES.filter((g) => {
      const st = gameStatuses[g.id] ?? 'Draft'
      if (statusFilter !== 'all' && st !== statusFilter) return false
      if (q && !`${g.title} ${g.id} ${g.studio} ${g.genre}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [search, statusFilter, gameStatuses])

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Developer Studio & Game Library"
        subtitle="Manage game lifecycle states, large multipart build uploads, releases, save schemas, and telemetry."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'Game Library' }]}
        actions={
          <Link
            to={`/admin/games/${GAMES[0]?.id ?? 'da-nang-3586'}?tab=Builds+%26+Upload`}
            className="h-8 px-3 rounded text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Build</span>
          </Link>
        }
      />

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search game title, ID, slug, studio, or genre..."
            className="w-full h-8 pl-8 pr-3 text-xs bg-[#111317] border border-white/[0.1] rounded text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          aria-label="Filter games by publication status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | GamePublicationStatus)}
          className="h-8 px-2.5 text-xs bg-[#111317] border border-white/[0.1] rounded text-zinc-300 cursor-pointer"
        >
          <option value="all">All Lifecycle States ({GAMES.length})</option>
          {(['Published', 'Testing', 'Draft', 'Maintenance', 'Unlisted', 'Archived'] as const).map(
            (st) => (
              <option key={st} value={st}>
                {st}
              </option>
            )
          )}
        </select>
      </div>

      <div className="rounded-md bg-[#111317] border border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 bg-[#171A21] border-b border-white/[0.08] text-[11px] font-mono text-zinc-400">
            <tr>
              <th className="px-3 py-2">Game</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Version / Builds</th>
              <th className="px-3 py-2">Genre / Art Style</th>
              <th className="px-3 py-2">Devices</th>
              <th className="px-3 py-2 text-right">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filtered.map((g) => {
              const st = gameStatuses[g.id] ?? 'Draft'
              const gameBuilds = builds.filter((b) => b.gameId === g.id)
              return (
                <tr key={g.id} className="hover:bg-white/[0.03]">
                  <td className={`px-3 ${density === 'compact' ? 'py-2' : 'py-3'}`}>
                    <div className="flex items-center gap-3">
                      <img
                        src={g.thumbnail}
                        alt={g.title}
                        className="w-14 aspect-[16/9] object-cover rounded border border-white/[0.1] shrink-0"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/admin/games/${g.id}`}
                          className="font-semibold text-zinc-100 hover:text-blue-400 truncate block"
                        >
                          {g.title}
                        </Link>
                        <div className="font-mono text-[10px] text-zinc-500">
                          {g.id} · {g.studio}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 whitespace-nowrap">
                    <StatusPill
                      label={st}
                      tone={
                        st === 'Published'
                          ? 'ok'
                          : st === 'Testing' || st === 'Maintenance'
                            ? 'warn'
                            : st === 'Failed'
                              ? 'error'
                              : 'inactive'
                      }
                    />
                  </td>
                  <td className="px-3 whitespace-nowrap font-mono text-[11px] text-zinc-300">
                    <div>{g.version}</div>
                    <div className="text-[10px] text-zinc-500">{gameBuilds.length} build(s)</div>
                  </td>
                  <td className="px-3 whitespace-nowrap text-zinc-300">
                    <div>{g.genre}</div>
                    <div className="text-[11px] text-zinc-500">{g.artStyle}</div>
                  </td>
                  <td className="px-3 text-[11px] text-zinc-400">{g.devices.join(', ')}</td>
                  <td className="px-3 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/admin/games/${g.id}`}
                        className="px-2.5 py-1 rounded bg-[#171A21] border border-white/[0.1] text-zinc-200 hover:border-blue-500 text-[11px]"
                      >
                        Studio
                      </Link>
                      <Link
                        to={`/game/${g.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${g.title} public page`}
                        className="p-1 text-zinc-500 hover:text-zinc-200"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
