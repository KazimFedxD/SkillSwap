import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeftRight, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useCreateExchange } from '../../hooks/useExchanges';
import { usePublicProfile } from '../../hooks/useUsers';
import type { ExchangeItemRequest, SkillResponse } from '../../types/api';
import { extractErrorMessage } from '../../utils/errors';
import { dateInputToIsoUtc, defaultDeadlineDateInput } from '../../utils/format';
import { Button, Input, Modal, Select, Skeleton, Textarea } from '../ui';
import { PartnerPicker, type SelectedPartner } from './PartnerPicker';
import { SkillFormModal } from './SkillFormModal';

interface DraftItemRow {
  title: string;
  skillId: string;
  note: string;
  deadline: string;
}

function emptyRow(defaultSkillId = ''): DraftItemRow {
  return {
    title: '',
    skillId: defaultSkillId,
    note: '',
    deadline: defaultDeadlineDateInput(7),
  };
}

export interface ProposeExchangeModalProps {
  open: boolean;
  onClose: () => void;
  initialPartnerId?: number;
  initialPartnerUsername?: string;
  initialSkillId?: number;
}

export function ProposeExchangeModal({
  open,
  onClose,
  initialPartnerId,
  initialPartnerUsername,
  initialSkillId,
}: ProposeExchangeModalProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const createExchange = useCreateExchange();

  const [partner, setPartner] = useState<SelectedPartner | null>(null);
  const [title, setTitle] = useState('');
  const [offerorDescription, setOfferorDescription] = useState('');
  const [offereeDescription, setOffereeDescription] = useState('');
  const [offeredRows, setOfferedRows] = useState<DraftItemRow[]>([emptyRow()]);
  const [requestedRows, setRequestedRows] = useState<DraftItemRow[]>([emptyRow()]);
  const [error, setError] = useState<string | null>(null);
  const [quickSkillModalOpen, setQuickSkillModalOpen] = useState(false);

  const partnerProfileQuery = usePublicProfile(partner?.id, open && Boolean(partner?.id));
  const partnerProfile = partnerProfileQuery.data;

  const mySkills: SkillResponse[] = useMemo(() => {
    if (!user) return [];
    return user.offeredSkills.length > 0 ? user.offeredSkills : user.wantedSkills;
  }, [user]);

  const partnerSkills: SkillResponse[] = useMemo(() => {
    if (!partnerProfile) return [];
    return partnerProfile.offeredSkills.length > 0
      ? partnerProfile.offeredSkills
      : partnerProfile.wantedSkills;
  }, [partnerProfile]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTitle('');
    setOfferorDescription('');
    setOffereeDescription('');
    const myDefaultId = mySkills[0] ? String(mySkills[0].id) : '';
    setOfferedRows([emptyRow(myDefaultId)]);

    if (initialPartnerId && initialPartnerId > 0) {
      setPartner({
        id: initialPartnerId,
        username: initialPartnerUsername || `member-${initialPartnerId}`,
      });
      setRequestedRows([emptyRow(initialSkillId ? String(initialSkillId) : '')]);
    } else {
      setPartner(null);
      setRequestedRows([emptyRow()]);
    }
  }, [open, initialPartnerId, initialPartnerUsername, initialSkillId]);

  useEffect(() => {
    if (partnerProfile && partner && partner.username.startsWith('member-')) {
      setPartner({ id: partnerProfile.id, username: partnerProfile.username });
    }
  }, [partnerProfile, partner]);

  useEffect(() => {
    if (partnerSkills.length > 0) {
      setRequestedRows((rows) =>
        rows.map((r) => (r.skillId ? r : { ...r, skillId: String(partnerSkills[0].id) }))
      );
    }
  }, [partnerSkills]);

  useEffect(() => {
    if (mySkills.length > 0) {
      setOfferedRows((rows) =>
        rows.map((r) => (r.skillId ? r : { ...r, skillId: String(mySkills[0].id) }))
      );
    }
  }, [mySkills]);

  const updateRow = (
    side: 'offered' | 'requested',
    idx: number,
    patch: Partial<DraftItemRow>
  ) => {
    const setter = side === 'offered' ? setOfferedRows : setRequestedRows;
    setter((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const addRow = (side: 'offered' | 'requested') => {
    if (side === 'offered') {
      setOfferedRows((prev) => [...prev, emptyRow(mySkills[0] ? String(mySkills[0].id) : '')]);
    } else {
      setRequestedRows((prev) => [
        ...prev,
        emptyRow(partnerSkills[0] ? String(partnerSkills[0].id) : ''),
      ]);
    }
  };

  const removeRow = (side: 'offered' | 'requested', idx: number) => {
    const setter = side === 'offered' ? setOfferedRows : setRequestedRows;
    setter((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) return;
    if (!partner?.id) {
      setError('Select a partner for this exchange.');
      return;
    }
    if (partner.id === user.id) {
      setError('You cannot propose an exchange with yourself.');
      return;
    }
    if (!title.trim()) {
      setError('Give this exchange a clear title.');
      return;
    }

    const toPayload = (rows: DraftItemRow[], label: string): ExchangeItemRequest[] | null => {
      const parsed: ExchangeItemRequest[] = [];
      for (const row of rows) {
        if (!row.title.trim()) {
          setError(`Every item under "${label}" needs a deliverable title.`);
          return null;
        }
        const skillId = Number(row.skillId);
        if (!Number.isInteger(skillId) || skillId <= 0) {
          setError(`Select a valid skill for every item under "${label}".`);
          return null;
        }
        parsed.push({
          title: row.title.trim(),
          skillId,
          note: row.note.trim(),
          deadline: dateInputToIsoUtc(row.deadline),
        });
      }
      return parsed;
    };

    const offeredItems = toPayload(offeredRows, 'What You Deliver');
    if (!offeredItems) return;
    const requestedItems = toPayload(requestedRows, 'What You Request');
    if (!requestedItems) return;

    try {
      const created = await createExchange.mutateAsync({
        title: title.trim(),
        offerorId: user.id,
        offereeId: partner.id,
        offerorDescription: offerorDescription.trim(),
        offereeDescription: offereeDescription.trim(),
        offeredItems,
        requestedItems,
      });

      toast.success(`Exchange "${created.title}" proposed!`);
      onClose();
      navigate(`/exchanges/${created.id}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={createExchange.isPending ? () => undefined : onClose}
        title="Propose a Direct Skill Exchange"
        description="Define deliverables for both sides. AI calculates point valuations upon submission (1.0× FP & 1.0× REP on completion)."
        size="xl"
        closeOnBackdrop={!createExchange.isPending}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={onClose} disabled={createExchange.isPending}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="propose-exchange-form"
              variant="primary"
              size="sm"
              isLoading={createExchange.isPending}
              leftIcon={<ArrowLeftRight className="h-3.5 w-3.5" />}
            >
              Send Exchange Proposal
            </Button>
          </>
        }
      >
        <form id="propose-exchange-form" onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {user && (
            <PartnerPicker
              currentUserId={user.id}
              selectedPartner={partner}
              label="Exchange Partner (Offeree)"
              onSelect={(selected, firstSkillId) => {
                if (!selected.id) {
                  setPartner(null);
                  setRequestedRows([emptyRow()]);
                  return;
                }
                setPartner(selected);
                setRequestedRows([emptyRow(firstSkillId ? String(firstSkillId) : '')]);
              }}
            />
          )}

          <Input
            label="Exchange Title"
            placeholder="e.g., React Frontend Polish for Brand Logo System"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Offeror Side (You) */}
            <div className="rounded-xl border border-line bg-subtle/40 p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-ink">What You Deliver (Offeror)</h3>
                  <p className="text-[11px] text-ink-muted">Skills owned by @{user?.username}</p>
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

              {mySkills.length === 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                  <p>You need at least one skill listed on your profile to propose an Exchange.</p>
                  <Button
                    type="button"
                    size="xs"
                    variant="amber"
                    leftIcon={<Plus className="h-3 w-3" />}
                    onClick={() => setQuickSkillModalOpen(true)}
                  >
                    List Your First Skill
                  </Button>
                </div>
              )}

              <Textarea
                label="Your Delivery Summary"
                rows={2}
                placeholder="High-level summary of what you will deliver..."
                value={offerorDescription}
                onChange={(e) => setOfferorDescription(e.target.value)}
              />

              <div className="space-y-3">
                {offeredRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-line bg-surface p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold text-ink-muted">
                        DELIVERABLE #{idx + 1}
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
                      placeholder="Deliverable title (e.g. Build Landing Page)"
                      value={row.title}
                      onChange={(e) => updateRow('offered', idx, { title: e.target.value })}
                      required
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Select
                        value={row.skillId}
                        onChange={(e) => updateRow('offered', idx, { skillId: e.target.value })}
                        placeholder="Select your skill"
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
                      placeholder="Optional acceptance note or format..."
                      value={row.note}
                      onChange={(e) => updateRow('offered', idx, { note: e.target.value })}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Offeree Side (Partner) */}
            <div className="rounded-xl border border-line bg-subtle/40 p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    What You Request ({partner ? `@${partner.username}` : 'Partner'})
                  </h3>
                  <p className="text-[11px] text-ink-muted">Must reference your partner&apos;s skills</p>
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  leftIcon={<Plus className="h-3 w-3" />}
                  onClick={() => addRow('requested')}
                  disabled={!partner?.id}
                >
                  Add Item
                </Button>
              </div>

              {!partner?.id ? (
                <div className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-ink-muted">
                  Select an exchange partner above to load their available skills.
                </div>
              ) : partnerProfileQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : partnerSkills.length === 0 ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                  @{partner.username} hasn&apos;t listed any skills yet, so no skill deliverables can be
                  requested from them. Pick another member with listed skills.
                </div>
              ) : (
                <>
                  <Textarea
                    label="Request Summary"
                    rows={2}
                    placeholder={`What you are asking @${partner.username} to deliver...`}
                    value={offereeDescription}
                    onChange={(e) => setOffereeDescription(e.target.value)}
                  />

                  <div className="space-y-3">
                    {requestedRows.map((row, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-line bg-surface p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-semibold text-ink-muted">
                            REQUEST #{idx + 1}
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
                          placeholder="Requested deliverable (e.g. Logo + Favicon SVG)"
                          value={row.title}
                          onChange={(e) => updateRow('requested', idx, { title: e.target.value })}
                          required
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <Select
                            value={row.skillId}
                            onChange={(e) => updateRow('requested', idx, { skillId: e.target.value })}
                            placeholder="Select partner's skill"
                            options={partnerSkills.map((s) => ({
                              value: String(s.id),
                              label: `${s.name} (${s.category})`,
                            }))}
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
                          placeholder="Optional specs or delivery notes..."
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

      <SkillFormModal
        open={quickSkillModalOpen}
        onClose={() => setQuickSkillModalOpen(false)}
        defaultListingType="Offered"
      />
    </>
  );
}
