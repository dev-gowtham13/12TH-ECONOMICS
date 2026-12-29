import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  X,
  AlignLeft,
  FileStack,
} from 'lucide-react';
import { applyFontSize, loadBookmarks, loadPrefs } from '../lib/progress';
import { useAuth } from '../context/AuthContext';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  matchPrefix?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'MAIN MENU',
    items: [
      { to: '/', label: 'Dashboard', icon: <LayoutDashboard className="h-[18px] w-[18px]" /> },
      {
        to: '/chapters',
        label: 'பாடங்கள்',
        icon: <BookOpen className="h-[18px] w-[18px]" />,
        matchPrefix: '/chapter',
      },
      {
        to: '/materials',
        label: 'படிப்புப் பொருட்கள்',
        icon: <FileText className="h-[18px] w-[18px]" />,
      },
    ],
  },
  {
    title: 'QUESTION PRACTICE',
    items: [
      {
        to: '/practice/1m',
        label: '1 மதிப்பெண் வினாக்கள்',
        icon: <ListChecks className="h-[18px] w-[18px]" />,
      },
      {
        to: '/practice/2m',
        label: '2 மதிப்பெண் வினாக்கள்',
        icon: <AlignLeft className="h-[18px] w-[18px]" />,
      },
      {
        to: '/practice/5m',
        label: '5 மதிப்பெண் வினாக்கள்',
        icon: <FileStack className="h-[18px] w-[18px]" />,
      },
      {
        to: '/tests',
        label: 'Practice Tests',
        icon: <ClipboardCheck className="h-[18px] w-[18px]" />,
      },
    ],
  },
  {
    title: 'MY LEARNING',
    items: [
      {
        to: '/bookmarks',
        label: 'முக்கியமான வினாக்கள்',
        icon: <Bookmark className="h-[18px] w-[18px]" />,
      },
      {
        to: '/progress',
        label: 'My Progress',
        icon: <BarChart3 className="h-[18px] w-[18px]" />,
      },
    ],
  },
  {
    title: 'OTHER',
    items: [
      {
        to: '/settings',
        label: 'Settings',
        icon: <Settings className="h-[18px] w-[18px]" />,
      },
    ],
  },
];

function resolveBreadcrumb(pathname: string): { section: string; current: string } {
  if (pathname === '/') return { section: 'Home', current: 'Dashboard' };
  if (pathname === '/chapters') return { section: 'Main Menu', current: 'பாடங்கள்' };
  if (pathname.startsWith('/chapter/')) return { section: 'பாடங்கள்', current: 'பயிற்சி' };
  if (pathname === '/materials') return { section: 'Main Menu', current: 'படிப்புப் பொருட்கள்' };
  if (pathname === '/practice/1m') return { section: 'Practice', current: '1 மதிப்பெண் வினாக்கள்' };
  if (pathname === '/practice/2m') return { section: 'Practice', current: '2 மதிப்பெண் வினாக்கள்' };
  if (pathname === '/practice/5m') return { section: 'Practice', current: '5 மதிப்பெண் வினாக்கள்' };
  if (pathname === '/tests') return { section: 'Practice', current: 'Practice Tests' };
  if (pathname === '/bookmarks') return { section: 'My Learning', current: 'முக்கியமான வினாக்கள்' };
  if (pathname === '/progress') return { section: 'My Learning', current: 'My Progress' };
  if (pathname === '/settings') return { section: 'Other', current: 'Settings' };
  if (pathname === '/admin') return { section: 'Admin', current: 'பாடப்பொருள் மேலாண்மை' };
  return { section: 'Home', current: 'Dashboard' };
}

const SIDEBAR_KEY = 'tn12_econ_sidebar_collapsed_v1';

interface AppShellProps {
  children: ReactNode;
  breadcrumbCurrent?: string;
}

