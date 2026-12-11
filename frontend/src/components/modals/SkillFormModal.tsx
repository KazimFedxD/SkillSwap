import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useCategories } from '../../hooks/useCategories';
import { useCreateSkill, useUpdateSkill } from '../../hooks/useSkills';
import type { ListingType, SkillResponse } from '../../types/api';
import { extractErrorMessage } from '../../utils/errors';
import { ProficiencyMeter } from '../skills/ProficiencyMeter';
import { Button, Input, Modal, Select, Textarea } from '../ui';

export interface SkillFormModalProps {
  open: boolean;
  onClose: () => void;
  editingSkill?: SkillResponse | null;
  defaultListingType?: ListingType;
  onSuccess?: (skill: SkillResponse) => void;
}

export function SkillFormModal({
  open,
  onClose,
  editingSkill = null,
  defaultListingType = 'Offered',
  onSuccess,
}: SkillFormModalProps) {
  const categoriesQuery = useCategories();
  const createMutation = useCreateSkill();
  const updateMutation = useUpdateSkill();

  const [name, setName] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [listingType, setListingType] = useState<ListingType>(defaultListingType);
  const [proficiencyLevel, setProficiencyLevel] = useState(3.5);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const categories = categoriesQuery.data ?? [];
  const isEditing = Boolean(editingSkill);
  const isPending = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingSkill) {
      setName(editingSkill.name);
      setCategoryName(editingSkill.category);
      setListingType(editingSkill.listingType);
      setProficiencyLevel(editingSkill.proficiencyLevel);
      setDescription(editingSkill.description);
    } else {
      setName('');
      setCategoryName(categories[0]?.name ?? '');
      setListingType(defaultListingType);
      setProficiencyLevel(3.5);
      setDescription('');
    }
  }, [open, editingSkill, defaultListingType, categories.length]);

  useEffect(() => {
    if (open && !editingSkill && !categoryName && categories.length > 0) {
      setCategoryName(categories[0].name);
    }
  }, [open, editingSkill, categoryName, categories]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Skill name is required.');
      return;
    }
    if (!categoryName.trim()) {
      setError('Select a category for this skill.');
      return;
    }
    if (proficiencyLevel < 1 || proficiencyLevel > 5) {
      setError('Proficiency level must be between 1.0 and 5.0.');
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      proficiencyLevel,
      categoryName: categoryName.trim(),
      listingType,
    };

    try {
      const saved = editingSkill
        ? await updateMutation.mutateAsync({ id: editingSkill.id, req: payload })
        : await createMutation.mutateAsync(payload);

      toast.success(
        editingSkill ? `Updated "${saved.name}"` : `Listed "${saved.name}" in ${saved.category}`
      );
      onSuccess?.(saved);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={isPending ? () => undefined : onClose}
      title={isEditing ? 'Edit Skill Listing' : 'List a New Skill'}
      description={
        isEditing
          ? 'Update your skill metadata, proficiency rating, or listing type.'
          : 'Publish a skill you can offer in trades/favours or a skill you are looking to learn.'
      }
      size="md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="skill-form"
            variant="primary"
            size="sm"
            isLoading={isPending}
          >
            {isEditing ? 'Save Changes' : 'Publish Skill'}
          </Button>
        </>
      }
    >
      <form id="skill-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Listing Type Segmented Toggle */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold uppercase tracking-wide text-ink-secondary">
            Listing Type
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(['Offered', 'Wanted'] as ListingType[]).map((type) => {
              const active = listingType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setListingType(type)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
                      : 'border-line bg-surface hover:bg-subtle'
                  }`}
                >
                  <p
                    className={`text-xs font-semibold ${
                      active ? 'text-indigo-700 dark:text-indigo-300' : 'text-ink'
                    }`}
                  >
                    {type === 'Offered' ? 'Offered Skill' : 'Wanted Skill'}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    {type === 'Offered'
                      ? 'Available for exchanges & favours'
                      : 'Skill you are looking to acquire'}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <Input
          label="Skill Name"
          placeholder="e.g., React & TypeScript Architecture, Brand Identity Design"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <Select
          label="Category"
          value={categoryName}
          onChange={(e) => setCategoryName(e.target.value)}
          placeholder={categoriesQuery.isLoading ? 'Loading categories...' : 'Select a category'}
          options={categories.map((cat) => ({
            value: cat.name,
            label: `${cat.name} (${cat.skillCount} skills)`,
          }))}
          required
        />

        <div className="space-y-2 rounded-xl border border-line bg-subtle/50 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="skill-proficiency-slider"
              className="text-xs font-semibold uppercase tracking-wide text-ink-secondary"
            >
              Proficiency Level (1.0 – 5.0)
            </label>
            <ProficiencyMeter level={proficiencyLevel} showLabel />
          </div>
          <input
            id="skill-proficiency-slider"
            type="range"
            min={1}
            max={5}
            step={0.5}
            value={proficiencyLevel}
            onChange={(e) => setProficiencyLevel(Number(e.target.value))}
            className="w-full accent-indigo-600 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-ink-muted">
            <span>1.0 Foundational</span>
            <span>3.0 Intermediate</span>
            <span>5.0 Expert</span>
          </div>
        </div>

        <Textarea
          label="Description"
          rows={3}
          placeholder="Describe what deliverables you can produce, tools used, or specific areas you want help with..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </form>
    </Modal>
  );
}
