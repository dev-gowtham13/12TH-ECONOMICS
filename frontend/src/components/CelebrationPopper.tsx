import { useEffect, useMemo, useState, type CSSProperties } from 'react';

const COLORS = [
  '#62A7EA', // glacier blue
  '#0C1B48', // deep navy
  '#F7EA1E', // lemon yellow
  '#10B981', // emerald
  '#38BDF8', // sky
  '#F59E0B', // amber
];

const GREETINGS = [
  'அருமை! 🎉',
  'மிகச் சரி! ✨',
  'சூப்பர்! 👏',
  'அற்புதம்! 🌟',
  'வெற்றி! 🎯',
];

interface Piece {
  id: number;
  left: number;
  color: string;
  size: number;
  shape: 'rect' | 'circle';
  tx: number;
  ty: number;
  rot: number;
  delay: number;
  duration: number;
  origin: 'left' | 'right' | 'center';
}

function buildPieces(count: number, seed: number): Piece[] {
  // Deterministic pseudo-random per trigger so animations feel lively and varied
  let s = (seed * 9301 + 49297) % 233280;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  return Array.from({ length: count }, (_, id) => {
    const lane = id % 3;
    const origin: Piece['origin'] =
      lane === 0 ? 'left' : lane === 1 ? 'right' : 'center';
    const baseLeft = origin === 'left' ? 12 : origin === 'right' ? 88 : 50;
    const tx =
      origin === 'left'
        ? 40 + rand() * 210
        : origin === 'right'
        ? -(40 + rand() * 210)
        : (rand() - 0.5) * 280;
    const ty = -(140 + rand() * 220);

    return {
      id,
      left: baseLeft + (rand() - 0.5) * 8,
      color: COLORS[Math.floor(rand() * COLORS.length)],
      size: 6 + Math.round(rand() * 6),
      shape: rand() > 0.35 ? 'rect' : 'circle',
      tx,
      ty,
      rot: (rand() - 0.5) * 720,
      delay: rand() * 140,
      duration: 950 + Math.round(rand() * 550),
      origin,
    };
  });
}

interface CelebrationPopperProps {
  trigger: number;
  greeting?: string;
  count?: number;
}

export function CelebrationPopper({
  trigger,
  greeting,
  count = 42,
}: CelebrationPopperProps) {
  const [visible, setVisible] = useState(false);

  const pieces = useMemo(
    () => (trigger > 0 ? buildPieces(count, trigger) : []),
    [trigger, count]
  );

  const message =
    greeting ?? GREETINGS[trigger > 0 ? trigger % GREETINGS.length : 0];

  useEffect(() => {
    if (trigger <= 0) return;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 1800);
    return () => window.clearTimeout(timer);
  }, [trigger]);

  if (!visible || trigger <= 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {/* Floating Tamil congratulation pill */}
      <div className="absolute left-1/2 top-24 -translate-x-1/2">
        <div className="popper-toast rounded-full border border-emerald-200 bg-white/95 px-6 py-2.5 text-center text-base font-extrabold text-[#065F46] shadow-xl backdrop-blur-sm sm:text-lg">
          {message}
        </div>
      </div>

      {/* Confetti popper particles */}
      {pieces.map((p) => (
        <span
          key={`${trigger}-${p.id}`}
          aria-hidden="true"
          className="popper-piece absolute bottom-[22%]"
          style={
            {
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: p.shape === 'rect' ? `${Math.round(p.size * 1.6)}px` : `${p.size}px`,
              borderRadius: p.shape === 'circle' ? '9999px' : '2px',
              backgroundColor: p.color,
              '--tx': `${p.tx}px`,
              '--ty': `${p.ty}px`,
              '--rot': `${p.rot}deg`,
              animationDelay: `${p.delay}ms`,
              animationDuration: `${p.duration}ms`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
