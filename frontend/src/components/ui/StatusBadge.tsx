import type { ExchangeStatus, FavourStatus } from '../../types/api';
import { Badge, type BadgeVariant } from './Badge';

export type TaskStatus = ExchangeStatus | FavourStatus;

const statusConfig: Record<TaskStatus, { label: string; variant: BadgeVariant }> = {
  Draft: { label: 'Draft', variant: 'slate' },
  Offered: { label: 'Offered', variant: 'blue' },
  Requested: { label: 'Requested', variant: 'blue' },
  Countered: { label: 'Countered', variant: 'purple' },
  Accepted: { label: 'Accepted', variant: 'indigo' },
  PendingVerification: { label: 'Pending Verification', variant: 'amber' },
  Refuted: { label: 'Refuted', variant: 'rose' },
  Completed: { label: 'Completed', variant: 'emerald' },
  Rejected: { label: 'Rejected', variant: 'neutral' },
  Canceled: { label: 'Canceled', variant: 'neutral' },
};

export interface StatusBadgeProps {
  status: TaskStatus;
  size?: 'sm' | 'md';
  className?: string;
}

export function StatusBadge({ status, size = 'sm', className = '' }: StatusBadgeProps) {
  const cfg = statusConfig[status] ?? { label: status, variant: 'slate' as BadgeVariant };
  return (
    <Badge variant={cfg.variant} size={size} dot className={className}>
      {cfg.label}
    </Badge>
  );
}
