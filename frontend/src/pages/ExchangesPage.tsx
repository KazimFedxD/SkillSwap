import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Compass,
  Eye,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { exchangesApi, skillsApi } from '../lib/api';
import {
  exchangeStatusMeta,
  getAvailableExchangeActions,
  getExchangeViewerRole,
} from '../lib/exchanges-utils';
import type { ExchangeRecord, ExchangeStatusCode, SkillItem } from '../lib/types';
import { ExchangeFormModal } from '../components/ExchangeFormModal';
import { ExchangeDetailModal } from '../components/ExchangeDetailModal';

type ExchangeTab = 'all' | 'incoming' | 'sent' | 'accepted' | 'history';

const STATUS_CHIPS: Array<{ label: string; value: 'all' | ExchangeStatusCode }> = [
  { label: 'All Statuses', value: 'all' },
  { label: 'Offered', value: 0 },
  { label: 'Accepted', value: 2 },
  { label: 'Countered', value: 1 },
  { label: 'Rejected', value: 3 },
  { label: 'Canceled', value: 5 },
  { label: 'Completed', value: 4 },
];

interface LocationPrefillState {
  prefillSkill?: SkillItem;
}

export function ExchangesPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [exchanges, setExchanges] = useState<ExchangeRecord[]>([]);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // View & filter controls
  const [tab, setTab] = useState<ExchangeTab>('all');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ExchangeStatusCode>('all');

  // Create / Counter modal state
  const [formState, setFormState] = useState<{
    open: boolean;
    mode: 'create' | 'counter';
    prefillSkill: SkillItem | null;
    sourceExchange: ExchangeRecord | null;
  }>({
    open: false,
    mode: 'create',
    prefillSkill: null,
    sourceExchange: null,
  });

  // Detail modal state
  const [detailState, setDetailState] = useState<{
    open: boolean;
    exchange: ExchangeRecord | null;
    loading: boolean;
    error: string | null;
  }>({
    open: false,
    exchange: null,
    loading: false,
    error: null,
  });

  // Inline card action state
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [confirmCardAction, setConfirmCardAction] = useState<{
    id: number;
    kind: 'reject' | 'cancel';
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [exchangeList, skillList] = await Promise.all([
        exchangesApi.list(),
        skillsApi.listAll().catch(() => [] as SkillItem[]),
      ]);
      setExchanges(exchangeList);
      setSkills(skillList);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load exchanges from backend.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Handle incoming "Propose Swap" navigation state from Skill Marketplace
  useEffect(() => {
    const state = location.state as LocationPrefillState | null;
    if (state?.prefillSkill) {
      const incomingSkill = state.prefillSkill;
      setFormState({
        open: true,
        mode: 'create',
        prefillSkill: incomingSkill,
        sourceExchange: null,
      });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const counts = useMemo(() => {
    let incoming = 0;
    let sent = 0;
    let accepted = 0;
    let history = 0;

    for (const ex of exchanges) {
      const role = getExchangeViewerRole(ex, user);
      if (ex.exchangeStatus === 0) {
        if (role === 'offeree') incoming++;
        else if (role === 'offeror') sent++;
      } else if (ex.exchangeStatus === 2) {
        accepted++;
      } else {
        history++;
      }
    }

    return {
      total: exchanges.length,
      incoming,
      sent,
      accepted,
      history,
    };
  }, [exchanges, user]);

  const visibleExchanges = useMemo(() => {
    const q = appliedQuery.trim().toLowerCase();

    return exchanges.filter((ex) => {
      const role = getExchangeViewerRole(ex, user);

      if (tab === 'incoming' && !(ex.exchangeStatus === 0 && role === 'offeree')) {
        return false;
      }
      if (tab === 'sent' && !(ex.exchangeStatus === 0 && role === 'offeror')) {
        return false;
      }
      if (tab === 'accepted' && ex.exchangeStatus !== 2) {
        return false;
      }
      if (
        tab === 'history' &&
        (ex.exchangeStatus === 0 || ex.exchangeStatus === 2)
      ) {
        return false;
      }

      if (statusFilter !== 'all' && ex.exchangeStatus !== statusFilter) {
        return false;
      }

      if (q) {
        const itemsText = [...ex.offeredItems, ...ex.requestedItems]
          .map((i) => `${i.title} ${i.skillName} ${i.note}`)
          .join(' ');
        const hay = `${ex.id} ${ex.title} ${ex.offerorUsername} ${ex.offereeUsername} ${ex.offerorEmail} ${ex.offereeEmail} ${ex.offerorDescription} ${ex.offereeDescription} ${itemsText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [appliedQuery, exchanges, statusFilter, tab, user]);

  const hasActiveFilters = Boolean(appliedQuery || statusFilter !== 'all');

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAppliedQuery(searchInput.trim());
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setAppliedQuery('');
    setStatusFilter('all');
  };

  const openCreateModal = () => {
    setFormState({
      open: true,
      mode: 'create',
      prefillSkill: null,
      sourceExchange: null,
    });
  };

  const openCounterModal = (exchange: ExchangeRecord) => {
    setFormState({
      open: true,
      mode: 'counter',
      prefillSkill: null,
      sourceExchange: exchange,
    });
  };

  const handleInspect = async (exchangeOrId: ExchangeRecord | number) => {
    const initial =
      typeof exchangeOrId === 'number'
        ? exchanges.find((e) => e.id === exchangeOrId) ?? null
        : exchangeOrId;
    const targetId = typeof exchangeOrId === 'number' ? exchangeOrId : exchangeOrId.id;

    setDetailState({ open: true, exchange: initial, loading: true, error: null });
    try {
      const fresh = await exchangesApi.getById(targetId);
      setDetailState({ open: true, exchange: fresh, loading: false, error: null });
      setExchanges((prev) =>
        prev.some((e) => e.id === fresh.id)
          ? prev.map((e) => (e.id === fresh.id ? fresh : e))
          : [fresh, ...prev]
      );
    } catch (err) {
      setDetailState({
        open: true,
        exchange: initial,
        loading: false,
        error: err instanceof Error ? err.message : 'Unable to refresh exchange details.',
      });
    }
  };

  const handleSaved = (saved: ExchangeRecord, mode: 'create' | 'counter') => {
    setFormState({
      open: false,
      mode: 'create',
      prefillSkill: null,
      sourceExchange: null,
    });
    setBanner({
      tone: 'ok',
      text:
        mode === 'create'
          ? `Sent swap proposal "${saved.title}" (#EX-${String(saved.id).padStart(4, '0')}).`
          : `Sent counter-offer #EX-${String(saved.id).padStart(4, '0')} (Round #${saved.counterNumber}).`,
    });
    void loadData();
  };

  const runLifecycleAction = async (
    kind: 'accept' | 'reject' | 'cancel',
    exchange: ExchangeRecord
  ) => {
    const actionKey = `${kind}-${exchange.id}`;
    setBusyAction(actionKey);
    setBanner(null);

    try {
      let updated: ExchangeRecord;
      if (kind === 'accept') {
        updated = await exchangesApi.accept(exchange.id);
      } else if (kind === 'reject') {
        updated = await exchangesApi.reject(exchange.id);
      } else {
        updated = await exchangesApi.cancel(exchange.id);
      }

      setExchanges((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      setConfirmCardAction(null);
      setDetailState((prev) =>
        prev.open && prev.exchange?.id === updated.id
          ? { ...prev, exchange: updated, error: null }
          : prev
      );

      const pastTense =
        kind === 'accept' ? 'Accepted' : kind === 'reject' ? 'Rejected' : 'Canceled';
      setBanner({
        tone: 'ok',
        text: `${pastTense} exchange #EX-${String(updated.id).padStart(4, '0')} ("${updated.title}").`,
      });
    } catch (err) {
      setBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : `Unable to ${kind} exchange.`,
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div>
      {/* Header Banner */}
      <div className="welcome-banner reveal">
        <div>
          <span className="eyebrow">
            <Repeat size={14} />
            Peer-to-Peer Barter Ledger
          </span>
          <h1 className="welcome-title">Skill Exchanges</h1>
          <p style={{ margin: 0, color: 'var(--ink-secondary)', maxWidth: '64ch' }}>
            Propose multi-deliverable skill swaps, negotiate counter-offers with guild
            members, and manage active agreements from one ledger.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => void loadData()}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            Refresh
          </button>

          <Link to="/app/skills" className="btn btn-ghost btn-sm">
            <Compass size={15} />
            Browse Marketplace
          </Link>

          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            New Exchange
          </button>
        </div>
      </div>

      {/* Metrics Strip */}
      <section
        className="metrics-strip reveal"
        style={{ '--delay': '60ms' } as React.CSSProperties}
        aria-label="Exchange ledger summary"
      >
        <div className="metric-pill">
          <span
            className="metric-label font-mono"
            style={{ color: counts.incoming > 0 ? 'var(--accent)' : undefined }}
          >
            Action Needed
          </span>
          <strong className="metric-num font-display">{counts.incoming}</strong>
        </div>
        <div className="metric-pill">
          <span className="metric-label font-mono" style={{ color: 'var(--ochre)' }}>
            Sent &amp; Pending
          </span>
          <strong className="metric-num font-display">{counts.sent}</strong>
        </div>
        <div className="metric-pill">
          <span className="metric-label font-mono" style={{ color: 'var(--forest)' }}>
            Accepted Swaps
          </span>
          <strong className="metric-num font-display">{counts.accepted}</strong>
        </div>
        <div className="metric-pill">
          <span className="metric-label font-mono">Total Records</span>
          <strong className="metric-num font-display">{counts.total}</strong>
        </div>
      </section>

      {/* Tabs */}
      <div
        className="tabs-bar reveal"
        style={{ '--delay': '100ms' } as React.CSSProperties}
        role="tablist"
        aria-label="Exchange views"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'all'}
          className={`tab-pill ${tab === 'all' ? 'active' : ''}`}
          onClick={() => setTab('all')}
        >
          All Exchanges ({counts.total})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'incoming'}
          className={`tab-pill ${tab === 'incoming' ? 'active' : ''}`}
          onClick={() => setTab('incoming')}
        >
          Incoming Offers ({counts.incoming})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sent'}
          className={`tab-pill ${tab === 'sent' ? 'active' : ''}`}
          onClick={() => setTab('sent')}
        >
          Sent Proposals ({counts.sent})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'accepted'}
          className={`tab-pill ${tab === 'accepted' ? 'active' : ''}`}
          onClick={() => setTab('accepted')}
        >
          Accepted ({counts.accepted})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          className={`tab-pill ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          History ({counts.history})
        </button>
      </div>

      {/* Inline Feedback Banner */}
      {banner && (
        <div
          className={`alert ${banner.tone === 'ok' ? 'alert-success' : 'alert-error'}`}
          role="status"
          style={{ justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {banner.tone === 'ok' ? (
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            ) : (
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            className="icon-dismiss"
            onClick={() => setBanner(null)}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Search & Status Filter Bar */}
      <section
        className="subtle-card filter-bar reveal"
        style={{ '--delay': '130ms' } as React.CSSProperties}
      >
        <form onSubmit={handleSearchSubmit} className="filter-row">
          <div className="input-wrap" style={{ flex: '1 1 260px' }}>
            <Search size={16} className="input-leading-icon" aria-hidden="true" />
            <input
              type="search"
              className="input input-with-leading"
              placeholder="Search by exchange title, partner, or skill deliverable…"
              value={searchInput}
              onChange={(e) => {
                const next = e.target.value;
                setSearchInput(next);
                if (next === '') setAppliedQuery('');
              }}
            />
          </div>

          <button type="submit" className="btn btn-ink btn-sm">
            Search
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleClearFilters}
            >
              Clear
            </button>
          )}
        </form>

        <div className="category-chips" role="group" aria-label="Filter by exchange status">
          {STATUS_CHIPS.map((chip) => (
            <button
              key={String(chip.value)}
              type="button"
              className={`chip ${statusFilter === chip.value ? 'active' : ''}`}
              onClick={() =>
                setStatusFilter(
                  statusFilter === chip.value && chip.value !== 'all' ? 'all' : chip.value
                )
              }
            >
              {chip.label}
            </button>
          ))}
        </div>
      </section>

      {loadError && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{loadError}</span>
        </div>
      )}

      {/* Ticket Grid */}
      {loading ? (
        <div className="exchanges-grid">
          {[0, 1].map((i) => (
            <div key={i} className="subtle-card skill-card skeleton-card" aria-hidden="true">
              <div className="skeleton-line" style={{ width: '48%' }} />
              <div className="skeleton-line" style={{ width: '78%', height: '1.4rem' }} />
              <div className="skeleton-line" style={{ width: '100%', height: '3.2rem' }} />
              <div className="skeleton-line" style={{ width: '64%' }} />
            </div>
          ))}
        </div>
      ) : visibleExchanges.length === 0 ? (
        <div className="ledger-card empty-state reveal">
          <span className="stamp stamp-ochre">
            <Sparkles size={13} />
            {exchanges.length === 0 ? 'No Exchanges Yet' : 'No Matching Tickets'}
          </span>
          <h2 className="panel-title" style={{ marginTop: '0.85rem' }}>
            {exchanges.length === 0
              ? 'Your barter ledger has no exchange proposals yet'
              : 'No exchanges match your current tab or filters'}
          </h2>
          <p style={{ color: 'var(--ink-secondary)', maxWidth: '52ch', margin: '0 auto 1.35rem' }}>
            {exchanges.length === 0
              ? 'Start a swap directly from any member listing in the Skill Marketplace, or draft a new multi-item proposal right here.'
              : 'Try switching tabs or clearing your search and status filters.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {(hasActiveFilters || tab !== 'all') && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setTab('all');
                  handleClearFilters();
                }}
              >
                Show All Exchanges
              </button>
            )}
            <Link to="/app/skills" className="btn btn-ghost">
              <Compass size={16} />
              Explore Marketplace
            </Link>
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <Plus size={16} />
              Propose Swap
            </button>
          </div>
        </div>
      ) : (
        <div className="exchanges-grid">
          {visibleExchanges.map((ex, idx) => {
            const meta = exchangeStatusMeta(ex.exchangeStatus);
            const perms = getAvailableExchangeActions(ex, user);
            const isOfferor = perms.role === 'offeror';
            const partnerName = isOfferor ? ex.offereeUsername : ex.offerorUsername;
            const partnerEmail = isOfferor ? ex.offereeEmail : ex.offerorEmail;
            const mySideItems = isOfferor ? ex.offeredItems : ex.requestedItems;
            const theirSideItems = isOfferor ? ex.requestedItems : ex.offeredItems;
            const childCounter = exchanges.find((c) => c.parentExchangeId === ex.id);
            const confirming =
              confirmCardAction?.id === ex.id ? confirmCardAction.kind : null;

            return (
              <article
                key={ex.id}
                className="ticket-card exchange-ticket reveal"
                style={{ '--delay': `${Math.min(idx * 45, 260)}ms` } as React.CSSProperties}
              >
                <div className="ticket-header">
                  <span>
                    TICKET #EX-{String(ex.id).padStart(4, '0')}
                    {ex.counter ? ` • COUNTER #${ex.counterNumber}` : ''}
                  </span>
                  <span className="exchange-ticket-status">{meta.label.toUpperCase()}</span>
                </div>

                <div className="ticket-body exchange-ticket-body">
                  <div className="exchange-card-top">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <span className={`stamp ${meta.stampClass}`}>{meta.label}</span>
                      <span
                        className={`stamp ${
                          perms.role === 'offeree' && ex.exchangeStatus === 0
                            ? 'stamp-terracotta'
                            : 'stamp-ink'
                        }`}
                      >
                        {perms.role === 'offeree'
                          ? ex.exchangeStatus === 0
                            ? 'Needs Your Reply'
                            : 'Received'
                          : 'Sent by You'}
                      </span>
                    </div>

                    <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                      With <strong>{partnerName}</strong> ({partnerEmail})
                    </span>
                  </div>

                  <h3 className="exchange-card-title">{ex.title}</h3>

                  {/* Compact Barter Summary */}
                  <div className="exchange-mini-parties">
                    <div className="swap-party">
                      <span className="eyebrow" style={{ color: 'var(--forest)', fontSize: '0.68rem' }}>
                        {isOfferor ? 'You Offer' : 'Requested From You'} ({mySideItems.length})
                      </span>
                      <ul className="exchange-mini-list">
                        {mySideItems.slice(0, 3).map((item) => (
                          <li key={item.id}>
                            <strong>{item.title}</strong>{' '}
                            <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                              • {item.skillName}
                            </span>
                          </li>
                        ))}
                        {mySideItems.length > 3 && (
                          <li className="font-mono" style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
                            +{mySideItems.length - 3} more…
                          </li>
                        )}
                      </ul>
                    </div>

                    <div className="swap-connector" aria-hidden="true">
                      <span className="swap-connector-pill">
                        <ArrowLeftRight size={12} />
                        SWAP
                      </span>
                    </div>

                    <div className="swap-party">
                      <span className="eyebrow" style={{ color: 'var(--accent)', fontSize: '0.68rem' }}>
                        {isOfferor ? `From ${partnerName}` : `${partnerName} Offers`} ({theirSideItems.length})
                      </span>
                      <ul className="exchange-mini-list">
                        {theirSideItems.slice(0, 3).map((item) => (
                          <li key={item.id}>
                            <strong>{item.title}</strong>{' '}
                            <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                              • {item.skillName}
                            </span>
                          </li>
                        ))}
                        {theirSideItems.length > 3 && (
                          <li className="font-mono" style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
                            +{theirSideItems.length - 3} more…
                          </li>
                        )}
                      </ul>
                    </div>
                  </div>

                  <div className="ticket-perforation" />

                  <div className="exchange-card-valuation font-mono">
                    <span>
                      Offered: <strong>{ex.totalOfferedPoints} pts</strong> ↔ Requested:{' '}
                      <strong>{ex.totalRequestedPoints} pts</strong>
                    </span>
                    {childCounter ? (
                      <button
                        type="button"
                        className="chip chip-sm"
                        onClick={() => void handleInspect(childCounter)}
                      >
                        Counter #EX-{String(childCounter.id).padStart(4, '0')} →
                      </button>
                    ) : ex.counter && ex.parentExchangeId > 0 ? (
                      <button
                        type="button"
                        className="chip chip-sm"
                        onClick={() => void handleInspect(ex.parentExchangeId)}
                      >
                        Parent #EX-{String(ex.parentExchangeId).padStart(4, '0')}
                      </button>
                    ) : null}
                  </div>

                  {confirming ? (
                    <div className="confirm-strip" style={{ marginTop: '0.75rem' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                        {confirming === 'reject'
                          ? 'Reject this swap proposal?'
                          : 'Cancel this swap proposal?'}
                      </span>
                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={Boolean(busyAction)}
                          onClick={() => void runLifecycleAction(confirming, ex)}
                        >
                          {busyAction === `${confirming}-${ex.id}` ? 'Working…' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={Boolean(busyAction)}
                          onClick={() => setConfirmCardAction(null)}
                        >
                          Back
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="exchange-card-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => void handleInspect(ex)}
                      >
                        <Eye size={14} />
                        Inspect
                      </button>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                        {perms.canAccept && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={Boolean(busyAction)}
                            onClick={() => void runLifecycleAction('accept', ex)}
                          >
                            <Check size={14} />
                            {busyAction === `accept-${ex.id}` ? 'Accepting…' : 'Accept'}
                          </button>
                        )}

                        {perms.canCounter && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={Boolean(busyAction)}
                            onClick={() => openCounterModal(ex)}
                          >
                            <Repeat size={14} />
                            Counter
                          </button>
                        )}

                        {perms.canReject && (
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            disabled={Boolean(busyAction)}
                            onClick={() =>
                              setConfirmCardAction({ id: ex.id, kind: 'reject' })
                            }
                          >
                            <XCircle size={14} />
                            Reject
                          </button>
                        )}

                        {perms.canCancel && (
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            disabled={Boolean(busyAction)}
                            onClick={() =>
                              setConfirmCardAction({ id: ex.id, kind: 'cancel' })
                            }
                          >
                            <XCircle size={14} />
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Counter Modal */}
      <ExchangeFormModal
        open={formState.open}
        mode={formState.mode}
        currentUser={user}
        allSkills={skills}
        prefillSkill={formState.prefillSkill}
        sourceExchange={formState.sourceExchange}
        onClose={() =>
          setFormState((prev) => ({
            ...prev,
            open: false,
            prefillSkill: null,
            sourceExchange: null,
          }))
        }
        onSaved={handleSaved}
      />

      {/* Detail Inspection Modal */}
      {detailState.open && (
        <ExchangeDetailModal
          exchange={detailState.exchange}
          allExchanges={exchanges}
          currentUser={user}
          loading={detailState.loading}
          error={detailState.error}
          busyAction={busyAction}
          onClose={() =>
            setDetailState({ open: false, exchange: null, loading: false, error: null })
          }
          onSelectExchange={(id) => void handleInspect(id)}
          onAccept={(ex) => void runLifecycleAction('accept', ex)}
          onReject={(ex) => void runLifecycleAction('reject', ex)}
          onCancel={(ex) => void runLifecycleAction('cancel', ex)}
          onOpenCounter={openCounterModal}
        />
      )}
    </div>
  );
}
