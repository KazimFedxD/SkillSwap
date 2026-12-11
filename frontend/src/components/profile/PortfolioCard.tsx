import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  Award,
  Calendar,
  ExternalLink,
  HandCoins,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { PortfolioItemResponse } from '../../types/api';
import { formatDate, formatPoints, formatScore } from '../../utils/format';
import { ensureExternalHref } from '../../utils/validation';
import { Avatar, Badge, Card } from '../ui';

export interface PortfolioCardProps {
  item: PortfolioItemResponse;
  canLinkToSource?: boolean;
}

export function PortfolioCard({ item, canLinkToSource = true }: PortfolioCardProps) {
  const sourceHref =
    item.sourceType === 'Exchange'
      ? `/exchanges/${item.sourceId}`
      : `/favours/${item.sourceId}`;

  return (
    <Card hoverable className="flex flex-col justify-between gap-4">
      <div className="space-y-3">
        {/* Top Row: Verified + Source Type + AI Score */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="emerald" icon={<ShieldCheck className="h-3 w-3" />}>
              Verified Work
            </Badge>
            <Badge
              variant={item.sourceType === 'Exchange' ? 'indigo' : 'amber'}
              icon={
                item.sourceType === 'Exchange' ? (
                  <ArrowLeftRight className="h-3 w-3" />
                ) : (
                  <HandCoins className="h-3 w-3" />
                )
              }
            >
              {item.sourceType} #{item.sourceId}
            </Badge>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              {formatScore(item.completionScore)} AI
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-line bg-subtle px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-ink">
              <Award className="h-3 w-3 text-amber-600 dark:text-amber-400" />+
              {formatPoints(item.pointsEarned, 'pts')}
            </span>
          </div>
        </div>

        {/* Title */}
        <div>
          {canLinkToSource ? (
            <Link
              to={sourceHref}
              className="text-base font-bold text-ink hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              {item.title}
            </Link>
          ) : (
            <h3 className="text-base font-bold text-ink">{item.title}</h3>
          )}
        </div>

        {/* AI Summary */}
        {item.aiSummary && (
          <div className="rounded-lg border border-line/80 bg-subtle/50 px-3 py-2.5 text-xs text-ink-secondary leading-relaxed">
            <span className="inline-flex items-center gap-1 font-semibold text-ink mr-1">
              <Sparkles className="h-3 w-3 text-indigo-500" />
              AI Evaluation:
            </span>
            {item.aiSummary}
          </div>
        )}

        {/* Skills & Categories */}
        {(item.skills.length > 0 || item.categories.length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {item.categories.map((cat) => (
              <Badge key={`cat-${cat}`} variant="slate" icon={<Tag className="h-3 w-3" />}>
                {cat}
              </Badge>
            ))}
            {item.skills.map((sk) => (
              <Badge key={`sk-${sk}`} variant="indigo">
                {sk}
              </Badge>
            ))}
          </div>
        )}

        {/* Proof Links */}
        {item.proofLinks.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {item.proofLinks.map((url, idx) => (
              <a
                key={idx}
                href={ensureExternalHref(url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium text-indigo-600 hover:border-indigo-300 dark:text-indigo-400 max-w-full"
              >
                <ExternalLink className="h-3 w-3 shrink-0" />
                <span className="truncate max-w-[210px]">{url}</span>
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Footer: Partner & Date */}
      <div className="pt-3 border-t border-line flex items-center justify-between gap-2 text-xs text-ink-muted">
        <Link
          to={`/users/${item.partnerId}`}
          className="inline-flex items-center gap-2 text-ink-secondary hover:text-indigo-600 dark:hover:text-indigo-400 font-medium min-w-0"
        >
          <Avatar name={item.partnerUsername} size="xs" />
          <span className="truncate">Partner: @{item.partnerUsername}</span>
        </Link>
        <span className="inline-flex items-center gap-1 shrink-0 font-mono text-[11px]">
          <Calendar className="h-3 w-3" />
          {formatDate(item.completedAt)}
        </span>
      </div>
    </Card>
  );
}
