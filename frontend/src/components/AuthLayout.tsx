import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  GraduationCap,
  Target,
  Trophy,
} from 'lucide-react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const PARTICLES = [
  { id: 1, x: '12%', y: '18%', size: 6, color: '#62A7EA', delay: 0, dur: 6 },
  { id: 2, x: '72%', y: '14%', size: 5, color: '#F7EA1E', delay: 1.2, dur: 7 },
  { id: 3, x: '25%', y: '44%', size: 4, color: '#93C5FD', delay: 0.6, dur: 5.5 },
  { id: 4, x: '64%', y: '52%', size: 7, color: '#62A7EA', delay: 2, dur: 8 },
  { id: 5, x: '42%', y: '72%', size: 5, color: '#F7EA1E', delay: 0.8, dur: 6.5 },
  { id: 6, x: '80%', y: '34%', size: 4, color: '#BAE6FD', delay: 1.5, dur: 7.5 },
  { id: 7, x: '18%', y: '82%', size: 6, color: '#62A7EA', delay: 2.4, dur: 6.2 },
];

function EconomicsIllustration({ reduced }: { reduced: boolean | null }) {
  return (
    <div className="relative w-full max-w-[380px] h-[145px] sm:h-[160px] select-none pointer-events-none">
      {/* Classical Economics Building & Rising Chart (Right-side background graphic) */}
      <svg
        viewBox="0 0 220 130"
        className="absolute right-0 bottom-1 w-48 sm:w-52 h-32 opacity-40"
        fill="none"
        aria-hidden="true"
      >
        {/* Rising Bar Chart */}
        <motion.rect
          x="118"
          y="78"
          width="14"
          height="42"
          rx="2"
          fill="#62A7EA"
          animate={reduced ? undefined : { opacity: [0.55, 0.9, 0.55] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.rect
          x="138"
          y="60"
          width="14"
          height="60"
          rx="2"
          fill="#62A7EA"
          animate={reduced ? undefined : { opacity: [0.65, 1, 0.65] }}
          transition={{ duration: 4, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.rect
          x="158"
          y="40"
          width="14"
          height="80"
          rx="2"
          fill="#93C5FD"
          animate={reduced ? undefined : { opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 4, delay: 0.8, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Upward Arrow */}
        <motion.path
          d="M110 72 L145 48 L176 20 M176 20 L162 22 M176 20 L174 34"
          stroke="#93C5FD"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={reduced ? undefined : { y: [0, -3, 0] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Classical Pillars Building */}
        <path d="M22 68 L74 44 L126 68 Z" fill="#62A7EA" fillOpacity="0.65" />
        <rect x="26" y="68" width="96" height="6" rx="1" fill="#93C5FD" fillOpacity="0.65" />
        <rect x="34" y="76" width="8" height="36" rx="1" fill="#62A7EA" fillOpacity="0.6" />
        <rect x="52" y="76" width="8" height="36" rx="1" fill="#62A7EA" fillOpacity="0.6" />
        <rect x="70" y="76" width="8" height="36" rx="1" fill="#62A7EA" fillOpacity="0.6" />
        <rect x="88" y="76" width="8" height="36" rx="1" fill="#62A7EA" fillOpacity="0.6" />
        <rect x="106" y="76" width="8" height="36" rx="1" fill="#62A7EA" fillOpacity="0.6" />
        <rect x="22" y="112" width="104" height="8" rx="2" fill="#93C5FD" fillOpacity="0.6" />
      </svg>

      {/* Stacked Economics Books + Glowing Graduation Cap (Foreground Left) */}
      <motion.div
        animate={reduced ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 w-52 sm:w-56 pt-4"
      >
        <svg viewBox="0 0 240 155" className="w-full h-auto drop-shadow-2xl" fill="none">
          <defs>
            <linearGradient id="yellowBookCover" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#EAB308" />
            </linearGradient>
            <linearGradient id="blueBookCover" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#62A7EA" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <filter id="capGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Bottom Yellow Book */}
          <path d="M18 112 L152 94 L208 116 L76 138 Z" fill="url(#yellowBookCover)" />
          <path d="M18 112 L76 138 L76 150 L18 124 Z" fill="#CA8A04" />
          <path d="M76 138 L208 116 L208 128 L76 150 Z" fill="#FEF9C3" />
          <path d="M76 142 L206 120" stroke="#EAB308" strokeWidth="1" opacity="0.5" />
          <path d="M76 146 L206 124" stroke="#EAB308" strokeWidth="1" opacity="0.4" />

          {/* Top Blue Economics Book */}
          <path d="M26 78 L162 60 L218 82 L84 104 Z" fill="url(#blueBookCover)" />
          <path d="M26 78 L84 104 L84 118 L26 92 Z" fill="#1E3A8A" />
          <path d="M84 104 L218 82 L218 96 L84 118 Z" fill="#EFF6FF" />
          <path d="M84 109 L216 87" stroke="#93C5FD" strokeWidth="1" opacity="0.6" />
          <path d="M84 113 L216 91" stroke="#93C5FD" strokeWidth="1" opacity="0.5" />
          {/* "Economics" label on book spine */}
          <text
            x="105"
            y="88"
            fill="#FFFFFF"
            fontSize="12"
            fontWeight="700"
            transform="rotate(-9 105 88)"
            style={{ fontFamily: 'sans-serif', letterSpacing: '0.5px' }}
          >
            Economics
          </text>

          {/* Glowing Graduation Cap floating above top book */}
          <motion.g
            filter="url(#capGlow)"
            animate={reduced ? undefined : { y: [0, -4, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M72 44 L122 26 L172 44 L122 62 Z" fill="#0C1B48" stroke="#62A7EA" strokeWidth="1.5" />
            <path d="M92 52 L92 66 C92 71 106 75 122 75 C138 75 152 71 152 66 L152 52" fill="#172B6B" stroke="#62A7EA" strokeWidth="1.2" />
            <path d="M164 46 L164 66" stroke="#F7EA1E" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="164" cy="68" r="3" fill="#F7EA1E" />
          </motion.g>
        </svg>
      </motion.div>
    </div>
  );
}

export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const reduced = useReducedMotion();

  return (
    <div className="relative min-h-screen flex flex-col lg:flex-row overflow-x-hidden bg-[#EAF3FF]">
      {/* LEFT BRANDING & HERO PANEL */}
      <div className="relative lg:w-[50%] xl:w-[51%] bg-gradient-to-br from-[#06133B] via-[#0C1B48] to-[#11317A] text-white px-6 pt-7 pb-12 sm:px-10 lg:px-12 lg:py-10 flex flex-col justify-between overflow-hidden">
        {/* Animated Ambient Gradient Orbs */}
        <motion.div
          aria-hidden="true"
          animate={reduced ? undefined : { scale: [1, 1.15, 1], opacity: [0.28, 0.48, 0.28] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#62A7EA] blur-3xl"
        />
        <motion.div
          aria-hidden="true"
          animate={reduced ? undefined : { scale: [1, 1.18, 1], opacity: [0.16, 0.3, 0.16] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute bottom-10 left-1/3 w-72 h-72 rounded-full bg-[#38BDF8] blur-3xl"
        />

        {/* Moving Blue & Yellow Decorative Particles */}
        {PARTICLES.map((p) => (
          <motion.span
            key={p.id}
            aria-hidden="true"
            style={{
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
            }}
            animate={
              reduced
                ? undefined
                : {
                    y: [0, -14, 0],
                    opacity: [0.25, 0.85, 0.25],
                    scale: [1, 1.25, 1],
                  }
            }
            transition={{
              duration: p.dur,
              delay: p.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute rounded-full blur-[0.5px]"
          />
        ))}

        {/* Desktop Curved S-Wave Divider (Navy -> Glacier Blue -> Lemon Yellow -> Sky Blue) */}
        <svg
          viewBox="0 0 120 900"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute top-0 right-0 h-full w-24 xl:w-28 z-20"
        >
          {/* Lemon Yellow sweeping bottom curve */}
          <motion.path
            d="M40 900 C65 760 15 650 55 500 C95 350 45 200 95 0 L120 0 L120 900 Z"
            fill="#F7EA1E"
            animate={
              reduced
                ? undefined
                : {
                    d: [
                      'M40 900 C65 760 15 650 55 500 C95 350 45 200 95 0 L120 0 L120 900 Z',
                      'M32 900 C72 750 22 640 60 490 C100 340 38 190 92 0 L120 0 L120 900 Z',
                      'M40 900 C65 760 15 650 55 500 C95 350 45 200 95 0 L120 0 L120 900 Z',
                    ],
                  }
            }
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Glacier Blue translucent wave */}
          <path
            d="M52 900 C78 755 28 645 68 495 C106 345 55 195 102 0 L120 0 L120 900 Z"
            fill="#62A7EA"
            fillOpacity="0.6"
          />
          {/* Outer Sky-White right canvas wave */}
          <path
            d="M68 900 C92 750 44 640 82 490 C116 345 72 195 112 0 L120 0 L120 900 Z"
            fill="#EAF3FF"
          />
        </svg>

        {/* Bottom-left Lemon Yellow curve accent behind books */}
        <svg
          viewBox="0 0 600 90"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 w-full h-16 z-0 opacity-95"
        >
          <path
            d="M0 78 Q180 48 360 68 T600 20 L600 90 L0 90 Z"
            fill="#F7EA1E"
          />
          <path
            d="M0 84 Q170 60 350 76 T600 45 L600 90 L0 90 Z"
            fill="#62A7EA"
            fillOpacity="0.55"
          />
        </svg>

        {/* Top-Left Brand Logo */}
        <div className="relative z-10 flex items-center gap-3.5">
          <motion.div
            whileHover={reduced ? undefined : { scale: 1.05 }}
            className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#7EC0FF] to-[#3B82F6] text-[#0C1B48] flex items-center justify-center shadow-lg shadow-[#62A7EA]/30"
          >
            <GraduationCap className="w-6 h-6" />
          </motion.div>
          <div>
            <div className="text-xl font-extrabold tracking-tight text-white">
              பொருளியல் <span className="text-[#F7EA1E]">12</span>
            </div>
            <div className="text-xs font-medium text-[#93C5FD]">
              தமிழ் வழி · TN Board
            </div>
          </div>
        </div>

        {/* Center Hero Copy & 2x2 Feature Pills */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 my-6 lg:my-4 lg:pr-12 space-y-5"
        >
          <h1 className="text-2xl sm:text-3xl xl:text-[34px] font-extrabold leading-[1.3] text-white">
            பொதுத் தேர்வில்
            <br />
            <span className="text-[#F7EA1E]">எளிதாக வெற்றி</span> பெற
            <br />
            உங்கள் ஸ்மார்ட் துணைவன்!
          </h1>

          <p className="text-xs sm:text-sm text-[#CBE3FF] leading-relaxed max-w-lg">
            12 பாடங்கள், 1, 2 மற்றும் 5 மதிப்பெண் வினாக்கள், 5-வினா ஸ்மார்ட் பயிற்சி,
            3-முறை வாசிப்பு கண்காணிப்பு மற்றும் கோடிட்ட இடங்களை நிரப்பும் தேர்வுகள் —
            அனைத்தும் ஒரே இடத்தில்.
          </p>

          {/* 2x2 Glowing Feature Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-md pt-1">
            {[
              { icon: BookOpen, label: '12 பாடங்கள்' },
              { icon: Target, label: 'Smart Practice' },
              { icon: BarChart3, label: '3-முறை வாசிப்பு' },
              { icon: Trophy, label: 'சிறப்புத் தேர்வுகள்' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-xl border border-[#62A7EA]/35 bg-[#0A1F54]/80 px-3.5 py-2.5 shadow-[0_0_15px_rgba(98,167,234,0.12)] backdrop-blur-sm"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#62A7EA]/15 text-[#F7EA1E]">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold text-white">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Bottom-Left Stacked Economics Books + Graduation Cap + Chart */}
        <div className="relative z-10 hidden sm:block lg:pr-12">
          <EconomicsIllustration reduced={reduced} />
        </div>
      </div>

      {/* RIGHT SKY/GLACIER PANEL + PREMIUM WHITE CARD */}
      <div className="relative flex-1 flex flex-col justify-between px-4 py-6 sm:px-8 lg:px-10 lg:py-8 bg-gradient-to-br from-[#F3F8FF] via-[#EAF3FF] to-[#DCEBFF] overflow-hidden">
        {/* Subtle decorative curved corner waves */}
        <svg
          viewBox="0 0 400 180"
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-2 -right-4 w-72 h-36 opacity-50"
        >
          <path
            d="M40 180 C120 110 250 130 400 20 L400 180 Z"
            fill="#BFDBFE"
          />
        </svg>

        {/* Top-Right Tagline */}
        <div className="relative z-10 flex justify-center lg:justify-end mb-4 lg:mb-2">
          <div className="inline-flex flex-col items-end">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#0C1B48]">
              <span>கற்றல்</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#F7EA1E] ring-1 ring-[#0C1B48]/20" />
              <span>முன்னேற்றம்</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#62A7EA]" />
              <span>வெற்றி</span>
            </div>
            <div className="mt-1 h-0.5 w-20 rounded-full bg-gradient-to-r from-[#62A7EA] to-[#F7EA1E]" />
          </div>
        </div>

        {/* Centered White Login/Auth Card */}
        <div className="relative z-10 flex-1 flex items-center justify-center py-2">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="w-full max-w-[430px] rounded-3xl border border-white/80 bg-white/95 backdrop-blur-md p-6 sm:p-8 shadow-[0_20px_50px_rgba(12,27,72,0.10)]"
          >
            {/* Top Glowing Graduation Cap Circle + Yellow Sparkle Rays */}
            <div className="flex flex-col items-center text-center mb-5">
              <div className="relative flex items-center justify-center mb-3">
                {/* Left Yellow Rays */}
                <motion.svg
                  viewBox="0 0 24 32"
                  className="w-5 h-7 mr-2 text-[#F7EA1E]"
                  animate={reduced ? undefined : { opacity: [0.65, 1, 0.65], x: [0, -2, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                  aria-hidden="true"
                >
                  <path d="M20 6 L6 3 M20 16 L3 16 M20 26 L6 29" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
                </motion.svg>

                <motion.div
                  animate={
                    reduced
                      ? undefined
                      : {
                          boxShadow: [
                            '0 0 0 0 rgba(98,167,234,0.35)',
                            '0 0 22px 6px rgba(98,167,234,0.45)',
                            '0 0 0 0 rgba(98,167,234,0.35)',
                          ],
                        }
                  }
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#8CC8FF] to-[#3B82F6] text-[#0C1B48] shadow-md"
                >
                  <GraduationCap className="h-7 w-7" />
                </motion.div>

                {/* Right Yellow Rays */}
                <motion.svg
                  viewBox="0 0 24 32"
                  className="w-5 h-7 ml-2 text-[#F7EA1E]"
                  animate={reduced ? undefined : { opacity: [0.65, 1, 0.65], x: [0, 2, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                  aria-hidden="true"
                >
                  <path d="M4 6 L18 3 M4 16 L21 16 M4 26 L18 29" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
                </motion.svg>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0C1B48]">
                {title}
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1 leading-relaxed max-w-xs">
                {subtitle}
              </p>
            </div>

            {children}
          </motion.div>
        </div>

        <div className="h-2" />
      </div>
    </div>
  );
}
