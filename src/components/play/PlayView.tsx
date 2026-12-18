import { Waitlist } from '../shared/Waitlist';
import { SocialLinks } from '../shared/SocialLinks';
import { PWAInstallButton } from '../shared/PwaControls';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Menu, X } from 'lucide-react';
import { COMING_SOON_GAMES } from '../../data/motionplayData';
import { useMotionPlay } from '../../context/MotionPlayContext';
import { STORAGE_KEYS } from '../../lib/storage';
import { studioAudio } from '../../lib/audioCues';
import type { GameMode } from '../../types/motionplay';
import { BrandLogo, SoundToggleButton, ThemeCycleButton } from '../shared/BrandControls';
import { ChallengeStrip } from '../shared/ChallengeStrip';
import { ComingSoonPosterArt } from './ComingSoonPosterArt';
import { PlayHeroCanvas } from './PlayHeroCanvas';

const BELIEF_TEXT =
  'At MotionPlay, we believe gaming should get you moving. No controllers. No complicated equipment. Just you, your movement and the game.';

const CHAPTERS = [
  {
    num: '01',
    title: 'Move',
    copy: 'Powered by real-time motion tracking, MotionPlay transforms your everyday movements into game controls. All you need is a webcam and a little room to move.',
    points: ['Webcam only', 'Real-time tracking', 'No controllers', 'A little room'],
  },
  {
    num: '02',
    title: 'Play',
    copy: 'Dodge obstacles, catch objects or challenge yourself with fitness-inspired games. A fun and accessible way to get active, however you like to play.',
    points: ['Dodge obstacles', 'Catch objects', 'Fitness-inspired games', 'Play your way'],
  },
  {
    num: '03',
    title: 'Challenge',
    copy: 'Challenge yourself, then challenge everyone else. Gaming gets more active, more accessible and a chance to improve at your own pace.',
    points: ['Challenge yourself', 'Challenge your personal best', 'Move beyond the screen'],
  },
] as const;

const FAQ_ITEMS = [
  {
    q: 'What is MotionPlay?',
    a: 'An interactive gaming platform that turns your body movements into gameplay using real-time motion tracking.',
  },
  {
    q: 'What do I need to play?',
    a: 'A webcam and a little room to move. No controllers, no complicated equipment.',
  },
  {
    q: 'What can I play?',
    a: 'Games where you dodge obstacles, catch objects or take on fitness-inspired challenges, on your own or against others.',
  },
] as const;

