import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { BookOpenCheck, CheckCircle2, GraduationCap, Sparkles } from 'lucide-react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-[#EFF6FF] flex flex-col lg:flex-row overflow-x-hidden">
      {/* Left Branding Panel */}
      <div className="relative lg:w-[46%] xl:w-[48%] bg-[#0C1B48] text-white px-6 py-10 sm:px-10 lg:px-12 lg:py-12 flex flex-col justify-between overflow-hidden">
        {/* Animated Glacier Blue gradient glow */}
        <motion.div
          aria-hidden="true"
          animate={{
            scale: [1, 1.12, 1],
            opacity: [0.35, 0.55, 0.35],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#62A7EA] blur-3xl"
        />
        <motion.div
          aria-hidden="true"
          animate={{
            y: [0, -18, 0],
            x: [0, 10, 0],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute bottom-12 -right-20 w-72 h-72 rounded-full bg-[#62A7EA]/30 blur-3xl"
        />
        {/* Subtle Lemon Yellow accent orb */}
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.15, 1], opacity: [0.2, 0.35, 0.2] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute top-1/2 right-8 w-28 h-28 rounded-full bg-[#F7EA1E] blur-2xl"
        />

        {/* Top Brand Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#62A7EA] text-[#0C1B48] flex items-center justify-center shadow-lg shadow-[#62A7EA]/30">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight text-white">
              பொருளியல் <span className="text-[#F7EA1E]">12</span>
            </div>
            <div className="text-xs text-[#93C5FD]">தமிழ் வழி கற்றல் தளம்</div>
          </div>
        </div>

        {/* Center Hero Message */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 my-8 lg:my-0 space-y-6"
        >
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7EA1E] text-[#0C1B48] text-xs font-extrabold tracking-wide shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            +2 தமிழ் வழி பொருளாதாரம்
          </span>

          <h1 className="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-snug text-white">
            பொதுத் தேர்வில்{' '}
            <span className="text-[#F7EA1E]">எளிதாக வெற்றி</span> பெற
            உங்கள் ஸ்மார்ட் துணைவன்
          </h1>

          <p className="text-sm sm:text-base text-[#BFDBFE] leading-relaxed max-w-md">
            12 பாடங்கள், 1, 2 மற்றும் 5 மதிப்பெண் வினாக்கள், 5-வினா ஸ்மார்ட் பயிற்சி,
            3-முறை வாசிப்பு கண்காணிப்பு மற்றும் கோடிட்ட இடங்களை நிரப்பும் தேர்வுகள் — அனைத்தும் ஒரே இடத்தில்.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {[
              '12 அலகுகளின் முழுமையான வினா வங்கி',
              'தவறிய வினாக்களுக்கு மறுபயிற்சி',
              '3-முறை வாசிப்பு மற்றும் தேர்வு பதிவு',
              'உங்கள் தனிப்பட்ட கற்றல் முன்னேற்றம்',
            ].map((item) => (
              <div
                key={item}
                className="flex items-start gap-2.5 bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl px-3.5 py-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-[#F7EA1E] shrink-0 mt-0.5" />
                <span className="text-xs font-medium text-white/95 leading-relaxed">
                  {item}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Bottom Stats Footer */}
        <div className="relative z-10 hidden lg:flex items-center justify-between pt-6 border-t border-white/15 text-xs text-[#BFDBFE]">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-[#62A7EA]" />
            <span>395+ பாடநூல் வினாக்கள்</span>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-white/10 text-[#F7EA1E] font-semibold">
            100% தமிழ் வழி
          </span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-12 bg-white lg:bg-[#EFF6FF]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="w-full max-w-md bg-white rounded-2xl border border-[#DBEAFE] shadow-xl shadow-[#0C1B48]/5 p-6 sm:p-8"
        >
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0C1B48]">
              {title}
            </h2>
            <p className="text-sm text-[#64748B] mt-1.5 leading-relaxed">
              {subtitle}
            </p>
          </div>
          {children}
        </motion.div>
      </div>
    </div>
  );
}
