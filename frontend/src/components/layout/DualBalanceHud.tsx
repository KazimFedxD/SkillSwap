import { Sparkles, ShieldCheck } from 'lucide-react';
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
    <div className="flex items-center gap-2">
      <Tooltip content="Spendable FavourPoints: barter currency to request favours or escrow agreements.">
        <Link
          to="/favours"
          className="group relative inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-50 to-orange-50/80 px-3 py-1 text-xs font-semibold text-amber-900 shadow-sm transition-all duration-200 hover:shadow-md hover:shadow-amber-500/20 hover:-translate-y-0.5 dark:border-amber-500/40 dark:bg-gradient-to-r dark:from-amber-950/40 dark:to-orange-950/40 dark:text-amber-200"
        >
          <div className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-white shadow-xs">
            <Sparkles className="h-2.5 w-2.5" />
          </div>
          <span className="font-mono font-bold tabular-nums text-amber-950 dark:text-amber-100">{formatPoints(favourPoints)}</span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            FP
          </span>
          {!compact && (
            <span className="hidden xl:inline text-[11px] font-medium text-amber-700/80 dark:text-amber-300/80">
              Wallet
            </span>
          )}
        </Link>
      </Tooltip>

      <Tooltip content="Verified Reputation Score: earned by completing trades and verified skill proofs.">
        <Link
          to="/leaderboard"
          className="group relative inline-flex items-center gap-1.5 rounded-full border border-emerald-300/80 bg-gradient-to-r from-emerald-50 to-teal-50/80 px-3 py-1 text-xs font-semibold text-emerald-900 shadow-sm transition-all duration-200 hover:shadow-md hover:shadow-emerald-500/20 hover:-translate-y-0.5 dark:border-emerald-500/40 dark:bg-gradient-to-r dark:from-emerald-950/40 dark:to-teal-950/40 dark:text-emerald-200"
        >
          <div className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
            <ShieldCheck className="h-2.5 w-2.5" />
          </div>
          <span className="font-mono font-bold tabular-nums text-emerald-950 dark:text-emerald-100">
            {formatPoints(reputationScore)}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            REP
          </span>
          {!compact && (
            <span className="hidden xl:inline text-[11px] font-medium text-emerald-700/80 dark:text-emerald-300/80">
              Score
            </span>
          )}
        </Link>
      </Tooltip>
    </div>
  );
}