export function AppShell({ children, breadcrumbCurrent }: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [bookmarkCount, setBookmarkCount] = useState(() => loadBookmarks().length);
  const [studentName, setStudentName] = useState(() => loadPrefs().studentName);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefs = loadPrefs();
    applyFontSize(prefs.fontSize);
    setStudentName(prefs.studentName);
    setBookmarkCount(loadBookmarks().length);
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleCustomSync() {
      const prefs = loadPrefs();
      setStudentName(prefs.studentName);
      setBookmarkCount(loadBookmarks().length);
    }
    window.addEventListener('storage', handleCustomSync);
    window.addEventListener('tn12-prefs-updated', handleCustomSync);
    window.addEventListener('tn12-bookmarks-updated', handleCustomSync);
    return () => {
      window.removeEventListener('storage', handleCustomSync);
      window.removeEventListener('tn12-prefs-updated', handleCustomSync);
      window.removeEventListener('tn12-bookmarks-updated', handleCustomSync);
    };
  }, []);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const q = searchValue.trim();
    if (!q) {
      navigate('/chapters');
      return;
    }
    navigate(`/chapters?q=${encodeURIComponent(q)}`);
  }

  const { user, logout } = useAuth();

  async function handleLogout() {
    setProfileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  const crumb = resolveBreadcrumb(location.pathname);
  const displayName = user?.fullName?.trim() || studentName.trim() || 'மாணவர்';
  const initial = displayName.charAt(0).toUpperCase();

  function renderSidebarContent(isMobileDrawer = false) {
    const isNarrow = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col bg-[#0C1B48] text-white">
        {/* Brand mark */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-white/10 ${
            isNarrow ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#62A7EA] text-[#0C1B48] shadow-md shadow-[#62A7EA]/25">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!isNarrow && (
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-[15px] font-bold tracking-tight text-white">
                  பொருளியல் <span className="text-[#F7EA1E]">12</span>
                </span>
                <span className="block truncate text-[11px] font-medium text-[#93C5FD]">
                  தமிழ் வழி · TN Board
                </span>
              </div>
            )}
          </Link>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#93C5FD] hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation groups */}
        <nav
          aria-label="Main navigation"
          className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-5"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!isNarrow && (
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-[#93C5FD]/60">
                  {group.title}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const isPrefixMatch =
                    item.matchPrefix &&
                    location.pathname.startsWith(item.matchPrefix) &&
                    item.to === '/chapters';

                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        title={isNarrow ? item.label : undefined}
                        className={({ isActive }) => {
                          const active = isActive || Boolean(isPrefixMatch);
                          return `group relative flex items-center rounded-xl transition-all duration-150 ${
                            isNarrow
                              ? 'mx-auto h-11 w-11 justify-center'
                              : 'gap-3 px-3 py-2.5 text-[13.5px] font-medium'
                          } ${
                            active
                              ? 'bg-[#62A7EA] font-bold text-[#0C1B48] shadow-sm'
                              : 'text-white/85 hover:bg-white/10 hover:text-white'
                          }`;
                        }}
                      >
                        <span className="shrink-0">{item.icon}</span>
                        {!isNarrow && (
                          <span className="truncate">{item.label}</span>
                        )}
                        {!isNarrow &&
                          item.to === '/bookmarks' &&
                          bookmarkCount > 0 && (
                            <span className="ml-auto rounded-full bg-[#F7EA1E] px-2 py-0.5 text-[10px] font-extrabold text-[#0C1B48]">
                              {bookmarkCount}
                            </span>
                          )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom quick card + collapse button */}
        <div className="shrink-0 border-t border-white/10 p-3 space-y-2">
          {!isNarrow && (
            <Link
              to="/admin"
              className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white/80 transition-colors hover:border-[#62A7EA]/40 hover:bg-white/10 hover:text-white"
            >
              <ShieldCheck className="h-4 w-4 text-[#F7EA1E]" />
              <span>Admin Panel</span>
            </Link>
          )}
          {!isMobileDrawer && (
            <button
              type="button"
              onClick={toggleCollapsed}
              title={isNarrow ? 'பட்டியை விரிவாக்கு' : 'பட்டியைச் சுருக்கு'}
              className={`flex w-full items-center rounded-xl border border-white/10 py-2 text-xs font-medium text-[#93C5FD] transition-colors hover:bg-white/10 hover:text-white ${
                isNarrow ? 'justify-center px-0' : 'justify-between px-3'
              }`}
            >
              {!isNarrow && <span>Collapse</span>}
              {isNarrow ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#EFF6FF] text-[#0C1B48]">
      {/* Desktop fixed left sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 252 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="fixed inset-y-0 left-0 z-30 hidden lg:block overflow-hidden"
      >
        {renderSidebarContent(false)}
      </motion.aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              type="button"
              aria-label="Close navigation overlay"
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#0C1B48]/60 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: -264 }}
              animate={{ x: 0 }}
              exit={{ x: -264 }}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              className="relative z-10 w-[264px] max-w-[82vw] shadow-2xl"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main layout column */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-[margin] duration-200 ease-out ${
          collapsed ? 'lg:ml-[76px]' : 'lg:ml-[252px]'
        }`}
      >
        {/* Top navigation bar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-heading hover:border-brand-border hover:text-brand lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 text-xs text-subtle"
              >
                <span className="hidden truncate sm:inline">{crumb.section}</span>
                <span className="hidden text-slate-300 sm:inline">/</span>
                <span className="truncate font-semibold text-heading">
                  {breadcrumbCurrent ?? crumb.current}
                </span>
              </nav>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden md:block"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="பாடம் தேடு..."
                className="h-9 w-56 rounded-xl border border-line bg-slate-50 pl-9 pr-3 text-sm text-heading placeholder:text-slate-400 transition-all focus:w-64 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/15 lg:w-64"
              />
            </form>

            <Link
              to="/bookmarks"
              title="முக்கியமான வினாக்கள் & புக்மார்க்குகள்"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-white text-subtle transition-colors hover:border-brand-border hover:text-brand"
            >
              <Sparkles className="h-4 w-4" />
              {bookmarkCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-warning px-1 text-[9px] font-bold text-white">
                  {bookmarkCount > 9 ? '9+' : bookmarkCount}
                </span>
              )}
            </Link>

            {/* Student profile dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-line bg-white py-1 pl-1 pr-2.5 transition-colors hover:border-brand-border"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0C1B48] text-xs font-bold text-[#F7EA1E]">
                  {initial}
                </span>
                <span className="hidden max-w-[110px] truncate text-xs font-semibold text-[#0C1B48] sm:block">
                  {displayName}
                </span>
              </button>

              {profileOpen && (
                <div className="card-surface animate-fade-up absolute right-0 mt-2 w-60 overflow-hidden p-1.5 shadow-xl">
                  <div className="border-b border-line px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-[#0C1B48]">
                      {displayName}
                    </p>
                    <p className="truncate text-[11px] text-subtle">
                      {user?.email || '12ஆம் வகுப்பு · தமிழ் வழி'}
                    </p>
                  </div>
                  <div className="py-1">
                    <Link
                      to="/progress"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#0C1B48] hover:bg-[#EFF6FF]"
                    >
                      <BarChart3 className="h-4 w-4 text-[#62A7EA]" />
                      My Progress
                    </Link>
                    <Link
                      to="/bookmarks"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#0C1B48] hover:bg-[#EFF6FF]"
                    >
                      <Bookmark className="h-4 w-4 text-warning" />
                      Bookmarks ({bookmarkCount})
                    </Link>
                    <Link
                      to="/settings"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#0C1B48] hover:bg-[#EFF6FF]"
                    >
                      <User className="h-4 w-4 text-subtle" />
                      Settings
                    </Link>
                    <Link
                      to="/admin"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#0C1B48] hover:bg-[#EFF6FF]"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#1D6FD6]" />
                      Admin Panel
                    </Link>
                    <div className="my-1 border-t border-line" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      வெளியேறு (Logout)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main scrollable page content */}
        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
