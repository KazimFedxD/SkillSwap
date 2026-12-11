import { useEffect, useMemo, useState } from 'react';
import { Search, ShieldCheck, UserCheck } from 'lucide-react';
import { useMarketplaceSkills } from '../../hooks/useSkills';
import { useLeaderboard } from '../../hooks/useUsers';
import { Avatar, Badge, Input, Skeleton } from '../ui';

export interface SelectedPartner {
  id: number;
  username: string;
}

export interface PartnerPickerProps {
  currentUserId: number;
  selectedPartner: SelectedPartner | null;
  onSelect: (partner: SelectedPartner, initialSkillId?: number) => void;
  label?: string;
}

export function PartnerPicker({
  currentUserId,
  selectedPartner,
  onSelect,
  label = 'Select Partner',
}: PartnerPickerProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const skillsQuery = useMarketplaceSkills({
    query: debouncedQuery || undefined,
    listingType: 'Offered',
  });

  const leaderboardQuery = useLeaderboard({ limit: 50 });

  const candidates = useMemo(() => {
    const map = new Map<
      number,
      {
        id: number;
        username: string;
        skills: { id: number; name: string; category: string }[];
        reputationScore?: number;
      }
    >();

    for (const skill of skillsQuery.data ?? []) {
      if (skill.userId === currentUserId) continue;
      const existing = map.get(skill.userId);
      if (existing) {
        existing.skills.push({ id: skill.id, name: skill.name, category: skill.category });
      } else {
        map.set(skill.userId, {
          id: skill.userId,
          username: skill.username,
          skills: [{ id: skill.id, name: skill.name, category: skill.category }],
        });
      }
    }

    for (const entry of leaderboardQuery.data ?? []) {
      if (entry.userId === currentUserId) continue;
      const q = debouncedQuery.toLowerCase();
      const matchesName = !q || entry.username.toLowerCase().includes(q);
      const existing = map.get(entry.userId);
      if (existing) {
        existing.reputationScore = entry.reputationScore;
      } else if (matchesName) {
        map.set(entry.userId, {
          id: entry.userId,
          username: entry.username,
          skills: [],
          reputationScore: entry.reputationScore,
        });
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => (b.skills.length > 0 ? 1 : 0) - (a.skills.length > 0 ? 1 : 0)
    );
  }, [skillsQuery.data, leaderboardQuery.data, currentUserId, debouncedQuery]);

  if (selectedPartner) {
    return (
      <div className="space-y-1.5">
        <span className="block text-xs font-semibold uppercase tracking-wide text-ink-secondary">
          {label}
        </span>
        <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 dark:border-indigo-500/30 dark:bg-indigo-500/10 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar name={selectedPartner.username} size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink truncate">@{selectedPartner.username}</p>
              <p className="text-[11px] text-ink-muted font-mono">Member #{selectedPartner.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelect({ id: 0, username: '' })}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
          >
            Change
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <Input
        label={label}
        placeholder="Search by offered skill (e.g. React, Design) or username..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        leftIcon={<Search className="h-4 w-4" />}
      />

      <div className="max-h-52 overflow-y-auto rounded-xl border border-line bg-subtle/40 divide-y divide-line">
        {skillsQuery.isLoading && leaderboardQuery.isLoading ? (
          <div className="p-3 space-y-2.5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : candidates.length === 0 ? (
          <div className="p-5 text-center text-xs text-ink-muted">
            No other members found matching "{query}". Ensure your partner has registered and listed
            at least one Offered skill.
          </div>
        ) : (
          candidates.map((cand) => (
            <button
              key={cand.id}
              type="button"
              onClick={() =>
                onSelect({ id: cand.id, username: cand.username }, cand.skills[0]?.id)
              }
              className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-surface transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar name={cand.username} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink truncate">@{cand.username}</p>
                  <div className="flex flex-wrap items-center gap-1 mt-0.5">
                    {cand.skills.slice(0, 3).map((sk) => (
                      <Badge key={sk.id} variant="slate" size="sm">
                        {sk.name}
                      </Badge>
                    ))}
                    {cand.skills.length === 0 && (
                      <span className="text-[11px] text-ink-muted">No offered skills listed yet</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {cand.reputationScore !== undefined && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="h-3 w-3" />
                    {cand.reputationScore}
                  </span>
                )}
                <UserCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
