import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, HandCoins, Info, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useCreateFavourDraft } from '../../hooks/useFavours';
import { usePublicProfile } from '../../hooks/useUsers';
import type { ExchangeItemRequest, SkillResponse } from '../../types/api';
import { extractErrorMessage } from '../../utils/errors';
import { dateInputToIsoUtc, defaultDeadlineDateInput } from '../../utils/format';
import { Button, Input, Modal, Select, Skeleton, Textarea } from '../ui';
import { PartnerPicker, type SelectedPartner } from './PartnerPicker';

interface FavourItemRow {
  title: string;
  skillId: string;
  note: string;
  deadline: string;
}

function emptyRow(defaultSkillId = ''): FavourItemRow {
  return {
    title: '',
    skillId: defaultSkillId,
    note: '',
    deadline: defaultDeadlineDateInput(7),
  };
}

export interface DraftFavourModalProps {
  open: boolean;
  onClose: () => void;
  initialProviderId?: number;
  initialProviderUsername?: string;
  initialSkillId?: number;
}

export function DraftFavourModal({
  open,
  onClose,
  initialProviderId,
  initialProviderUsername,
  initialSkillId,
}: DraftFavourModalProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const createDraft = useCreateFavourDraft();

  const [provider, setProvider] = useState<SelectedPartner | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rows, setRows] = useState<FavourItemRow[]>([emptyRow()]);
  const [error, setError] = useState<string | null>(null);

  const providerProfileQuery = usePublicProfile(provider?.id, open && Boolean(provider?.id));
  const providerProfile = providerProfileQuery.data;

  const providerSkills: SkillResponse[] = useMemo(() => {
    if (!providerProfile) return [];
    return providerProfile.offeredSkills.length > 0
      ? providerProfile.offeredSkills
      : providerProfile.wantedSkills;
  }, [providerProfile]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTitle('');
    setDescription('');

    if (initialProviderId && initialProviderId > 0) {
      setProvider({
        id: initialProviderId,
        username: initialProviderUsername || `member-${initialProviderId}`,
      });
      setRows([emptyRow(initialSkillId ? String(initialSkillId) : '')]);
    } else {
      setProvider(null);
      setRows([emptyRow()]);
    }
  }, [open, initialProviderId, initialProviderUsername, initialSkillId]);

  useEffect(() => {
    if (providerProfile && provider && provider.username.startsWith('member-')) {
      setProvider({ id: providerProfile.id, username: providerProfile.username });
    }
  }, [providerProfile, provider]);

  useEffect(() => {
    if (providerSkills.length > 0) {
      setRows((prev) =>
        prev.map((r) => (r.skillId ? r : { ...r, skillId: String(providerSkills[0].id) }))
      );
    }
  }, [providerSkills]);

  const updateRow = (idx: number, patch: Partial<FavourItemRow>) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      emptyRow(providerSkills[0] ? String(providerSkills[0].id) : ''),
    ]);
  };

  const removeRow = (idx: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) return;
    if (!provider?.id) {
      setError('Select a provider for this favour.');
      return;
    }
    if (provider.id === user.id) {
      setError('You cannot request a favour from yourself.');
      return;
    }
    if (!title.trim()) {
      setError('Enter a clear title for your favour draft.');
      return;
    }

    const requestedItems: ExchangeItemRequest[] = [];
    for (const row of rows) {
      if (!row.title.trim()) {
        setError('Every requested deliverable needs a title.');
        return;
      }
      const skillId = Number(row.skillId);
      if (!Number.isInteger(skillId) || skillId <= 0) {
        setError('Select a valid skill owned by the provider for each item.');
        return;
      }
      requestedItems.push({
        title: row.title.trim(),
        skillId,
        note: row.note.trim(),
        deadline: dateInputToIsoUtc(row.deadline),
      });
    }

    try {
      const draft = await createDraft.mutateAsync({
        providerId: provider.id,
        title: title.trim(),
        description: description.trim(),
        requestedItems,
      });

      toast.success(`Draft created! AI valuation: ${draft.baseAiPoints} FP (0 FP deducted yet).`);
      onClose();
      navigate(`/favours/${draft.id}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={createDraft.isPending ? () => undefined : onClose}
      title="Step 1: Draft a New Favour"
      description="Request help funded by FavourPoints without offering a skill in return."
      size="lg"
      closeOnBackdrop={!createDraft.isPending}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={createDraft.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="draft-favour-form"
            variant="amber"
            size="sm"
            isLoading={createDraft.isPending}
            leftIcon={<HandCoins className="h-3.5 w-3.5" />}
          >
            Create Free Draft &amp; Get AI Valuation
          </Button>
        </>
      }
    >
      <form id="draft-favour-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-3 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <p className="leading-relaxed">
            <strong>Zero-risk Step 1:</strong> Creating a draft runs AI valuation with{' '}
            <strong>0 FavourPoints deducted</strong>. On the next screen, you can inspect the AI
            cost, add optional bonus points, and decide whether to escrow &amp; submit.
          </p>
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

        {user && (
          <PartnerPicker
            currentUserId={user.id}
            selectedPartner={provider}
            label="Favour Provider"
            onSelect={(selected, firstSkillId) => {
              if (!selected.id) {
                setProvider(null);
                setRows([emptyRow()]);
                return;
              }
              setProvider(selected);
              setRows([emptyRow(firstSkillId ? String(firstSkillId) : '')]);
            }}
          />
        )}

        <Input
          label="Favour Title"
          placeholder="e.g., Audit my Figma Design System & Accessibility"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <Textarea
          label="Scope & Context"
          rows={3}
          placeholder="Explain goals, files/links you will share, and what success looks like..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        {/* Requested Items */}
        <div className="rounded-xl border border-line bg-subtle/40 p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink">Requested Deliverables</h3>
              <p className="text-[11px] text-ink-muted">
                Each item must reference one of{' '}
                {provider ? `@${provider.username}'s` : "the provider's"} skills.
              </p>
            </div>
            <Button
              type="button"
              size="xs"
              variant="outline"
              leftIcon={<Plus className="h-3 w-3" />}
              onClick={addRow}
              disabled={!provider?.id}
            >
              Add Item
            </Button>
          </div>

          {!provider?.id ? (
            <div className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-ink-muted">
              Select a Provider above to choose from their offered skills.
            </div>
          ) : providerProfileQuery.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : providerSkills.length === 0 ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
              @{provider.username} has no skills listed yet. Pick a provider with at least one
              listed skill.
            </div>
          ) : (
            <div className="space-y-3">
              {rows.map((row, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-line bg-surface p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-ink-muted">
                      DELIVERABLE #{idx + 1}
                    </span>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        aria-label="Remove item"
                        className="text-ink-muted hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <Input
                    placeholder="Deliverable title (e.g. Annotated Figma Audit Report)"
                    value={row.title}
                    onChange={(e) => updateRow(idx, { title: e.target.value })}
                    required
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Select
                      value={row.skillId}
                      onChange={(e) => updateRow(idx, { skillId: e.target.value })}
                      placeholder="Select provider's skill"
                      options={providerSkills.map((s) => ({
                        value: String(s.id),
                        label: `${s.name} (${s.category})`,
                      }))}
                      required
                    />
                    <Input
                      type="date"
                      value={row.deadline}
                      onChange={(e) => updateRow(idx, { deadline: e.target.value })}
                      required
                    />
                  </div>
                  <Input
                    placeholder="Optional acceptance note..."
                    value={row.note}
                    onChange={(e) => updateRow(idx, { note: e.target.value })}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
