import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { AppShell } from '../components/AppShell';
import { BoldBullets } from '../components/BoldBullets';
import type {
  BulkQuestionInput,
  Chapter,
  MarkType,
  Question,
} from '../types';

const BULK_EXAMPLE = `[
  {
    "mark_type": "1m",
    "question_ta": "கேள்வி இங்கே...",
    "options_ta": ["விடை அ", "விடை ஆ", "விடை இ", "விடை ஈ"],
    "correct_option": 0,
    "answer_ta": "**விடை அ**",
    "is_important": true
  },
  {
    "mark_type": "2m",
    "question_ta": "2 மதிப்பெண் கேள்வி...",
    "answer_ta": "முதல் **முக்கியக் குறிப்பு**.\\nஇரண்டாம் **முக்கியக் குறிப்பு**.",
    "is_important": false
  }
]`;

function validateBulkPayload(raw: string): {
  items?: BulkQuestionInput[];
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: 'செல்லுபடியாகாத JSON வடிவம்.' };
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    return { error: 'JSON ஒரு பட்டியலாக (array) இருக்க வேண்டும்.' };
  }

  const items: BulkQuestionInput[] = [];
  for (let i = 0; i < parsed.length; i += 1) {
    const row = parsed[i] as Record<string, unknown>;
    const rowNum = i + 1;
    const mark = row?.mark_type;
    if (mark !== '1m' && mark !== '2m' && mark !== '5m') {
      return {
        error: `வரிசை ${rowNum}: mark_type "1m", "2m" அல்லது "5m" ஆக இருக்க வேண்டும்.`,
      };
    }
    if (typeof row.question_ta !== 'string' || !row.question_ta.trim()) {
      return { error: `வரிசை ${rowNum}: question_ta தேவை.` };
    }

    if (mark === '1m') {
      if (
        !Array.isArray(row.options_ta) ||
        row.options_ta.length !== 4 ||
        row.options_ta.some((o) => typeof o !== 'string' || !o.trim())
      ) {
        return {
          error: `வரிசை ${rowNum}: 1M கேள்விக்கு 4 options_ta தேவை.`,
        };
      }
      if (
        typeof row.correct_option !== 'number' ||
        row.correct_option < 0 ||
        row.correct_option > 3
      ) {
        return {
          error: `வரிசை ${rowNum}: correct_option 0 முதல் 3 வரை இருக்க வேண்டும்.`,
        };
      }
      const answerText =
        typeof row.answer_ta === 'string' && row.answer_ta.trim()
          ? row.answer_ta.trim()
          : (row.options_ta[row.correct_option] as string).trim();
      items.push({
        mark_type: '1m',
        question_ta: row.question_ta.trim(),
        options_ta: (row.options_ta as string[]).map((o) => o.trim()),
        correct_option: row.correct_option,
        answer_ta: answerText,
        is_important: Boolean(row.is_important),
        sort_order:
          typeof row.sort_order === 'number' ? row.sort_order : rowNum,
      });
    } else {
      if (typeof row.answer_ta !== 'string' || !row.answer_ta.trim()) {
        return { error: `வரிசை ${rowNum}: answer_ta தேவை.` };
      }
      items.push({
        mark_type: mark,
        question_ta: row.question_ta.trim(),
        options_ta: null,
        correct_option: null,
        answer_ta: row.answer_ta.trim(),
        is_important: Boolean(row.is_important),
        sort_order:
          typeof row.sort_order === 'number' ? row.sort_order : rowNum,
      });
    }
  }

  return { items };
}

