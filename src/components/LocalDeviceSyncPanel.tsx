import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Copy, RefreshCw, ShieldCheck, Smartphone, Wifi } from 'lucide-react';
import { useOfflineSync } from '../context/OfflineSyncContext';

export const LocalDeviceSyncPanel: React.FC = () => {
  const {
    localPeerConfig,
    localPeerSyncStatus,
    configureLocalPeer,
    clearLocalPeer,
    synchronizeLocalPeer,
    createLocalSyncSnapshot,
  } = useOfflineSync();
  const [serverInfo, setServerInfo] = useState<LocalSyncServerInfo | null>(null);
  const [baseUrl, setBaseUrl] = useState(localPeerConfig?.baseUrl || '');
  const [pairingKey, setPairingKey] = useState(localPeerConfig?.pairingKey || '');
  const [message, setMessage] = useState('');
  const [isWorking, setIsWorking] = useState(false);

  const isWindows = Boolean(window.electronAPI?.isElectron);
  const isAndroid = Capacitor.getPlatform() === 'android';

  const startServer = async () => {
    if (!window.electronAPI) return;
    setIsWorking(true);
    setMessage('');
    try {
      const info = await window.electronAPI.startLocalSyncServer();
      const snapshot = await createLocalSyncSnapshot();
      await window.electronAPI.updateLocalSyncSnapshot(snapshot);
      setServerInfo(info);
      setMessage('میزبان محلی آماده است؛ برنامه را در Android باز و یکی از نشانی‌ها را وارد کنید.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'راه‌اندازی میزبان محلی ناموفق بود.');
    } finally {
      setIsWorking(false);
    }
  };

  const connect = async () => {
    setIsWorking(true);
    setMessage('');
    try {
      const result = await configureLocalPeer(baseUrl, pairingKey);
      if (!result.success) {
        setMessage(result.error || 'اتصال به میزبان ناموفق بود.');
      } else {
        setMessage('اتصال ذخیره شد؛ همگام‌سازی خودکار هر ۲۰ ثانیه انجام می‌شود.');
      }
    } finally {
      setIsWorking(false);
    }
  };

  const syncNow = async () => {
    setIsWorking(true);
    const result = await synchronizeLocalPeer();
    setMessage(result.success ? 'اطلاعات با میزبان Windows همگام شد.' : result.error || 'همگام‌سازی ناموفق بود.');
    setIsWorking(false);
  };

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setMessage('در کلیپ‌بورد کپی شد.');
    } catch {
      setMessage('کپی خودکار در دسترس نیست؛ مقدار را دستی انتخاب و کپی کنید.');
    }
  };

  return (
    <section className="rounded-2xl border border-cyan-500/20 bg-slate-950/60 p-5 shadow-lg">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
          <Wifi className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-100">همگام‌سازی مستقیم Windows و Android</h3>
          <p className="text-[11px] text-slate-400">بدون اینترنت؛ داده‌ها با کلید جفت‌سازی رمزگذاری می‌شوند.</p>
        </div>
      </div>

      {isWindows && (
        <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-xs leading-6 text-slate-300">
            این رایانه میزبان است. Android باید به همان Wi‑Fi وصل باشد؛ با کابل USB، روشن‌کردن USB tethering ضروری است.
          </p>
          <button
            type="button"
            onClick={() => void startServer()}
            disabled={isWorking}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-cyan-500 disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            {isWorking ? 'در حال راه‌اندازی…' : serverInfo ? 'به‌روزرسانی میزبان' : 'شروع میزبان محلی'}
          </button>

          {serverInfo && (
            <div className="space-y-3 border-t border-white/10 pt-3">
              <div>
                <span className="mb-1 block text-[11px] text-slate-400">نشانی‌های میزبان (Wi‑Fi یا USB tethering)</span>
                <div className="space-y-1.5">
                  {serverInfo.addresses.length > 0 ? serverInfo.addresses.map((address) => {
                    const url = `http://${address}:${serverInfo.port}`;
                    return (
                      <div key={address} className="flex items-center justify-between gap-2 rounded-lg bg-black/20 px-3 py-2">
                        <code dir="ltr" className="break-all text-xs text-cyan-200">{url}</code>
                        <button type="button" onClick={() => void copyText(url)} aria-label="کپی نشانی میزبان">
                          <Copy className="h-3.5 w-3.5 text-slate-400" />
                        </button>
                      </div>
                    );
                  }) : <p className="text-xs text-amber-300">کارت شبکهٔ فعال پیدا نشد؛ اتصال شبکه را بررسی کنید.</p>}
                </div>
              </div>
              <div>
                <span className="mb-1 block text-[11px] text-slate-400">کلید جفت‌سازی را فقط به دستگاه مورداعتماد بدهید</span>
                <div className="flex items-center gap-2 rounded-lg bg-black/20 px-3 py-2">
                  <code dir="ltr" className="min-w-0 flex-1 break-all text-xs text-amber-200">{serverInfo.pairingKey}</code>
                  <button type="button" onClick={() => void copyText(serverInfo.pairingKey)} aria-label="کپی کلید جفت‌سازی">
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                </div>
              </div>
              <p className="text-[10px] leading-5 text-slate-500">
                اگر Windows Firewall پرسید، دسترسی شبکهٔ خصوصی را مجاز کنید. شبکهٔ Wi‑Fi مهمان ممکن است ارتباط دستگاه‌ها را مسدود کند.
              </p>
            </div>
          )}
        </div>
      )}

      {isAndroid && (
        <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-xs leading-6 text-slate-300">
            نشانی Windows و کلید جفت‌سازی را وارد کنید. برای کابل، گوشی را وصل کنید و USB tethering را روشن کنید؛ در Windows نشانی کارت USB را از میزبان بخوانید.
          </p>
          <label className="block text-xs text-slate-300">
            نشانی Windows
            <input
              type="url"
              dir="ltr"
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
              placeholder="http://192.168.1.20:47821"
              className="form-input-persian mt-1.5 w-full font-mono"
            />
          </label>
          <label className="block text-xs text-slate-300">
            کلید جفت‌سازی
            <input
              type="password"
              dir="ltr"
              value={pairingKey}
              onChange={(event) => setPairingKey(event.target.value.trim())}
              placeholder="کلید ۴۳ نویسه‌ای نمایش‌داده‌شده در Windows"
              className="form-input-persian mt-1.5 w-full font-mono"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void connect()}
              disabled={isWorking}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              <Smartphone className="h-4 w-4" />
              اتصال و ذخیره
            </button>
            {localPeerConfig && (
              <>
                <button
                  type="button"
                  onClick={() => void syncNow()}
                  disabled={isWorking || localPeerSyncStatus.isSyncing}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2 text-xs font-bold text-slate-200 disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" />
                  همگام‌سازی همین حالا
                </button>
                <button
                  type="button"
                  onClick={clearLocalPeer}
                  className="rounded-xl border border-red-500/20 px-4 py-2 text-xs text-red-300"
                >
                  قطع اتصال
                </button>
              </>
            )}
          </div>
          {localPeerSyncStatus.lastSuccess && (
            <p className="text-[11px] text-emerald-300">
              آخرین همگام‌سازی: {new Date(localPeerSyncStatus.lastSuccess).toLocaleTimeString()}
            </p>
          )}
          {localPeerSyncStatus.conflictCount > 0 && (
            <p className="text-xs leading-5 text-amber-300">
              {localPeerSyncStatus.conflictCount} نسخهٔ متعارض حفظ شده است؛ رکوردهای دارای پسوند «conflict» را بازبینی کنید.
            </p>
          )}
          {localPeerSyncStatus.error && (
            <p role="alert" className="text-xs text-red-300">{localPeerSyncStatus.error}</p>
          )}
        </div>
      )}

      {!isWindows && !isAndroid && (
        <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-6 text-amber-100">
          میزبان Windows و کارخواه Android فقط در برنامه‌های نصب‌شده قابل استفاده‌اند. برای انتقال با فلش از پشتیبان JSON استفاده کنید.
        </p>
      )}
      {message && <p role="status" className="mt-3 text-xs text-slate-300">{message}</p>}
    </section>
  );
};
