import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { SkillSwapNexus3D, type SkillNodeData } from '../3d/SkillSwapNexus3D';
import { Button } from '../ui';

interface Universe3DModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Universe3DModal({ isOpen, onClose }: Universe3DModalProps) {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleGoToMarketplace = () => {
    onClose();
    navigate('/marketplace');
  };

  const handleOpenSkillPage = (skill: SkillNodeData) => {
    onClose();
    if (skill.skillId) {
      navigate(`/skills/${skill.skillId}`);
    } else {
      navigate(`/marketplace?category=${encodeURIComponent(skill.category)}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-[#02040a]/90 backdrop-blur-xl animate-fade-in">
      <div className="relative flex flex-col w-full max-w-6xl h-[100dvh] sm:h-[88vh] rounded-none sm:rounded-3xl border-0 sm:border border-cyan-500/35 bg-[#040712] shadow-[0_0_60px_-10px_rgba(56,189,248,0.3)] overflow-hidden text-white">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between gap-2 px-3.5 sm:px-6 py-3 sm:py-4 border-b border-cyan-500/20 bg-[#070b18]/90 z-10">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-pink-500 text-white shadow-lg shadow-cyan-500/25 shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-cyan-300 via-white to-indigo-300 truncate">
                SkillSwap 3D Universe
              </h2>
              <p className="hidden sm:block text-xs text-slate-400">
                Auto-synced with live C# backend skills &middot; Drag to orbit, click any node to inspect
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={handleGoToMarketplace}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              className="text-xs border-cyan-500/35 text-cyan-300 hover:text-white hover:bg-cyan-500/20"
            >
              <span className="sm:hidden">Market</span>
              <span className="hidden sm:inline">Open Marketplace</span>
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close 3D explorer"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 3D Canvas Viewport */}
        <div className="flex-1 relative w-full h-full min-h-0">
          <SkillSwapNexus3D
            height="100%"
            onOpenSkillPage={handleOpenSkillPage}
          />
        </div>
      </div>
    </div>
  );
}
