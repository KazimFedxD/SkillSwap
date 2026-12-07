import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Calendar,
  Check,
  Clock,
  RefreshCw,
  Repeat,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  exchangeStatusMeta,
  getAvailableExchangeActions,
  isMeaningfulDateIso,
} from '../lib/exchanges-utils';
import type { AuthUser, ExchangeLineItem, ExchangeRecord } from '../lib/types';

interface ExchangeDetailModalProps {
  exchange: ExchangeRecord | null;
  allExchanges: ExchangeRecord[];
  currentUser: AuthUser | null;
  loading: boolean;
  error: string | null;
  busyAction: string | null;
  onClose: () => void;
  onSelectExchange: (exchangeId: number) => void;
  onAccept: (exchange: ExchangeRecord) => void;
  onReject: (exchange: ExchangeRecord) => void;
  onCancel: (exchange: ExchangeRecord) => void;
  onOpenCounter: (exchange: ExchangeRecord) => void;
}

function formatReadableDate(iso?: string | null): string {
  if (!isMeaningfulDateIso(iso)) return 'Flexible';
  return new Date(iso as string).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function LineItemsList({ items }: { items: ExchangeLineItem[] }) {
  if (items.length === 0) {
    return (
      <p style={{ margin: '0.4rem 0 0', fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
        No deliverable items listed.
      </p>
    );
  }

  return (
    <div className="exchange-detail-items">
      {items.map((item) => (
        <div key={item.id} className="exchange-detail-item">
          <div className="exchange-detail-item-top">
            <strong style={{ fontSize: '0.93rem' }}>{item.title}</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              <span className="stamp stamp-ink">{item.skillName}</span>
              {item.points > 0 && (
                <span className="stamp stamp-ochre">{item.points} pts</span>
              )}
            </div>
          </div>

          {item.note && (
            <p style={{ margin: '0.28rem 0 0', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
              {item.note}
            </p>
          )}

          <div
            className="font-mono"
            style={{
              marginTop: '0.35rem',
              fontSize: '0.72rem',
              color: 'var(--ink-muted)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.85rem',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem' }}>
              <Calendar size={12} />
              Due {formatReadableDate(item.deadline)}
            </span>
            {item.providerEmail && <span>Provider: {item.providerEmail}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ExchangeDetailModal({
  exchange,
  allExchanges,
  currentUser,
  loading,
  error,
  busyAction,
  onClose,
  onSelectExchange,
  onAccept,
  onReject,
  onCancel,
  onOpenCounter,
}: ExchangeDetailModalProps) {
  const [confirmMode, setConfirmMode] = useState<'reject' | 'cancel' | null>(null);

  useEffect(() => {
    setConfirmMode(null);
  }, [exchange?.id, exchange?.exchangeStatus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyAction) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busyAction, onClose]);

  const statusMeta = exchange ? exchangeStatusMeta(exchange.exchangeStatus) : null;
  const perms = exchange ? getAvailableExchangeActions(exchange, currentUser) : null;

  const childCounter = exchange
    ? allExchanges.find((e) => e.parentExchangeId === exchange.id)
    : undefined;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exchange-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busyAction) onClose();
      }}
    >
      <div className="ledger-card modal-dialog modal-dialog-wide reveal">
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
              <span className="eyebrow">
                Ledger Ticket {exchange ? `#EX-${String(exchange.id).padStart(4, '0')}` : ''}
              </span>
              {statusMeta && (
                <span className={`stamp ${statusMeta.stampClass}`}>
                  {statusMeta.label}
                </span>
              )}
              {exchange?.counter && (
                <span className="stamp stamp-ink">
                  <Repeat size={11} />
                  Counter #{exchange.counterNumber}
                </span>
              )}
            </div>
            <h2 id="exchange-detail-title" className="panel-title" style={{ marginBottom: 0 }}>
              {loading && !exchange ? 'Loading Exchange…' : exchange?.title ?? 'Exchange Details'}
            </h2>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            disabled={Boolean(busyAction)}
            aria-label="Close detail modal"
            style={{ padding: '0.4rem' }}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body form-stack">
          {loading && (
            <div className="empty-inline" style={{ padding: '0.25rem 0' }}>
              <RefreshCw size={15} className="spin" />
              Syncing latest status from <code className="font-mono">GET /api/exchange/&#123;id&#125;</code>…
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {exchange && perms && (
            <>
              {/* Counter-offer lineage navigation */}
              {((exchange.counter && exchange.parentExchangeId > 0) || childCounter) && (
                <div className="exchange-lineage-bar font-mono">
                  {exchange.counter && exchange.parentExchangeId > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onSelectExchange(exchange.parentExchangeId)}
                    >
                      <Repeat size={13} />
                      View Parent #EX-{String(exchange.parentExchangeId).padStart(4, '0')}
                    </button>
                  )}
                  {childCounter && (
                    <button
                      type="button"
                      className="btn btn-ink btn-sm"
                      onClick={() => onSelectExchange(childCounter.id)}
                    >
                      <ArrowLeftRight size={13} />
                      Jump to Counter #EX-{String(childCounter.id).padStart(4, '0')}
                    </button>
                  )}
                </div>
              )}

              {/* Specimen Barter Ticket */}
              <div className="ticket-card" style={{ boxShadow: 'none' }}>
                <div className="ticket-header">
                  <span>
                    OFFEROR: {exchange.offerorUsername.toUpperCase()}
                    {perms.role === 'offeror' ? ' (YOU)' : ''}
                  </span>
                  <span>
                    OFFEREE: {exchange.offereeUsername.toUpperCase()}
                    {perms.role === 'offeree' ? ' (YOU)' : ''}
                  </span>
                </div>

                <div className="ticket-body">
                  <div className="swap-party">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="stamp stamp-forest">
                        {perms.role === 'offeror'
                          ? 'You Offer'
                          : `${exchange.offerorUsername} Offers`}
                      </span>
                      <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                        {exchange.offerorEmail}
                      </span>
                    </div>

                    <LineItemsList items={exchange.offeredItems} />

                    {exchange.offerorDescription.trim() && (
                      <p className="exchange-party-note">
                        {exchange.offerorDescription}
                      </p>
                    )}
                  </div>

                  <div className="swap-connector" aria-hidden="true">
                    <span className="swap-connector-pill">
                      <ArrowLeftRight size={13} />
                      {exchange.offeredItems.length} : {exchange.requestedItems.length} DIRECT SKILL SWAP
                    </span>
                  </div>

                  <div className="swap-party">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="stamp stamp-terracotta">
                        {perms.role === 'offeree'
                          ? 'Requested From You'
                          : `Requested From ${exchange.offereeUsername}`}
                      </span>
                      <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                        {exchange.offereeEmail}
                      </span>
                    </div>

                    <LineItemsList items={exchange.requestedItems} />

                    {exchange.offereeDescription.trim() && (
                      <p className="exchange-party-note">
                        {exchange.offereeDescription}
                      </p>
                    )}
                  </div>

                  <div className="ticket-perforation" />

                  <div className="valuation-box">
                    <div>
                      <div className="eyebrow" style={{ color: 'var(--ochre)' }}>
                        <Sparkles size={13} />
                        Exchange Point Valuation
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: '0.2rem' }}>
                        Offeror {exchange.offerorAcceptance ? 'Signed' : 'Pending'} • Offeree{' '}
                        {exchange.offereeAcceptance || exchange.exchangeStatus === 2
                          ? 'Signed'
                          : 'Awaiting Response'}
                        {isMeaningfulDateIso(exchange.createdAt) &&
                          ` • Created ${formatReadableDate(exchange.createdAt)}`}
                      </div>
                    </div>

                    <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {exchange.totalOfferedPoints} pts{' '}
                      <span style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>↔</span>{' '}
                      {exchange.totalRequestedPoints} pts
                    </div>
                  </div>
                </div>
              </div>

              {exchange.exchangeStatus === 2 && (
                <div className="alert alert-success" style={{ marginBottom: 0 }}>
                  <Clock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    <strong>Swap Accepted &amp; Active:</strong> Both members have locked in
                    deliverables. Proof-of-Work completion is disabled until backend completion
                    verification is enabled.
                  </span>
                </div>
              )}

              {confirmMode && (
                <div className="confirm-strip">
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                    {confirmMode === 'reject'
                      ? 'Reject this swap proposal? You can also send a Counter-Offer instead.'
                      : 'Cancel your swap proposal? This cannot be undone.'}
                  </span>
                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={Boolean(busyAction)}
                      onClick={() => {
                        if (confirmMode === 'reject') onReject(exchange);
                        else onCancel(exchange);
                      }}
                    >
                      {busyAction ? 'Working…' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={Boolean(busyAction)}
                      onClick={() => setConfirmMode(null)}
                    >
                      Keep Offer
                    </button>
                  </div>
                </div>
              )}

              <div className="modal-footer" style={{ flexWrap: 'wrap' }}>
                {perms.canAccept && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={Boolean(busyAction)}
                    onClick={() => onAccept(exchange)}
                  >
                    <Check size={15} />
                    {busyAction === `accept-${exchange.id}` ? 'Accepting…' : 'Accept Swap'}
                  </button>
                )}

                {perms.canCounter && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={Boolean(busyAction)}
                    onClick={() => {
                      onClose();
                      onOpenCounter(exchange);
                    }}
                  >
                    <Repeat size={15} />
                    Counter Offer
                  </button>
                )}

                {perms.canReject && confirmMode !== 'reject' && (
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    disabled={Boolean(busyAction)}
                    onClick={() => setConfirmMode('reject')}
                  >
                    <XCircle size={15} />
                    Reject
                  </button>
                )}

                {perms.canCancel && confirmMode !== 'cancel' && (
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    disabled={Boolean(busyAction)}
                    onClick={() => setConfirmMode('cancel')}
                  >
                    <XCircle size={15} />
                    Cancel Proposal
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-ink btn-sm"
                  onClick={onClose}
                  disabled={Boolean(busyAction)}
                >
                  Close
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
