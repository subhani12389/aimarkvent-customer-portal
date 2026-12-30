import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CalendarHeart,
  CalendarPlus,
  ClipboardCheck,
  ExternalLink,
  FileSpreadsheet,
  FolderLock,
  Globe,
  HelpCircle,
  History,
  Home,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Scale,
  ShieldCheck,
  Store,
  UserCog,
  Wallet,
  X,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useLang } from '../../i18n/LangContext';
import { NotificationDrawer } from '../ui/NotificationDrawer';
import { ToranAccent } from './ToranAccent';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { t, lang, toggleLang } = useLang();
  const isTe = lang === 'te';
  const { user, isDemoMode, switchDemoRole, signOut } = useAuth();
  const { unreadCount, resetDemoData } = useData();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [profileMenuOpen]);

  const role = user?.role ?? 'customer';

  const customerNav = [
    { to: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard, iconColor: 'text-[#F59E0B]' },
    { to: '/book', label: t.nav.bookEvent, icon: CalendarPlus, iconColor: 'text-[#FB923C]' },
    { to: '/events', label: t.nav.myEvents, icon: CalendarHeart, iconColor: 'text-[#4ADE80]' },
    { to: '/budget', label: t.nav.budget, icon: Wallet, iconColor: 'text-[#FACC15]' },
    { to: '/quotations', label: t.nav.quotations, icon: FileSpreadsheet, iconColor: 'text-[#F97316]' },
    { to: '/documents', label: t.nav.documents, icon: FolderLock, iconColor: 'text-[#60A5FA]' },
    { to: '/permissions', label: t.nav.permissions, icon: ShieldCheck, iconColor: 'text-[#4ADE80]' },
    { to: '/history', label: t.nav.history, icon: History, iconColor: 'text-[#FACC15]' },
    { to: '/support', label: t.nav.support, icon: HelpCircle, iconColor: 'text-[#60A5FA]' },
  ];

  const mobilePrimary = [
    { to: '/dashboard', label: isTe ? 'హోమ్' : 'Home', icon: LayoutDashboard },
    { to: '/events', label: isTe ? 'ఈవెంట్లు' : 'Events', icon: CalendarHeart },
    { to: '/book', label: isTe ? 'బుక్' : 'Book', icon: CalendarPlus },
    { to: '/quotations', label: isTe ? 'కోట్స్' : 'Quotes', icon: FileSpreadsheet },
  ];

  const handleRoleToggle = (nextRole: 'customer' | 'vendor' | 'staff') => {
    switchDemoRole(nextRole);
    setMoreOpen(false);
    navigate(nextRole === 'vendor' ? '/vendor' : nextRole === 'staff' ? '/staff' : '/dashboard');
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const initialLetter = (user?.fullName?.trim()?.charAt(0) || 'A').toUpperCase();

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-canvas focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ink focus:shadow-lg"
      >
        {isTe ? 'ప్రధాన కంటెంట్‌కు వెళ్లండి' : 'Skip to main content'}
      </a>

      {/* Desktop Sidebar — Exact Uploaded AiMarkVent Dark Navy-Teal-Plum Festive Template */}
      <aside className="sidebar-focus toran-sidebar-bg hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 text-white select-none">
        <div className="h-1.5 w-full toran-ribbon shrink-0" aria-hidden="true" />
        <div className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-white shadow-md flex items-center justify-center shrink-0 p-1.5">
              <img src="/brand/icon.png" alt="AiMarkVent" className="w-full h-full object-contain" />
            </span>
            <div className="min-w-0">
              <p className="font-heading text-xl font-bold leading-none tracking-tight text-white">
                {t.brand}
              </p>
              <p className="text-xs text-white/75 mt-1 truncate">{t.brandTagline}</p>
            </div>
          </div>
          <div className="mt-3.5 ap-crest-dark rounded-xl px-2.5 py-2 flex items-center gap-2.5">
            <img
              src="/brand/ap-government-logo.webp"
              alt="Government of Andhra Pradesh emblem"
              className="w-8 h-8 rounded-full bg-white object-contain p-0.5 shrink-0 shadow-sm"
            />
            <div className="min-w-0 leading-tight">
              <p className="text-[9.5px] font-semibold uppercase tracking-wider text-turmeric/95 truncate">
                {isTe ? 'ఆంధ్రప్రదేశ్ ప్రభుత్వం' : 'Govt. of Andhra Pradesh'}
              </p>
              <p className="text-[11px] font-bold text-white truncate">
                {isTe ? 'ఎన్టీఆర్ జిల్లా పైలట్' : 'NTR District Pilot'}
              </p>
            </div>
          </div>
          <ToranAccent variant="light" showBars className="mt-3.5" />
        </div>

        <nav aria-label="Primary navigation" className="sidebar-scroll flex-1 overflow-y-auto px-3.5 py-2 space-y-1">
          {customerNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'toran-nav-active font-semibold'
                      : 'text-white/90 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#1A120A]' : item.iconColor}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          <div className="pt-3 mt-3 border-t border-white/10 space-y-1">
            <p className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-white/50">
              {isTe ? 'కనెక్ట్ అయిన పోర్టల్స్' : 'Connected Portals'}
            </p>
            <a
              href="https://ai-markvent.vercel.app/"
              className="flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-white/85 hover:bg-white/10 hover:text-white transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Home className="w-4 h-4 text-[#FACC15] shrink-0" aria-hidden="true" />
                <span className="truncate">{isTe ? 'ప్రధాన వెబ్‌సైట్' : 'Main Website'}</span>
              </span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" aria-hidden="true" />
            </a>
            <a
              href="https://ai-markvent.vercel.app/vendor-portal/"
              className="flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-white/85 hover:bg-white/10 hover:text-white transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Store className="w-4 h-4 text-[#FB923C] shrink-0" aria-hidden="true" />
                <span className="truncate">{isTe ? 'వెండర్ పోర్టల్' : 'Vendor Portal'}</span>
              </span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" aria-hidden="true" />
            </a>
            <a
              href="https://ai-markvent.vercel.app/internal-portal/"
              className="flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-white/85 hover:bg-white/10 hover:text-white transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Landmark className="w-4 h-4 text-[#60A5FA] shrink-0" aria-hidden="true" />
                <span className="truncate">{isTe ? 'అంతర్గత పోర్టల్' : 'Internal Portal'}</span>
              </span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" aria-hidden="true" />
            </a>
            {role === 'staff' && (
              <NavLink
                to="/staff"
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'toran-nav-active font-semibold'
                      : 'text-white/90 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <ClipboardCheck
                      className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#1A120A]' : 'text-[#4ADE80]'}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{isTe ? 'అంతర్గత బృందం (Staff)' : 'Internal Team'}</span>
                  </>
                )}
              </NavLink>
            )}
          </div>
        </nav>

        {/* Compact profile row: circle + name + sign out */}
        <div
          ref={profileRef}
          className="relative border-t border-white/10 py-3 px-3.5 flex items-center justify-between gap-2 bg-black/20"
        >
          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            title={user ? `${user.fullName} — ${isTe ? 'ప్రొఫైల్ మార్చండి' : 'Manage profile'}` : 'Profile'}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-lg py-1 px-1 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <span className="toran-avatar w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm ring-1 ring-white/25 shrink-0">
              {initialLetter}
            </span>
            <span className="text-sm font-semibold text-white truncate">
              {user?.fullName || (isTe ? 'ప్రొఫైల్' : 'Profile')}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            aria-label={t.signOut}
            title={t.signOut}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#DC2626]/45 bg-[#B3261E]/25 hover:bg-[#B3261E]/50 text-white transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>

          {profileMenuOpen && (
            <div
              role="menu"
              className="absolute left-4 bottom-16 z-50 w-60 rounded-xl border border-hairline bg-canvas text-ink shadow-xl overflow-hidden"
            >
              {user && (
                <div className="px-4 py-3 border-b border-hairline bg-warm-band/60">
                  <p className="font-heading text-sm font-bold text-ink truncate">{user.fullName}</p>
                  <p className="text-xs text-ink-muted truncate">
                    {role === 'vendor'
                      ? t.roleVendor
                      : role === 'staff'
                        ? isTe
                          ? 'సిబ్బంది'
                          : 'Staff'
                        : t.roleCustomer}
                    {user.isDemo ? ` · ${t.sampleDataBadge}` : ''}
                  </p>
                </div>
              )}
              <div className="p-1.5 space-y-0.5">
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate('/support');
                  }}
                  className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-ink hover:bg-warm-band cursor-pointer"
                >
                  <UserCog className="w-4 h-4 text-mango shrink-0" aria-hidden="true" />
                  <span>{isTe ? 'ప్రొఫైల్ సవరించు & సహాయం' : 'Edit profile & support'}</span>
                </button>
                <div className="pt-3 border-t border-hairline flex flex-wrap gap-2">
              <a
                href="https://ai-markvent.vercel.app/"
                className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-warm-band/60 px-3 py-1.5 text-xs font-semibold text-ink"
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isTe ? 'ప్రధాన సైట్' : 'Main Site'}</span>
              </a>
              <a
                href="https://ai-markvent.vercel.app/vendor-portal/"
                className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-warm-band/60 px-3 py-1.5 text-xs font-semibold text-ink"
              >
                <Store className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isTe ? 'వెండర్ పోర్టల్' : 'Vendor Portal'}</span>
              </a>
              <a
                href="https://ai-markvent.vercel.app/internal-portal/"
                className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-warm-band/60 px-3 py-1.5 text-xs font-semibold text-ink"
              >
                <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isTe ? 'అంతర్గత పోర్టల్' : 'Internal Portal'}</span>
              </a>
            </div>

            {isDemoMode && (
                  <button
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      resetDemoData();
                      setProfileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-ink hover:bg-warm-band cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-mango shrink-0" aria-hidden="true" />
                    <span>{isTe ? 'నమూనా డేటా రీసెట్' : 'Reset sample data'}</span>
                  </button>
                )}
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    handleSignOut();
                  }}
                  className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-kumkum hover:bg-kumkum-soft cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 exec-canvas-bg">
        <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur-sm border-b border-hairline">
          <div className="h-1.5 w-full toran-ribbon" aria-hidden="true" />
          <div className="max-w-5xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 lg:hidden min-w-0">
              <img src="/brand/icon.png" alt="AiMarkVent" className="w-7 h-7 object-contain shrink-0" />
              <img
                src="/brand/ap-government-logo.webp"
                alt="Government of Andhra Pradesh"
                className="w-7 h-7 rounded-full object-contain bg-white border border-hairline shrink-0"
              />
              <span className="font-heading font-bold text-ink truncate">{t.brand}</span>
            </div>

            <div className="hidden lg:flex items-center gap-3 min-w-0">
              <div className="ap-crest-pill flex items-center gap-2.5 rounded-full pl-1 pr-3.5 py-1">
                <img
                  src="/brand/ap-government-logo.webp"
                  alt="Government of Andhra Pradesh emblem"
                  className="w-8 h-8 rounded-full object-contain bg-white shrink-0"
                />
                <div className="leading-tight">
                  <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#102552]">
                    {isTe ? 'ఆంధ్రప్రదేశ్ ప్రభుత్వం' : 'Government of Andhra Pradesh'}
                  </p>
                  <p className="text-[10.5px] font-semibold text-mango">
                    {t.pilotBadge} · {isTe ? 'ఏక గవాక్ష సేవలు' : 'Single-Window Pilot'}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mango-soft border border-mango/25 px-2.5 py-0.5 text-[11px] font-semibold text-mango">
                <Scale className="w-3 h-3" aria-hidden="true" />
                <span>{isTe ? 'ఫేజ్ 1' : 'Phase 1'}</span>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isDemoMode && role !== 'staff' && (
                <div
                  role="group"
                  aria-label={t.switchRoleHint}
                  className="hidden sm:inline-flex items-center rounded-md border border-hairline bg-warm-band/70 p-0.5 text-xs"
                >
                  {(['customer', 'vendor'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRoleToggle(r)}
                      className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer ${
                        role === r ? 'bg-canvas text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {r === 'customer' ? t.roleCustomer : t.roleVendor}
                    </button>
                  ))}
                </div>
              )}
              {isDemoMode && role === 'staff' && (
                <button
                  type="button"
                  onClick={() => handleRoleToggle('customer')}
                  className="hidden sm:inline-flex items-center rounded-md border border-hairline-strong bg-canvas px-2.5 py-1 text-xs font-semibold text-ink hover:bg-warm-band cursor-pointer"
                >
                  ← {t.roleCustomer}
                </button>
              )}

              <button
                type="button"
                onClick={toggleLang}
                aria-label={t.switchLangAria}
                className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-canvas px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-warm-band transition-colors cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-mango" aria-hidden="true" />
                <span>{t.switchLang}</span>
              </button>

              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label={`${t.notifications}${unreadCount > 0 ? ` (${unreadCount})` : ''}`}
                className="relative inline-flex items-center justify-center rounded-md border border-hairline bg-canvas w-8 h-8 text-ink hover:bg-warm-band transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-kumkum text-canvas text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {isDemoMode && (
            <div className="bg-[#F4F1E8]/90 border-t border-hairline/80">
              <div className="max-w-5xl mx-auto px-4 sm:px-8 py-1.5 flex items-center justify-between gap-3 text-[11.5px] text-ink-muted">
                <p className="flex items-center gap-2 truncate sm:whitespace-normal">
                  <span className="inline-flex items-center gap-1 rounded-full bg-mango-soft border border-mango/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-mango shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
                    {isTe ? 'డెమో మోడ్' : 'Live Demo'}
                  </span>
                  <span className="truncate sm:whitespace-normal">{t.demoModeBanner}</span>
                </p>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-mango hover:underline shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>{isTe ? 'రీసెట్' : 'Reset'}</span>
                </button>
              </div>
            </div>
          )}
        </header>

        <main id="main-content" className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 pt-6 pb-24 lg:pb-12 exec-fade-in">
          {children}

          <footer className="mt-12 pt-5 border-t border-hairline/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-ink-subtle no-print">
            <div className="flex items-center gap-3">
              <img
                src="/brand/ap-government-logo.webp"
                alt="Government of Andhra Pradesh"
                className="w-8 h-8 rounded-full bg-white border border-hairline object-contain p-0.5 shrink-0"
              />
              <div>
                <p className="font-heading font-semibold text-ink">
                  {isTe ? 'ఆంధ్రప్రదేశ్ ప్రభుత్వం · ఎన్టీఆర్ జిల్లా పైలట్' : 'Government of Andhra Pradesh · NTR District Pilot'}
                </p>
                <p className="text-[11px] text-ink-subtle">
                  {isTe
                    ? 'AiMarkVent Pvt. Ltd. ద్వారా అభివృద్ధి చేయబడింది · తుది NOCలు సంబంధిత అధికారులదే.'
                    : 'Powered by AiMarkVent Pvt. Ltd. · Final NOCs are issued only by competent authorities.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-semibold text-[#102552]">
              <a href="https://ai-markvent.vercel.app/" className="hover:underline">Main Site</a>
              <span className="text-hairline-strong">·</span>
              <a href="https://ai-markvent.vercel.app/vendor-portal/" className="hover:underline">Vendor Portal</a>
              <span className="text-hairline-strong">·</span>
              <a href="https://ai-markvent.vercel.app/internal-portal/" className="hover:underline">Internal Portal</a>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden toran-mobile-bar fixed bottom-0 inset-x-0 z-30 text-white pb-[env(safe-area-inset-bottom)]"
      >
        <div className="h-1 w-full toran-ribbon" aria-hidden="true" />
        <div className="grid grid-cols-5 h-16">
          {mobilePrimary.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors ${
                    isActive ? 'toran-nav-active font-semibold' : 'text-white/85 hover:bg-white/10'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full leading-none">{item.label}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium text-white/85 hover:bg-white/10 cursor-pointer"
          >
            <Menu className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="leading-none">{isTe ? 'మరిన్ని' : 'More'}</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Menu Sheet */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-ink/45" onClick={() => setMoreOpen(false)} aria-hidden="true" />
          <div className="relative z-10 w-full rounded-t-2xl bg-canvas border-t border-hairline max-h-[82vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <p className="font-heading text-lg font-bold text-ink">
                {isTe ? 'అన్ని పేజీలు' : 'All portal pages'}
              </p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={t.close}
                className="p-1 rounded-md hover:bg-warm-band cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { to: '/budget', label: t.nav.budget, icon: Wallet },
                { to: '/documents', label: t.nav.documents, icon: FolderLock },
                { to: '/permissions', label: t.nav.permissions, icon: ShieldCheck },
                { to: '/history', label: t.nav.history, icon: History },
                { to: '/support', label: t.nav.support, icon: HelpCircle },
                { to: '/vendor', label: t.nav.vendorPortal, icon: Store },
                ...(role === 'staff'
                  ? [{ to: '/staff', label: isTe ? 'అంతర్గత బృందం' : 'Internal Team', icon: ClipboardCheck }]
                  : []),
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm font-semibold ${
                        isActive
                          ? 'toran-nav-active border-transparent'
                          : 'border-hairline bg-warm-band/40 text-ink'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>

            <div className="pt-3 border-t border-hairline flex flex-wrap gap-2">
              <a
                href="https://ai-markvent.vercel.app/"
                className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-warm-band/60 px-3 py-1.5 text-xs font-semibold text-ink"
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isTe ? 'ప్రధాన సైట్' : 'Main Site'}</span>
              </a>
              <a
                href="https://ai-markvent.vercel.app/vendor-portal/"
                className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-warm-band/60 px-3 py-1.5 text-xs font-semibold text-ink"
              >
                <Store className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isTe ? 'వెండర్ పోర్టల్' : 'Vendor Portal'}</span>
              </a>
              <a
                href="https://ai-markvent.vercel.app/internal-portal/"
                className="inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-warm-band/60 px-3 py-1.5 text-xs font-semibold text-ink"
              >
                <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isTe ? 'అంతర్గత పోర్టల్' : 'Internal Portal'}</span>
              </a>
            </div>

            {isDemoMode && (
              <div className="pt-3 border-t border-hairline flex flex-wrap gap-2">
                {(['customer', 'vendor'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleToggle(r)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                      role === r
                        ? 'toran-nav-active border-transparent'
                        : 'border-hairline-strong bg-canvas text-ink'
                    }`}
                  >
                    {r === 'customer' ? t.roleCustomer : t.roleVendor}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setMoreOpen(false);
                  }}
                  className="rounded-md border border-hairline-strong px-3 py-1.5 text-xs font-semibold text-ink cursor-pointer"
                >
                  {isTe ? 'డేటా రీసెట్' : 'Reset demo'}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center justify-center gap-2 rounded-md border border-kumkum/40 py-2.5 text-sm font-semibold text-kumkum cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{t.signOut}</span>
            </button>
          </div>
        </div>
      )}

      <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
};
