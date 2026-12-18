import { SocialLinks } from '../shared/SocialLinks';
import {playStore} from '../../lib/playProgress';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Menu, Settings, User, X } from 'lucide-react';
import { AVATAR_WARDROBE, computeRewardCounts, isWardrobeItemAvailable } from '../../data/motionplayData';
import { useMotionPlay } from '../../context/MotionPlayContext';
import { STORAGE_KEYS } from '../../lib/storage';
import { studioAudio } from '../../lib/audioCues';
import type { AcademyPageId } from '../../types/motionplay';
import { BrandLogo, SoundToggleButton, ThemeCycleButton } from '../shared/BrandControls';
import { PWAInstallButton } from '../shared/PwaControls';
import { AcademyDiscoverPage } from './AcademyDiscoverPage';
import { AcademyLabPage } from './AcademyLabPage';
import { AcademyLibraryPage } from './AcademyLibraryPage';
import { AcademyPathwaysPage } from './AcademyPathwaysPage';
import { AcademyProfilePage } from './AcademyProfilePage';
import { AcademyProgressPage } from './AcademyProgressPage';
import { AcademySettingsPage } from './AcademySettingsPage';
import { AcademyWelcomeModal } from './AcademyWelcomeModal';
import { MotionStudioView } from './MotionStudioView';

const JOURNEY_STEPS: Record<AcademyPageId, [string, string]> = {
  discover: ['01 / Home', 'See today’s plan, continue your pathway, or explore new movements.'],
  library: ['02 / Explore', 'Preview instructions and pick a movement tailored to your level.'],
  programmes: ['03 / Learn', 'Follow a structured pathway in sequence at your own pace.'],
  lab: ['04 / Understand', 'Learn movement principles and unlock Avatar Lab trainers & gear.'],
  studio: ['05 / Practise', 'Prepare your space, follow timed cues, and record how it felt.'],
  progress: ['06 / Reflect', 'Review your timeline, feelings, and weekly routine consistency.'],
  profile: ['Profile', 'Personalise your goals, experience level, and time budget.'],
  settings: ['Settings', 'Appearance, audio guidance, privacy, and local data controls.'],
};

const JOURNEY_NAV_ITEMS: { id: AcademyPageId; label: string }[] = [
  { id: 'discover', label: 'Home' },
  { id: 'library', label: 'Training library' },
  { id: 'programmes', label: 'Academies' },
  { id: 'lab', label: 'Movement Lab' },
  { id: 'studio', label: 'Motion Studio' },
  { id: 'progress', label: 'My progress' },
];

