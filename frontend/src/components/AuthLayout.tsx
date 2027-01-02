import type { ReactNode } from 'react';
import { CheckCircle2, Clock, ShieldCheck } from 'lucide-react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[#F0EADA]">
      <div className="max-w-4xl w-full grid md:grid-cols-2 bg-cream border border-sand-border rounded-3xl shadow-editorial-lg overflow-hidden">
        {/* Left Espresso Branding Panel */}
        <div className="bg-espresso text-ivory p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3.5 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-champagne/40 p-2 flex items-center justify-center shrink-0">
                <img
                  src="/magizh-logo.png"
                  alt="Magizh Technologies logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="font-display text-lg font-bold text-champagne tracking-tight">
                  Magizh Technologies
                </div>
                <div className="text-xs font-medium text-[#E3D8CA]">
                  Tamil Nadu State Board • 2026–2027
                </div>
              </div>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-snug mb-3 text-ivory">
              Class 12 Economics Exam & Learning Platform
            </h1>
            <p className="text-[#E3D8CA] text-sm mb-8">
              Tamil Medium Content with English Interface — 12 Chapters, 395 Official Questions.
            </p>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-champagne shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-ivory">5-Question Retry & Match Learning</div>
                  <div className="text-[#D2C6B8] text-xs">
                    Wrongly answered questions repeat in a retry queue until all questions in the batch are mastered.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-champagne shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-ivory">Auto-Save & Seamless Resume</div>
                  <div className="text-[#D2C6B8] text-xs">
                    Progress persists across browser refreshes and sessions.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-champagne shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-ivory">Realistic Timed Examination</div>
                  <div className="text-[#D2C6B8] text-xs">
                    Full-screen exam portal with countdown timer and chapter-wise breakdown.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-5 border-t border-white/15 text-[11px] text-[#C6B9AA]">
            Magizh Technologies • Tamil Nadu Class 12 Economics (Tamil Medium Study Content)
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-espresso mb-1.5">{title}</h2>
            <p className="text-sm text-espresso-secondary">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
