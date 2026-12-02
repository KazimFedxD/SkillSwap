import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Compass,
  FolderKanban,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';
import { categoriesApi, skillsApi } from '../lib/api';
import { validateCategoryPayload } from '../lib/skills-utils';
import type { CategoryItem, CategoryPayload } from '../lib/types';

function CategoryFormModal({
  open,
  initialCategory,
  onClose,
  onSaved,
}: {
  open: boolean;
  initialCategory: CategoryItem | null;
  onClose: () => void;
  onSaved: (category: CategoryItem, mode: 'create' | 'edit') => void;
}) {
  const isEdit = initialCategory !== null;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialCategory) {
      setName(initialCategory.name);
      setDescription(initialCategory.description);
    } else {
      setName('');
      setDescription('');
    }
    setError(null);
  }, [open, initialCategory]);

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
    const payload: CategoryPayload = {
      name: name.trim(),
      description: description.trim(),
    };
    const validationError = validateCategoryPayload(payload);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const saved = isEdit
        ? await categoriesApi.update(initialCategory.id, payload)
        : await categoriesApi.create(payload);
      onSaved(saved, isEdit ? 'edit' : 'create');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save category.'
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
      aria-labelledby="category-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="ledger-card modal-dialog reveal">
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              <Shield size={13} />
              {isEdit ? `Edit Category #${initialCategory.id}` : 'Admin Category Ledger'}
            </span>
            <h2 id="category-modal-title" className="panel-title" style={{ marginBottom: 0 }}>
              {isEdit ? 'Update Category' : 'Create Category'}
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
              <label htmlFor="cat-name">Category Name</label>
              <span className="field-hint">Required</span>
            </div>
            <input
              id="cat-name"
              type="text"
              className="input"
              placeholder="e.g., Programming, Design, Writing, Tutoring"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              autoFocus
              required
            />
          </div>

          <div className="field">
            <div className="field-label-row">
              <label htmlFor="cat-description">Description</label>
              <span className="field-hint">Required</span>
            </div>
            <textarea
              id="cat-description"
              className="input textarea"
              rows={3}
              placeholder="Briefly describe the crafts and skills that belong in this category…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={300}
              required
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
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Check size={16} />
              {submitting
                ? isEdit
                  ? 'Saving…'
                  : 'Creating…'
                : isEdit
                  ? 'Save Category'
                  : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdminCategoriesPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [skillCountsByCat, setSkillCountsByCat] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [catList, skillList] = await Promise.all([
        categoriesApi.list(appliedQuery || undefined),
        skillsApi.listAll().catch(() => []),
      ]);
      setCategories(catList);

      const counts: Record<string, number> = {};
      for (const s of skillList) {
        const key = (s.category || '').trim().toLowerCase();
        if (key) counts[key] = (counts[key] ?? 0) + 1;
      }
      setSkillCountsByCat(counts);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load categories.'
      );
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, [appliedQuery]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const totalLinkedSkills = useMemo(() => {
    return Object.values(skillCountsByCat).reduce((sum, n) => sum + n, 0);
  }, [skillCountsByCat]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setAppliedQuery(searchInput.trim());
  };

  const handleSaved = (saved: CategoryItem, mode: 'create' | 'edit') => {
    setModalOpen(false);
    setEditingCategory(null);
    setBanner({
      tone: 'ok',
      text:
        mode === 'create'
          ? `Created category "${saved.name}" (#${saved.id}).`
          : `Updated category "${saved.name}" (#${saved.id}).`,
    });
    void loadData();
  };

  const handleDelete = async (category: CategoryItem) => {
    setDeletingId(category.id);
    setBanner(null);
    try {
      await categoriesApi.remove(category.id);
      setCategories((prev) => prev.filter((c) => c.id !== category.id));
      setConfirmDeleteId(null);
      setBanner({
        tone: 'ok',
        text: `Deleted category "${category.name}" and its associated skills.`,
      });
      void loadData();
    } catch (err) {
      setBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete category.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleLogout = () => {
    navigate('/login', { replace: true });
    logout();
  };

  const initial = (user?.username?.[0] || user?.email?.[0] || 'A').toUpperCase();

  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="container app-header-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <Link to="/app" className="brand-mark">
              <span className="brand-glyph" aria-hidden="true">
                <ArrowLeftRight size={16} />
              </span>
              SkillSwap
            </Link>
            <span className="stamp stamp-ochre">
              <Shield size={12} />
              Admin Console
            </span>
          </div>

          <div className="user-cluster">
            <ThemeToggle />
            <Link to="/app" className="btn btn-ghost btn-sm">
              <ArrowLeft size={14} />
              Workspace
            </Link>
            <Link to="/app/skills" className="btn btn-ghost btn-sm">
              <Compass size={14} />
              Marketplace
            </Link>
            <div className="user-pill">
              <span className="user-avatar" aria-hidden="true">
                {initial}
              </span>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>{user?.username}</div>
                <div className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                  {user?.role} • {user?.email}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-ghost btn-sm"
              title="Sign out"
            >
              <LogOut size={15} />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="container">
          <div className="welcome-banner reveal">
            <div>
              <span className="eyebrow">
                <FolderKanban size={14} />
                Admin-Only Endpoint • /api/category
              </span>
              <h1 className="welcome-title">Category Management</h1>
              <p style={{ margin: 0, color: 'var(--ink-secondary)', maxWidth: '62ch' }}>
                Create, rename, and retire skill categories across SkillSwap. Changes appear
                immediately in the Skill Marketplace filters and listing forms.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void loadData()}
                disabled={loading}
              >
                <RefreshCw size={15} className={loading ? 'spin' : ''} />
                Refresh
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingCategory(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={16} />
                New Category
              </button>
            </div>
          </div>

          <section
            className="metrics-strip metrics-strip-2 reveal"
            style={{ '--delay': '60ms' } as React.CSSProperties}
          >
            <div className="metric-pill">
              <span className="metric-label font-mono">Active Categories</span>
              <strong className="metric-num font-display">{categories.length}</strong>
            </div>
            <div className="metric-pill">
              <span className="metric-label font-mono">Indexed Skill Listings</span>
              <strong className="metric-num font-display">{totalLinkedSkills}</strong>
            </div>
          </section>

          <section
            className="subtle-card filter-bar reveal"
            style={{ '--delay': '100ms' } as React.CSSProperties}
          >
            <form onSubmit={handleSearch} className="filter-row">
              <div className="input-wrap" style={{ flex: '1 1 280px' }}>
                <Search size={16} className="input-leading-icon" aria-hidden="true" />
                <input
                  type="search"
                  className="input input-with-leading"
                  placeholder="Filter categories by name or description…"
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
              {appliedQuery && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setSearchInput('');
                    setAppliedQuery('');
                  }}
                >
                  Clear
                </button>
              )}
            </form>
          </section>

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

          {loadError && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{loadError}</span>
            </div>
          )}

          {loading ? (
            <div className="category-ledger-list">
              {[0, 1, 2].map((i) => (
                <div key={i} className="subtle-card category-row skeleton-card" aria-hidden="true">
                  <div className="skeleton-line" style={{ width: '30%', height: '1.2rem' }} />
                  <div className="skeleton-line" style={{ width: '65%' }} />
                </div>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="ledger-card empty-state reveal">
              <span className="stamp stamp-ochre">No Categories Found</span>
              <h2 className="panel-title" style={{ marginTop: '0.85rem' }}>
                {appliedQuery
                  ? `No category matches "${appliedQuery}"`
                  : 'Create the first skill category'}
              </h2>
              <p style={{ color: 'var(--ink-secondary)', margin: '0 auto 1.25rem', maxWidth: '48ch' }}>
                Members pick from these categories when publishing Offered or Wanted skills.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingCategory(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={16} />
                Create Category
              </button>
            </div>
          ) : (
            <div className="category-ledger-list">
              {categories.map((cat, idx) => {
                const liveCount = Math.max(
                  cat.skillCount,
                  skillCountsByCat[cat.name.trim().toLowerCase()] ?? 0
                );
                const confirming = confirmDeleteId === cat.id;
                const deleting = deletingId === cat.id;

                return (
                  <article
                    key={cat.id}
                    className="ledger-card category-row reveal"
                    style={{ '--delay': `${Math.min(idx * 45, 240)}ms` } as React.CSSProperties}
                  >
                    <div className="category-row-main">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                          <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                            #{cat.id}
                          </span>
                          <h2 className="category-row-title">{cat.name}</h2>
                          <span className="stamp stamp-ink">
                            {liveCount} {liveCount === 1 ? 'skill' : 'skills'}
                          </span>
                        </div>
                        <p className="category-row-desc">{cat.description}</p>
                      </div>

                      {!confirming && (
                        <div className="category-row-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setEditingCategory(cat);
                              setModalOpen(true);
                            }}
                          >
                            <Pencil size={14} />
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => setConfirmDeleteId(cat.id)}
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>

                    {confirming && (
                      <div className="confirm-strip confirm-strip-danger">
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem' }}>
                          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                          <span style={{ fontSize: '0.84rem' }}>
                            Deleting <strong>{cat.name}</strong> permanently removes this category{' '}
                            <strong>and all skills assigned to it</strong>
                            {liveCount > 0 ? ` (${liveCount} currently linked)` : ''}. Continue?
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.45rem', flexShrink: 0 }}>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={deleting}
                            onClick={() => void handleDelete(cat)}
                          >
                            {deleting ? 'Deleting…' : 'Delete Category'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={deleting}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <CategoryFormModal
        open={modalOpen}
        initialCategory={editingCategory}
        onClose={() => {
          setModalOpen(false);
          setEditingCategory(null);
        }}
        onSaved={handleSaved}
      />
    </div>
  );
}
