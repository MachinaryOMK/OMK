import React, { useState, useEffect } from 'react';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Download,
  AlertTriangle,
  User,
  HardDriveDownload,
  CheckCircle2,
  Type,
  Search,
  Menu,
  MapPin,
  Bell,
  Printer,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useOfflineSync } from '../context/OfflineSyncContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { usePrint } from '../context/PrintContext';
import { useServiceAlerts } from './ServiceAlertCenter';

interface NavbarProps {
  onOpenDownloadHub: () => void;
  onOpenQuickIncident: () => void;
  onOpenAuthModal: () => void;
  onNavigateToProfile: () => void;
  onOpenFontSettings: () => void;
  isLightTheme: boolean;
  onToggleTheme: () => void;
  onOpenCommandSearch: () => void;
  onToggleMobileMenu: () => void;
  onOpenSiteSwitcher: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenDownloadHub,
  onOpenQuickIncident,
  onOpenAuthModal,
  onNavigateToProfile,
  onOpenFontSettings,
  isLightTheme,
  onToggleTheme,
  onOpenCommandSearch,
  onToggleMobileMenu,
  onOpenSiteSwitcher
}) => {
  const { currentUser, isAuthenticated } = useAuth();
  const {
    isOnline,
    isBrowserOnline,
    isManualOffline,
    setManualOffline,
    isSyncing,
    syncQueue,
    lastSyncTime,
    triggerSync,
    activeWorkshop,
    activeProject
  } = useOfflineSync();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { openPrintSettings } = usePrint();
  const { totalAlertCount, overdueCount } = useServiceAlerts();
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    setAvatarError(false);
  }, [currentUser?.avatarUrl]);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleDateString('fa-IR', { month: 'long', day: 'numeric', weekday: 'short' }) +
          ' · ' +
          now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleSyncClick = async () => {
    if (!isOnline) {
      setSyncToast('حالت آفلاین فعال است؛ تمام تغییرات در حافظه دستگاه ذخیره و پس از اتصال ارسال می‌شوند.');
      setTimeout(() => setSyncToast(null), 3500);
      return;
    }
    if (!isAuthenticated) {
      setSyncToast('برای همگام‌سازی ابری، ابتدا وارد حساب کاربری شوید.');
      setTimeout(() => setSyncToast(null), 3500);
      return;
    }
    const res = await triggerSync();
    if (!res.success) {
      setSyncToast('برخی تغییرها ارسال نشدند و در صف محلی باقی ماندند؛ اتصال و مجوزها را بررسی کنید.');
    } else if (res.syncedCount > 0) {
      setSyncToast(`${res.syncedCount} تغییر با پایگاه مرکزی همگام‌سازی شد.`);
    } else {
      setSyncToast('اطلاعات سامانه بروز و همگام است.');
    }
    setTimeout(() => setSyncToast(null), 3000);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0e131d]/90 backdrop-blur-md border-b border-white/[0.08] px-3 sm:px-5 py-2.5 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2 sm:flex-nowrap sm:gap-3">
        {/* Right: Mobile menu toggle + Brand */}
        <div className="order-1 flex min-w-0 flex-1 items-center gap-2.5 sm:flex-initial sm:gap-3">
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] transition cursor-pointer"
            aria-label="منوی ناوبری"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-amber-500 text-slate-950 font-black text-xs tracking-tight shadow-sm">
            OMK
          </div>

          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-white">
                OMK.CMMS
              </span>
              <button
                type="button"
                onClick={onOpenSiteSwitcher}
                className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-[11px] text-amber-300 font-medium transition cursor-pointer"
                title={`پروژه فعال: ${activeProject} (کلیک برای تغییر کارگاه و پروژه)`}
              >
                <MapPin className="w-3 h-3 text-amber-400" />
                <span className="max-w-[140px] truncate">{activeWorkshop}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400 hidden md:block truncate max-w-[260px]">
              {activeProject}
            </p>
          </div>
        </div>

        {/* Center: Global Command Search Trigger + Live Telemetry */}
        <div className="order-3 flex w-full max-w-none flex-none items-center justify-center gap-2.5 sm:order-2 sm:max-w-xl sm:flex-1">
          <button
            onClick={onOpenCommandSearch}
            className="w-full max-w-sm flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#0b0f17] hover:bg-[#121824] border border-white/[0.09] hover:border-amber-500/40 text-xs text-slate-400 transition cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">جستجوی سریع دستگاه، راننده یا بخش...</span>
            </span>
            <kbd className="hidden sm:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-400 shrink-0">
              Ctrl+K
            </kbd>
          </button>

          {/* Compact Connectivity & Sync Bar */}
          <div className="hidden xl:flex items-center gap-3 px-3 py-1.5 rounded-xl bg-[#0b0f17] border border-white/[0.07] text-[11px] shrink-0">
            <span className="text-slate-300 tabular-nums">{currentTime}</span>
            <span className="h-3.5 w-px bg-white/[0.08]" />
            <button
              type="button"
              onClick={() => isBrowserOnline && setManualOffline(!isManualOffline)}
              disabled={!isBrowserOnline}
              title={
                !isBrowserOnline
                  ? 'اینترنت دستگاه قطع است — سامانه به صورت آفلاین کار می‌کند'
                  : isManualOffline
                  ? 'حالت آفلاین دستی فعال است (برای بازگشت به آنلاین کلیک کنید)'
                  : 'کلیک برای فعال‌سازی حالت آفلاین کارگاهی'
              }
              className={`flex items-center gap-1.5 font-medium transition ${
                isBrowserOnline ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
              } ${isOnline ? 'text-teal-400' : 'text-amber-400'}`}
            >
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5" />
                  <span>آنلاین</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  <span>{isManualOffline && isBrowserOnline ? 'آفلاین دستی' : 'آفلاین'}</span>
                </>
              )}
            </button>
            <span className="h-3.5 w-px bg-white/[0.08]" />
            <button
              onClick={handleSyncClick}
              disabled={isSyncing}
              className="flex items-center gap-1.5 text-slate-400 hover:text-amber-300 transition cursor-pointer"
              title="همگام‌سازی فوری"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-amber-400' : ''}`} />
              <span className="tabular-nums">
                {isSyncing ? 'در حال سینک...' : lastSyncTime ? lastSyncTime : 'سینک'}
              </span>
              {syncQueue.length > 0 && (
                <span className="bg-amber-500/20 text-amber-300 px-1.5 rounded text-[10px] font-bold tabular-nums">
                  {syncQueue.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Left: Action Controls */}
        <div className="order-2 flex shrink-0 items-center gap-1 sm:order-3 sm:gap-1.5">
          <button
            onClick={onOpenQuickIncident}
            aria-label="اعلام خرابی"
            className="flex min-h-10 items-center gap-1.5 rounded-xl bg-red-500/12 px-2 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20 sm:min-h-0"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            <span className="hidden sm:inline">اعلام خرابی</span>
          </button>

          {!isInstalled && isInstallable && (
            <button
              onClick={install}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/25 text-xs font-semibold transition cursor-pointer"
              title="نصب مستقیم اپلیکیشن روی سیستم یا گوشی"
            >
              <HardDriveDownload className="w-3.5 h-3.5" />
              <span>نصب اپ</span>
            </button>
          )}

          {!isInstalled && !isInstallable && isIOS && (
            <button
              onClick={onOpenDownloadHub}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/25 text-xs font-semibold transition cursor-pointer"
              title="نصب روی آیفون و آیپد (Safari)"
            >
              <HardDriveDownload className="w-3.5 h-3.5" />
              <span>نصب iOS</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('omk:open-service-alerts'))}
            aria-label={`هشدارهای سرویس${totalAlertCount ? `، ${totalAlertCount} هشدار` : ''}`}
            className={`relative flex min-h-10 items-center gap-1.5 rounded-xl border px-2 py-1.5 text-xs font-medium transition cursor-pointer sm:min-h-0 sm:px-2.5 ${
              totalAlertCount > 0
                ? 'bg-amber-500/12 hover:bg-amber-500/20 text-amber-300 border-amber-500/35'
                : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border-white/[0.08]'
            }`}
            title="هشدارهای سررسید سرویس دستگاه‌ها"
          >
            <Bell className={`w-3.5 h-3.5 ${overdueCount > 0 ? 'text-red-400 animate-pulse' : 'text-amber-400'}`} />
            <span className="hidden lg:inline">هشدار سرویس</span>
            {totalAlertCount > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold font-mono tabular-nums ${
                  overdueCount > 0 ? 'bg-red-500 text-white' : 'bg-amber-500 text-slate-950'
                }`}
              >
                {totalAlertCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={openPrintSettings}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] text-xs font-medium transition cursor-pointer"
            title="تنظیمات پرینت (اندازه کاغذ، حاشیه، فونت و سربرگ)"
          >
            <Printer className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden xl:inline">تنظیمات پرینت</span>
          </button>

          <button
            type="button"
            onClick={onOpenFontSettings}
            className="hidden min-h-10 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.08] sm:flex"
            title="انتخاب فونت فارسی"
          >
            <Type className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden xl:inline">فونت</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`تغییر به پوسته ${isLightTheme ? 'تیره' : 'روشن'}`}
            title={`تغییر به پوسته ${isLightTheme ? 'تیره' : 'روشن'}`}
            className="hidden min-h-10 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.08] sm:flex"
          >
            {isLightTheme ? (
              <Moon className="h-3.5 w-3.5 text-indigo-500" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span className="hidden xl:inline">پوسته</span>
          </button>

          <button
            onClick={onOpenDownloadHub}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-100 border border-white/[0.1] text-xs font-semibold transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden lg:inline">نصب و آفلاین</span>
          </button>

          {/* User Profile or Login */}
          {currentUser ? (
            <button
              onClick={onNavigateToProfile}
              aria-label={`پروفایل ${currentUser.fullName}`}
              className="flex items-center gap-2 p-1 pl-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition cursor-pointer"
            >
              {!avatarError && currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-7 h-7 rounded-lg object-cover border border-amber-500/35"
                />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center text-xs font-bold">
                  {currentUser.fullName.slice(0, 1) || 'U'}
                </div>
              )}
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-slate-100 leading-tight">
                  {currentUser.fullName}
                </p>
                <p className="text-[10px] text-amber-400">
                  {currentUser.role.split(' ')[0]}
                </p>
              </div>
            </button>
          ) : (
            <button
              onClick={onOpenAuthModal}
              aria-label="ورود به حساب"
              className="flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-500 p-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400 sm:px-3 sm:py-1.5"
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ورود</span>
            </button>
          )}
        </div>
      </div>

      {/* Sync Toast */}
      {syncToast && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2 rounded-xl bg-[#121824] text-teal-300 border border-teal-500/35 text-xs shadow-2xl animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-teal-400" />
          <span>{syncToast}</span>
        </div>
      )}
    </header>
  );
};
