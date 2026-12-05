import React from 'react';
import { WifiOff, RefreshCw, Wifi, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useOfflineSync } from '../context/OfflineSyncContext';

export const OfflineBanner: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const {
    isOnline,
    isBrowserOnline,
    isManualOffline,
    setManualOffline,
    isSyncing,
    syncQueue,
    triggerSync
  } = useOfflineSync();

  if (isOnline && syncQueue.length === 0) {
    return null;
  }

  return (
    <div className="fixed inset-x-3 bottom-[calc(5rem_+_env(safe-area-inset-bottom))] z-40 mx-auto max-w-md animate-fade-in print:hidden lg:bottom-4 lg:left-4 lg:right-auto lg:mx-0">
      <div
        className={`p-3 rounded-xl border shadow-xl backdrop-blur-md flex items-center justify-between gap-3 text-xs ${
          !isOnline
            ? 'bg-amber-950/95 border-amber-500/45 text-amber-100'
            : 'bg-[#121824]/95 border-teal-500/35 text-teal-200'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {!isOnline ? (
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
              <WifiOff className="w-4 h-4" />
            </div>
          ) : (
            <div className="p-1.5 rounded-lg bg-teal-500/20 text-teal-400">
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            </div>
          )}

          <div className="min-w-0">
            <div className="font-bold flex items-center gap-1.5 flex-wrap">
              <span>
                {!isBrowserOnline
                  ? 'حالت آفلاین کارگاهی (بدون اینترنت)'
                  : isManualOffline
                  ? 'حالت آفلاین دستی فعال'
                  : 'تغییرات آماده همگام‌سازی'}
              </span>
              {syncQueue.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-black/40 font-mono text-[10px] tabular-nums">
                  {syncQueue.length} مورد ذخیره محلی
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-start gap-1 break-words text-[11px] leading-tight opacity-85">
              <ShieldCheck className="w-3 h-3 shrink-0 text-teal-300" />
              <span>
                {!isOnline
                  ? 'ثبت و ویرایش آفلاین روی حافظه دستگاه ذخیره می‌شود.'
                  : !isAuthenticated
                  ? 'برای همگام‌سازی ابری وارد حساب شوید؛ تغییرهای محلی محفوظ می‌مانند.'
                  : 'داده‌های ویرایش‌شده آماده ارسال به پایگاه مرکزی هستند.'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isManualOffline && isBrowserOnline && (
            <button
              type="button"
              onClick={() => setManualOffline(false)}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition cursor-pointer text-[11px] flex items-center gap-1"
              title="بازگشت به حالت آنلاین"
            >
              <Wifi className="w-3 h-3" />
              <span>آنلاین</span>
            </button>
          )}

          {isOnline && isAuthenticated && syncQueue.length > 0 && (
            <button
              type="button"
              onClick={() => triggerSync()}
              disabled={isSyncing}
              className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold transition cursor-pointer text-xs"
            >
              {isSyncing ? 'ارسال...' : 'ارسال فوری'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
