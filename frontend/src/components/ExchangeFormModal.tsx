import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  Calendar,
  Check,
  Plus,
  Repeat,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { exchangesApi } from '../lib/api';
import {
  buildCounterDraftFromExchange,
  defaultDeadlineInput,
  extractPartnersFromSkills,
  toExchangeItemRequestPayloads,
  validateExchangeForm,
} from '../lib/exchanges-utils';
import { isSkillOwner, listingTypeLabel, normalizeListingType } from '../lib/skills-utils';
import type {
  AuthUser,
  ExchangeDraftItem,
  ExchangeRecord,
  SkillItem,
} from '../lib/types';

interface ExchangeFormModalProps {
  open: boolean;
  mode: 'create' | 'counter';
  currentUser: AuthUser | null;
  allSkills: SkillItem[];
  prefillSkill?: SkillItem | null;
  sourceExchange?: ExchangeRecord | null;
  onClose: () => void;
  onSaved: (exchange: ExchangeRecord, mode: 'create' | 'counter') => void;
}

function makeDraftKey(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function ExchangeFormModal({
  open,
  mode,
  currentUser,
  allSkills,
  prefillSkill = null,
  sourceExchange = null,
  onClose,
  onSaved,
}: ExchangeFormModalProps) {
  const isCounter = mode === 'counter' && sourceExchange !== null;
  const myUserId = Number(currentUser?.id) || 0;

  const mySkills = useMemo(() => {
    const owned = allSkills.filter(
      (s) =>
        (myUserId > 0 && s.userId === myUserId) ||
        isSkillOwner(s, currentUser?.email)
    );
    return [...owned].sort(
      (a, b) => normalizeListingType(a.listingType) - normalizeListingType(b.listingType)
    );
  }, [allSkills, currentUser?.email, myUserId]);

  const partners = useMemo(
    () => extractPartnersFromSkills(allSkills, currentUser),
    [allSkills, currentUser]
  );

  const [title, setTitle] = useState('');
  const [offereeId, setOffereeId] = useState<number>(0);
  const [offeredItems, setOfferedItems] = useState<ExchangeDraftItem[]>([]);
  const [requestedItems, setRequestedItems] = useState<ExchangeDraftItem[]>([]);
  const [offerorDescription, setOfferorDescription] = useState('');
  const [offereeDescription, setOffereeDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activePartner = useMemo(() => {
    if (isCounter && sourceExchange) {
      const byId = partners.find((p) => p.userId === sourceExchange.offerorId);
      if (byId) return byId;
      const byEmail = partners.find(
        (p) => p.email.toLowerCase() === sourceExchange.offerorEmail.toLowerCase()
      );
      return byEmail ?? null;
    }
    return partners.find((p) => p.userId === offereeId) ?? null;
  }, [isCounter, offereeId, partners, sourceExchange]);

  const offeredSkillOptions = useMemo(() => {
    const partnerWanted = activePartner?.wantedSkills ?? [];
    const map = new Map<number, SkillItem>();
    for (const s of mySkills) map.set(s.id, s);
    for (const s of partnerWanted) {
      if (!map.has(s.id)) map.set(s.id, s);
    }
    return Array.from(map.values());
  }, [activePartner?.wantedSkills, mySkills]);

  const requestedSkillOptions = useMemo(() => {
    if (activePartner && activePartner.allSkills.length > 0) {
      return [...activePartner.allSkills].sort(
        (a, b) => normalizeListingType(a.listingType) - normalizeListingType(b.listingType)
      );
    }
    return allSkills.filter(
      (s) =>
        !(myUserId > 0 && s.userId === myUserId) && !isSkillOwner(s, currentUser?.email)
    );
  }, [activePartner, allSkills, currentUser?.email, myUserId]);

  useEffect(() => {
    if (!open) return;
    setError(null);

    if (isCounter && sourceExchange) {
      const partnerForCounter =
        partners.find((p) => p.userId === sourceExchange.offerorId) ??
        partners.find(
          (p) => p.email.toLowerCase() === sourceExchange.offerorEmail.toLowerCase()
        );
      const draft = buildCounterDraftFromExchange(
        sourceExchange,
        mySkills,
        partnerForCounter?.allSkills ?? []
      );
      setTitle(draft.title);
      setOffereeId(sourceExchange.offerorId || partnerForCounter?.userId || 0);
      setOfferedItems(draft.offeredItems);
      setRequestedItems(draft.requestedItems);
      setOfferorDescription(draft.offerorDescription);
      setOffereeDescription(draft.offereeDescription);
      return;
    }

    // Create mode initialization (with optional Marketplace prefillSkill)
    const prefillPartner = prefillSkill
      ? partners.find(
          (p) =>
            (prefillSkill.userId && p.userId === prefillSkill.userId) ||
            (prefillSkill.user &&
              p.email.toLowerCase() === prefillSkill.user.trim().toLowerCase())
        )
      : partners[0];

    const chosenPartner = prefillPartner ?? partners[0] ?? null;
    const chosenOffereeId = chosenPartner?.userId ?? prefillSkill?.userId ?? 0;

    const defaultMySkill = mySkills[0] ?? null;
    const prefillIsWanted =
      prefillSkill !== null && normalizeListingType(prefillSkill.listingType) === 1;

    const initialOfferedSkill =
      defaultMySkill ?? (prefillIsWanted ? prefillSkill : null);
    const initialRequestedSkill =
      !prefillIsWanted && prefillSkill
        ? prefillSkill
        : chosenPartner?.offeredSkills[0] ?? chosenPartner?.allSkills[0] ?? prefillSkill ?? null;

    const suggestedTitle =
      initialOfferedSkill && initialRequestedSkill
        ? `${initialOfferedSkill.name} ↔ ${initialRequestedSkill.name}`
        : prefillSkill
          ? `Skill Swap: ${prefillSkill.name}`
          : '';

    setTitle(suggestedTitle);
    setOffereeId(chosenOffereeId);
    setOfferedItems([
      {
        key: makeDraftKey('off'),
        skillId: initialOfferedSkill?.id ?? 0,
        title: initialOfferedSkill?.name ?? '',
        note: '',
        deadline: defaultDeadlineInput(7),
      },
    ]);
    setRequestedItems([
      {
        key: makeDraftKey('req'),
        skillId: initialRequestedSkill?.id ?? 0,
        title: initialRequestedSkill?.name ?? '',
        note: '',
        deadline: defaultDeadlineInput(7),
      },
    ]);
    setOfferorDescription('');
    setOffereeDescription('');
  }, [open, isCounter, sourceExchange, prefillSkill, partners, mySkills]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const skillNameById = (id: number): string =>
    allSkills.find((s) => s.id === id)?.name ?? '';

  const handlePartnerChange = (nextPartnerId: number) => {
    setOffereeId(nextPartnerId);
    const nextPartner = partners.find((p) => p.userId === nextPartnerId);
    const defaultPartnerSkill =
      nextPartner?.offeredSkills[0] ?? nextPartner?.allSkills[0] ?? null;

    if (defaultPartnerSkill) {
      setRequestedItems((prev) =>
        prev.map((row, idx) => {
          const belongsToNewPartner = nextPartner?.allSkills.some(
            (s) => s.id === row.skillId
          );
          if (belongsToNewPartner) return row;
          return {
            ...row,
            skillId: idx === 0 ? defaultPartnerSkill.id : nextPartner?.allSkills[0]?.id ?? 0,
            title: idx === 0 ? defaultPartnerSkill.name : row.title,
          };
        })
      );
    }
  };

  const updateItem = (
    side: 'offered' | 'requested',
    key: string,
    patch: Partial<ExchangeDraftItem>
  ) => {
    const setter = side === 'offered' ? setOfferedItems : setRequestedItems;
    setter((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        const updated = { ...row, ...patch };
        if (patch.skillId !== undefined) {
          const prevSkillName = skillNameById(row.skillId);
          const nextSkillName = skillNameById(patch.skillId);
          if (!row.title.trim() || row.title.trim() === prevSkillName) {
            updated.title = nextSkillName;
          }
        }
        return updated;
      })
    );
  };

  const addItem = (side: 'offered' | 'requested') => {
    const options = side === 'offered' ? offeredSkillOptions : requestedSkillOptions;
    const defaultSkill = options[0] ?? null;
    const newRow: ExchangeDraftItem = {
      key: makeDraftKey(side === 'offered' ? 'off' : 'req'),
      skillId: defaultSkill?.id ?? 0,
      title: defaultSkill?.name ?? '',
      note: '',
      deadline: defaultDeadlineInput(7),
    };
    if (side === 'offered') {
      setOfferedItems((prev) => [...prev, newRow]);
    } else {
      setRequestedItems((prev) => [...prev, newRow]);
    }
  };

  const removeItem = (side: 'offered' | 'requested', key: string) => {
    const setter = side === 'offered' ? setOfferedItems : setRequestedItems;
    setter((prev) => (prev.length > 1 ? prev.filter((r) => r.key !== key) : prev));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationError = validateExchangeForm({
      mode: isCounter ? 'counter' : 'create',
      title,
      offerorId: myUserId,
      offereeId,
      offeredItems,
      requestedItems,
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const offeredPayloads = toExchangeItemRequestPayloads(offeredItems);
      const requestedPayloads = toExchangeItemRequestPayloads(requestedItems);

      const saved =
        isCounter && sourceExchange
          ? await exchangesApi.counter(sourceExchange.id, {
              parentExchangeId: sourceExchange.id,
              title: title.trim(),
              offeredItems: offeredPayloads,
              requestedItems: requestedPayloads,
              offerorDescription: offerorDescription.trim(),
              offereeDescription: offereeDescription.trim(),
            })
          : await exchangesApi.create({
              title: title.trim(),
              offerorId: myUserId,
              offereeId,
              offeredItems: offeredPayloads,
              requestedItems: requestedPayloads,
              offerorDescription: offerorDescription.trim(),
              offereeDescription: offereeDescription.trim(),
            });

      onSaved(saved, isCounter ? 'counter' : 'create');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit exchange proposal.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exchange-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="ledger-card modal-dialog modal-dialog-wide reveal">
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              {isCounter ? <Repeat size={13} /> : <Sparkles size={13} />}
              {isCounter && sourceExchange
                ? `Counter Proposal • Parent #EX-${String(sourceExchange.id).padStart(4, '0')} (Round #${sourceExchange.counterNumber + 1})`
                : 'New Barter Ledger Contract'}
            </span>
            <h2 id="exchange-modal-title" className="panel-title" style={{ marginBottom: 0 }}>
              {isCounter ? 'Propose Counter-Offer' : 'Propose a Skill Exchange'}
            </h2>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            style={{ padding: '0.4rem' }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body form-stack" noValidate>
          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {mySkills.length === 0 && (
            <div className="alert alert-error" style={{ marginBottom: 0 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                You haven&apos;t published any skills under your account yet.{' '}
                <Link
                  to="/app/skills"
                  onClick={onClose}
                  style={{ fontWeight: 700, textDecoration: 'underline' }}
                >
                  Publish a skill in the Marketplace
                </Link>{' '}
                so you can attach your craft to swaps.
              </span>
            </div>
          )}

          <div className="exchange-top-fields">
            <div className="field">
              <div className="field-label-row">
                <label htmlFor="exchange-title">Exchange Title</label>
                <span className="field-hint">Required</span>
              </div>
              <input
                id="exchange-title"
                type="text"
                className="input"
                placeholder="e.g., ASP.NET Core API Audit ↔ Editorial Figma Component Kit"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                required
              />
            </div>

            <div className="field">
              <div className="field-label-row">
                <label htmlFor="exchange-partner">Swap Partner (Offeree)</label>
                <span className="field-hint">
                  {isCounter ? 'Locked to counterparty' : `${partners.length} active members`}
                </span>
              </div>
              {isCounter && sourceExchange ? (
                <div className="input exchange-locked-partner font-mono">
                  {sourceExchange.offerorUsername} ({sourceExchange.offerorEmail})
                </div>
              ) : partners.length > 0 ? (
                <select
                  id="exchange-partner"
                  className="input"
                  value={offereeId}
                  onChange={(e) => handlePartnerChange(Number(e.target.value))}
                  required
                >
                  <option value={0} disabled>
                    Select a guild member…
                  </option>
                  {partners.map((p) => (
                    <option key={p.userId} value={p.userId}>
                      {p.username} ({p.email}) — {p.offeredSkills.length} offered /{' '}
                      {p.wantedSkills.length} wanted
                    </option>
                  ))}
                </select>
              ) : (
                <div className="input exchange-locked-partner" style={{ color: 'var(--ink-muted)' }}>
                  No other members have published skills yet.
                </div>
              )}
            </div>
          </div>

          {/* Two-Side Multi-Item Ledger Builder */}
          <div className="exchange-builder-grid">
            {/* LEFT: What You Offer */}
            <section className="swap-party exchange-side-panel">
              <div className="exchange-side-header">
                <div>
                  <span className="stamp stamp-forest">You Offer</span>
                  <h3 className="swap-party-title" style={{ marginBottom: 0 }}>
                    Your Deliverables ({offeredItems.length})
                  </h3>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => addItem('offered')}
                >
                  <Plus size={14} />
                  Add Item
                </button>
              </div>

              <div className="exchange-items-stack">
                {offeredItems.map((row, idx) => {
                  const hasCurrentInOptions = offeredSkillOptions.some(
                    (s) => s.id === row.skillId
                  );
                  return (
                    <div key={row.key} className="subtle-card exchange-item-editor">
                      <div className="exchange-item-editor-head">
                        <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                          OFFERED ITEM #{idx + 1}
                        </span>
                        {offeredItems.length > 1 && (
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            style={{ padding: '0.2rem 0.5rem', fontSize: '0.74rem' }}
                            onClick={() => removeItem('offered', row.key)}
                          >
                            <Trash2 size={12} />
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="field">
                        <label>Skill</label>
                        <select
                          className="input input-compact"
                          value={row.skillId}
                          onChange={(e) =>
                            updateItem('offered', row.key, {
                              skillId: Number(e.target.value),
                            })
                          }
                        >
                          <option value={0}>Select skill…</option>
                          {!hasCurrentInOptions && row.skillId > 0 && (
                            <option value={row.skillId}>
                              {row.title || `Skill #${row.skillId}`}
                            </option>
                          )}
                          {mySkills.length > 0 && (
                            <optgroup label="Your Published Skills">
                              {mySkills.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name} ({listingTypeLabel(s.listingType)} • {s.category})
                                </option>
                              ))}
                            </optgroup>
                          )}
                          {(activePartner?.wantedSkills.length ?? 0) > 0 && (
                            <optgroup label="Partner's Wanted Skills">
                              {activePartner!.wantedSkills.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name} (Wanted by {activePartner!.username})
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                      </div>

                      <div className="field">
                        <label>Deliverable Title</label>
                        <input
                          type="text"
                          className="input input-compact"
                          placeholder="Specific deliverable you will complete…"
                          value={row.title}
                          onChange={(e) =>
                            updateItem('offered', row.key, { title: e.target.value })
                          }
                          maxLength={100}
                        />
                      </div>

                      <div className="exchange-item-row-split">
                        <div className="field">
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Calendar size={12} />
                            Deadline
                          </label>
                          <input
                            type="date"
                            className="input input-compact"
                            value={row.deadline}
                            onChange={(e) =>
                              updateItem('offered', row.key, { deadline: e.target.value })
                            }
                          />
                        </div>

                        <div className="field">
                          <label>Scope Note</label>
                          <input
                            type="text"
                            className="input input-compact"
                            placeholder="Hours, repo, format…"
                            value={row.note}
                            onChange={(e) =>
                              updateItem('offered', row.key, { note: e.target.value })
                            }
                            maxLength={200}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="field" style={{ marginTop: '0.75rem' }}>
                <label htmlFor="offeror-desc">Your Offer Summary</label>
                <textarea
                  id="offeror-desc"
                  className="input textarea"
                  rows={2}
                  placeholder="Context, milestones, or tools for what you're offering…"
                  value={offerorDescription}
                  onChange={(e) => setOfferorDescription(e.target.value)}
                  maxLength={500}
                />
              </div>
            </section>

            {/* RIGHT: What You Request */}
            <section className="swap-party exchange-side-panel">
              <div className="exchange-side-header">
                <div>
                  <span className="stamp stamp-terracotta">You Request</span>
                  <h3 className="swap-party-title" style={{ marginBottom: 0 }}>
                    Partner Deliverables ({requestedItems.length})
                  </h3>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => addItem('requested')}
                >
                  <Plus size={14} />
                  Add Item
                </button>
              </div>

              <div className="exchange-items-stack">
                {requestedItems.map((row, idx) => {
                  const hasCurrentInOptions = requestedSkillOptions.some(
                    (s) => s.id === row.skillId
                  );
                  return (
                    <div key={row.key} className="subtle-card exchange-item-editor">
                      <div className="exchange-item-editor-head">
                        <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                          REQUESTED ITEM #{idx + 1}
                        </span>
                        {requestedItems.length > 1 && (
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            style={{ padding: '0.2rem 0.5rem', fontSize: '0.74rem' }}
                            onClick={() => removeItem('requested', row.key)}
                          >
                            <Trash2 size={12} />
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="field">
                        <label>Partner Skill</label>
                        <select
                          className="input input-compact"
                          value={row.skillId}
                          onChange={(e) =>
                            updateItem('requested', row.key, {
                              skillId: Number(e.target.value),
                            })
                          }
                        >
                          <option value={0}>Select partner skill…</option>
                          {!hasCurrentInOptions && row.skillId > 0 && (
                            <option value={row.skillId}>
                              {row.title || `Skill #${row.skillId}`}
                            </option>
                          )}
                          {requestedSkillOptions.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({listingTypeLabel(s.listingType)} • {s.category})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field">
                        <label>Requested Deliverable Title</label>
                        <input
                          type="text"
                          className="input input-compact"
                          placeholder="Specific deliverable you are requesting…"
                          value={row.title}
                          onChange={(e) =>
                            updateItem('requested', row.key, { title: e.target.value })
                          }
                          maxLength={100}
                        />
                      </div>

                      <div className="exchange-item-row-split">
                        <div className="field">
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Calendar size={12} />
                            Deadline
                          </label>
                          <input
                            type="date"
                            className="input input-compact"
                            value={row.deadline}
                            onChange={(e) =>
                              updateItem('requested', row.key, { deadline: e.target.value })
                            }
                          />
                        </div>

                        <div className="field">
                          <label>Expectation Note</label>
                          <input
                            type="text"
                            className="input input-compact"
                            placeholder="Specs, files, review scope…"
                            value={row.note}
                            onChange={(e) =>
                              updateItem('requested', row.key, { note: e.target.value })
                            }
                            maxLength={200}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="field" style={{ marginTop: '0.75rem' }}>
                <label htmlFor="offeree-desc">Requested Work Summary</label>
                <textarea
                  id="offeree-desc"
                  className="input textarea"
                  rows={2}
                  placeholder="Details on what you'd like your swap partner to deliver…"
                  value={offereeDescription}
                  onChange={(e) => setOffereeDescription(e.target.value)}
                  maxLength={500}
                />
              </div>
            </section>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || (!isCounter && partners.length === 0)}
            >
              {isCounter ? <ArrowLeftRight size={16} /> : <Check size={16} />}
              {submitting
                ? isCounter
                  ? 'Sending Counter-Offer…'
                  : 'Sending Proposal…'
                : isCounter
                  ? 'Send Counter-Offer'
                  : 'Send Swap Proposal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
