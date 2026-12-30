import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../context/AdminContext'
import { CharacterAvatar } from '../../components/character/CharacterAvatar'
import type { AdminUser } from '../types'
import { AdminPageHeader, DetailDrawer, StatusPill } from '../components/AdminPrimitives'

export function CharactersAdminPage() {
  const { users } = useAdmin()
  const [selected, setSelected] = useState<AdminUser | null>(null)

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Character Management"
        subtitle="Inspect unified player avatars, appearance schemas, preset catalog, and cross-game adapter compatibility."
        breadcrumbs={[{ label: 'Control Center', to: '/admin' }, { label: 'Characters' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {users.map((u) => (
          <div
            key={u.characterId}
            onClick={() => setSelected(u)}
            className="p-3.5 rounded-md bg-[#111317] border border-white/[0.08] hover:border-blue-500/40 transition-colors cursor-pointer flex items-center gap-3.5"
          >
            <div className="rounded bg-[#0B0C0E] border border-white/[0.08] p-1 shrink-0">
              <CharacterAvatar config={u.character} size="md" showBackdrop />
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-zinc-100 truncate">{u.character.name}</span>
                <StatusPill label="Active" tone="ok" dot={false} />
              </div>
              <div className="font-mono text-[11px] text-zinc-500 mt-0.5">
                {u.characterId} · {u.id}
              </div>
              <div className="text-[11px] text-zinc-400 mt-1 capitalize truncate">
                {u.character.bodyType} · {u.character.outfit.replace('-', ' ')} ·{' '}
                {u.character.accessory.replace('-', ' ')}
              </div>
            </div>
          </div>
        ))}
      </div>

      <DetailDrawer
        isOpen={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `Character: ${selected.character.name}` : 'Character'}
        subtitle={selected ? `${selected.characterId} · Owner ${selected.id}` : undefined}
        rawJson={selected?.character}
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex justify-center p-4 rounded bg-[#0B0C0E] border border-white/[0.08]">
              <CharacterAvatar config={selected.character} size="lg" showBackdrop />
            </div>
            <div className="p-3 rounded bg-[#0B0C0E] border border-white/[0.06] space-y-1.5">
              <div className="text-zinc-400 font-medium">Cross-Game Adapter Compatibility</div>
              <div className="flex flex-wrap gap-1.5">
                <StatusPill label="2D Illustrated: Compatible" tone="ok" />
                <StatusPill label="Cozy Pastel: Compatible" tone="ok" />
                <StatusPill label="Vintage Print: Compatible" tone="ok" />
              </div>
            </div>
            <Link
              to={`/admin/users/${selected.id}`}
              className="inline-block px-3 py-1.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30 text-xs"
            >
              Open Owner Profile ({selected.displayName})
            </Link>
          </div>
        )}
      </DetailDrawer>
    </div>
  )
}
