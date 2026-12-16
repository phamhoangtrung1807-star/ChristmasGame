import { Key, ScrollText, ShieldCheck } from 'lucide-react';
import { PlayerRole, ROLE_INFO } from '../data/gameContent';

export interface CollectedShard {
  id: string;
  label: string;
  value: string;
  detail: string;
}

interface DossierSidebarProps {
  shards: CollectedShard[];
  notes: string[];
  activeRole: PlayerRole;
  bothActive?: boolean;
  currentStage: 1 | 2 | 3 | 4;
}

export function DossierSidebar({
  shards,
  notes,
  activeRole,
  bothActive = false,
  currentStage,
}: DossierSidebarProps) {
  return (
    <aside className="bg-[#11221F]/95 border border-[#24403B] rounded-xl p-6 space-y-6">
      {/* Collected Temporal Coordinate Shards */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
          <Key className="w-4 h-4" aria-hidden="true" />
          <span>Temporal Coordinate Shards ({shards.length}/3)</span>
        </div>
        <p className="text-xs text-[#9FB5B0] mt-1">
          Dial all three shards into the Chronosphere in Stage 4.
        </p>

        <div className="mt-4 divide-y divide-[#203935] border-t border-b border-[#203935]">
          {[
            { title: 'Shard 1 · Era', id: 'shard-1' },
            { title: 'Shard 2 · Locker Key', id: 'shard-2' },
            { title: 'Shard 3 · Date Anchor', id: 'shard-3' },
          ].map((target) => {
            const found = shards.find((s) => s.id === target.id);
            return (
              <div key={target.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#CFE0DC]">{target.title}</p>
                  <p className="text-[11px] text-[#89A19C] truncate">
                    {found ? found.detail : 'Locked — complete stage to extract'}
                  </p>
                </div>
                <span
                  className={`font-mono tabular-nums text-sm font-semibold shrink-0 ${
                    found ? 'text-emerald-300' : 'text-[#546B66]'
                  }`}
                >
                  {found ? found.value : '----'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Field Notes */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
          <ScrollText className="w-4 h-4" aria-hidden="true" />
          <span>Recovered Field Notes</span>
        </div>
        {notes.length === 0 ? (
          <p className="mt-2.5 text-xs text-[#89A19C] leading-relaxed">
            Search the Traitor Elf’s workbench in Stage 2 to log hidden handshake clues here.
          </p>
        ) : (
          <ul className="mt-2.5 space-y-2.5">
            {notes.map((note, idx) => (
              <li
                key={idx}
                className="text-xs text-[#E6ECEA] leading-relaxed pb-2.5 border-b border-[#203935] last:border-b-0 last:pb-0"
              >
                {note}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Co-op Role Sync */}
      <div className="pt-4 border-t border-[#203935]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#CFE0DC]">
          <ShieldCheck className="w-4 h-4 text-amber-300" aria-hidden="true" />
          <span>2-Player Role Sync · Stage {currentStage}</span>
        </div>
        <div className="mt-3 space-y-2.5">
          {(['P1', 'P2'] as PlayerRole[]).map((role) => {
            const isCurrent = bothActive || activeRole === role;
            return (
              <div
                key={role}
                className={`p-3 rounded-lg border transition-colors ${
                  isCurrent
                    ? 'bg-[#17302B] border-amber-400/50 text-[#F5F2EB]'
                    : 'bg-[#0D1A18] border-[#1E3631] text-[#89A19C]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold">{ROLE_INFO[role].name}</p>
                  {isCurrent && (
                    <span className="text-[11px] font-medium text-amber-300">Active</span>
                  )}
                </div>
                <p className="text-[11px] mt-1 leading-snug">{ROLE_INFO[role].summary}</p>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
