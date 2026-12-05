import React, { useState, useMemo, useRef } from 'react';
import {
  Monitor,
  Smartphone,
  HardDriveDownload,
  CheckCircle2,
  Terminal,
  FileCode,
  ArrowDownToLine,
  HelpCircle,
  ExternalLink,
  Copy,
  Check,
  ShieldAlert,
  Share2,
  WifiOff,
  Wifi,
  Database,
  RefreshCw,
  Upload,
  Download,
  ShieldCheck,
  HardDrive
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useAuth } from '../../context/AuthContext';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { LocalDeviceSyncPanel } from '../LocalDeviceSyncPanel';

const SHARED_APP_URL = 'https://ais-pre-352ntda2v3qtfepayp2ja3-230557865965.us-west2.run.app';

export const DownloadHubView: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const {
    isInstallable,
    isInstalled,
    isIOS,
    offlineReady,
    isWarming,
    diagnostics,
    warmCache,
    install
  } = usePWAInstall();
  const {
    isOnline,
    isBrowserOnline,
    isManualOffline,
    setManualOffline,
    isSyncing,
    syncQueue,
    triggerSync,
    exportDatabaseJSON,
    importDatabaseJSON,
    mergeDatabaseJSON,
    assets,
    workOrders,
    spareParts
  } = useOfflineSync();

  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const flashInputRef = useRef<HTMLInputElement>(null);

  const isInIframe = useMemo(() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

  const appUrl = useMemo(() => {
    if (typeof window === 'undefined') return SHARED_APP_URL;
    const host = window.location.hostname;
    if (host.includes('ais-dev-') || host.includes('ais-pre-') || host === 'localhost') {
      return SHARED_APP_URL;
    }
    return window.location.origin;
  }, []);

  const triggerDownload = (fileName: string, url: string) => {
    setDownloadNotice(`فایل ${fileName} با ساختار اصلاح‌شده و استاندارد آماده دریافت است...`);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => setDownloadNotice(null), 5000);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setDownloadNotice('لینک سامانه آماده استفاده در نوار آدرس مرورگر است.');
    }
  };

  const handleWarmOfflineCache = async () => {
    const info = await warmCache();
    setDownloadNotice(
      `کش آفلاین بروزرسانی شد (${info.cachedFilesCount} فایل ذخیره شده · آماده اجرا بدون اینترنت).`
    );
    setTimeout(() => setDownloadNotice(null), 4500);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ok = await importDatabaseJSON(text);
      setDownloadNotice(
        ok
          ? 'نسخه پشتیبان آفلاین با موفقیت بازیابی و در حافظه دستگاه ذخیره شد.'
          : 'فرمت فایل پشتیبان نامعتبر است.'
      );
      setTimeout(() => setDownloadNotice(null), 4500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportBackup = async () => {
    try {
      await exportDatabaseJSON();
      setDownloadNotice('پشتیبان کامل، شامل سوابق و پیوست‌ها، در فایل‌های دستگاه ذخیره شد.');
    } catch (error) {
      console.error('Unable to export the OMK database:', error);
      setDownloadNotice('ساخت فایل خروجی ناموفق بود؛ فضای ذخیره‌سازی دستگاه را بررسی کنید.');
    }
    setTimeout(() => setDownloadNotice(null), 5000);
  };

  const handleFlashSyncImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = await mergeDatabaseJSON(text);
      setDownloadNotice(
        result.success
          ? result.conflictCount > 0
            ? `اطلاعات ادغام شد؛ ${result.conflictCount} نسخهٔ متعارض حفظ شد و نیاز به بازبینی دارد.`
            : 'اطلاعات فایل فلش با داده‌های این دستگاه ادغام شد.'
          : result.error || 'همگام‌سازی فایل فلش ناموفق بود.'
      );
      setTimeout(() => setDownloadNotice(null), 6000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      {/* Header */}
      <div className="p-6 rounded-2xl surface-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold text-amber-400 mb-1 flex items-center gap-1.5">
            <HardDriveDownload className="w-3.5 h-3.5" />
            <span>مرکز نصب، اجرای آفلاین و مدیریت حافظه OMK.CMMS</span>
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            نصب برنامه و کارکرد کامل بدون اینترنت (آفلاین)
          </h1>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed max-w-2xl">
            تمامی ماژول‌های ثبت، ویرایش، چاپ و سرویس دوره‌ای با پایگاه محلی IndexedDB و سرویس‌ورکر PWA کار می‌کنند تا در کارگاه‌های بدون آنتن یا ویندوز/موبایل نصب‌شده بدون قطعی فعال بمانند.
          </p>
        </div>

        <LocalDeviceSyncPanel />

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isInstalled ? (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-teal-500/15 border border-teal-500/35 text-teal-300 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-teal-400" />
              <span>نصب‌شده و آماده اجرای آفلاین</span>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer shadow-sm"
            >
              <HardDriveDownload className="w-4 h-4" />
              <span>نصب فوری با ۱ کلیک (PWA)</span>
            </button>
          ) : (
            <a
              href={appUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition"
            >
              <ExternalLink className="w-4 h-4" />
              <span>باز کردن در پنجره مستقل برای نصب</span>
            </a>
          )}
        </div>
      </div>

      {/* Live Offline Readiness & Local Database Control Panel */}
      <div className="p-5 rounded-2xl surface-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-500/15 text-teal-400 border border-teal-500/30">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">پایش آمادگی اجرای آفلاین و حافظه دستگاه</h2>
              <p className="text-[11px] text-slate-400">
                بررسی کش سرویس‌ورکر، فعال‌سازی حالت آفلاین دستی کارگاهی و پشتیبان‌گیری محلی
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => isBrowserOnline && setManualOffline(!isManualOffline)}
              disabled={!isBrowserOnline}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                !isBrowserOnline
                  ? 'bg-amber-500/15 border-amber-500/35 text-amber-300 cursor-default'
                  : isManualOffline
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400 cursor-pointer'
                  : 'bg-[#0b0f17] hover:bg-white/[0.06] text-slate-200 border-white/[0.1] cursor-pointer'
              }`}
            >
              {isOnline ? <WifiOff className="w-3.5 h-3.5 text-amber-400" /> : <Wifi className="w-3.5 h-3.5" />}
              <span>
                {!isBrowserOnline
                  ? 'اینترنت قطع (آفلاین خودکار)'
                  : isManualOffline
                  ? 'خروج از حالت آفلاین دستی'
                  : 'فعال‌سازی حالت آفلاین دستی'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleWarmOfflineCache}
              disabled={isWarming || !isBrowserOnline}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 disabled:opacity-50 text-teal-300 border border-teal-500/30 text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isWarming ? 'animate-spin' : ''}`} />
              <span>{isWarming ? 'در حال ذخیره‌سازی...' : 'بروزرسانی کش آفلاین'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs tabular-nums">
          <div className="p-3.5 rounded-xl bg-[#0b0f17] border border-white/[0.07]">
            <span className="text-[11px] text-slate-400 block mb-1">وضعیت موتور آفلاین (SW)</span>
            <span className={`font-bold flex items-center gap-1.5 ${offlineReady || diagnostics?.swActive ? 'text-emerald-400' : 'text-amber-300'}`}>
              <ShieldCheck className="w-4 h-4 shrink-0" />
              {diagnostics?.swActive
                ? 'فعال و آماده قطع اینترنت'
                : diagnostics?.swRegistered
                ? 'ثبت‌شده (در حال کش)'
                : 'ذخیره داده‌ها در مرورگر فعال'}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0b0f17] border border-white/[0.07]">
            <span className="text-[11px] text-slate-400 block mb-1">فایل‌های کش‌شده برنامه</span>
            <span className="font-mono font-bold text-white text-sm">
              {diagnostics?.cachedFilesCount ?? 0} <span className="text-[11px] text-slate-400 font-sans">فایل در حافظه</span>
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0b0f17] border border-white/[0.07]">
            <span className="text-[11px] text-slate-400 block mb-1">پایگاه محلی (IndexedDB + LS)</span>
            <span className="font-mono font-bold text-teal-300 text-sm">
              {assets.length} دستگاه · {workOrders.length} WO · {spareParts.length} قطعه
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0b0f17] border border-white/[0.07]">
            <span className="text-[11px] text-slate-400 block mb-1">صف همگام‌سازی آفلاین</span>
            <span className="font-mono font-bold text-amber-300 text-sm">
              {syncQueue.length} تغییر در صف
            </span>
          </div>
        </div>

        {/* Backup / Restore / Sync Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleExportBackup()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 border border-white/[0.1] font-semibold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>خروجی کامل برای فلش USB (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 border border-white/[0.1] font-semibold transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-teal-400" />
              <span>بازیابی فایل پشتیبان (آفلاین)</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportBackup}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => flashInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-100 border border-cyan-400/20 font-semibold transition cursor-pointer"
            >
              <HardDrive className="h-3.5 w-3.5" />
              <span>ادغام فایل از فلش</span>
            </button>
            <input
              ref={flashInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFlashSyncImport}
              className="hidden"
            />
          </div>

          {syncQueue.length > 0 && isOnline && (
            <button
              type="button"
              onClick={async () => {
                if (!isAuthenticated) {
                  setDownloadNotice('برای همگام‌سازی ابری، ابتدا وارد حساب کاربری شوید.');
                  return;
                }
                const result = await triggerSync();
                setDownloadNotice(
                  result.success
                    ? `${result.syncedCount} تغییر با موفقیت ارسال شد.`
                    : 'برخی تغییرها ارسال نشدند و در صف محلی باقی ماندند؛ اتصال و مجوزها را بررسی کنید.'
                );
              }}
              disabled={isSyncing}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold transition cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>
                {isSyncing
                  ? 'در حال ارسال...'
                  : isAuthenticated
                  ? `ارسال ${syncQueue.length} تغییر صف آفلاین`
                  : 'ورود برای همگام‌سازی'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Iframe Notice when embedded */}
      {isInIframe && !isInstalled && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-amber-200">
                نکته مهم برای نصب و کش آفلاین در مرورگر (اندروید / دسکتاپ)
              </p>
              <p className="text-slate-300 leading-relaxed">
                چون برنامه اکنون داخل پیش‌نمایش باز است، برای نصب به عنوان اپلیکیشن مستقل و اجرای کامل بدون اینترنت، لینک سامانه را مستقیماً در تب جدید مرورگر باز کرده و دکمه «نصب اپ» را بزنید.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={appUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>باز کردن لینک مستقیم</span>
            </a>
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.1] flex items-center gap-1.5 transition cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'کپی شد' : 'کپی لینک'}</span>
            </button>
          </div>
        </div>
      )}

      {downloadNotice && (
        <div className="p-3.5 rounded-xl bg-teal-500/15 border border-teal-500/35 text-teal-200 text-xs flex items-center justify-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{downloadNotice}</span>
        </div>
      )}

      {/* Main Platform Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Windows Card */}
        <div className="rounded-2xl surface-card p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-xl bg-amber-500/12 text-amber-400 border border-amber-500/25">
                <Monitor className="w-7 h-7" />
              </div>
              <span className="text-[11px] font-semibold text-amber-300 font-mono">
                Windows 10 / 11 (x86 & x64)
              </span>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-1">
                نصب و اجرای دسکتاپ ویندوز
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                بسته <strong className="text-slate-200">OMK-CMMS-Setup.cmd</strong> میانبر مستقل دسکتاپ می‌سازد و پس از اولین باز شدن، سرویس‌ورکر تمام فایل‌های برنامه را روی ویندوز ذخیره می‌کند تا در قطع اینترنت هم اجرا شود.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#0b0f17] border border-white/[0.07] text-[11px] space-y-2 text-slate-300">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">نصب‌کننده خودکار و ساخت آیکون:</span>
                <span className="font-mono text-amber-300 font-bold">OMK-CMMS-Setup.cmd</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">اجرای فوری بدون نصب:</span>
                <span className="font-mono text-teal-300 font-bold">OMK-CMMS-Desktop.bat</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">فایل اجرایی PE32 اصلاح‌شده:</span>
                <span className="font-mono text-slate-200 font-bold">OMK-CMMS.exe</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
            <button
              type="button"
              onClick={() => triggerDownload('OMK-CMMS-Setup.cmd', '/downloads/OMK-CMMS-Setup.cmd')}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileCode className="w-4 h-4" />
              <span>دانلود و ساخت خودکار میانبر ویندوز (.cmd)</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => triggerDownload('OMK-CMMS-Desktop.bat', '/downloads/OMK-CMMS-Desktop.bat')}
                className="py-2.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 text-xs font-medium border border-white/[0.08] flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5 text-teal-400" />
                <span>راه‌انداز مستقیم .bat</span>
              </button>

              <button
                type="button"
                onClick={() => triggerDownload('OMK-CMMS.exe', '/downloads/OMK-CMMS.exe')}
                className="py-2.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 text-xs font-medium border border-white/[0.08] flex items-center justify-center gap-1.5 transition cursor-pointer"
                title="نسخه اصلاح‌شده ۳۲/۶۴ بیتی بدون خطای ASLR"
              >
                <ArrowDownToLine className="w-3.5 h-3.5 text-amber-400" />
                <span>فایل اجرایی .exe</span>
              </button>
            </div>

            {isInstallable && (
              <button
                type="button"
                onClick={install}
                className="w-full py-2.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <HardDriveDownload className="w-4 h-4" />
                <span>نصب مستقیم به عنوان اپلیکیشن دسکتاپ (اجرای آفلاین)</span>
              </button>
            )}

            <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
              نکته: در ویندوز با نصب از طریق Chrome/Edge («نصب اپ» یا آیکون نصب نوار آدرس)، برنامه به‌صورت کاملاً مستقل و بدون نیاز به اینترنت باز می‌شود.
            </p>
          </div>
        </div>

        {/* Android & Mobile PWA Card */}
        <div className="rounded-2xl surface-card p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-xl bg-teal-500/12 text-teal-400 border border-teal-500/25">
                <Smartphone className="w-7 h-7" />
              </div>
              <span className="text-[11px] font-semibold text-teal-300 font-mono">
                Android WebAPK & iOS PWA
              </span>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-1">
                نصب رسمی روی موبایل و تبلت (اندروید و آیفون)
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                با فناوری <strong className="text-teal-300">WebAPK / PWA</strong> مرورگر کروم و سافاری، برنامه مستقیماً در صفحه اصلی گوشی نصب شده و تمامی صفحات، ثبت و ویرایش اطلاعات و صدور دستور کار حتی در نبود کامل اینترنت انجام می‌شود.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#0b0f17] border border-white/[0.07] text-[11px] space-y-2 text-slate-300">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">روش نصب در اندروید:</span>
                <span className="text-teal-300 font-semibold">Chrome WebAPK (نصب مستقل)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">کش آفلاین سرویس‌ورکر:</span>
                <span className="text-emerald-400 font-semibold">فعال (Workbox + IndexedDB)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">لینک نصب مستقیم گوشی:</span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedLink ? 'کپی شد' : 'کپی لینک'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
            {isInstalled ? (
              <div className="w-full py-3 rounded-xl bg-teal-500/15 border border-teal-500/35 text-teal-300 text-xs font-bold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>برنامه با موفقیت روی این دستگاه نصب شده است</span>
              </div>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <HardDriveDownload className="w-4 h-4" />
                <span>نصب مستقیم برنامه روی گوشی / تبلت (۱ کلیک)</span>
              </button>
            ) : isIOS ? (
              <button
                type="button"
                onClick={() => setShowIOSGuide((prev) => !prev)}
                className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>راهنمای نصب روی آیفون و آیپد (Safari)</span>
              </button>
            ) : (
              <a
                href={appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                <span>باز کردن در Chrome جهت نصب مستقیم روی گوشی</span>
              </a>
            )}

            {showIOSGuide && (
              <div className="p-3 rounded-xl bg-[#0b0f17] border border-teal-500/30 text-[11px] text-slate-300 space-y-1.5 animate-fade-in">
                <p className="font-bold text-teal-300">نصب در Safari آیفون و آیپد:</p>
                <p>۱. لینک سامانه را در مرورگر <strong>Safari</strong> باز کنید.</p>
                <p>۲. دکمه <strong>Share (مربع با فلش رو به بالا)</strong> را لمس کنید.</p>
                <p>۳. گزینه <strong>Add to Home Screen</strong> و سپس <strong>Add</strong> را بزنید.</p>
              </div>
            )}

            <div className="p-3 rounded-xl bg-[#0b0f17]/70 border border-white/[0.06] text-[11px] text-slate-400 leading-relaxed">
              <span className="font-bold text-slate-200 block mb-1">نصب دستی در اندروید (Chrome / Edge):</span>
              لینک را در مرورگر کروم گوشی باز کرده، از منوی <strong>سه‌نقطه (⋮)</strong> بالای صفحه گزینه{' '}
              <strong className="text-teal-300">«نصب برنامه» (Install app / Add to Home screen)</strong> را انتخاب کنید.
            </div>
          </div>
        </div>
      </div>

      {/* Step-by-Step Troubleshooting & Offline Guide */}
      <div className="p-6 rounded-2xl surface-card space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-amber-400" />
          امکانات اجرای آفلاین و همگام‌سازی خودکار کارگاهی
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-300">
          <div className="p-4 rounded-xl bg-[#0b0f17] border border-white/[0.06] space-y-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center font-bold font-mono">
              ۱
            </div>
            <h4 className="font-bold text-slate-100">اجرا و نصب کامل بدون اینترنت</h4>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              کلیه فایل‌های اجرایی و رابط کاربری توسط Service Worker در حافظه دستگاه کش می‌شوند تا برنامه نصب‌شده در ویندوز و موبایل بدون اینترنت بالا بیاید.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#0b0f17] border border-white/[0.06] space-y-2">
            <div className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-400 flex items-center justify-center font-bold font-mono">
              ۲
            </div>
            <h4 className="font-bold text-slate-100">ثبت و ویرایش آفلاین تمام بخش‌ها</h4>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              ویرایش مشخصات ماشین‌آلات، دستور کارها، انبار قطعات، مصرف سوخت، سرویس‌های دوره‌ای، پرسنل و حضور و غیاب به صورت آنی روی IndexedDB و LocalStorage ذخیره می‌شوند.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#0b0f17] border border-white/[0.06] space-y-2">
            <div className="w-7 h-7 rounded-lg bg-white/[0.08] text-slate-200 flex items-center justify-center font-bold font-mono">
              ۳
            </div>
            <h4 className="font-bold text-slate-100">صف همگام‌سازی و انتقال فایل JSON</h4>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              تغییرات آفلاین در صف همگام‌سازی نگهداری شده و به محض اتصال اینترنت ارسال می‌شوند؛ همچنین امکان خروجی و بازیابی کامل فایل پشتیبان بدون اینترنت فراهم است.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
