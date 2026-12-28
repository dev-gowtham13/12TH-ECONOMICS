import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  Plus,
  RotateCcw,
  Settings as SettingsIcon,
  ShieldCheck,
  Type,
  User,
  Users,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  clearAllBookmarks,
  clearAllProgress,
  loadPrefs,
  savePrefs,
  type FontSizePref,
} from '../lib/progress';
import {
  createStudentProfile,
  getActiveStudentId,
  listStudentProfiles,
  switchStudentProfile,
} from '../lib/smartLearning';
import type { StudentProfile } from '../types';

export function SettingsPage() {
  const initial = loadPrefs();
  const [studentName, setStudentName] = useState(initial.studentName);
  const [fontSize, setFontSize] = useState<FontSizePref>(initial.fontSize);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<StudentProfile[]>(() =>
    listStudentProfiles()
  );
  const [activeId, setActiveId] = useState<string>(() => getActiveStudentId());
  const [newAccountName, setNewAccountName] = useState('');

  function handleSwitchAccount(id: string) {
    switchStudentProfile(id);
    setActiveId(id);
    const prefs = loadPrefs();
    setStudentName(prefs.studentName);
    showNotice('மாணவர் கணக்கு மாற்றப்பட்டது.');
  }

  function handleCreateAccount(e: FormEvent) {
    e.preventDefault();
    if (!newAccountName.trim()) return;
    const created = createStudentProfile(newAccountName);
    setProfiles(listStudentProfiles());
    setActiveId(created.id);
    setStudentName(created.name);
    setNewAccountName('');
    showNotice(`புதிய கணக்கு "${created.name}" உருவாக்கப்பட்டது!`);
  }

  function showNotice(text: string) {
    setSavedNotice(text);
    window.setTimeout(() => setSavedNotice(null), 2600);
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    savePrefs({ studentName: studentName.trim(), fontSize });
    window.dispatchEvent(new Event('tn12-prefs-updated'));
    showNotice('அமைப்புகள் சேமிக்கப்பட்டன!');
  }

  function handleFontPick(size: FontSizePref) {
    setFontSize(size);
    savePrefs({ studentName: studentName.trim(), fontSize: size });
    window.dispatchEvent(new Event('tn12-prefs-updated'));
    showNotice('எழுத்து அளவு புதுப்பிக்கப்பட்டது.');
  }

  function handleClearBookmarks() {
    if (!window.confirm('அனைத்து Bookmarks-ஐயும் நீக்கவா?')) return;
    clearAllBookmarks();
    window.dispatchEvent(new Event('tn12-bookmarks-updated'));
    showNotice('Bookmarks நீக்கப்பட்டன.');
  }

  function handleClearProgress() {
    if (!window.confirm('உனது அனைத்துப் படிப்பு முன்னேற்றத்தையும் அழிக்கவா?')) return;
    clearAllProgress();
    showNotice('படிப்பு முன்னேற்றம் மீட்டமைக்கப்பட்டது.');
  }

  return (
    <AppShell breadcrumbCurrent="Settings">
      <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-heading">
            <SettingsIcon className="h-3.5 w-3.5" />
            பயன்பாட்டு அமைப்புகள்
          </div>
          <h1 className="mt-2.5 text-2xl font-bold text-heading sm:text-[28px]">
            Settings
          </h1>
          <p className="mt-1 text-sm text-subtle">
            உனது பெயர், படிப்பு எழுத்து அளவு மற்றும் உள்ளூர் தரவு அமைப்புகள்.
          </p>
        </div>

        {savedNotice && (
          <div className="flex items-center gap-2 rounded-xl border border-success-border bg-success-soft px-4 py-3 text-sm font-semibold text-success-dark">
            <CheckCircle2 className="h-4 w-4" />
            {savedNotice}
          </div>
        )}

        {/* Multi-Student Account Switcher */}
        <div className="card-surface space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-soft text-success">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-heading">
                மாணவர் கணக்குகள் (Multiple Student Accounts)
              </h2>
              <p className="text-xs text-subtle">
                ஒவ்வொரு மாணவரின் முன்னேற்றமும் தனித்தனியாகச் சேமிக்கப்படும்.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {profiles.map((p) => {
              const active = p.id === activeId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSwitchAccount(p.id)}
                  className={`press-feedback inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'border-brand bg-brand text-white shadow-sm'
                      : 'border-line bg-slate-50 text-heading hover:border-brand-border'
                  }`}
                >
                  <span>{p.name}</span>
                  {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleCreateAccount} className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={newAccountName}
              onChange={(e) => setNewAccountName(e.target.value)}
              placeholder="புதிய மாணவர் பெயர்..."
              className="tap-target flex-1 rounded-xl border border-line bg-slate-50 px-3.5 text-sm text-heading focus:border-brand focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-4 text-xs font-bold text-brand-dark hover:bg-brand hover:text-white"
            >
              <Plus className="h-4 w-4" />
              புதிய கணக்கு சேர்
            </button>
          </form>
        </div>

        {/* Profile name */}
        <form onSubmit={handleSave} className="card-surface space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-heading">மாணவர் பெயர்</h2>
              <p className="text-xs text-subtle">
                முகப்புப் பக்கத்தின் வரவேற்பில் தோன்றும் (விருப்பத்தேர்வு).
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="உன் பெயரை உள்ளிடவும்..."
              className="tap-target flex-1 rounded-xl border border-line bg-slate-50 px-3.5 text-sm text-heading focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
            <button
              type="submit"
              className="btn-primary tap-target rounded-xl px-6 text-sm font-semibold"
            >
              சேமி
            </button>
          </div>
        </form>

        {/* Font size */}
        <div className="card-surface space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Type className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-heading">
                தமிழ் எழுத்து அளவு
              </h2>
              <p className="text-xs text-subtle">
                வினா–விடைகளை வசதியாகப் படிக்க ஏற்ற அளவைத் தேர்வு செய்.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { id: 'sm', label: 'சிறியது', sample: 'அ' },
                { id: 'md', label: 'இயல்பு', sample: 'அ' },
                { id: 'lg', label: 'பெரியது', sample: 'அ' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleFontPick(opt.id)}
                className={`press-feedback rounded-xl border p-4 text-center transition-all ${
                  fontSize === opt.id
                    ? 'border-brand bg-brand-soft text-brand-dark shadow-sm'
                    : 'border-line bg-slate-50 text-heading hover:border-brand-border'
                }`}
              >
                <span
                  className={`block font-bold ${
                    opt.id === 'sm'
                      ? 'text-base'
                      : opt.id === 'md'
                      ? 'text-xl'
                      : 'text-2xl'
                  }`}
                >
                  {opt.sample}
                </span>
                <span className="mt-1 block text-xs font-semibold">
                  {opt.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Data controls */}
        <div className="card-surface space-y-4 p-6">
          <h2 className="text-[15px] font-bold text-heading">
            சேமிக்கப்பட்ட தரவு (இந்தக் கருவி மட்டும்)
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleClearBookmarks}
              className="press-feedback tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-slate-50 px-4 text-sm font-semibold text-heading hover:border-warning"
            >
              <Bookmark className="h-4 w-4 text-warning" />
              Bookmarks நீக்கு
            </button>
            <button
              type="button"
              onClick={handleClearProgress}
              className="press-feedback tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-danger-border bg-danger-soft/60 px-4 text-sm font-semibold text-danger-dark hover:bg-danger-soft"
            >
              <RotateCcw className="h-4 w-4" />
              முன்னேற்றத்தை மீட்டமை
            </button>
          </div>
        </div>

        {/* Admin link */}
        <Link
          to="/admin"
          className="card-interactive flex items-center justify-between gap-4 p-5"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-heading text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-heading">Admin Panel</p>
              <p className="text-xs text-subtle">
                ஆசிரியர் / நிர்வாகி பாடப்பொருள் மேலாண்மை (Supabase Auth)
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-brand">திற →</span>
        </Link>
      </div>
    </AppShell>
  );
}
