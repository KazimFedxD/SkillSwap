import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Coins,
  Compass,
  ExternalLink,
  FolderCheck,
  Mail,
  MessageSquareQuote,
  Pencil,
  Plus,
  Shield,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { SkillFormModal } from '../components/modals/SkillFormModal';
import { PortfolioCard } from '../components/profile/PortfolioCard';
import { ReviewCard } from '../components/profile/ReviewCard';
import { ProficiencyMeter } from '../components/skills/ProficiencyMeter';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  RatingStars,
  Tabs,
  Textarea,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useDeleteSkill } from '../hooks/useSkills';
import { useUpdateMyProfile } from '../hooks/useUsers';
import type { ListingType, SkillResponse } from '../types/api';
import { extractErrorMessage } from '../utils/errors';
import { formatDate, formatPoints } from '../utils/format';

type ProfileTab = 'offered' | 'wanted' | 'portfolio' | 'reviews';

export function ProfilePage() {
  const { user, isAdmin } = useAuth();
  const updateProfileMutation = useUpdateMyProfile();
  const deleteSkillMutation = useDeleteSkill();

  const [activeTab, setActiveTab] = useState<ProfileTab>('offered');

  // Edit Profile Modal
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);

  // Skill CRUD Modals
  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillResponse | null>(null);
  const [defaultListingType, setDefaultListingType] = useState<ListingType>('Offered');
  const [deletingSkill, setDeletingSkill] = useState<SkillResponse | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (editProfileOpen && user) {
      setEditUsername(user.username);
      setEditBio(user.bio || '');
      setProfileError(null);
    }
  }, [editProfileOpen, user]);

  if (!user) return null;

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    const trimmedName = editUsername.trim();
    if (!trimmedName) {
      setProfileError('Username cannot be empty.');
      return;
    }
    if (trimmedName.length > 50) {
      setProfileError('Username must be 50 characters or fewer.');
      return;
    }
    if (editBio.length > 500) {
      setProfileError('Bio must be 500 characters or fewer.');
      return;
    }

    try {
      await updateProfileMutation.mutateAsync({
        username: trimmedName,
        bio: editBio.trim(),
      });
      toast.success('Profile updated!');
      setEditProfileOpen(false);
    } catch (err) {
      setProfileError(extractErrorMessage(err));
    }
  };

  const handleConfirmDeleteSkill = async () => {
    if (!deletingSkill) return;
    setDeleteError(null);
    try {
      await deleteSkillMutation.mutateAsync(deletingSkill.id);
      toast.success(`Deleted "${deletingSkill.name}"`);
      setDeletingSkill(null);
    } catch (err) {
      setDeleteError(extractErrorMessage(err));
    }
  };

  const openAddSkill = (type: ListingType) => {
    setEditingSkill(null);
    setDefaultListingType(type);
    setSkillModalOpen(true);
  };

  const renderSkillList = (skills: SkillResponse[], type: ListingType) => {
    if (skills.length === 0) {
      return (
        <EmptyState
          icon={<Tag className="h-5 w-5" />}
          title={`No ${type.toLowerCase()} skills listed yet`}
          description={
            type === 'Offered'
              ? 'List skills you can deliver so community members can propose Exchanges or request Favours.'
              : 'Add skills you want to learn so partners know what you are seeking.'
          }
          action={
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => openAddSkill(type)}
            >
              Add {type} Skill
            </Button>
          }
        />
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => openAddSkill(type)}
          >
            Add {type} Skill
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {skills.map((skill) => (
            <Card key={skill.id} hoverable className="flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="slate" icon={<Tag className="h-3 w-3" />}>
                    {skill.category}
                  </Badge>
                  <Badge variant={skill.listingType === 'Offered' ? 'emerald' : 'blue'}>
                    {skill.listingType}
                  </Badge>
                </div>
                <Link
                  to={`/skills/${skill.id}`}
                  className="text-base font-bold text-ink hover:text-indigo-600 dark:hover:text-indigo-400 block"
                >
                  {skill.name}
                </Link>
                <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed min-h-[2rem]">
                  {skill.description || 'No description provided.'}
                </p>
                <ProficiencyMeter level={skill.proficiencyLevel} showLabel />
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
                <span className="text-[11px] text-ink-muted">{formatDate(skill.createdAt)}</span>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="outline"
                    leftIcon={<Pencil className="h-3 w-3" />}
                    onClick={() => {
                      setEditingSkill(skill);
                      setSkillModalOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    leftIcon={<Trash2 className="h-3 w-3" />}
                    onClick={() => {
                      setDeleteError(null);
                      setDeletingSkill(skill);
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Freelance-Grade Profile Header */}
      <Card padding="lg" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
            <Avatar name={user.username} size="xl" />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-ink">@{user.username}</h1>
                {isAdmin && (
                  <Badge variant="indigo" icon={<Shield className="h-3 w-3" />}>
                    Admin
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1 break-all">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  {user.email}
                </span>
                <span className="inline-flex items-center gap-1 shrink-0">
                  <Calendar className="h-3.5 w-3.5" />
                  Joined {formatDate(user.createdAt)}
                </span>
              </div>
              <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed pt-1">
                {user.bio || 'Add a short bio to tell the SkillSwap community about your craft.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => setEditProfileOpen(true)}
            >
              Edit Profile
            </Button>
            <Link to={`/users/${user.id}`}>
              <Button size="sm" variant="secondary" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                Public View
              </Button>
            </Link>
          </div>
        </div>

        {/* Dual-Balance Wallet & Credibility Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5 pt-5 border-t border-line">
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 dark:border-amber-500/25 dark:bg-amber-500/10 p-3.5 sm:p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-amber-800 dark:text-amber-300">
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide">
                FavourPoints
              </span>
              <Coins className="h-4 w-4 shrink-0" />
            </div>
            <p className="font-mono text-lg sm:text-2xl font-bold tabular-nums text-ink">
              {formatPoints(user.favourPoints, 'FP')}
            </p>
            <Link
              to="/favours"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:underline"
            >
              Spend <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/25 dark:bg-emerald-500/10 p-3.5 sm:p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300">
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide">
                Reputation
              </span>
              <ShieldCheck className="h-4 w-4 shrink-0" />
            </div>
            <p className="font-mono text-lg sm:text-2xl font-bold tabular-nums text-ink">
              {formatPoints(user.reputationScore, 'REP')}
            </p>
            <Link
              to="/leaderboard"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 hover:underline"
            >
              Leaderboard <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="rounded-xl border border-line bg-subtle/50 p-3.5 sm:p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide">
                Peer Rating
              </span>
              <Star className="h-4 w-4 text-amber-400 shrink-0" />
            </div>
            <div className="py-0.5">
              <RatingStars value={user.rating} size="sm" showValue count={user.ratingCount} />
            </div>
            <span className="text-[11px] text-ink-muted">
              {user.ratingCount} verified {user.ratingCount === 1 ? 'review' : 'reviews'}
            </span>
          </div>

          <div className="rounded-xl border border-line bg-subtle/50 p-3.5 sm:p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide">
                Completed Work
              </span>
              <FolderCheck className="h-4 w-4 text-indigo-500 shrink-0" />
            </div>
            <p className="font-mono text-lg sm:text-2xl font-bold tabular-nums text-ink">
              {user.completedExchangesCount + user.completedFavoursCount}
            </p>
            <span className="text-[11px] text-ink-muted font-mono tabular-nums">
              {user.completedExchangesCount} exch &middot; {user.completedFavoursCount} fav
            </span>
          </div>
        </div>
      </Card>

      {/* Profile Tabs */}
      <Tabs<ProfileTab>
        activeId={activeTab}
        onChange={setActiveTab}
        items={[
          { id: 'offered', label: 'Offered Skills', count: user.offeredSkills.length },
          { id: 'wanted', label: 'Wanted Skills', count: user.wantedSkills.length },
          {
            id: 'portfolio',
            label: 'Verified Portfolio',
            count: user.portfolio.length,
            icon: <FolderCheck className="h-3.5 w-3.5" />,
          },
          {
            id: 'reviews',
            label: 'Reviews Received',
            count: user.reviews.length,
            icon: <MessageSquareQuote className="h-3.5 w-3.5" />,
          },
        ]}
      />

      {activeTab === 'offered' && renderSkillList(user.offeredSkills, 'Offered')}
      {activeTab === 'wanted' && renderSkillList(user.wantedSkills, 'Wanted')}

      {activeTab === 'portfolio' &&
        (user.portfolio.length === 0 ? (
          <EmptyState
            icon={<FolderCheck className="h-5 w-5" />}
            title="Your Verified Portfolio is empty"
            description="Every completed Exchange and every Favour you deliver as Provider automatically publishes here with AI scores, summaries, and proof links."
            action={
              <Link to="/marketplace">
                <Button size="sm" variant="primary" leftIcon={<Compass className="h-3.5 w-3.5" />}>
                  Find Your First Trade
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {user.portfolio.map((item) => (
              <PortfolioCard key={`${item.sourceType}-${item.sourceId}`} item={item} />
            ))}
          </div>
        ))}

      {activeTab === 'reviews' &&
        (user.reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquareQuote className="h-5 w-5" />}
            title="No reviews received yet"
            description="Reviews from partners appear here after completed Exchanges and Favours."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {user.reviews.map((rev) => (
              <ReviewCard key={rev.id} review={rev} />
            ))}
          </div>
        ))}

      {/* Edit Profile Modal */}
      <Modal
        open={editProfileOpen}
        onClose={updateProfileMutation.isPending ? () => undefined : () => setEditProfileOpen(false)}
        title="Edit Profile"
        description="Update your public display username and bio."
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditProfileOpen(false)}
              disabled={updateProfileMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-profile-form"
              variant="primary"
              size="sm"
              isLoading={updateProfileMutation.isPending}
            >
              Save Profile
            </Button>
          </>
        }
      >
        <form id="edit-profile-form" onSubmit={handleSaveProfile} className="space-y-4">
          {profileError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{profileError}</span>
            </div>
          )}

          <Input
            label="Username"
            maxLength={50}
            value={editUsername}
            onChange={(e) => setEditUsername(e.target.value)}
            hint={`${editUsername.trim().length} / 50 characters`}
            required
          />

          <Textarea
            label="Bio"
            rows={4}
            maxLength={500}
            showCount
            placeholder="Share your craft, experience, availability, and what you love building..."
            value={editBio}
            onChange={(e) => setEditBio(e.target.value)}
          />
        </form>
      </Modal>

      {/* Skill Create/Edit Modal */}
      <SkillFormModal
        open={skillModalOpen}
        onClose={() => {
          setSkillModalOpen(false);
          setEditingSkill(null);
        }}
        editingSkill={editingSkill}
        defaultListingType={defaultListingType}
      />

      {/* Delete Skill Confirm Dialog */}
      <ConfirmDialog
        open={deletingSkill !== null}
        onClose={() => setDeletingSkill(null)}
        onConfirm={handleConfirmDeleteSkill}
        isLoading={deleteSkillMutation.isPending}
        title={deletingSkill ? `Delete "${deletingSkill.name}"?` : 'Delete Skill'}
        description="This removes the skill from your profile and Marketplace. Deletion will be blocked if the skill is referenced by any existing Exchange or Favour."
        confirmLabel="Delete Skill"
        confirmVariant="danger"
        errorMessage={deleteError}
      />
    </div>
  );
}
