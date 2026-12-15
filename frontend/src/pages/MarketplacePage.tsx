import { useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Compass,
  HandCoins,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  UserSearch,
  Users,
  X,
} from 'lucide-react';
import { DraftFavourModal } from '../components/modals/DraftFavourModal';
import { ProposeExchangeModal } from '../components/modals/ProposeExchangeModal';
import { SkillFormModal } from '../components/modals/SkillFormModal';
import { ProficiencyMeter } from '../components/skills/ProficiencyMeter';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  Input,
  Select,
  Skeleton,
  Tabs,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCategories } from '../hooks/useCategories';
import { useMarketplaceSkills, useUsersBySkill } from '../hooks/useSkills';
import type { ListingType, MatchMode, SkillResponse } from '../types/api';
import { extractErrorMessage } from '../utils/errors';
import { formatRelativeTime } from '../utils/format';

type MarketMode = 'browse' | 'partners';

export function MarketplacePage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [mode, setMode] = useState<MarketMode>('browse');

  // Browse filters
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [categoryName, setCategoryName] = useState(() => searchParams.get('category') ?? '');
  const [listingType, setListingType] = useState<ListingType | 'All'>('Offered');
  const [minProficiency, setMinProficiency] = useState<number>(1.0);
  const [maxProficiency, setMaxProficiency] = useState<number>(5.0);
  const [ownerEmail, setOwnerEmail] = useState('');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Multi-Skill Partner Finder state
  const [tagInput, setTagInput] = useState('');
  const [skillTags, setSkillTags] = useState<string[]>([]);
  const [matchMode, setMatchMode] = useState<MatchMode>('All');
  const [partnerListingType, setPartnerListingType] = useState<ListingType>('Offered');
  const [partnerSearchSubmitted, setPartnerSearchSubmitted] = useState(false);

  // Skill Create/Edit Modal
  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillResponse | null>(null);

  // Direct In-Page Collaboration Modals
  const [collabModal, setCollabModal] = useState<{
    type: 'exchange' | 'favour';
    partnerId: number;
    partnerUsername: string;
    skillId?: number;
  } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (searchParams.get('createSkill') === '1' && isAuthenticated) {
      setEditingSkill(null);
      setSkillModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('createSkill');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, isAuthenticated]);

  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data ?? [];

  const marketplaceParams = useMemo(
    () => ({
      query: debouncedQuery || undefined,
      categoryName: categoryName || undefined,
      minimumProficiency: minProficiency,
      maximumProficiency: maxProficiency,
      listingType,
      userEmail: ownerEmail.trim() || undefined,
    }),
    [debouncedQuery, categoryName, minProficiency, maxProficiency, listingType, ownerEmail]
  );

  const skillsQuery = useMarketplaceSkills(marketplaceParams, mode === 'browse');
  const skills = skillsQuery.data ?? [];

  const partnerQuery = useUsersBySkill(
    skillTags,
    matchMode,
    partnerListingType,
    mode === 'partners' && partnerSearchSubmitted && skillTags.length > 0
  );
  const matchedUsers = partnerQuery.data ?? [];

  const suggestedSkillNames = useMemo(() => {
    const unique = Array.from(new Set(skills.map((s) => s.name)));
    return unique.filter((name) => !skillTags.some((t) => t.toLowerCase() === name.toLowerCase())).slice(0, 8);
  }, [skills, skillTags]);

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    Boolean(categoryName) ||
    listingType !== 'Offered' ||
    minProficiency > 1.0 ||
    maxProficiency < 5.0 ||
    Boolean(ownerEmail.trim());

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setCategoryName('');
    setListingType('Offered');
    setMinProficiency(1.0);
    setMaxProficiency(5.0);
    setOwnerEmail('');
    if (searchParams.has('category')) {
      const next = new URLSearchParams(searchParams);
      next.delete('category');
      setSearchParams(next, { replace: true });
    }
  };

  const addSkillTag = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (skillTags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setTagInput('');
      return;
    }
    setSkillTags((prev) => [...prev, cleaned]);
    setTagInput('');
    setPartnerSearchSubmitted(true);
  };

  const removeSkillTag = (tag: string) => {
    const next = skillTags.filter((t) => t !== tag);
    setSkillTags(next);
    if (next.length === 0) setPartnerSearchSubmitted(false);
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkillTag(tagInput);
    }
  };

  const handleOpenNewSkill = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setEditingSkill(null);
    setSkillModalOpen(true);
  };

  const handleOpenEditSkill = (skill: SkillResponse) => {
    setEditingSkill(skill);
    setSkillModalOpen(true);
  };

  const handleCollaborate = (
    target: 'exchange' | 'favour',
    partnerId: number,
    partnerUsername: string,
    skillId?: number
  ) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setCollabModal({ type: target, partnerId, partnerUsername, skillId });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Skill Marketplace</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Discover offered crafts to barter, wanted skills to teach, or multi-skill partners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Tabs<MarketMode>
            variant="pill"
            activeId={mode}
            onChange={setMode}
            items={[
              { id: 'browse', label: 'Browse Skills', icon: <Compass className="h-3.5 w-3.5" /> },
              {
                id: 'partners',
                label: 'Find Multi-Skill Partners',
                icon: <UserSearch className="h-3.5 w-3.5" />,
              },
            ]}
          />
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={handleOpenNewSkill}
          >
            List Skill
          </Button>
        </div>
      </div>

      {mode === 'browse' ? (
        <>
          {/* Filter Toolbar (sticky on desktop only so mobile scrolling stays unobstructed) */}
          <Card padding="md" className="lg:sticky lg:top-[76px] z-10 space-y-3 sm:space-y-4 backdrop-blur-md bg-surface/95">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
              <div className="lg:col-span-5 flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <Input
                    placeholder="Search skills by name or description..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    leftIcon={<Search className="h-4 w-4" />}
                    rightElement={
                      searchInput ? (
                        <button
                          type="button"
                          onClick={() => setSearchInput('')}
                          aria-label="Clear search"
                          className="p-1 text-ink-muted hover:text-ink"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : undefined
                    }
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={showMobileFilters || hasActiveFilters ? 'primary' : 'outline'}
                  onClick={() => setShowMobileFilters((v) => !v)}
                  aria-expanded={showMobileFilters}
                  className="sm:hidden shrink-0 h-9 px-2.5"
                  leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                >
                  Filters
                </Button>
              </div>

              {/* ListingType + Proficiency Row */}
              <div
                className={`lg:col-span-7 ${
                  showMobileFilters ? 'grid' : 'hidden sm:grid'
                } grid-cols-1 sm:grid-cols-12 gap-3 items-center`}
              >
                <div className="sm:col-span-6">
                  <div
                    role="group"
                    aria-label="Filter by listing type"
                    className="grid grid-cols-3 rounded-lg border border-line bg-subtle p-0.5 h-9"
                  >
                    {(['Offered', 'Wanted', 'All'] as const).map((type) => {
                      const active = listingType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setListingType(type)}
                          className={`rounded-md text-xs font-medium transition-all ${
                            active
                              ? 'bg-surface text-ink shadow-card font-semibold'
                              : 'text-ink-secondary hover:text-ink'
                          }`}
                        >
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Proficiency Range */}
                <div className="sm:col-span-6 flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <Select
                      aria-label="Minimum proficiency"
                      value={String(minProficiency)}
                      onChange={(e) => {
                        const nextMin = Number(e.target.value);
                        setMinProficiency(nextMin);
                        if (nextMin > maxProficiency) setMaxProficiency(nextMin);
                      }}
                      options={[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((v) => ({
                        value: String(v),
                        label: `Min ${v.toFixed(1)}`,
                      }))}
                      className="text-xs font-mono"
                    />
                  </div>
                  <span className="text-xs text-ink-muted shrink-0">to</span>
                  <div className="flex-1 min-w-0">
                    <Select
                      aria-label="Maximum proficiency"
                      value={String(maxProficiency)}
                      onChange={(e) => {
                        const nextMax = Number(e.target.value);
                        setMaxProficiency(nextMax);
                        if (nextMax < minProficiency) setMinProficiency(nextMax);
                      }}
                      options={[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((v) => ({
                        value: String(v),
                        label: `Max ${v.toFixed(1)}`,
                      }))}
                      className="text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Category Pills + Owner Email Filter */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1 border-t border-line">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setCategoryName('')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border whitespace-nowrap transition-colors ${
                    !categoryName
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-surface text-ink-secondary border-line hover:text-ink hover:bg-subtle'
                  }`}
                >
                  All Categories
                </button>
                {categoriesQuery.isLoading ? (
                  <>
                    <Skeleton className="h-6 w-24 rounded-full" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </>
                ) : (
                  categories.map((cat) => {
                    const active = categoryName.toLowerCase() === cat.name.toLowerCase();
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryName(active ? '' : cat.name)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-surface text-ink-secondary border-line hover:text-ink hover:bg-subtle'
                        }`}
                      >
                        <span>{cat.name}</span>
                        <span
                          className={`font-mono text-[10px] tabular-nums px-1.5 py-0.2 rounded-full ${
                            active ? 'bg-white/20 text-white' : 'bg-subtle text-ink-muted'
                          }`}
                        >
                          {cat.skillCount}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <div
                className={`${
                  showMobileFilters ? 'flex' : 'hidden sm:flex'
                } items-center gap-2 shrink-0`}
              >
                <input
                  type="email"
                  placeholder="Filter by owner email..."
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  className="h-8 w-full sm:w-48 rounded-lg border border-line bg-surface px-2.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
                {hasActiveFilters && (
                  <Button
                    size="xs"
                    variant="ghost"
                    leftIcon={<RotateCcw className="h-3 w-3" />}
                    onClick={resetFilters}
                  >
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Results Summary Bar */}
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>
              {skillsQuery.isLoading
                ? 'Searching skill listings...'
                : `Showing ${skills.length} ${skills.length === 1 ? 'skill' : 'skills'}`}
            </span>
            {listingType === 'All' && (
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-indigo-500" />
                Combining Offered &amp; Wanted listings
              </span>
            )}
          </div>

          {/* Skills Grid */}
          {skillsQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <CardSkeleton key={idx} />
              ))}
            </div>
          ) : skillsQuery.isError ? (
            <EmptyState
              icon={<Compass className="h-5 w-5" />}
              title="Unable to load skills"
              description={extractErrorMessage(skillsQuery.error)}
              action={
                <Button size="sm" variant="outline" onClick={() => skillsQuery.refetch()}>
                  Retry
                </Button>
              }
            />
          ) : skills.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No matching skills found"
              description={
                hasActiveFilters
                  ? 'Try broadening your keyword, proficiency bounds, or category filter.'
                  : 'No skills have been listed here yet. Publish your first skill to kick off trades.'
              }
              action={
                <>
                  {hasActiveFilters && (
                    <Button size="sm" variant="outline" onClick={resetFilters}>
                      Clear Filters
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="primary"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={handleOpenNewSkill}
                  >
                    List a Skill
                  </Button>
                </>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {skills.map((skill, idx) => {
                const isMine = Boolean(user && user.id === skill.userId);
                return (
                  <Card
                    key={skill.id}
                    hoverable
                    className="flex flex-col justify-between gap-4 animate-stagger-in"
                    style={{ '--stagger': Math.min(idx, 8) } as CSSProperties}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="slate" icon={<Tag className="h-3 w-3" />}>
                          {skill.category}
                        </Badge>
                        <Badge variant={skill.listingType === 'Offered' ? 'emerald' : 'blue'}>
                          {skill.listingType}
                        </Badge>
                      </div>

                      <div>
                        <Link
                          to={`/skills/${skill.id}`}
                          className="text-base font-bold text-ink hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors line-clamp-1"
                        >
                          {skill.name}
                        </Link>
                        <p className="mt-1 text-xs text-ink-secondary line-clamp-2 leading-relaxed min-h-[2.25rem]">
                          {skill.description || 'No description provided yet.'}
                        </p>
                      </div>

                      <div className="pt-0.5">
                        <ProficiencyMeter level={skill.proficiencyLevel} showLabel />
                      </div>
                    </div>

                    <div className="pt-3 border-t border-line space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/users/${skill.userId}`}
                          className="inline-flex items-center gap-2 min-w-0 group"
                        >
                          <Avatar name={skill.username} size="xs" />
                          <span className="text-xs font-semibold text-ink-secondary group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                            @{skill.username}
                            {isMine ? ' (You)' : ''}
                          </span>
                        </Link>
                        <span className="text-[11px] text-ink-muted shrink-0">
                          {formatRelativeTime(skill.createdAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Link to={`/skills/${skill.id}`} className="flex-1">
                          <Button size="xs" variant="outline" className="w-full">
                            Details
                          </Button>
                        </Link>

                        {isMine ? (
                          <Button
                            size="xs"
                            variant="secondary"
                            leftIcon={<Pencil className="h-3 w-3" />}
                            onClick={() => handleOpenEditSkill(skill)}
                          >
                            Edit
                          </Button>
                        ) : (
                          <>
                            <Button
                              size="xs"
                              variant="primary"
                              leftIcon={<ArrowLeftRight className="h-3 w-3" />}
                              onClick={() =>
                                handleCollaborate('exchange', skill.userId, skill.username, skill.id)
                              }
                            >
                              Swap
                            </Button>
                            {skill.listingType === 'Offered' && (
                              <Button
                                size="xs"
                                variant="amber"
                                leftIcon={<HandCoins className="h-3 w-3" />}
                                onClick={() =>
                                  handleCollaborate('favour', skill.userId, skill.username, skill.id)
                                }
                              >
                                Favour
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Multi-Skill Partner Finder (POST /api/Skill/users-by-skill) */
        <div className="space-y-6">
          <Card padding="lg" className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-ink">Multi-Skill Partner Matcher</h3>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Add multiple skill tags to locate community members who match{' '}
                  <strong className="text-ink">All</strong> or{' '}
                  <strong className="text-ink">Any</strong> of your target capabilities.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-line bg-subtle p-0.5">
                  {(['All', 'Any'] as MatchMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMatchMode(m)}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-all ${
                        matchMode === m
                          ? 'bg-surface text-ink shadow-card font-semibold'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      Match {m}
                    </button>
                  ))}
                </div>

                <div className="inline-flex rounded-lg border border-line bg-subtle p-0.5">
                  {(['Offered', 'Wanted'] as ListingType[]).map((lt) => (
                    <button
                      key={lt}
                      type="button"
                      onClick={() => setPartnerListingType(lt)}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-all ${
                        partnerListingType === lt
                          ? 'bg-surface text-ink shadow-card font-semibold'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {lt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1">
                <Input
                  placeholder="Type a skill name (e.g. React, Figma, C#) and press Enter..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  leftIcon={<Tag className="h-4 w-4" />}
                />
              </div>
              <Button
                variant="outline"
                onClick={() => addSkillTag(tagInput)}
                disabled={!tagInput.trim()}
                leftIcon={<Plus className="h-4 w-4" />}
              >
                Add Skill Tag
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (tagInput.trim()) addSkillTag(tagInput);
                  setPartnerSearchSubmitted(true);
                }}
                disabled={skillTags.length === 0 && !tagInput.trim()}
                leftIcon={<Search className="h-4 w-4" />}
              >
                Find Partners
              </Button>
            </div>

            {/* Active Tags */}
            {skillTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  Matching ({matchMode}):
                </span>
                {skillTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeSkillTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="rounded-full p-0.5 hover:bg-indigo-200/70 dark:hover:bg-indigo-500/30"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setSkillTags([]);
                    setPartnerSearchSubmitted(false);
                  }}
                  className="text-xs text-ink-muted hover:text-ink underline ml-1"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Quick-Pick Suggestions */}
            {suggestedSkillNames.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-line">
                <span className="text-[11px] text-ink-muted mr-1">Quick add from catalog:</span>
                {suggestedSkillNames.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => addSkillTag(name)}
                    className="rounded-full border border-line bg-subtle/60 px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary hover:border-indigo-300 hover:text-indigo-600 transition-colors"
                  >
                    + {name}
                  </button>
                ))}
              </div>
            )}
          </Card>

          {/* Partner Results */}
          {!partnerSearchSubmitted || skillTags.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="Add one or more skill tags to search"
              description="Enter skills above to discover members who offer or want that exact combination."
            />
          ) : partnerQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Card key={idx} className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </Card>
              ))}
            </div>
          ) : partnerQuery.isError ? (
            <EmptyState
              icon={<UserSearch className="h-5 w-5" />}
              title="Partner search failed"
              description={extractErrorMessage(partnerQuery.error)}
              action={
                <Button size="sm" variant="outline" onClick={() => partnerQuery.refetch()}>
                  Retry
                </Button>
              }
            />
          ) : matchedUsers.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No matching members found"
              description={`No users matched ${matchMode === 'All' ? 'all' : 'any'} of [${skillTags.join(', ')}] under ${partnerListingType} skills. Try switching to Match Any or fewer tags.`}
              action={
                matchMode === 'All' && skillTags.length > 1 ? (
                  <Button size="sm" variant="outline" onClick={() => setMatchMode('Any')}>
                    Switch to Match Any
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-medium text-ink-muted">
                Found <strong className="text-ink font-mono">{matchedUsers.length}</strong>{' '}
                matching {matchedUsers.length === 1 ? 'member' : 'members'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {matchedUsers.map((member, idx) => {
                  const isSelf = user?.id === member.id;
                  return (
                    <Card
                      key={member.id}
                      hoverable
                      className="flex flex-col justify-between gap-4 animate-stagger-in"
                      style={{ '--stagger': Math.min(idx, 8) } as CSSProperties}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar name={member.username} size="md" />
                        <div className="min-w-0">
                          <Link
                            to={`/users/${member.id}`}
                            className="text-sm font-bold text-ink hover:text-indigo-600 dark:hover:text-indigo-400 truncate block"
                          >
                            @{member.username}
                            {isSelf ? ' (You)' : ''}
                          </Link>
                          <p className="text-[11px] text-ink-muted font-mono">
                            Member #{member.id}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link to={`/users/${member.id}`} className="flex-1">
                          <Button size="xs" variant="outline" className="w-full">
                            View Profile &amp; Portfolio
                          </Button>
                        </Link>
                        {!isSelf && isAuthenticated && (
                          <Button
                            size="xs"
                            variant="primary"
                            onClick={() => handleCollaborate('exchange', member.id, member.username)}
                          >
                            Swap
                          </Button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <SkillFormModal
        open={skillModalOpen}
        onClose={() => {
          setSkillModalOpen(false);
          setEditingSkill(null);
        }}
        editingSkill={editingSkill}
      />

      {isAuthenticated && (
        <>
          <ProposeExchangeModal
            open={collabModal?.type === 'exchange'}
            onClose={() => setCollabModal(null)}
            initialPartnerId={collabModal?.partnerId}
            initialPartnerUsername={collabModal?.partnerUsername}
            initialSkillId={collabModal?.skillId}
          />
          <DraftFavourModal
            open={collabModal?.type === 'favour'}
            onClose={() => setCollabModal(null)}
            initialProviderId={collabModal?.partnerId}
            initialProviderUsername={collabModal?.partnerUsername}
            initialSkillId={collabModal?.skillId}
          />
        </>
      )}
    </div>
  );
}
