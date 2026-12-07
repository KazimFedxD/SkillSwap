import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  Eye,
  Filter,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { categoriesApi, skillsApi } from '../lib/api';
import {
  isSkillOwner,
  listingTypeLabel,
  normalizeListingType,
  parseSkillTagInput,
  proficiencyTier,
} from '../lib/skills-utils';
import type {
  CategoryItem,
  ListingTypeCode,
  MatchMode,
  SkillFilterParams,
  SkillItem,
  UserNameItem,
} from '../lib/types';
import { SkillFormModal } from '../components/SkillFormModal';
import { ThemeToggle } from '../components/ThemeToggle';

type MarketplaceTab = 'all' | 'offered' | 'wanted' | 'mine' | 'members';

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recent';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function SkillDetailModal({
  skill,
  loading,
  error,
  canEdit,
  canSwap,
  publicGuest,
  onClose,
  onEdit,
  onRequestDelete,
  onProposeSwap,
}: {
  skill: SkillItem | null;
  loading: boolean;
  error: string | null;
  canEdit: boolean;
  canSwap: boolean;
  publicGuest: boolean;
  onClose: () => void;
  onEdit: (skill: SkillItem) => void;
  onRequestDelete: (skillId: number) => void;
  onProposeSwap: (skill: SkillItem) => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const typeCode = skill ? normalizeListingType(skill.listingType) : 0;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ledger-card modal-dialog reveal">
        <div className="modal-header">
          <div>
            <span className="eyebrow">
              Skill Record {skill ? `#${skill.id}` : ''}
            </span>
            <h2 id="skill-detail-title" className="panel-title" style={{ marginBottom: 0 }}>
              {loading ? 'Loading Skill…' : skill?.name ?? 'Skill Details'}
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close detail modal"
            style={{ padding: '0.4rem' }}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {loading && (
            <div className="empty-inline">
              <RefreshCw size={16} className="spin" />
              Fetching latest record from <code className="font-mono">GET /api/skill/&#123;id&#125;</code>…
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {skill && !loading && (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                <span className={`stamp ${typeCode === 0 ? 'stamp-forest' : 'stamp-terracotta'}`}>
                  {listingTypeLabel(skill.listingType)}
                </span>
                {skill.category && <span className="stamp stamp-ink">{skill.category}</span>}
                <span className="stamp stamp-ochre">
                  {skill.proficiencyLevel.toFixed(1)} / 5.0 • {proficiencyTier(skill.proficiencyLevel)}
                </span>
              </div>

              <p style={{ margin: '0 0 1.15rem', color: 'var(--ink-secondary)', whiteSpace: 'pre-wrap' }}>
                {skill.description?.trim() || 'No additional description provided.'}
              </p>

              <div className="proficiency-block" style={{ marginBottom: '1.15rem' }}>
                <div className="field-label-row">
                  <span className="eyebrow">Proficiency Scale</span>
                  <span className="font-mono" style={{ fontSize: '0.78rem' }}>
                    {skill.proficiencyLevel.toFixed(1)} / 5.0
                  </span>
                </div>
                <div className="proficiency-track">
                  <div
                    className={`proficiency-fill ${typeCode === 0 ? 'fill-forest' : 'fill-terracotta'}`}
                    style={{ width: `${Math.min(100, Math.max(0, (skill.proficiencyLevel / 5) * 100))}%` }}
                  />
                </div>
              </div>

              <div className="kv-table">
                <div className="kv-row">
                  <span className="kv-key">Listing ID</span>
                  <span className="kv-val">#{skill.id}</span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Member</span>
                  <span className="kv-val">
                    {skill.username ? `${skill.username} (${skill.user})` : skill.user}
                  </span>
                </div>
                <div className="kv-row">
                  <span className="kv-key">Published</span>
                  <span className="kv-val">{formatDate(skill.createdAt)}</span>
                </div>
              </div>
            </>
          )}

          <div className="modal-footer">
            {skill && canSwap && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onClose();
                  onProposeSwap(skill);
                }}
              >
                <ArrowLeftRight size={14} />
                Propose Swap
              </button>
            )}
            {skill && !canEdit && publicGuest && (
              <Link
                to="/login"
                state={{ from: '/app/exchanges' }}
                className="btn btn-primary btn-sm"
                onClick={onClose}
              >
                <ArrowLeftRight size={14} />
                Sign in to Swap
              </Link>
            )}
            {skill && canEdit && (
              <>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    onClose();
                    onEdit(skill);
                  }}
                >
                  <Pencil size={14} />
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    onClose();
                    onRequestDelete(skill.id);
                  }}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </>
            )}
            <button type="button" className="btn btn-ink btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SkillsMarketplace({ publicMode }: { publicMode: boolean }) {
  const { user, status } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = status === 'authenticated';
  const isAdmin = user?.role === 'Admin';
  const canCreateOrEdit = isAuthenticated;

  const handleProposeSwap = (skill: SkillItem) => {
    navigate('/app/exchanges', { state: { prefillSkill: skill } });
  };

  const [tab, setTab] = useState<MarketplaceTab>('all');
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // Filter state
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [minProficiency, setMinProficiency] = useState(1);
  const [maxProficiency, setMaxProficiency] = useState(5);

  // Create/Edit modal & delete confirm
  const [formOpen, setFormOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Detail modal
  const [detailState, setDetailState] = useState<{
    open: boolean;
    skill: SkillItem | null;
    loading: boolean;
    error: string | null;
  }>({ open: false, skill: null, loading: false, error: null });

  // Find Members (POST /api/skill/users-by-skill)
  const [memberTagsInput, setMemberTagsInput] = useState('');
  const [memberMatchMode, setMemberMatchMode] = useState<MatchMode>(1);
  const [memberListingType, setMemberListingType] = useState<ListingTypeCode>(0);
  const [memberResults, setMemberResults] = useState<UserNameItem[] | null>(null);
  const [memberBusy, setMemberBusy] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    try {
      const list = await categoriesApi.list();
      setCategories(list);
    } catch {
      // Categories are non-fatal for initial render; skill error banner handles backend offline
    }
  }, []);

  const loadSkills = useCallback(async () => {
    if (tab === 'members') return;

    setLoading(true);
    setLoadError(null);

    const sharedFilters: Omit<SkillFilterParams, 'listingType'> = {
      query: appliedQuery || undefined,
      categoryName: selectedCategory || undefined,
      minimumProficiency: minProficiency > 1 ? minProficiency : undefined,
      maximumProficiency: maxProficiency < 5 ? maxProficiency : undefined,
      userEmail: tab === 'mine' && user?.email ? user.email : undefined,
    };

    try {
      let data: SkillItem[];
      if (tab === 'offered') {
        data = await skillsApi.list({ ...sharedFilters, listingType: 0 });
      } else if (tab === 'wanted') {
        data = await skillsApi.list({ ...sharedFilters, listingType: 1 });
      } else {
        data = await skillsApi.listAll(sharedFilters);
      }
      setSkills(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load skills from backend.'
      );
      setSkills([]);
    } finally {
      setLoading(false);
    }
  }, [tab, appliedQuery, selectedCategory, minProficiency, maxProficiency, user?.email]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  const stats = useMemo(() => {
    let offered = 0;
    let wanted = 0;
    let mine = 0;
    for (const s of skills) {
      if (normalizeListingType(s.listingType) === 0) offered++;
      else wanted++;
      if (isSkillOwner(s, user?.email)) mine++;
    }
    return { total: skills.length, offered, wanted, mine };
  }, [skills, user?.email]);

  const suggestedSkillNames = useMemo(() => {
    const names = Array.from(new Set(skills.map((s) => s.name.trim()).filter(Boolean)));
    return names.slice(0, 8);
  }, [skills]);

  const hasActiveFilters = Boolean(
    appliedQuery || selectedCategory || minProficiency > 1 || maxProficiency < 5
  );

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAppliedQuery(searchInput.trim());
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setAppliedQuery('');
    setSelectedCategory('');
    setMinProficiency(1);
    setMaxProficiency(5);
  };

  const handleOpenCreate = () => {
    setEditingSkill(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (skill: SkillItem) => {
    setEditingSkill(skill);
    setFormOpen(true);
  };

  const handleSaved = (saved: SkillItem, mode: 'create' | 'edit') => {
    setFormOpen(false);
    setEditingSkill(null);
    setBanner({
      tone: 'ok',
      text:
        mode === 'create'
          ? `Published "${saved.name}" (${listingTypeLabel(saved.listingType)} • ${saved.category}).`
          : `Updated "${saved.name}" cleanly.`,
    });
    void loadSkills();
  };

  const handleDelete = async (id: number, name: string) => {
    setDeletingId(id);
    setBanner(null);
    try {
      await skillsApi.remove(id);
      setSkills((prev) => prev.filter((s) => s.id !== id));
      setConfirmDeleteId(null);
      setBanner({ tone: 'ok', text: `Deleted skill "${name}".` });
    } catch (err) {
      setBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Unable to delete skill.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleInspect = async (skill: SkillItem) => {
    setDetailState({ open: true, skill, loading: true, error: null });
    try {
      const fresh = await skillsApi.getById(skill.id);
      setDetailState({ open: true, skill: fresh, loading: false, error: null });
    } catch (err) {
      setDetailState({
        open: true,
        skill,
        loading: false,
        error: err instanceof Error ? err.message : 'Could not refresh skill record.',
      });
    }
  };

  const handleFindMembers = async (e: FormEvent) => {
    e.preventDefault();
    const tags = parseSkillTagInput(memberTagsInput);
    if (tags.length === 0) {
      setMemberError('Enter at least one skill name (separate multiple skills with commas).');
      return;
    }

    setMemberBusy(true);
    setMemberError(null);
    try {
      const users = await skillsApi.findUsersBySkill(
        tags,
        memberMatchMode,
        memberListingType
      );
      setMemberResults(users);
    } catch (err) {
      setMemberError(
        err instanceof Error ? err.message : 'Failed to search members by skill.'
      );
      setMemberResults(null);
    } finally {
      setMemberBusy(false);
    }
  };

  const addSuggestedTag = (skillName: string) => {
    const existing = parseSkillTagInput(memberTagsInput);
    if (existing.some((t) => t.toLowerCase() === skillName.toLowerCase())) return;
    setMemberTagsInput(existing.length ? `${existing.join(', ')}, ${skillName}` : skillName);
  };

  const parsedMemberTags = useMemo(
    () => parseSkillTagInput(memberTagsInput),
    [memberTagsInput]
  );

  return (
    <div>
      {/* Header Banner */}
      <div className="welcome-banner reveal">
        <div>
          <span className="eyebrow">
            <Compass size={14} />
            {publicMode ? 'Public Directory • Read-Only Browse' : 'SkillSwap Barter Directory'}
          </span>
          <h1 className="welcome-title">Skill Marketplace</h1>
          <p style={{ margin: 0, color: 'var(--ink-secondary)', maxWidth: '62ch' }}>
            {publicMode
              ? 'Explore skills offered and wanted across the guild. Sign in to publish, edit, or manage your own listings.'
              : 'Browse community crafts, publish Offered or Wanted listings, and find members by skill combination.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              void loadCategories();
              void loadSkills();
            }}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            Refresh
          </button>

          {canCreateOrEdit ? (
            <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
              <Plus size={16} />
              Publish Skill
            </button>
          ) : (
            <Link
              to="/login"
              state={{ from: '/app/skills', origin: location.pathname }}
              className="btn btn-primary"
            >
              <Plus size={16} />
              Sign in to Publish
            </Link>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <section
        className="metrics-strip reveal"
        style={{ '--delay': '60ms' } as React.CSSProperties}
        aria-label="Marketplace summary"
      >
        <div className="metric-pill">
          <span className="metric-label font-mono">Visible Listings</span>
          <strong className="metric-num font-display">{stats.total}</strong>
        </div>
        <div className="metric-pill">
          <span className="metric-label font-mono" style={{ color: 'var(--forest)' }}>
            Skills Offered
          </span>
          <strong className="metric-num font-display">{stats.offered}</strong>
        </div>
        <div className="metric-pill">
          <span className="metric-label font-mono" style={{ color: 'var(--accent)' }}>
            Skills Wanted
          </span>
          <strong className="metric-num font-display">{stats.wanted}</strong>
        </div>
        <div className="metric-pill">
          <span className="metric-label font-mono">Categories</span>
          <strong className="metric-num font-display">{categories.length}</strong>
        </div>
      </section>

      {/* Tabs */}
      <div
        className="tabs-bar reveal"
        style={{ '--delay': '100ms' } as React.CSSProperties}
        role="tablist"
        aria-label="Skill marketplace views"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'all'}
          className={`tab-pill ${tab === 'all' ? 'active' : ''}`}
          onClick={() => setTab('all')}
        >
          All Listings
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'offered'}
          className={`tab-pill ${tab === 'offered' ? 'active' : ''}`}
          onClick={() => setTab('offered')}
        >
          Offered
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'wanted'}
          className={`tab-pill ${tab === 'wanted' ? 'active' : ''}`}
          onClick={() => setTab('wanted')}
        >
          Wanted
        </button>
        {isAuthenticated && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'mine'}
            className={`tab-pill ${tab === 'mine' ? 'active' : ''}`}
            onClick={() => setTab('mine')}
          >
            <UserCheck size={14} />
            My Skills
          </button>
        )}
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'members'}
          className={`tab-pill ${tab === 'members' ? 'active' : ''}`}
          onClick={() => setTab('members')}
        >
          <Users size={14} />
          Find Members
        </button>
      </div>

      {/* Inline Feedback */}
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

      {/* Tab Content: Find Members */}
      {tab === 'members' ? (
        <section className="ledger-card panel-card reveal">
          <span className="eyebrow">
            <Users size={14} />
            POST /api/skill/users-by-skill
          </span>
          <h2 className="panel-title">Find Members by Skill Stack</h2>
          <p style={{ margin: '0 0 1.25rem', color: 'var(--ink-secondary)', maxWidth: '64ch' }}>
            Enter one or more exact skill names to find guild members who offer or want
            either <strong>all</strong> of them or <strong>any</strong> of them.
          </p>

          <form onSubmit={handleFindMembers} className="form-stack">
            <div className="field">
              <div className="field-label-row">
                <label htmlFor="member-skills-input">Skill Names (comma-separated)</label>
                <span className="field-hint">{parsedMemberTags.length} selected</span>
              </div>
              <input
                id="member-skills-input"
                type="text"
                className="input"
                placeholder="e.g., C#, React, Figma"
                value={memberTagsInput}
                onChange={(e) => setMemberTagsInput(e.target.value)}
              />
              {parsedMemberTags.length > 0 && (
                <div className="category-chips" style={{ marginTop: '0.35rem' }}>
                  {parsedMemberTags.map((tag) => (
                    <span key={tag} className="stamp stamp-ink">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              {suggestedSkillNames.length > 0 && (
                <div className="suggest-row">
                  <span className="field-hint">Quick add:</span>
                  {suggestedSkillNames.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className="chip chip-sm"
                      onClick={() => addSuggestedTag(name)}
                    >
                      + {name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="matcher-controls">
              <div className="field">
                <label>Match Mode</label>
                <div className="segmented-control">
                  <button
                    type="button"
                    className={`segmented-option ${memberMatchMode === 1 ? 'active-ink' : ''}`}
                    onClick={() => setMemberMatchMode(1)}
                  >
                    Match All Skills
                  </button>
                  <button
                    type="button"
                    className={`segmented-option ${memberMatchMode === 0 ? 'active-ink' : ''}`}
                    onClick={() => setMemberMatchMode(0)}
                  >
                    Match Any Skill
                  </button>
                </div>
              </div>

              <div className="field">
                <label>Listing Mode</label>
                <div className="segmented-control">
                  <button
                    type="button"
                    className={`segmented-option ${memberListingType === 0 ? 'active-forest' : ''}`}
                    onClick={() => setMemberListingType(0)}
                  >
                    Offered
                  </button>
                  <button
                    type="button"
                    className={`segmented-option ${memberListingType === 1 ? 'active-terracotta' : ''}`}
                    onClick={() => setMemberListingType(1)}
                  >
                    Wanted
                  </button>
                </div>
              </div>
            </div>

            {memberError && (
              <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{memberError}</span>
              </div>
            )}

            <div>
              <button type="submit" className="btn btn-ink" disabled={memberBusy}>
                <Search size={15} />
                {memberBusy ? 'Searching Members…' : 'Search Matching Members'}
              </button>
            </div>
          </form>

          {memberResults !== null && (
            <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px dashed var(--border-mid)' }}>
              <div className="eyebrow" style={{ marginBottom: '0.85rem' }}>
                {memberResults.length} Matching {memberResults.length === 1 ? 'Member' : 'Members'}
              </div>

              {memberResults.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
                  No members matched those exact skill names. Try switching to{' '}
                  <strong>Match Any Skill</strong> or double-checking spelling.
                </p>
              ) : (
                <div className="members-grid">
                  {memberResults.map((m) => (
                    <div key={m.id} className="subtle-card member-result-card">
                      <span className="user-avatar" aria-hidden="true">
                        {(m.username[0] || 'M').toUpperCase()}
                      </span>
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.95rem' }}>
                          {m.username}
                        </strong>
                        <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                          Member #{m.id}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Filter Bar */}
          <section className="subtle-card filter-bar reveal" style={{ '--delay': '130ms' } as React.CSSProperties}>
            <form onSubmit={handleSearchSubmit} className="filter-row">
              <div className="input-wrap" style={{ flex: '1 1 260px' }}>
                <Search size={16} className="input-leading-icon" aria-hidden="true" />
                <input
                  type="search"
                  className="input input-with-leading"
                  placeholder="Search skill name or description…"
                  value={searchInput}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSearchInput(next);
                    if (next === '') setAppliedQuery('');
                  }}
                />
              </div>

              <div className="proficiency-range-inputs">
                <label className="font-mono range-inline-label" htmlFor="min-prof">
                  <Filter size={13} />
                  Min
                </label>
                <select
                  id="min-prof"
                  className="input input-compact"
                  value={minProficiency}
                  onChange={(e) => {
                    const next = parseFloat(e.target.value);
                    setMinProficiency(next);
                    if (next > maxProficiency) setMaxProficiency(next);
                  }}
                >
                  {[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((n) => (
                    <option key={n} value={n}>
                      {n.toFixed(1)}
                    </option>
                  ))}
                </select>

                <label className="font-mono range-inline-label" htmlFor="max-prof">
                  Max
                </label>
                <select
                  id="max-prof"
                  className="input input-compact"
                  value={maxProficiency}
                  onChange={(e) => {
                    const next = parseFloat(e.target.value);
                    setMaxProficiency(next);
                    if (next < minProficiency) setMinProficiency(next);
                  }}
                >
                  {[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((n) => (
                    <option key={n} value={n}>
                      {n.toFixed(1)}
                    </option>
                  ))}
                </select>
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

            {categories.length > 0 && (
              <div className="category-chips" role="group" aria-label="Filter by category">
                <button
                  type="button"
                  className={`chip ${selectedCategory === '' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('')}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`chip ${
                      selectedCategory.toLowerCase() === cat.name.toLowerCase() ? 'active' : ''
                    }`}
                    onClick={() =>
                      setSelectedCategory(
                        selectedCategory.toLowerCase() === cat.name.toLowerCase() ? '' : cat.name
                      )
                    }
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Error State */}
          {loadError && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{loadError}</span>
            </div>
          )}

          {/* Listings Grid */}
          {loading ? (
            <div className="skills-grid">
              {[0, 1, 2].map((i) => (
                <div key={i} className="subtle-card skill-card skeleton-card" aria-hidden="true">
                  <div className="skeleton-line" style={{ width: '42%' }} />
                  <div className="skeleton-line" style={{ width: '75%', height: '1.35rem' }} />
                  <div className="skeleton-line" style={{ width: '100%' }} />
                  <div className="skeleton-line" style={{ width: '68%' }} />
                </div>
              ))}
            </div>
          ) : skills.length === 0 ? (
            <div className="ledger-card empty-state reveal">
              <span className="stamp stamp-ochre">
                <Sparkles size={13} />
                Empty Ledger Shelf
              </span>
              <h2 className="panel-title" style={{ marginTop: '0.85rem' }}>
                {hasActiveFilters
                  ? 'No skills match your active filters'
                  : tab === 'mine'
                    ? 'You have not published any skills yet'
                    : 'No skill listings published yet'}
              </h2>
              <p style={{ color: 'var(--ink-secondary)', maxWidth: '50ch', margin: '0 auto 1.35rem' }}>
                {hasActiveFilters
                  ? 'Try clearing a filter or broadening the proficiency range.'
                  : 'Publish your first Offered or Wanted craft to kick off peer-to-peer bartering.'}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                {hasActiveFilters && (
                  <button type="button" className="btn btn-ghost" onClick={handleClearFilters}>
                    Reset Filters
                  </button>
                )}
                {canCreateOrEdit ? (
                  <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
                    <Plus size={16} />
                    Publish a Skill
                  </button>
                ) : (
                  <Link
                    to="/login"
                    state={{ from: '/app/skills' }}
                    className="btn btn-primary"
                  >
                    Sign in to Publish
                    <ArrowRight size={15} />
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="skills-grid">
              {skills.map((skill, idx) => {
                const typeCode = normalizeListingType(skill.listingType);
                const owner = isSkillOwner(skill, user?.email);
                const confirming = confirmDeleteId === skill.id;
                const deleting = deletingId === skill.id;

                return (
                  <article
                    key={skill.id}
                    className="ledger-card skill-card reveal"
                    style={{ '--delay': `${Math.min(idx * 45, 280)}ms` } as React.CSSProperties}
                  >
                    <div className="skill-card-head">
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        <span
                          className={`stamp ${
                            typeCode === 0 ? 'stamp-forest' : 'stamp-terracotta'
                          }`}
                        >
                          {listingTypeLabel(skill.listingType)}
                        </span>
                        {skill.category && (
                          <span className="stamp stamp-ink">{skill.category}</span>
                        )}
                      </div>
                      <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                        #{skill.id}
                      </span>
                    </div>

                    <h3 className="skill-card-title">{skill.name}</h3>
                    <p className="skill-card-desc">
                      {skill.description?.trim() || 'No description added yet.'}
                    </p>

                    <div className="proficiency-block">
                      <div className="field-label-row">
                        <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                          PROFICIENCY • {proficiencyTier(skill.proficiencyLevel).toUpperCase()}
                        </span>
                        <span className="font-mono" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
                          {skill.proficiencyLevel.toFixed(1)} / 5.0
                        </span>
                      </div>
                      <div className="proficiency-track">
                        <div
                          className={`proficiency-fill ${
                            typeCode === 0 ? 'fill-forest' : 'fill-terracotta'
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(0, (skill.proficiencyLevel / 5) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="skill-card-meta font-mono">
                      <span
                        title={skill.username ? `${skill.username} (${skill.user})` : skill.user}
                        className="skill-owner-email"
                      >
                        {skill.username ? `${skill.username} • ${skill.user}` : skill.user}
                        {owner && <span className="owner-chip">You</span>}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
                        <Calendar size={12} />
                        {formatDate(skill.createdAt)}
                      </span>
                    </div>

                    {confirming ? (
                      <div className="confirm-strip">
                        <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                          Delete this skill permanently?
                        </span>
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={deleting}
                            onClick={() => void handleDelete(skill.id, skill.name)}
                          >
                            {deleting ? 'Deleting…' : 'Confirm'}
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
                    ) : (
                      <div className="skill-card-footer">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => void handleInspect(skill)}
                        >
                          <Eye size={14} />
                          Inspect
                        </button>

                        {canCreateOrEdit && owner ? (
                          <div style={{ display: 'flex', gap: '0.45rem' }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleOpenEdit(skill)}
                              title="Edit your skill"
                            >
                              <Pencil size={14} />
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() => setConfirmDeleteId(skill.id)}
                              title="Delete your skill"
                            >
                              <Trash2 size={14} />
                              Delete
                            </button>
                          </div>
                        ) : isAuthenticated && !owner ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleProposeSwap(skill)}
                            title="Propose a skill exchange with this member"
                          >
                            <ArrowLeftRight size={14} />
                            Propose Swap
                          </button>
                        ) : !isAuthenticated ? (
                          <Link
                            to="/login"
                            state={{ from: '/app/exchanges' }}
                            className="btn btn-ghost btn-sm"
                          >
                            <ArrowLeftRight size={14} />
                            Sign in to Swap
                          </Link>
                        ) : null}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Create / Edit Modal */}
      <SkillFormModal
        open={formOpen}
        categories={categories}
        initialSkill={editingSkill}
        isAdmin={isAdmin}
        onClose={() => {
          setFormOpen(false);
          setEditingSkill(null);
        }}
        onSaved={handleSaved}
      />

      {/* Detail Modal */}
      {detailState.open && (
        <SkillDetailModal
          skill={detailState.skill}
          loading={detailState.loading}
          error={detailState.error}
          canEdit={Boolean(
            canCreateOrEdit &&
              detailState.skill &&
              isSkillOwner(detailState.skill, user?.email)
          )}
          canSwap={Boolean(
            isAuthenticated &&
              detailState.skill &&
              !isSkillOwner(detailState.skill, user?.email)
          )}
          publicGuest={!isAuthenticated}
          onClose={() =>
            setDetailState({ open: false, skill: null, loading: false, error: null })
          }
          onEdit={handleOpenEdit}
          onRequestDelete={(id) => setConfirmDeleteId(id)}
          onProposeSwap={handleProposeSwap}
        />
      )}
    </div>
  );
}

export function WorkspaceSkillsPage() {
  return <SkillsMarketplace publicMode={false} />;
}

export function PublicSkillsPage() {
  const { status, user } = useAuth();
  const isAuthenticated = status === 'authenticated';

  return (
    <div className="app-layout">
      <header className="public-topbar">
        <div className="container public-topbar-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-glyph" aria-hidden="true">
              <ArrowLeftRight size={16} />
            </span>
            SkillSwap
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                <span
                  className="font-mono"
                  style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}
                >
                  Signed in as <strong>{user?.username}</strong>
                </span>
                <Link to="/app/skills" className="btn btn-primary btn-sm">
                  Open Workspace
                  <ArrowRight size={15} />
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" state={{ from: '/app/skills' }} className="btn btn-ghost btn-sm">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Join the Guild
                  <ArrowRight size={15} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="container">
          <SkillsMarketplace publicMode={!isAuthenticated} />
        </div>
      </main>
    </div>
  );
}
