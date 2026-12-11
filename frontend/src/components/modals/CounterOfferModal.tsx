import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeftRight, Plus, Repeat, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useCounterExchange } from '../../hooks/useExchanges';
import { usePublicProfile } from '../../hooks/useUsers';
import type { ExchangeItemRequest, ExchangeResponse, SkillResponse } from '../../types/api';
import { extractErrorMessage } from '../../utils/errors';
import { dateInputToIsoUtc, defaultDeadlineDateInput, isoToDateInput } from '../../utils/format';
import { Button, Input, Modal, Select, Skeleton, Textarea } from '../ui';

interface CounterItemRow {
  title: string;
  skillId: string;
  note: string;
  deadline: string;
}

export interface CounterOfferModalProps {
  open: boolean;
  onClose: () => void;
  exchange: ExchangeResponse;
}

export function CounterOfferModal({ open, onClose, exchange }: CounterOfferModalProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const counterMutation = useCounterExchange(exchange.id);

  // Original offeror becomes the NEW offeree on the counter-exchange
  const originalOfferorProfile = usePublicProfile(exchange.offerorId, open);

  const [title, setTitle] = useState(exchange.title);
  const [offerorDescription, setOfferorDescription] = useState('');
  const [offereeDescription, setOffereeDescription] = useState('');
  const [offeredRows, setOfferedRows] = useState<CounterItemRow[]>([]);
  const [requestedRows, setRequestedRows] = useState<CounterItemRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const mySkills: SkillResponse[] = useMemo(() => {
    if (!user) return [];
    const combined = [...user.offeredSkills, ...user.wantedSkills];
    return combined;
  }, [user]);

  const partnerSkills: SkillResponse[] = useMemo(() => {
    const p = originalOfferorProfile.data;
    if (!p) return [];
    return [...p.offeredSkills, ...p.wantedSkills];
  }, [originalOfferorProfile.data]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTitle(exchange.title);
    // Role swap: caller (original offeree) becomes new offeror
    setOfferorDescription(exchange.offereeDescription || '');
    setOffereeDescription(exchange.offerorDescription || '');

    setOfferedRows(
      exchange.requestedItems.map((item) => ({
        title: item.title,
        skillId: String(item.skillId),
        note: item.note || '',
        deadline: isoToDateInput(item.deadline),
      }))
    );

    setRequestedRows(
      exchange.offeredItems.map((item) => ({
        title: item.title,
        skillId: String(item.skillId),
        note: item.note || '',
        deadline: isoToDateInput(item.deadline),
      }))
    );
  }, [open, exchange]);

  const updateRow = (
    side: 'offered' | 'requested',
    idx: number,
    patch: Partial<CounterItemRow>
  ) => {
    const setter = side === 'offered' ? setOfferedRows : setRequestedRows;
    setter((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const addRow = (side: 'offered' | 'requested') => {
    const defaultSkillId =
      side === 'offered'
        ? mySkills[0]
          ? String(mySkills[0].id)
          : ''
        : partnerSkills[0]
          ? String(partnerSkills[0].id)
          : '';
    const setter = side === 'offered' ? setOfferedRows : setRequestedRows;
    setter((prev) => [
      ...prev,
      { title: '', skillId: defaultSkillId, note: '', deadline: defaultDeadlineDateInput(7) },
    ]);
  };

  const removeRow = (side: 'offered' | 'requested', idx: number) => {
    const setter = side === 'offered' ? setOfferedRows : setRequestedRows;
    setter((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Exchange title is required.');
      return;
    }

    const buildItems = (rows: CounterItemRow[], label: string): ExchangeItemRequest[] | null => {
      const items: ExchangeItemRequest[] = [];
      for (const r of rows) {
        if (!r.title.trim()) {
          setError(`Every deliverable under "${label}" needs a title.`);
          return null;
        }
        const skillId = Number(r.skillId);
        if (!Number.isInteger(skillId) || skillId <= 0) {
          setError(`Select a valid skill under "${label}".`);
          return null;
        }
        items.push({
          title: r.title.trim(),
          skillId,
          note: r.note.trim(),
          deadline: dateInputToIsoUtc(r.deadline),
        });
      }
      return items;
    };

    const offeredItems = buildItems(offeredRows, 'What You Will Deliver');
    if (!offeredItems) return;
    const requestedItems = buildItems(requestedRows, `What You Request from @${exchange.offerorUsername}`);
    if (!requestedItems) return;

    try {
      const child = await counterMutation.mutateAsync({
        parentExchangeId: exchange.id,
        title: title.trim(),
        offerorDescription: offerorDescription.trim(),
        offereeDescription: offereeDescription.trim(),
        offeredItems,
        requestedItems,
      });

      toast.success(`Counter-Offer #${child.counterNumber} sent!`);
      onClose();
      navigate(`/exchanges/${child.id}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={counterMutation.isPending ? () => undefined : onClose}
      title={`Counter-Offer #${exchange.counterNumber + 1}`}
      description={`Marks Exchange #${exchange.id} as Countered and creates a fresh proposal with swapped roles.`}
      size="xl"
      closeOnBackdrop={!counterMutation.isPending}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={counterMutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="counter-exchange-form"
            variant="primary"
            size="sm"
            isLoading={counterMutation.isPending}
            leftIcon={<Repeat className="h-3.5 w-3.5" />}
          >
            Submit Counter-Offer
          </Button>
        </>
      }
    >
      <form id="counter-exchange-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-start gap-2.5 rounded-xl border border-purple-200 bg-purple-50/70 px-3.5 py-3 text-xs text-purple-900 dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200">
          <ArrowLeftRight className="h-4 w-4 shrink-0 mt-0.5 text-purple-600 dark:text-purple-400" />
          <span>
            <strong>Role swap active:</strong> You (@{user?.username}) become the new{' '}
            <strong>Offeror</strong> and @{exchange.offerorUsername} becomes the new{' '}
            <strong>Offeree</strong>. Deliverables have been pre-swapped to match your skills.
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <Input
          label="Counter-Proposal Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* New Offeror Side (You) */}
          <div className="rounded-xl border border-line bg-subtle/40 p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-ink">What You Will Deliver (New Offeror)</h3>
                <p className="text-[11px] text-ink-muted">Your skills (@{user?.username})</p>
              </div>
              <Button
                type="button"
                size="xs"
                variant="outline"
                leftIcon={<Plus className="h-3 w-3" />}
                onClick={() => addRow('offered')}
              >
                Add Item
              </Button>
            </div>

            <Textarea
              label="Your Delivery Summary"
              rows={2}
              value={offerorDescription}
              onChange={(e) => setOfferorDescription(e.target.value)}
            />

            <div className="space-y-3">
              {offeredRows.map((row, idx) => (
                <div key={idx} className="rounded-lg border border-line bg-surface p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-ink-muted">
                      YOUR ITEM #{idx + 1}
                    </span>
                    {offeredRows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow('offered', idx)}
                        aria-label="Remove item"
                        className="text-ink-muted hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <Input
                    value={row.title}
                    placeholder="Deliverable title"
                    onChange={(e) => updateRow('offered', idx, { title: e.target.value })}
                    required
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Select
                      value={row.skillId}
                      onChange={(e) => updateRow('offered', idx, { skillId: e.target.value })}
                      options={mySkills.map((s) => ({
                        value: String(s.id),
                        label: `${s.name} (${s.category})`,
                      }))}
                      required
                    />
                    <Input
                      type="date"
                      value={row.deadline}
                      onChange={(e) => updateRow('offered', idx, { deadline: e.target.value })}
                      required
                    />
                  </div>
                  <Input
                    placeholder="Notes"
                    value={row.note}
                    onChange={(e) => updateRow('offered', idx, { note: e.target.value })}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* New Offeree Side (Original Offeror) */}
          <div className="rounded-xl border border-line bg-subtle/40 p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-ink">
                  What You Request from @{exchange.offerorUsername}
                </h3>
                <p className="text-[11px] text-ink-muted">
                  @{exchange.offerorUsername}&apos;s skills (New Offeree)
                </p>
              </div>
              <Button
                type="button"
                size="xs"
                variant="outline"
                leftIcon={<Plus className="h-3 w-3" />}
                onClick={() => addRow('requested')}
              >
                Add Item
              </Button>
            </div>

            {originalOfferorProfile.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (
              <>
                <Textarea
                  label={`Requested from @${exchange.offerorUsername}`}
                  rows={2}
                  value={offereeDescription}
                  onChange={(e) => setOffereeDescription(e.target.value)}
                />

                <div className="space-y-3">
                  {requestedRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-line bg-surface p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold text-ink-muted">
                          REQUESTED ITEM #{idx + 1}
                        </span>
                        {requestedRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeRow('requested', idx)}
                            aria-label="Remove item"
                            className="text-ink-muted hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <Input
                        value={row.title}
                        placeholder="Requested deliverable title"
                        onChange={(e) => updateRow('requested', idx, { title: e.target.value })}
                        required
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Select
                          value={row.skillId}
                          onChange={(e) => updateRow('requested', idx, { skillId: e.target.value })}
                          options={
                            partnerSkills.length > 0
                              ? partnerSkills.map((s) => ({
                                  value: String(s.id),
                                  label: `${s.name} (${s.category})`,
                                }))
                              : exchange.offeredItems.map((i) => ({
                                  value: String(i.skillId),
                                  label: i.skillName,
                                }))
                          }
                          required
                        />
                        <Input
                          type="date"
                          value={row.deadline}
                          onChange={(e) => updateRow('requested', idx, { deadline: e.target.value })}
                          required
                        />
                      </div>
                      <Input
                        placeholder="Notes"
                        value={row.note}
                        onChange={(e) => updateRow('requested', idx, { note: e.target.value })}
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
