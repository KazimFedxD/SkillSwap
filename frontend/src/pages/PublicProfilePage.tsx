import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Calendar,
  FolderCheck,
  HandCoins,
  MessageSquareQuote,
  Settings,
  ShieldCheck,
  Tag,
  UserX,
} from 'lucide-react';
import { DraftFavourModal } from '../components/modals/DraftFavourModal';
import { ProposeExchangeModal } from '../components/modals/ProposeExchangeModal';
import { PortfolioCard } from '../components/profile/PortfolioCard';
import { ReviewCard } from '../components/profile/ReviewCard';
import { ProficiencyMeter } from '../components/skills/ProficiencyMeter';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  RatingStars,
  Skeleton,
  Tabs,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { usePublicProfile } from '../hooks/useUsers';
import type { SkillResponse } from '../types/api';
import { extractErrorMessage } from '../utils/errors';
import { formatDate, formatPoints } from '../utils/format';

type PublicProfileTab = 'offered' | 'wanted' | 'portfolio' | 'reviews';

export function PublicProfilePage() {
  const { userId } = useParams();
  const numericUserId = Number(userId);
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const profileQuery = usePublicProfile(numericUserId, Number.isInteger(numericUserId) && numericUserId > 0);
  const profile = profileQuery.data;

  const [activeTab, setActiveTab] = useState<PublicProfileTab>('offered');
  const [proposeOpen, setProposeOpen] = useState(false);
  const [favourOpen, setFavourOpen] = useState(false);
  const [selectedSkillId, setSelectedSkillId] = useState<number | undefined>(undefined);

  if (profileQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-10 w-80" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (profileQuery.isError || !profile) {
    return (
      <EmptyState
        icon={<UserX className="h-5 w-5" />}
        title="Member profile not found"
        description={extractErrorMessage(
          profileQuery.error,
          'This user ID does not exist or could not be loaded.'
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

  const isMe = Boolean(user && user.id === profile.id);

  const openExchange = (skillId?: number) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setSelectedSkillId(skillId);
    setProposeOpen(true);
  };

  const openFavour = (skillId?: number) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setSelectedSkillId(skillId);
    setFavourOpen(true);
  };

  const renderSkillsGrid = (skills: SkillResponse[], isOffered: boolean) => {
    if (skills.length === 0) {
      return (
        <EmptyState
          icon={<Tag className="h-5 w-5" />}
          title={`No ${isOffered ? 'offered' : 'wanted'} skills`}
          description={`@${profile.username} has not listed any ${isOffered ? 'offered' : 'wanted'} skills yet.`}
        />
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {skills.map((skill) => (
          <Card key={skill.id} hoverable className="flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="slate" icon={<Tag className="h-3 w-3" />}>
                  {skill.category}
                </Badge>
                <Badge variant={isOffered ? 'emerald' : 'blue'}>{skill.listingType}</Badge>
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

            {!isMe && (
              <div className="pt-3 border-t border-line flex items-center gap-2">
                <Button
                  size="xs"
                  variant="primary"
                  className="flex-1"
                  leftIcon={<ArrowLeftRight className="h-3 w-3" />}
                  onClick={() => openExchange(skill.id)}
                >
                  Swap
                </Button>
                {isOffered && (
                  <Button
                    size="xs"
                    variant="amber"
                    className="flex-1"
                    leftIcon={<HandCoins className="h-3 w-3" />}
                    onClick={() => openFavour(skill.id)}
                  >
                    Favour
                  </Button>
                )}
              </div>
            )}
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Member Header */}
      <Card padding="lg" className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
            <Avatar name={profile.username} size="xl" />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-ink">@{profile.username}</h1>
                {isMe && <Badge variant="indigo">You</Badge>}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <RatingStars value={profile.rating} size="sm" showValue count={profile.ratingCount} />
                <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                  <Calendar className="h-3.5 w-3.5" />
                  Member since {formatDate(profile.createdAt)}
                </span>
              </div>
              <p className="text-sm text-ink-secondary max-w-2xl leading-relaxed pt-1">
                {profile.bio || 'This member has not added a bio yet.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 shrink-0">
            {isMe ? (
              <Link to="/profile" className="w-full sm:w-auto">
                <Button size="sm" variant="primary" className="w-full sm:w-auto" leftIcon={<Settings className="h-3.5 w-3.5" />}>
                  Manage My Profile
                </Button>
              </Link>
            ) : isAuthenticated ? (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  className="w-full sm:w-auto"
                  leftIcon={<ArrowLeftRight className="h-4 w-4" />}
                  onClick={() => openExchange(profile.offeredSkills[0]?.id)}
                >
                  Propose Exchange
                </Button>
                <Button
                  size="sm"
                  variant="amber"
                  className="w-full sm:w-auto"
                  leftIcon={<HandCoins className="h-4 w-4" />}
                  onClick={() => openFavour(profile.offeredSkills[0]?.id)}
                >
                  Request Favour
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="primary"
                className="w-full sm:w-auto"
                onClick={() => navigate('/login', { state: { from: location } })}
              >
                Sign in to Collaborate
              </Button>
            )}
          </div>
        </div>

        {/* Public Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-line">
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-500/25 dark:bg-emerald-500/10 p-3.5">
            <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Reputation
            </span>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-ink">
              {formatPoints(profile.reputationScore, 'REP')}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-subtle/50 p-3.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Completed Exchanges
            </span>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-ink">
              {profile.completedExchangesCount}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-subtle/50 p-3.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Favours Provided
            </span>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-ink">
              {profile.completedFavoursCount}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-subtle/50 p-3.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Portfolio Projects
            </span>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-ink">
              {profile.portfolio.length}
            </p>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs<PublicProfileTab>
        activeId={activeTab}
        onChange={setActiveTab}
        items={[
          { id: 'offered', label: 'Offered Skills', count: profile.offeredSkills.length },
          { id: 'wanted', label: 'Wanted Skills', count: profile.wantedSkills.length },
          {
            id: 'portfolio',
            label: 'Verified Portfolio',
            count: profile.portfolio.length,
            icon: <FolderCheck className="h-3.5 w-3.5" />,
          },
          {
            id: 'reviews',
            label: 'Reviews',
            count: profile.reviews.length,
            icon: <MessageSquareQuote className="h-3.5 w-3.5" />,
          },
        ]}
      />

      {activeTab === 'offered' && renderSkillsGrid(profile.offeredSkills, true)}
      {activeTab === 'wanted' && renderSkillsGrid(profile.wantedSkills, false)}

      {activeTab === 'portfolio' &&
        (profile.portfolio.length === 0 ? (
          <EmptyState
            icon={<FolderCheck className="h-5 w-5" />}
            title="No verified portfolio entries yet"
            description={`Completed exchanges and favours delivered by @${profile.username} will be showcased here.`}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {profile.portfolio.map((item) => (
              <PortfolioCard
                key={`${item.sourceType}-${item.sourceId}`}
                item={item}
                canLinkToSource={isAuthenticated}
              />
            ))}
          </div>
        ))}

      {activeTab === 'reviews' &&
        (profile.reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquareQuote className="h-5 w-5" />}
            title="No reviews yet"
            description={`@${profile.username} has not received any peer reviews yet.`}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profile.reviews.map((rev) => (
              <ReviewCard key={rev.id} review={rev} />
            ))}
          </div>
        ))}

      {/* Collaboration Modals */}
      {isAuthenticated && !isMe && (
        <>
          <ProposeExchangeModal
            open={proposeOpen}
            onClose={() => setProposeOpen(false)}
            initialPartnerId={profile.id}
            initialPartnerUsername={profile.username}
            initialSkillId={selectedSkillId}
          />
          <DraftFavourModal
            open={favourOpen}
            onClose={() => setFavourOpen(false)}
            initialProviderId={profile.id}
            initialProviderUsername={profile.username}
            initialSkillId={selectedSkillId}
          />
        </>
      )}
    </div>
  );
}
