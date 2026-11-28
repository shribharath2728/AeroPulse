'use client';

import React, { useEffect, useRef } from 'react';
import { X, Sliders, Check } from 'lucide-react';
import LifestylePills from './LifestylePills';
import { LifestyleProfile } from '@/lib/advisory';

interface PersonalizeBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  profile: LifestyleProfile;
  onChangeProfile: (updated: LifestyleProfile) => void;
  currentAqi?: number | null;
  currentPm25?: number | null;
  onNavigateToActions?: () => void;
}

export default function PersonalizeBottomSheet({
  isOpen,
  onClose,
  profile,
  onChangeProfile,
  currentAqi = null,
  currentPm25 = null,
  onNavigateToActions,
}: PersonalizeBottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);

  // Close on Escape & trap focus
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      {/* Backdrop click to close */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Sheet Container */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="personalize-title"
        className="relative z-10 w-full max-w-lg bg-slate-950 border-t border-slate-700/80 rounded-t-3xl p-5 shadow-2xl max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom duration-300"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[var(--accent)]" />
            <h2 id="personalize-title" className="font-heading font-bold text-base text-white">
              Personalize Lifestyle Profile
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition min-w-[36px] min-h-[36px] flex items-center justify-center"
            aria-label="Close personalization sheet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Profile Pills with Live Apply */}
        <div className="py-4">
          <LifestylePills
            profile={profile}
            onChangeProfile={onChangeProfile}
            currentAqi={currentAqi}
            currentPm25={currentPm25}
            onNavigateToActions={() => {
              onClose();
              onNavigateToActions?.();
            }}
          />
        </div>

        {/* Bottom Apply Action */}
        <div className="pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-[var(--accent)] text-slate-950 hover:brightness-110 transition shadow-lg flex items-center justify-center gap-2 min-h-[48px]"
          >
            <Check className="w-4 h-4" />
            <span>Apply & Regenerate Advisory</span>
          </button>
        </div>
      </div>
    </div>
  );
}