export function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Login form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Admin workspace
  const [tab, setTab] = useState<'chapters' | 'questions'>('chapters');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [markFilter, setMarkFilter] = useState<'all' | MarkType>('all');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  // Chapter form
  const [chNo, setChNo] = useState('');
  const [chTitle, setChTitle] = useState('');
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);

  // Question form
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qMark, setQMark] = useState<MarkType>('1m');
  const [qText, setQText] = useState('');
  const [qOptions, setQOptions] = useState<string[]>(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState<number>(0);
  const [qAnswer, setQAnswer] = useState('');
  const [qImportant, setQImportant] = useState(false);
  const [qOrder, setQOrder] = useState('0');

  // Bulk JSON import
  const [showBulk, setShowBulk] = useState(false);
  const [bulkJson, setBulkJson] = useState('');

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session && supabase) {
      void loadChapters();
    }
  }, [session]);

  useEffect(() => {
    if (session && supabase && selectedChapterId) {
      void loadQuestions(selectedChapterId);
    } else {
      setQuestions([]);
    }
  }, [session, selectedChapterId]);

  async function loadChapters() {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('chapters')
      .select('id, chapter_no, title_ta, created_at')
      .order('chapter_no', { ascending: true });
    if (error) {
      setNotice({ type: 'err', text: error.message });
      return;
    }
    const list = (data ?? []) as Chapter[];
    setChapters(list);
    if (!selectedChapterId && list.length > 0) {
      setSelectedChapterId(list[0].id);
    } else if (
      selectedChapterId &&
      !list.some((c) => c.id === selectedChapterId)
    ) {
      setSelectedChapterId(list[0]?.id ?? '');
    }
  }

  async function loadQuestions(chapterId: string) {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .eq('chapter_id', chapterId)
      .order('mark_type', { ascending: true })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) {
      setNotice({ type: 'err', text: error.message });
      return;
    }
    setQuestions((data ?? []) as Question[]);
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setAuthError(null);
    setAuthLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setAuthLoading(false);
    if (error) {
      setAuthError('உள்நுழைவு தோல்வி. மின்னஞ்சல் / கடவுச்சொல்லைச் சரிபார்க்கவும்.');
    }
  }

  async function handleLogout() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setNotice(null);
  }

  function resetChapterForm() {
    setEditingChapterId(null);
    setChNo('');
    setChTitle('');
  }

  async function handleSaveChapter(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const num = Number(chNo);
    if (!Number.isInteger(num) || num < 1 || !chTitle.trim()) {
      setNotice({
        type: 'err',
        text: 'பாட எண் மற்றும் தமிழ் தலைப்பு தேவை.',
      });
      return;
    }
    setBusy(true);
    setNotice(null);

    if (editingChapterId) {
      const { error } = await supabase
        .from('chapters')
        .update({ chapter_no: num, title_ta: chTitle.trim() })
        .eq('id', editingChapterId);
      setBusy(false);
      if (error) {
        setNotice({ type: 'err', text: error.message });
        return;
      }
      setNotice({ type: 'ok', text: 'பாடம் புதுப்பிக்கப்பட்டது.' });
    } else {
      const { data, error } = await supabase
        .from('chapters')
        .insert({ chapter_no: num, title_ta: chTitle.trim() })
        .select('id')
        .single();
      setBusy(false);
      if (error) {
        setNotice({ type: 'err', text: error.message });
        return;
      }
      if (data?.id) setSelectedChapterId(data.id);
      setNotice({ type: 'ok', text: 'புதிய பாடம் சேர்க்கப்பட்டது.' });
    }

    resetChapterForm();
    await loadChapters();
  }

  async function handleDeleteChapter(ch: Chapter) {
    if (!supabase) return;
    const ok = window.confirm(
      `பாடம் ${ch.chapter_no} ("${ch.title_ta}") மற்றும் அதிலுள்ள அனைத்துக் கேள்விகளையும் நீக்கவா?`
    );
    if (!ok) return;
    setBusy(true);
    const { error } = await supabase.from('chapters').delete().eq('id', ch.id);
    setBusy(false);
    if (error) {
      setNotice({ type: 'err', text: error.message });
      return;
    }
    if (editingChapterId === ch.id) resetChapterForm();
    setNotice({ type: 'ok', text: 'பாடம் நீக்கப்பட்டது.' });
    await loadChapters();
  }

  function resetQuestionForm() {
    setEditingQuestionId(null);
    setQText('');
    setQOptions(['', '', '', '']);
    setQCorrect(0);
    setQAnswer('');
    setQImportant(false);
    setQOrder('0');
  }

  function startEditQuestion(q: Question) {
    setEditingQuestionId(q.id);
    setQMark(q.mark_type);
    setQText(q.question_ta);
    setQOptions(
      Array.isArray(q.options_ta) && q.options_ta.length === 4
        ? [...q.options_ta]
        : ['', '', '', '']
    );
    setQCorrect(typeof q.correct_option === 'number' ? q.correct_option : 0);
    setQAnswer(q.answer_ta);
    setQImportant(q.is_important);
    setQOrder(String(q.sort_order ?? 0));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveQuestion(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !selectedChapterId) {
      setNotice({ type: 'err', text: 'முதலில் ஒரு பாடத்தைத் தேர்வு செய்.' });
      return;
    }
    if (!qText.trim()) {
      setNotice({ type: 'err', text: 'கேள்வியை உள்ளிடவும்.' });
      return;
    }

    let optionsPayload: string[] | null = null;
    let correctPayload: number | null = null;
    let answerPayload = qAnswer.trim();

    if (qMark === '1m') {
      const cleaned = qOptions.map((o) => o.trim());
      if (cleaned.some((o) => !o)) {
        setNotice({ type: 'err', text: '4 விருப்பங்களையும் (options) நிரப்பவும்.' });
        return;
      }
      optionsPayload = cleaned;
      correctPayload = qCorrect;
      if (!answerPayload) {
        answerPayload = cleaned[qCorrect];
      }
    } else if (!answerPayload) {
      setNotice({
        type: 'err',
        text: 'விடைக் குறிப்புகளை (bullet points) உள்ளிடவும்.',
      });
      return;
    }

    const payload = {
      chapter_id: selectedChapterId,
      mark_type: qMark,
      question_ta: qText.trim(),
      options_ta: optionsPayload,
      correct_option: correctPayload,
      answer_ta: answerPayload,
      is_important: qImportant,
      sort_order: Number(qOrder) || 0,
    };

    setBusy(true);
    setNotice(null);

    if (editingQuestionId) {
      const { error } = await supabase
        .from('questions')
        .update(payload)
        .eq('id', editingQuestionId);
      setBusy(false);
      if (error) {
        setNotice({ type: 'err', text: error.message });
        return;
      }
      setNotice({ type: 'ok', text: 'கேள்வி புதுப்பிக்கப்பட்டது.' });
    } else {
      const { error } = await supabase.from('questions').insert(payload);
      setBusy(false);
      if (error) {
        setNotice({ type: 'err', text: error.message });
        return;
      }
      setNotice({ type: 'ok', text: 'கேள்வி சேர்க்கப்பட்டது.' });
    }

    resetQuestionForm();
    await loadQuestions(selectedChapterId);
  }

  async function handleDeleteQuestion(q: Question) {
    if (!supabase || !selectedChapterId) return;
    const ok = window.confirm('இந்தக் கேள்வியை நீக்கவா?');
    if (!ok) return;
    setBusy(true);
    const { error } = await supabase.from('questions').delete().eq('id', q.id);
    setBusy(false);
    if (error) {
      setNotice({ type: 'err', text: error.message });
      return;
    }
    if (editingQuestionId === q.id) resetQuestionForm();
    setNotice({ type: 'ok', text: 'கேள்வி நீக்கப்பட்டது.' });
    await loadQuestions(selectedChapterId);
  }

  async function handleBulkImport() {
    if (!supabase || !selectedChapterId) {
      setNotice({ type: 'err', text: 'முதலில் ஒரு பாடத்தைத் தேர்வு செய்.' });
      return;
    }
    const check = validateBulkPayload(bulkJson);
    if (check.error || !check.items) {
      setNotice({ type: 'err', text: check.error ?? 'JSON பிழை.' });
      return;
    }

    const rows = check.items.map((item) => ({
      chapter_id: selectedChapterId,
      mark_type: item.mark_type,
      question_ta: item.question_ta,
      options_ta: item.options_ta ?? null,
      correct_option: item.correct_option ?? null,
      answer_ta: item.answer_ta,
      is_important: Boolean(item.is_important),
      sort_order: item.sort_order ?? 0,
    }));

    setBusy(true);
    setNotice(null);
    const { error } = await supabase.from('questions').insert(rows);
    setBusy(false);
    if (error) {
      setNotice({ type: 'err', text: error.message });
      return;
    }
    setBulkJson('');
    setShowBulk(false);
    setNotice({
      type: 'ok',
      text: `${rows.length} கேள்விகள் வெற்றிகரமாகச் சேர்க்கப்பட்டன!`,
    });
    await loadQuestions(selectedChapterId);
  }

  const visibleQuestions =
    markFilter === 'all'
      ? questions
      : questions.filter((q) => q.mark_type === markFilter);

  if (!isSupabaseConfigured) {
    return (
      <AppShell breadcrumbCurrent="Admin">
        <div className="mx-auto max-w-2xl py-4">
          <div className="card-surface p-6 sm:p-8">
            <h1 className="text-xl font-bold text-heading">Admin அமைப்பு தேவை</h1>
            <p className="mt-2 text-sm text-subtle">
              நேரடியாகக் கேள்விகளைப் பதிவேற்ற Supabase இணைக்க வேண்டும் (தற்போது 12 பாடங்களின் 395 வினாக்களும் பயன்பாட்டில் இணைக்கப்பட்டுள்ளன):
            </p>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-heading">
              <li>
                <strong>supabase.com</strong> தளத்தில் இலவச project உருவாக்கவும்.
              </li>
              <li>
                SQL Editor-ல்{' '}
                <code className="rounded border border-line bg-slate-50 px-1.5 py-0.5 text-xs">
                  supabase/schema.sql
                </code>{' '}
                மற்றும்{' '}
                <code className="rounded border border-line bg-slate-50 px-1.5 py-0.5 text-xs">
                  supabase/seed.sql
                </code>{' '}
                கோப்புகளை இயக்கவும்.
              </li>
              <li>
                Authentication → Users-ல் ஒரு Admin மின்னஞ்சல் மற்றும் கடவுச்சொல் உருவாக்கவும்.
              </li>
              <li>
                <code className="rounded border border-line bg-slate-50 px-1.5 py-0.5 text-xs">
                  frontend/.env
                </code>{' '}
                கோப்பில் <code>VITE_SUPABASE_URL</code> மற்றும்{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> சேர்த்து மீண்டும் இயக்கவும்.
              </li>
            </ol>
            <Link
              to="/"
              className="btn-primary tap-target mt-6 inline-flex items-center rounded-xl px-5 text-sm font-semibold"
            >
              Dashboard-க்குத் திரும்பு
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!authReady) {
    return (
      <AppShell breadcrumbCurrent="Admin">
        <div className="py-12 text-center text-subtle">சரிபார்க்கப்படுகிறது...</div>
      </AppShell>
    );
  }

  if (!session) {
    return (
      <AppShell breadcrumbCurrent="Admin">
        <div className="mx-auto max-w-md py-6">
          <form onSubmit={handleLogin} className="card-surface space-y-4 p-6 sm:p-8">
            <div>
              <h1 className="text-xl font-bold text-heading">Admin உள்நுழைவு</h1>
              <p className="mt-1 text-xs text-subtle">
                பாடங்கள் மற்றும் கேள்விகளைச் சேர்க்க/திருத்த மட்டும்
              </p>
            </div>
            {authError && (
              <div className="rounded-xl border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger-dark">
                {authError}
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-heading">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="tap-target w-full rounded-xl border border-line bg-slate-50 px-3 text-sm text-heading focus:border-brand focus:bg-white focus:outline-none"
                placeholder="admin@example.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-heading">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="tap-target w-full rounded-xl border border-line bg-slate-50 px-3 text-sm text-heading focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="btn-primary tap-target w-full rounded-xl text-sm font-semibold disabled:opacity-60"
            >
              {authLoading ? 'உள்நுழைகிறது...' : 'உள்நுழைக'}
            </button>
          </form>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell breadcrumbCurrent="Admin">
    <div className="mx-auto max-w-4xl pb-12">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/"
            className="text-xs font-semibold text-teal hover:underline"
          >
            ← மாணவர் பக்கம்
          </Link>
          <h1 className="text-xl font-bold text-ink">
            Admin · பாடப்பொருள் மேலாண்மை
          </h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="tap-target rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-muted hover:border-warn hover:text-warn"
        >
          வெளியேறு
        </button>
      </header>

      {notice && (
        <div
          className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'ok'
              ? 'border-ok/30 bg-ok-soft text-ok'
              : 'border-warn/30 bg-warn-soft text-warn'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Admin Tabs */}
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface p-1">
        <button
          type="button"
          onClick={() => setTab('chapters')}
          className={`tap-target rounded-lg text-sm font-semibold ${
            tab === 'chapters' ? 'bg-teal text-white' : 'text-muted hover:text-ink'
          }`}
        >
          பாடங்கள் ({chapters.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('questions')}
          className={`tap-target rounded-lg text-sm font-semibold ${
            tab === 'questions' ? 'bg-teal text-white' : 'text-muted hover:text-ink'
          }`}
        >
          கேள்விகள் ({questions.length})
        </button>
      </div>

      {tab === 'chapters' && (
        <div className="space-y-5">
          <form onSubmit={handleSaveChapter} className="card-surface p-5 space-y-4">
            <h2 className="text-base font-bold text-ink">
              {editingChapterId ? 'பாடத்தைத் திருத்து' : 'புதிய பாடம் சேர்'}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-muted">
                  பாட எண்
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={chNo}
                  onChange={(e) => setChNo(e.target.value)}
                  className="tap-target w-full rounded-xl border border-border bg-paper px-3 text-sm focus:border-teal focus:outline-none"
                  placeholder="1"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold text-muted">
                  தமிழ் தலைப்பு
                </label>
                <input
                  type="text"
                  required
                  value={chTitle}
                  onChange={(e) => setChTitle(e.target.value)}
                  className="tap-target w-full rounded-xl border border-border bg-paper px-3 text-sm focus:border-teal focus:outline-none"
                  placeholder="பேரியல் பொருளியல் ஓர் அறிமுகம்"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="tap-target rounded-xl bg-teal px-5 text-sm font-semibold text-white hover:bg-teal-dark disabled:opacity-60"
              >
                {editingChapterId ? 'புதுப்பி' : 'சேர்'}
              </button>
              {editingChapterId && (
                <button
                  type="button"
                  onClick={resetChapterForm}
                  className="tap-target rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-muted"
                >
                  ரத்து
                </button>
              )}
            </div>
          </form>

          <div className="space-y-2.5">
            {chapters.length === 0 ? (
              <div className="card-surface p-5 text-center text-sm text-muted">
                இன்னும் பாடங்கள் இல்லை. மேலே முதல் பாடத்தைச் சேர்க்கவும்.
              </div>
            ) : (
              chapters.map((ch) => (
                <div
                  key={ch.id}
                  className="card-surface flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-semibold text-teal">
                      பாடம் {ch.chapter_no}
                    </span>
                    <p className="text-[16px] font-semibold text-ink">
                      {ch.title_ta}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedChapterId(ch.id);
                        setTab('questions');
                      }}
                      className="rounded-lg border border-teal bg-teal-soft px-3 py-1.5 text-xs font-semibold text-teal"
                    >
                      கேள்விகள்
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingChapterId(ch.id);
                        setChNo(String(ch.chapter_no));
                        setChTitle(ch.title_ta);
                      }}
                      className="rounded-lg border border-border bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
                    >
                      திருத்து
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteChapter(ch)}
                      className="rounded-lg border border-warn/30 bg-warn-soft px-3 py-1.5 text-xs font-semibold text-warn"
                    >
                      நீக்கு
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'questions' && (
        <div className="space-y-5">
          {/* Chapter picker + Bulk toggle */}
          <div className="card-surface flex flex-wrap items-end justify-between gap-3 p-4">
            <div className="min-w-[220px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-muted">
                பாடம் தேர்வு செய்
              </label>
              <select
                value={selectedChapterId}
                onChange={(e) => {
                  setSelectedChapterId(e.target.value);
                  resetQuestionForm();
                }}
                className="tap-target w-full rounded-xl border border-border bg-paper px-3 text-sm text-ink focus:border-teal focus:outline-none"
              >
                {chapters.length === 0 && (
                  <option value="">முதலில் பாடம் சேர்க்கவும்</option>
                )}
                {chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    பாடம் {ch.chapter_no} — {ch.title_ta}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowBulk((v) => !v)}
              disabled={!selectedChapterId}
              className="tap-target rounded-xl border border-teal bg-teal-soft px-4 text-xs font-semibold text-teal disabled:opacity-50"
            >
              {showBulk ? 'Bulk JSON மூடு' : 'Bulk JSON Import'}
            </button>
          </div>

          {showBulk && selectedChapterId && (
            <div className="card-surface p-5 space-y-3">
              <h2 className="text-base font-bold text-ink">
                Bulk JSON Import (தேர்ந்தெடுத்த பாடத்திற்கு)
              </h2>
              <p className="text-xs text-muted">
                2M/5M விடைகளில் ஒவ்வொரு வரியும் ஒரு bullet point ஆகக் காட்டப்படும்.
                முக்கிய வார்த்தைகளை <code className="text-ink">**தடித்த எழுத்தில்**</code>{' '}
                வைக்கவும்.
              </p>
              <textarea
                rows={8}
                value={bulkJson}
                onChange={(e) => setBulkJson(e.target.value)}
                placeholder={BULK_EXAMPLE}
                className="w-full rounded-xl border border-border bg-paper p-3 font-mono text-xs text-ink focus:border-teal focus:outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy || !bulkJson.trim()}
                  onClick={handleBulkImport}
                  className="tap-target rounded-xl bg-teal px-5 text-sm font-semibold text-white hover:bg-teal-dark disabled:opacity-50"
                >
                  அனைத்தையும் சேர்
                </button>
                <button
                  type="button"
                  onClick={() => setBulkJson(BULK_EXAMPLE)}
                  className="tap-target rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-muted"
                >
                  மாதிரி JSON நிரப்பு
                </button>
              </div>
            </div>
          )}

          {/* Add / Edit Question Form */}
          {selectedChapterId && (
            <form
              onSubmit={handleSaveQuestion}
              className="card-surface p-5 space-y-4"
            >
              <h2 className="text-base font-bold text-ink">
                {editingQuestionId ? 'கேள்வியைத் திருத்து' : 'புதிய கேள்வி சேர்'}
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-muted">
                    மதிப்பெண் வகை
                  </label>
                  <select
                    value={qMark}
                    onChange={(e) => setQMark(e.target.value as MarkType)}
                    className="tap-target w-full rounded-xl border border-border bg-paper px-3 text-sm focus:border-teal focus:outline-none"
                  >
                    <option value="1m">1 மதிப்பெண் · 1M (MCQ)</option>
                    <option value="2m">2 மதிப்பெண் · 2M (Card)</option>
                    <option value="5m">5 மதிப்பெண் · 5M (Card)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-muted">
                    வரிசை எண்
                  </label>
                  <input
                    type="number"
                    value={qOrder}
                    onChange={(e) => setQOrder(e.target.value)}
                    className="tap-target w-full rounded-xl border border-border bg-paper px-3 text-sm focus:border-teal focus:outline-none"
                  />
                </div>
                <label className="flex items-center gap-2 self-end rounded-xl border border-imp/40 bg-imp-soft px-3 py-3 text-xs font-semibold text-imp cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qImportant}
                    onChange={(e) => setQImportant(e.target.checked)}
                    className="h-4 w-4 accent-[#92400E]"
                  />
                  முக்கியம் / Repeated
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-muted">
                  கேள்வி (தமிழில்)
                </label>
                <textarea
                  rows={2}
                  required
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  className="w-full rounded-xl border border-border bg-paper p-3 text-sm text-ink focus:border-teal focus:outline-none"
                  placeholder="கேள்வியை இங்கே தட்டச்சு செய்க..."
                />
              </div>

              {qMark === '1m' && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-muted">
                    4 விருப்பங்கள் (சரியான விடையைத் தேர்வு செய்):
                  </p>
                  {qOptions.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correctOption"
                        checked={qCorrect === i}
                        onChange={() => setQCorrect(i)}
                        className="h-4 w-4 accent-teal"
                        aria-label={`Option ${i + 1} correct`}
                      />
                      <input
                        type="text"
                        required
                        value={opt}
                        onChange={(e) => {
                          const next = [...qOptions];
                          next[i] = e.target.value;
                          setQOptions(next);
                        }}
                        placeholder={`விருப்பம் ${i + 1}`}
                        className="tap-target flex-1 rounded-xl border border-border bg-paper px-3 text-sm focus:border-teal focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-muted">
                  {qMark === '1m'
                    ? 'அட்டை விடை (விருப்பத்தேர்வு — காலியாக விட்டால் சரியான விருப்பமே வரும்)'
                    : 'விடைக் குறிப்புகள் (ஒவ்வொரு வரியும் ஒரு bullet point; **முக்கிய வார்த்தை** தடித்துக் காட்டும்)'}
                </label>
                <textarea
                  rows={qMark === '1m' ? 2 : 5}
                  value={qAnswer}
                  onChange={(e) => setQAnswer(e.target.value)}
                  className="w-full rounded-xl border border-border bg-paper p-3 text-sm text-ink focus:border-teal focus:outline-none"
                  placeholder={
                    qMark === '1m'
                      ? '**சரியான விடை** சுருக்கமாக...'
                      : 'முதல் **முக்கியக் குறிப்பு**.\nஇரண்டாம் **முக்கியக் குறிப்பு**.'
                  }
                />
              </div>

              {qMark !== '1m' && qAnswer.trim() && (
                <div className="rounded-xl border border-border bg-paper p-4">
                  <p className="mb-2 text-xs font-semibold text-muted">
                    மாணவருக்குத் தோன்றும் முன்னோட்டம்:
                  </p>
                  <BoldBullets text={qAnswer} />
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="tap-target rounded-xl bg-teal px-5 text-sm font-semibold text-white hover:bg-teal-dark disabled:opacity-60"
                >
                  {editingQuestionId ? 'புதுப்பி' : 'கேள்வியைச் சேர்'}
                </button>
                {editingQuestionId && (
                  <button
                    type="button"
                    onClick={resetQuestionForm}
                    className="tap-target rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-muted"
                  >
                    ரத்து
                  </button>
                )}
              </div>
            </form>
          )}

          {/* Question List */}
          {selectedChapterId && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {(['all', '1m', '2m', '5m'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMarkFilter(m)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      markFilter === m
                        ? 'border-teal bg-teal-soft text-teal'
                        : 'border-border bg-surface text-muted'
                    }`}
                  >
                    {m === 'all'
                      ? `அனைத்தும் (${questions.length})`
                      : `${m.toUpperCase()} (${
                          questions.filter((q) => q.mark_type === m).length
                        })`}
                  </button>
                ))}
              </div>

              {visibleQuestions.length === 0 ? (
                <div className="card-surface p-5 text-center text-sm text-muted">
                  இந்தப் பிரிவில் கேள்விகள் இல்லை.
                </div>
              ) : (
                visibleQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap gap-1.5">
                        <span className="rounded bg-teal-soft px-2 py-0.5 text-[11px] font-bold text-teal">
                          {q.mark_type.toUpperCase()}
                        </span>
                        {q.is_important && (
                          <span className="rounded bg-imp-soft px-2 py-0.5 text-[11px] font-semibold text-imp">
                            முக்கியம்
                          </span>
                        )}
                      </div>
                      <p className="text-[15px] font-semibold text-ink">
                        {q.question_ta}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => startEditQuestion(q)}
                        className="rounded-lg border border-border bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
                      >
                        திருத்து
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q)}
                        className="rounded-lg border border-warn/30 bg-warn-soft px-3 py-1.5 text-xs font-semibold text-warn"
                      >
                        நீக்கு
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
    </AppShell>
  );
}
