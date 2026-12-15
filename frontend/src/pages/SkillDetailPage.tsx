import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Calendar,
  HandCoins,
  Pencil,
  ShieldCheck,
  Tag,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { DraftFavourModal } from '../components/modals/DraftFavourModal';
import { ProposeExchangeModal } from '../components/modals/ProposeExchangeModal';
import { SkillFormModal } from '../components/modals/SkillFormModal';
import { ProficiencyMeter } from '../components/skills/ProficiencyMeter';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  RatingStars,
  Skeleton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useDeleteSkill, useSkillDetail } from '../hooks/useSkills';
import { usePublicProfile } from '../hooks/useUsers';
import { extractErrorMessage } from '../utils/errors';
import { formatDate, formatPoints } from '../utils/format';

export function SkillDetailPage() {
  const { id } = useParams();
  const skillId = Number(id);
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const skillQuery = useSkillDetail(skillId);
  const skill = skillQuery.data;

  const ownerQuery = usePublicProfile(skill?.userId, Boolean(skill?.userId));
  const owner = ownerQuery.data;

  const deleteMutation = useDeleteSkill();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [proposeOpen, setProposeOpen] = useState(false);
  const [favourOpen, setFavourOpen] = useState(false);

  if (skillQuery.isLoading) {
    return (
      <div className="space-y-6 max-w-4xl">
        <Skeleton className="h-5 w-48" />
        <Card padding="lg" className="space-y-4">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-20 w-full" />
        </Card>
      </div>
    );
  }

  if (skillQuery.isError || !skill) {
    return (
      <EmptyState
        icon={<Tag className="h-5 w-5" />}
        title="Skill listing not found"
        description={extractErrorMessage(
          skillQuery.error,
          'This skill may have been removed or the ID is invalid.'
        )}
        action={
          <Link to="/marketplace">
            <Button size="sm" variant="primary" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              Back to Marketplace
            </Button>
          </Link>
        }
      />
    );
  }

  const isOwner = Boolean(user && user.id === skill.userId);

  const handleConfirmDelete = async () => {
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(skill.id);
      toast.success(`Deleted "${skill.name}"`);
      setDeleteOpen(false);
      navigate('/marketplace', { replace: true });
    } catch (err) {
      setDeleteError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Breadcrumb Back */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-ink-muted">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1 hover:text-ink transition-colors font-medium shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Marketplace
        </Link>
        <span>/</span>
        <Link
          to={`/marketplace?category=${encodeURIComponent(skill.category)}`}
          className="hover:text-ink transition-colors shrink-0"
        >
          {skill.category}
        </Link>
        <span>/</span>
        <span className="text-ink font-medium truncate max-w-[200px] sm:max-w-none">{skill.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Skill Card */}
        <Card padding="lg" className="lg:col-span-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="slate" size="md" icon={<Tag className="h-3.5 w-3.5" />}>
                  {skill.category}
                </Badge>
                <Badge variant={skill.listingType === 'Offered' ? 'emerald' : 'blue'} size="md">
                  {skill.listingType === 'Offered' ? 'Offered Skill' : 'Wanted Skill'}
                </Badge>
                <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                  <Calendar className="h-3.5 w-3.5" />
                  Listed {formatDate(skill.createdAt)}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
                {skill.name}
              </h1>
            </div>

            {isOwner && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Pencil className="h-3.5 w-3.5" />}
                  onClick={() => setEditOpen(true)}
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setDeleteError(null);
                    setDeleteOpen(true);
                  }}
                >
                  Delete
                </Button>
              </div>
            )}
          </div>

          {/* Proficiency Showcase */}
          <div className="rounded-xl border border-line bg-subtle/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Declared Proficiency
              </p>
              <p className="text-xs text-ink-secondary mt-0.5">
                {skill.listingType === 'Offered'
                  ? 'Self-assessed delivery strength in this craft.'
                  : 'Target level the member is looking to reach.'}
              </p>
            </div>
            <ProficiencyMeter level={skill.proficiencyLevel} size="md" showLabel />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Scope &amp; Description
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-wrap">
              {skill.description || 'The owner has not added a detailed description yet.'}
            </p>
          </div>

          {/* Visitor Collaboration CTAs */}
          {!isOwner && (
            <div className="pt-4 border-t border-line flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              {isAuthenticated ? (
                <>
                  <Button
                    variant="primary"
                    className="w-full sm:w-auto"
                    leftIcon={<ArrowLeftRight className="h-4 w-4" />}
                    onClick={() => setProposeOpen(true)}
                  >
                    Propose Exchange with @{skill.username}
                  </Button>
                  {skill.listingType === 'Offered' && (
                    <Button
                      variant="amber"
                      className="w-full sm:w-auto"
                      leftIcon={<HandCoins className="h-4 w-4" />}
                      onClick={() => setFavourOpen(true)}
                    >
                      Request Favour (Draft)
                    </Button>
                  )}
                </>
              ) : (
                <Button
                  variant="primary"
                  className="w-full sm:w-auto"
                  onClick={() => navigate('/login', { state: { from: location } })}
                >
                  Sign in to Propose Exchange or Request Favour
                </Button>
              )}
            </div>
          )}
        </Card>

        {/* Owner Sidebar Card */}
        <Card padding="md" className="lg:col-span-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Skill Owner
          </p>

          <div className="flex items-center gap-3">
            <Avatar name={skill.username} size="lg" />
            <div className="min-w-0">
              <Link
                to={`/users/${skill.userId}`}
                className="text-base font-bold text-ink hover:text-indigo-600 dark:hover:text-indigo-400 truncate block"
              >
                @{skill.username}
              </Link>
              {owner ? (
                <RatingStars value={owner.rating} size="sm" showValue count={owner.ratingCount} />
              ) : (
                <Skeleton className="h-4 w-24 mt-1" />
              )}
            </div>
          </div>

          {owner?.bio && (
            <p className="text-xs text-ink-secondary leading-relaxed line-clamp-3">{owner.bio}</p>
          )}

          {owner ? (
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-line">
              <div className="rounded-lg bg-subtle/60 border border-line p-2.5">
                <span className="flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Reputation
                </span>
                <p className="mt-1 font-mono text-sm font-bold tabular-nums text-ink">
                  {formatPoints(owner.reputationScore, 'REP')}
                </p>
              </div>
              <div className="rounded-lg bg-subtle/60 border border-line p-2.5">
                <span className="text-[11px] text-ink-muted font-medium">Verified Tasks</span>
                <p className="mt-1 font-mono text-sm font-bold tabular-nums text-ink">
                  {owner.completedExchangesCount + owner.completedFavoursCount}
                </p>
              </div>
            </div>
          ) : ownerQuery.isLoading ? (
            <Skeleton className="h-14 w-full" />
          ) : null}

          <Link to={`/users/${skill.userId}`} className="block">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              leftIcon={<UserCheck className="h-3.5 w-3.5" />}
            >
              View Profile &amp; Verified Portfolio
            </Button>
          </Link>
        </Card>
      </div>

      {/* Edit Modal */}
      <SkillFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingSkill={skill}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        isLoading={deleteMutation.isPending}
        title={`Delete "${skill.name}"?`}
        description="This permanently removes the skill from the Marketplace. Note: deletion is blocked by the server if this skill is referenced by any existing Exchange or Favour."
        confirmLabel="Delete Skill"
        confirmVariant="danger"
        errorMessage={deleteError}
      />

      {isAuthenticated && !isOwner && (
        <>
          <ProposeExchangeModal
            open={proposeOpen}
            onClose={() => setProposeOpen(false)}
            initialPartnerId={skill.userId}
            initialPartnerUsername={skill.username}
            initialSkillId={skill.id}
          />
          <DraftFavourModal
            open={favourOpen}
            onClose={() => setFavourOpen(false)}
            initialProviderId={skill.userId}
            initialProviderUsername={skill.username}
            initialSkillId={skill.id}
          />
        </>
      )}
    </div>
  );
}
