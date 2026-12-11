import { Coins, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPoints } from '../../utils/format';
import { Tooltip } from '../ui/Tooltip';

export interface DualBalanceHudProps {
  favourPoints: number;
  reputationScore: number;
  compact?: boolean;
}

export function DualBalanceHud({
  favourPoints,
  reputationScore,
  compact = false,
}: DualBalanceHudProps) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <Tooltip content="Spendable FavourPoints Wallet: fund one-sided Favours without affecting your Reputation rank.">
        <Link
          to="/favours"
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/90 bg-amber-50/90 px-2.5 py-1 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100/90 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
        >
          <Coins className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="font-mono font-semibold tabular-nums">{formatPoints(favourPoints)}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700/90 dark:text-amber-300/90">
            FP
          </span>
          {!compact && (
            <span className="hidden xl:inline text-[11px] text-amber-700/80 dark:text-amber-300/75">
              Wallet
            </span>
          )}
        </Link>
      </Tooltip>

      <Tooltip content="Lifetime ReputationScore: never decreases when you spend FavourPoints. Drives your Community Leaderboard rank.">
        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/90 px-2.5 py-1 text-xs font-medium text-emerald-900 transition-colors hover:bg-emerald-100/90 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="font-mono font-semibold tabular-nums">
            {formatPoints(reputationScore)}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700/90 dark:text-emerald-300/90">
            REP
          </span>
          {!compact && (
            <span className="hidden xl:inline text-[11px] text-emerald-700/80 dark:text-emerald-300/75">
              Reputation
            </span>
          )}
        </Link>
      </Tooltip>
    </div>
  );
}