export const PlayView: React.FC = () => {
  const { setSection, settings, resolvedTheme, updateSettings } = useMotionPlay();

  const [menuOpen, setMenuOpen] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [openChapter, setOpenChapter] = useState<number>(0);
  const [litWords, setLitWords] = useState<number>(0);

  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      const seen = sessionStorage.getItem(STORAGE_KEYS.introSession);
      const sysReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      return !seen && !sysReduce;
    } catch {
      return false;
    }
  });
  const [wiping, setWiping] = useState(false);
  const [readyPromptMode, setReadyPromptMode] = useState<GameMode | null>(null);
  const [countdownValue, setCountdownValue] = useState<string | null>(null);

  const sayRef = useRef<HTMLParagraphElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const introTimersRef = useRef<number[]>([]);

  const clearIntroTimers = useCallback(() => {
    introTimersRef.current.forEach((id) => window.clearTimeout(id));
    introTimersRef.current = [];
  }, []);

  const beliefWords = BELIEF_TEXT.split(' ');

  useEffect(() => {
    return () => clearIntroTimers();
  }, [clearIntroTimers]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setNavScrolled(y > 40);
      const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.max(0, Math.min(1, y / docHeight)));

      if (sayRef.current) {
        const rect = sayRef.current.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = Math.max(0, Math.min(1, (vh * 0.85 - rect.top) / (rect.height + vh * 0.2)));
        setLitWords(Math.round(p * beliefWords.length));
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [beliefWords.length]);

  const dismissIntro = (withCountdown: boolean) => {
    clearIntroTimers();
    try {
      sessionStorage.setItem(STORAGE_KEYS.introSession, '1');
    } catch {
      // Ignore
    }
    if (!withCountdown || settings.reduce) {
      setShowWelcome(false);
      setWiping(false);
      setReadyPromptMode(null);
      setCountdownValue(null);
      return;
    }
    setWiping(true);
    const t1 = window.setTimeout(() => {
      setShowWelcome(false);
      setWiping(false);
      setReadyPromptMode('catch');
      const t2 = window.setTimeout(() => {
        setReadyPromptMode(null);
        const steps = ['3', '2', '1', 'Move!'];
        let idx = 0;
        const nextTick = () => {
          setCountdownValue(steps[idx]);
          idx += 1;
          if (idx < steps.length) {
            introTimersRef.current.push(window.setTimeout(nextTick, 650));
          } else {
            introTimersRef.current.push(window.setTimeout(() => setCountdownValue(null), 650));
          }
        };
        nextTick();
      }, 2200);
      introTimersRef.current.push(t2);
    }, 650);
    introTimersRef.current.push(t1);
  };

  const replayIntro = () => {
    clearIntroTimers();
    setWiping(false);
    setReadyPromptMode(null);
    setCountdownValue(null);
    try {
      sessionStorage.removeItem(STORAGE_KEYS.introSession);
    } catch {
      // Ignore
    }
    window.scrollTo({ top: 0, behavior: settings.reduce ? 'auto' : 'smooth' });
    setMenuOpen(false);
    setShowWelcome(true);
  };

  const scrollToId = (id: string) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: settings.reduce ? 'auto' : 'smooth' });
    }
  };

  const scrollCarousel = (dir: number) => {
    studioAudio.play('pop');
    const el = carouselRef.current;
    if (!el || !el.firstElementChild) return;
    const cardWidth = (el.firstElementChild as HTMLElement).offsetWidth + 20;
    el.scrollBy({ left: dir * cardWidth, behavior: settings.reduce ? 'auto' : 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[var(--mp-bg)] text-[var(--mp-ink)]">
      {/* Scroll progress indicator */}
      <div
        aria-hidden="true"
        className="fixed left-0 top-0 z-50 h-[3px] w-full origin-left bg-[#8ef012]"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />

      {/* Welcome Overlay */}
      {showWelcome && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to MotionPlay"
          className={`mp-hero-gradient fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center ${
            wiping ? 'mp-welcome-wipe pointer-events-none' : ''
          }`}
        >
          <div className="flex max-w-2xl flex-col items-center gap-5">
            <img
              src={
                resolvedTheme === 'dark'
                  ? '/assets/aistudio/logo-dark_922be5ac.png'
                  : '/assets/aistudio/logo-light-2_9adca3d2.png'
              }
              alt="MotionPlay mark"
              className="h-14 w-auto object-contain"
            />
            <h2 className="font-display text-5xl sm:text-7xl md:text-8xl font-normal leading-[1.08] tracking-[0.015em]">
              <span className="block text-[0.58em] text-[var(--mp-muted)] mb-1">Welcome to</span>
              <span className="text-[#4d8f08] dark:text-[#8ef012]">MotionPlay</span>
            </h2>
            <p className="max-w-md text-sm sm:text-base leading-relaxed text-[var(--mp-muted)]">
              Your body is the controller. Wave, reach and dodge your way through the games.
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => dismissIntro(true)}
                className="min-h-[48px] whitespace-nowrap rounded-full bg-[#8ef012] px-8 py-3 text-sm font-bold text-[#141914] shadow-lg shadow-[#8ef012]/25 transition-transform hover:scale-[1.03] active:scale-[0.98]"
              >
                Let’s play
              </button>
              <button
                type="button"
                onClick={() => dismissIntro(false)}
                className="min-h-[48px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)]/80 px-5 py-3 text-xs font-semibold text-[var(--mp-muted)] transition-colors hover:text-[var(--mp-ink)]"
              >
                Skip intro
              </button>
            </div>
            <p className="text-xs font-medium tracking-wide text-[var(--mp-muted)]">
              Real-time motion tracking · No controllers
            </p>
          </div>
        </div>
      )}

      {/* Clean 3-Zone Top Navigation */}
      <nav
        aria-label="Main navigation"
        className={`fixed inset-x-0 top-0 z-40 border-b transition-colors ${
          navScrolled
            ? 'border-[var(--mp-line)] bg-[var(--mp-bg)]/90 backdrop-blur-xl'
            : 'border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8 py-3">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToId('top');
            }}
            aria-label="MotionPlay home"
            className="shrink-0"
          >
            <BrandLogo />
          </a>

          <ul className="hidden lg:flex items-center gap-7 text-xs font-semibold text-[var(--mp-muted)]">
            <li>
              <button
                type="button"
                onClick={() => scrollToId('story')}
                className="whitespace-nowrap transition-colors hover:text-[var(--mp-ink)]"
              >
                Why
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => scrollToId('chapters')}
                className="whitespace-nowrap transition-colors hover:text-[var(--mp-ink)]"
              >
                How it plays
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => scrollToId('faq')}
                className="whitespace-nowrap transition-colors hover:text-[var(--mp-ink)]"
              >
                Questions
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => scrollToId('next')}
                className="whitespace-nowrap transition-colors hover:text-[var(--mp-ink)]"
              >
                Coming soon
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setSection('academy')}
                className="whitespace-nowrap text-[var(--mp-ink)] transition-colors hover:text-[#4d8f08] dark:hover:text-[#8ef012]"
              >
                Academy
              </button>
            </li>
          </ul>

          <div className="flex items-center gap-2">
            <button className="hidden lg:block min-h-[44px] text-xs font-semibold" onClick={()=>updateSettings({experience:'lite'})}>Lite view</button>
            <SoundToggleButton compact />
            <ThemeCycleButton />
            <button
              type="button"
              onClick={() => scrollToId('join')}
              className="hidden sm:inline-flex min-h-[44px] whitespace-nowrap items-center rounded-full bg-[#8ef012] px-5 py-2 text-xs font-bold text-[#141914] transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              Get early access
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="max-h-[75dvh] overflow-auto border-t border-[var(--mp-line)] bg-[var(--mp-surface)] px-5 py-4 lg:hidden">
            <div className="flex flex-wrap gap-3"><button className="min-h-[44px] font-semibold" onClick={()=>updateSettings({experience:'lite'})}>Lite view</button><PWAInstallButton/></div>
            <div className="flex flex-col gap-1 text-sm font-semibold">
              <button type="button" onClick={() => scrollToId('story')} className="min-h-[44px] text-left">
                Why
              </button>
              <button type="button" onClick={() => scrollToId('chapters')} className="min-h-[44px] text-left">
                How it plays
              </button>
              <button type="button" onClick={() => scrollToId('faq')} className="min-h-[44px] text-left">
                Questions
              </button>
              <button type="button" onClick={() => scrollToId('next')} className="min-h-[44px] text-left">
                Coming soon
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setSection('academy');
                }}
                className="min-h-[44px] text-left text-[#4d8f08] dark:text-[#8ef012]"
              >
                Academy
              </button>
              <button type="button" onClick={replayIntro} className="min-h-[44px] text-left text-[var(--mp-muted)]">
                Replay welcome screen
              </button>
              <button
                type="button"
                onClick={() => scrollToId('join')}
                className="mt-2 min-h-[44px] rounded-xl bg-[#8ef012] px-4 py-2 font-bold text-[#141914]"
              >
                Get early access
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* Interactive 2D Play Hero */}
      <PlayHeroCanvas
        holdIntro={showWelcome || Boolean(readyPromptMode) || Boolean(countdownValue)}
        onScrollToStory={() => scrollToId('story')}
        readyPromptMode={readyPromptMode}
        countdownValue={countdownValue}
      />

      {/* Brand Marquee */}
      <div
        aria-hidden="true"
        className="overflow-hidden border-y border-[var(--mp-line)] bg-[var(--mp-sage)] dark:bg-[#0d110d] py-4 select-none"
      >
        <div className="mp-marquee-track font-display text-2xl sm:text-3xl tracking-wide text-[var(--mp-ink)]">
          {[0, 1, 2, 3].map((idx) => (
            <span key={idx} className="mx-6 inline-flex items-center gap-6">
              <span>Move</span>
              <span className="text-[#4d8f08] dark:text-[#8ef012]">///</span>
              <span>Play</span>
              <span className="text-[#1677ff]">///</span>
              <span>Challenge</span>
              <span className="text-[#a855f7]">///</span>
            </span>
          ))}
        </div>
      </div>

      {/* Scroll-Lit Belief Statement */}
      <section id="story" aria-label="Our belief" className="mx-auto max-w-5xl px-5 sm:px-8 py-24 sm:py-32">
        <p
          ref={sayRef}
          className="font-display text-3xl sm:text-5xl md:text-6xl font-normal leading-[1.12] tracking-tight"
        >
          {beliefWords.map((word, idx) => {
            const isLit = idx < litWords;
            const isHighlight = /^(movement|moving\.?|game\.?|Just)$/.test(word);
            return (
              <span
                key={`${word}-${idx}`}
                className={`inline-block mr-[0.28em] transition-colors duration-200 ${
                  isLit
                    ? isHighlight
                      ? 'text-[#4d8f08] dark:text-[#8ef012]'
                      : 'text-[var(--mp-ink)]'
                    : 'text-[var(--mp-muted)]/30'
                }`}
              >
                {word}
              </span>
            );
          })}
        </p>
      </section>

      {/* Chapters Accordion (01 Move / 02 Play / 03 Challenge) */}
      <section id="chapters" className="border-t border-[var(--mp-line)]">
        {CHAPTERS.map((chap, idx) => {
          const isOpen = openChapter === idx;
          return (
            <div
              key={chap.num}
              className={`border-b border-[var(--mp-line)] transition-colors ${
                isOpen ? 'bg-[var(--mp-surface)]/50' : ''
              }`}
            >
              <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    studioAudio.play('pop');
                    setOpenChapter(isOpen ? -1 : idx);
                  }}
                  className="flex w-full items-center justify-between gap-4 py-6 sm:py-9 text-left group"
                >
                  <div className="flex items-baseline gap-4">
                    <h2
                      className={`font-display text-4xl sm:text-7xl font-normal tracking-tight transition-colors ${
                        isOpen
                          ? 'text-[var(--mp-ink)]'
                          : 'text-[var(--mp-muted)] group-hover:text-[var(--mp-ink)]'
                      }`}
                    >
                      {chap.title}
                    </h2>
                  </div>
                  <span className="text-3xl sm:text-4xl font-light text-[var(--mp-ink)]">
                    {isOpen ? '−' : '+'}
                  </span>
                </button>

                {isOpen && (
                  <div className="pb-9 max-w-2xl">
                    <p className="text-sm sm:text-base leading-relaxed text-[var(--mp-muted)]">
                      {chap.copy}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--mp-line)] pt-4 text-xs font-semibold uppercase tracking-wider text-[var(--mp-ink)]">
                      {chap.points.map((pt) => (
                        <span key={pt}>{pt}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* All You Need — Crisp Hairline Architectural Strip (no repetitive card boxes) */}
      <section aria-label="All you need" className="mx-auto max-w-[1320px] px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 divide-y md:divide-y-0 md:divide-x divide-[var(--mp-line)] border-y border-[var(--mp-line)] md:grid-cols-3">
          <div className="py-7 md:pr-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
              Bring
            </p>
            <b className="mt-2 block font-display text-4xl sm:text-5xl font-normal">
              A webcam
            </b>
            <p className="mt-2 text-xs text-[var(--mp-muted)]">
              Built-in laptop cam or USB camera — processing stays in your browser.
            </p>
          </div>
          <div className="py-7 md:px-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
              Find
            </p>
            <b className="mt-2 block font-display text-4xl sm:text-5xl font-normal">
              A little room
            </b>
            <p className="mt-2 text-xs text-[var(--mp-muted)]">
              Two steps back is plenty for waving, dodging, and reaching freely.
            </p>
          </div>
          <div className="py-7 md:pl-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
              Show up
            </p>
            <b className="mt-2 block font-display text-4xl sm:text-5xl font-normal text-[#4d8f08] dark:text-[#8ef012]">
              You
            </b>
            <p className="mt-2 text-xs text-[var(--mp-muted)]">
              Zero wearables or controllers required. Start with mouse or full body.
            </p>
          </div>
        </div>
      </section>

      {/* Daily Challenges Strip */}
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 py-10">
        <ChallengeStrip variant="home" onFocusPlayDemo={() => scrollToId('top')} />
      </div>

      {/* Two Ways In (High-Contrast Obsidian Play Card + Studio Academy & Avatar Lab Card) */}
      <section id="platform" aria-label="Two ways into MotionPlay" className="mx-auto max-w-[1320px] px-5 sm:px-8 py-20">
        <h2 className="font-display text-4xl sm:text-6xl font-normal leading-[1.1] tracking-[0.01em]">
          One platform.
          <br />
          <span className="text-[#4d8f08] dark:text-[#8ef012]">Two ways in.</span>
        </h2>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <article className="mp-tactile relative flex flex-col items-start overflow-hidden rounded-3xl bg-[#111511] p-8 sm:p-10 text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#8ef012]/15 blur-2xl"
            />
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8ef012]">
              Free · Play Arena
            </p>
            <h3 className="mt-3 font-display text-3xl sm:text-5xl font-normal leading-[1.02]">
              Games you control with your body
            </h3>
            <p className="mt-4 mb-8 max-w-md text-sm leading-relaxed text-white/75">
              Play all four games, choose your melody and earn XP and badges. Use your camera, touch or mouse. Flow requires a camera.
            </p>
            <button
              type="button"
              onClick={() => scrollToId('top')}
              className="mt-auto min-h-[44px] whitespace-nowrap rounded-full bg-[#8ef012] px-6 py-2.5 text-xs font-bold text-[#141914] transition-transform hover:scale-[1.03]"
            >
              Try the demo
            </button>
          </article>

          <article className="mp-tactile mp-hatch relative flex flex-col items-start rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-sage)] p-8 sm:p-10 text-[var(--mp-ink)]">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
              Paid membership · Preview
            </p>
            <h3 className="mt-3 font-display text-3xl sm:text-5xl font-normal leading-[1.06]">
              The MotionPlay Academy
            </h3>
            <p className="mt-4 mb-8 max-w-md text-sm leading-relaxed text-[var(--mp-muted)]">
              Explore structured programmes, guided movement, the Learning Lab, 3D Avatar Lab and wardrobe rewards.
            </p>
            <div className="mt-auto flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setSection('academy')}
                className="inline-flex min-h-[44px] whitespace-nowrap items-center gap-1.5 rounded-full bg-[var(--mp-ink)] px-5 py-2.5 text-xs font-semibold text-[var(--mp-bg)] transition-opacity hover:opacity-90"
              >
                <span>Explore Academy</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Quick Answers / FAQ */}
      <section
        id="faq"
        className="mx-auto grid max-w-[1320px] grid-cols-1 gap-8 px-5 sm:px-8 py-16 md:grid-cols-[0.9fr_1.4fr]"
      >
        <div>
          <h2 className="font-display text-4xl sm:text-6xl font-normal leading-[1.1] tracking-[0.01em]">
            Quick
            <br />
            <span className="text-[#4d8f08] dark:text-[#8ef012]">answers</span>
          </h2>
        </div>
        <div className="divide-y divide-[var(--mp-line)] border-y border-[var(--mp-line)]">
          {FAQ_ITEMS.map((item, idx) => (
            <details key={item.q} open={idx === 0} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base sm:text-lg font-semibold text-[var(--mp-ink)]">
                <span>{item.q}</span>
                <span className="text-xl text-[var(--mp-muted)] group-open:hidden">+</span>
                <span className="hidden text-xl text-[var(--mp-muted)] group-open:inline">−</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-[var(--mp-muted)]">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Coming Soon Posters Carousel */}
      <section id="next" aria-label="Games coming soon" className="mx-auto max-w-[1320px] px-5 sm:px-8 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-4xl sm:text-6xl font-normal leading-[1.04] tracking-tight">
              Coming <span className="text-[#4d8f08] dark:text-[#8ef012]">soon</span>
            </h2>
            <p className="mt-2 max-w-md text-sm text-[var(--mp-muted)]">
              A first look at the games on their way to MotionPlay. Pick up the pace, then pick your move.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollCarousel(-1)}
              aria-label="Previous games"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] transition-colors hover:bg-[var(--mp-sage)]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel(1)}
              aria-label="Next games"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] transition-colors hover:bg-[var(--mp-sage)]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          ref={carouselRef}
          className="mp-no-scrollbar mt-8 flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth"
        >
          {COMING_SOON_GAMES.map((game) => (
            <article
              key={game.id}
              className="mp-tactile group flex min-w-[285px] max-w-[310px] shrink-0 snap-start flex-col items-start rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-5 hover:border-[var(--mp-ink)]/30"
            >
              <ComingSoonPosterArt id={game.id} accent={game.accent} />

              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
                Coming soon · {game.tags.join(' · ')}
              </p>
              <h3 className="mt-1.5 font-display text-3xl font-normal text-[var(--mp-ink)]">
                {game.title}
              </h3>
              <p className="mt-2 mb-6 text-sm leading-relaxed text-[var(--mp-muted)]">
                {game.description}
              </p>
              <button
                type="button"
                onClick={() => scrollToId('join')}
                className="mt-auto min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] px-5 py-2 text-xs font-semibold text-[var(--mp-ink)] transition-colors hover:bg-[var(--mp-sage)]"
              >
                Notify me
              </button>
            </article>
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--mp-muted)]">
          Concept previews. Game names and details may change.
        </p>
      </section>

      {/* Early Access Waitlist */}
      <section id="join" className="mx-auto max-w-3xl px-5 sm:px-8 py-24 text-center">
        <h2 className="font-display text-5xl sm:text-7xl font-normal leading-[1.08] tracking-[0.015em]">
          Clear some
          <br />
          <span className="text-[#4d8f08] dark:text-[#8ef012]">space.</span>
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm sm:text-base text-[var(--mp-muted)]">
          Move beyond the screen. Play your way. Join the list for early access updates.
        </p>

        <Waitlist />
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--mp-line)] py-8 px-5 sm:px-8">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 text-xs text-[var(--mp-muted)]">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToId('top');
            }}
            aria-label="MotionPlay"
          >
            <BrandLogo />
          </a>
          <span>Move. Play. Challenge.</span>
          <SocialLinks />
          <span>&copy; 2026 MotionPlay</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={replayIntro} className="whitespace-nowrap hover:text-[var(--mp-ink)]">
              &#8635; Replay intro
            </button>
            <button
              type="button"
              onClick={() => setSection('academy')}
              className="whitespace-nowrap font-semibold text-[var(--mp-ink)] hover:underline"
            >
              Academy
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