export const AcademyShell: React.FC = () => {
  const {
    academyPage,
    setAcademyPage,
    setSection,
    settings,
    history,
    learned,
    setShowAcademyWelcome,
  } = useMotionPlay();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const rewardStats = useMemo(() => {
    const counts = computeRewardCounts(history, learned);
    const unlocked = AVATAR_WARDROBE.filter(
      (item) => item.id !== 'none' && isWardrobeItemAvailable(item, counts),
    ).length;
    const total = AVATAR_WARDROBE.filter((item) => item.id !== 'none').length;
    return { unlocked, total };
  }, [history, learned]);

  useEffect(() => {
    try {
      const seen = localStorage.getItem(STORAGE_KEYS.welcomeSeen);
      if (!seen && !window.location.search) {
        setShowAcademyWelcome(true);
      }
    } catch {
      // Ignore
    }
  }, [setShowAcademyWelcome]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const [journeyLabel, journeyHint] = JOURNEY_STEPS[academyPage];

  const handleSelectPage = (page: AcademyPageId) => {
    studioAudio.play('pop');
    setAcademyPage(page);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[var(--mp-bg)] text-[var(--mp-ink)]">
      <a
        href="#academyMain"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#8ef012] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#141914]"
      >
        Skip to content
      </a>

      {/* Fixed Studio Sidebar on Desktop, Clean Header on Mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 py-3 md:fixed md:inset-y-0 md:left-0 md:w-64 md:flex-col md:items-stretch md:justify-start md:border-b-0 md:border-r md:px-5 md:py-6 md:overflow-y-auto">
        <div className="flex items-center gap-2.5 md:pb-6">
          <BrandLogo compact />
          <div className="leading-tight">
            <strong className="block text-sm font-bold tracking-tight">MotionPlay</strong>
            <span className="text-[11px] font-medium text-[var(--mp-muted)]">Academy</span>
          </div>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <SoundToggleButton compact />
          <ThemeCycleButton />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle Academy menu"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--mp-line)] bg-[var(--mp-bg)]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <nav
          aria-label="Academy navigation"
          className={`${
            mobileMenuOpen ? 'flex' : 'hidden'
          } absolute inset-x-0 top-full z-30 flex-col gap-1 border-b border-[var(--mp-line)] bg-[var(--mp-surface)] p-4 shadow-xl md:static md:flex md:border-b-0 md:p-0 md:shadow-none`}
        >
          <button
            type="button"
            onClick={() => setSection('play')}
            className="mb-3 inline-flex min-h-[44px] whitespace-nowrap items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--mp-muted)] transition-colors hover:bg-[var(--mp-sage)] hover:text-[var(--mp-ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Explore MotionPlay</span>
          </button>

          <div className="space-y-1">
            {JOURNEY_NAV_ITEMS.map((item, idx) => {
              const active = academyPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSelectPage(item.id)}
                  className={`mp-tactile flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-semibold ${
                    active
                      ? 'bg-[var(--mp-sage)] text-[var(--mp-ink)]'
                      : 'text-[var(--mp-muted)] hover:bg-[var(--mp-sage)]/50 hover:text-[var(--mp-ink)]'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold tracking-wider tabular-nums ${
                      active ? 'text-[#4d8f08] dark:text-[#8ef012]' : 'opacity-65'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 space-y-1 border-t border-[var(--mp-line)] pt-4">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSection('avatar');
              }}
              className="mb-2 flex min-h-[44px] w-full whitespace-nowrap items-center justify-between rounded-xl bg-[#111511] px-3.5 py-2.5 text-left text-xs font-semibold text-white transition-colors hover:bg-[#8ef012] hover:text-[#141914] dark:bg-[var(--mp-sage)] dark:text-[var(--mp-ink)] dark:hover:bg-[#8ef012] dark:hover:text-[#141914]"
            >
              <span className="flex items-center gap-2">
                <span>3D Avatar Lab</span>
                <span className="text-[10px] font-bold opacity-75 tabular-nums">
                  {rewardStats.unlocked}/{rewardStats.total}
                </span>
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-current={academyPage === 'profile' ? 'page' : undefined}
              onClick={() => handleSelectPage('profile')}
              className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                academyPage === 'profile'
                  ? 'bg-[var(--mp-sage)] text-[var(--mp-ink)]'
                  : 'text-[var(--mp-muted)] hover:bg-[var(--mp-sage)]/50 hover:text-[var(--mp-ink)]'
              }`}
            >
              <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {settings.name ? `Profile · ${settings.name}` : 'My profile'}
              </span>
            </button>

            <button
              type="button"
              aria-current={academyPage === 'settings' ? 'page' : undefined}
              onClick={() => handleSelectPage('settings')}
              className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                academyPage === 'settings'
                  ? 'bg-[var(--mp-sage)] text-[var(--mp-ink)]'
                  : 'text-[var(--mp-muted)] hover:bg-[var(--mp-sage)]/50 hover:text-[var(--mp-ink)]'
              }`}
            >
              <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Settings</span>
            </button>

            <div className="pt-2 hidden md:block">
              <PWAInstallButton label="Install app" />
            </div>
          </div>
        </nav>

        <div className="mt-auto hidden pt-5 border-t border-[var(--mp-line)] text-[10px] uppercase tracking-widest text-[var(--mp-muted)] md:block">
          <strong className="block text-[var(--mp-ink)] mb-1">Master your movement.</strong>
          MotionPlay / Academy
        </div>
      </header>

      {/* Main Content */}
      <div className="md:pl-64 flex min-h-screen flex-col">
        <main id="academyMain" tabIndex={-1} className="flex-1 px-5 sm:px-8 lg:px-12 py-6 max-w-[1320px] w-full mx-auto">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>Academy · Membership preview</span>
            <button className="min-h-[44px] rounded-full border border-[var(--mp-line)] px-4" onClick={()=>{
              playStore.setPreview(false);
              setSection('play');
            }}>End preview</button>
          </div>
          {/* Unified Editorial Top Journey Bar */}
          <div className="mb-8 flex flex-wrap items-center gap-3 border-b border-[var(--mp-line)] pb-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <strong className="text-xs font-bold uppercase tracking-[0.14em] text-[#4d8f08] dark:text-[#8ef012]">
                {journeyLabel}
              </strong>
              <span className="text-xs text-[var(--mp-muted)]">{journeyHint}</span>
            </div>
            <div className="ml-auto flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowAcademyWelcome(true)}
                className="min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 py-2 text-xs font-semibold transition-colors hover:bg-[var(--mp-sage)]"
              >
                Find my path ↗
              </button>
              <div className="hidden md:flex md:items-center md:gap-2">
                <SoundToggleButton />
                <ThemeCycleButton />
              </div>
            </div>
          </div>

          {academyPage === 'discover' && <AcademyDiscoverPage />}
          {academyPage === 'library' && <AcademyLibraryPage />}
          {academyPage === 'programmes' && <AcademyPathwaysPage />}
          {academyPage === 'lab' && <AcademyLabPage />}
          {academyPage === 'studio' && <MotionStudioView />}
          {academyPage === 'progress' && <AcademyProgressPage />}
          {academyPage === 'profile' && <AcademyProfilePage />}
          {academyPage === 'settings' && <AcademySettingsPage />}
        </main>

        <footer className="border-t border-[var(--mp-line)] px-5 sm:px-8 lg:px-12 py-6 text-xs text-[var(--mp-muted)] max-w-[1320px] w-full mx-auto">
          <button
            type="button"
            onClick={() => setSection('play')}
            className="font-semibold text-[var(--mp-ink)] hover:underline"
          >
            Back to MotionPlay homepage
          </button>{' '}
          · MotionPlay Studio · Educational movement guidance, not medical advice. Train within your comfortable range.
          <div className="mt-4"><SocialLinks /></div>
        </footer>
      </div>

      <AcademyWelcomeModal />
    </div>
  );
};
