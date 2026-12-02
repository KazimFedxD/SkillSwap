import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, Sparkles, X } from 'lucide-react';
import { skillsApi } from '../lib/api';
import {
  normalizeListingType,
  proficiencyTier,
  validateSkillPayload,
} from '../lib/skills-utils';
import type {
  CategoryItem,
  ListingTypeCode,
  SkillItem,
  SkillPayload,
} from '../lib/types';

interface SkillFormModalProps {
  open: boolean;
  categories: CategoryItem[];
  initialSkill: SkillItem | null;
  isAdmin: boolean;
  onClose: () => void;
  onSaved: (skill: SkillItem, mode: 'create' | 'edit') => void;
}

export function SkillFormModal({
  open,
  categories,
  initialSkill,
  isAdmin,
  onClose,
  onSaved,
}: SkillFormModalProps) {
  const isEdit = initialSkill !== null;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [proficiencyLevel, setProficiencyLevel] = useState(3.5);
  const [listingType, setListingType] = useState<ListingTypeCode>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialSkill) {
      setName(initialSkill.name);
      setDescription(initialSkill.description ?? '');
      setCategoryName(initialSkill.category || categories[0]?.name || '');
      setProficiencyLevel(
        Math.min(5, Math.max(1, Number(initialSkill.proficiencyLevel) || 3))
      );
      setListingType(normalizeListingType(initialSkill.listingType));
    } else {
      setName('');
      setDescription('');
      setCategoryName(categories[0]?.name || '');
      setProficiencyLevel(3.5);
      setListingType(0);
    }
    setError(null);
  }, [open, initialSkill, categories]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload: SkillPayload = {
      name: name.trim(),
      description: description.trim(),
      categoryName: categoryName.trim(),
      proficiencyLevel,
      listingType,
    };

    const validationError = validateSkillPayload(payload);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const saved = isEdit
        ? await skillsApi.update(initialSkill.id, payload)
        : await skillsApi.create(payload);
      onSaved(saved, isEdit ? 'edit' : 'create');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save skill listing.'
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
      aria-labelledby="skill-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="ledger-card modal-dialog reveal">
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              <Sparkles size={13} />
              {isEdit ? `Edit Entry #${initialSkill.id}` : 'New Ledger Entry'}
            </span>
            <h2 id="skill-modal-title" className="panel-title" style={{ marginBottom: 0 }}>
              {isEdit ? 'Update Skill Listing' : 'Publish a Skill'}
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

          <div className="field">
            <div className="field-label-row">
              <label>Listing Mode</label>
              <span className="field-hint">Offered vs. Wanted</span>
            </div>
            <div className="segmented-control" role="radiogroup" aria-label="Listing Type">
              <button
                type="button"
                role="radio"
                aria-checked={listingType === 0}
                className={`segmented-option ${listingType === 0 ? 'active-forest' : ''}`}
                onClick={() => setListingType(0)}
              >
                Skill Offered
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={listingType === 1}
                className={`segmented-option ${listingType === 1 ? 'active-terracotta' : ''}`}
                onClick={() => setListingType(1)}
              >
                Skill Wanted
              </button>
            </div>
          </div>

          <div className="field">
            <div className="field-label-row">
              <label htmlFor="skill-name">Skill Name</label>
              <span className="field-hint">Required</span>
            </div>
            <input
              id="skill-name"
              type="text"
              className="input"
              placeholder="e.g., ASP.NET Core APIs, Figma UI Systems, Technical Writing"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              autoFocus
              required
            />
          </div>

          <div className="field">
            <div className="field-label-row">
              <label htmlFor="skill-category">Category</label>
              <span className="field-hint">{categories.length} available</span>
            </div>
            {categories.length > 0 ? (
              <select
                id="skill-category"
                className="input"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                required
              >
                {!categories.some((c) => c.name === categoryName) && categoryName && (
                  <option value={categoryName}>{categoryName}</option>
                )}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="alert alert-error" style={{ marginBottom: 0 }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  No categories found yet.{' '}
                  {isAdmin ? (
                    <Link
                      to="/admin/categories"
                      style={{ textDecoration: 'underline', fontWeight: 700 }}
                      onClick={onClose}
                    >
                      Create a category in Admin Console
                    </Link>
                  ) : (
                    'Ask an admin to add categories first.'
                  )}
                </span>
              </div>
            )}
          </div>

          <div className="field">
            <div className="field-label-row">
              <label htmlFor="skill-proficiency">
                {listingType === 0 ? 'Your Proficiency Level' : 'Desired Proficiency Level'}
              </label>
              <span className="stamp stamp-ochre">
                {proficiencyLevel.toFixed(1)} / 5.0 • {proficiencyTier(proficiencyLevel)}
              </span>
            </div>
            <input
              id="skill-proficiency"
              type="range"
              min={1}
              max={5}
              step={0.5}
              value={proficiencyLevel}
              onChange={(e) => setProficiencyLevel(parseFloat(e.target.value))}
              className="range-slider"
            />
            <div className="range-scale font-mono">
              <span>1.0 Novice</span>
              <span>2.0</span>
              <span>3.0 Practitioner</span>
              <span>4.0</span>
              <span>5.0 Master</span>
            </div>
          </div>

          <div className="field">
            <div className="field-label-row">
              <label htmlFor="skill-description">Description</label>
              <span className="field-hint">What you can deliver or need help with</span>
            </div>
            <textarea
              id="skill-description"
              className="input textarea"
              rows={3}
              placeholder="Scope, tools, deliverables, or preferred swap format…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
            />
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
              disabled={submitting || categories.length === 0}
            >
              <Check size={16} />
              {submitting
                ? isEdit
                  ? 'Saving Changes…'
                  : 'Publishing…'
                : isEdit
                  ? 'Save Changes'
                  : 'Publish Skill'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
