import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  AlertTriangle,
  Clock,
  Printer,
  Wrench,
  X,
  Volume2,
  VolumeX,
  CheckCircle2,
  Sliders
} from 'lucide-react';
import { useOfflineSync } from '../context/OfflineSyncContext';
import { usePrint } from '../context/PrintContext';
import {
  DEFAULT_PM_ALERT_PREFS,
  evaluateSitePMPlan,
  formatPersianDateDisplay,
  getAssetMeterUnit,
  loadPMAlertPrefs,
  PMAlertPreferences,
  PM_STATE_RANK,
  savePMAlertPrefs
} from '../utils/pmStatus';
import { renderTechnicianServiceDispatchSheet } from '../utils/serviceSheetRenderer';
import { NavigationTab } from './Sidebar';

interface ServiceAlertCenterProps {
  onNavigate: (tab: NavigationTab) => void;
}

function playSoftServiceChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore audio context restrictions
  }
}

export const useServiceAlerts = () => {
  const { assets, sitePMPlans, preventiveTasks } = useOfflineSync();
  const [prefs, setPrefs] = useState<PMAlertPreferences>(() => loadPMAlertPrefs());

  const updatePrefs = (patch: Partial<PMAlertPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePMAlertPrefs(next);
      return next;
    });
  };

  const evaluatedAlerts = useMemo(() => {
    return sitePMPlans
      .map((plan) => {
        const asset = assets.find((a) => a.code === plan.equipmentId || a.id === plan.equipmentId);
        return evaluateSitePMPlan(plan, asset, prefs);
      })
      .filter((item) => item.state === 'overdue' || item.state === 'due')
      .sort(
        (a, b) =>
          PM_STATE_RANK[a.state] - PM_STATE_RANK[b.state] ||
          (a.remaining ?? 999999) - (b.remaining ?? 999999)
      );
  }, [sitePMPlans, assets, prefs]);

  const overdueTaskCount = useMemo(
    () => preventiveTasks.filter((t) => t.status === 'overdue').length,
    [preventiveTasks]
  );

  return {
    prefs,
    updatePrefs,
    evaluatedAlerts,
    overdueCount: evaluatedAlerts.filter((a) => a.state === 'overdue').length + overdueTaskCount,
    dueCount: evaluatedAlerts.filter((a) => a.state === 'due').length,
    totalAlertCount: evaluatedAlerts.length + overdueTaskCount
  };
};

export const ServiceAlertFloatingBanner: React.FC<ServiceAlertCenterProps> = ({ onNavigate }) => {
  const { openPrintPreview } = usePrint();
  const { evaluatedAlerts, overdueCount, dueCount, prefs, updatePrefs } = useServiceAlerts();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const prevAlertCountRef = useRef<number>(0);

  // Trigger audio chime or optional browser notification when new machine enters due/overdue
  useEffect(() => {
    const total = evaluatedAlerts.length;
    if (total > prevAlertCountRef.current && total > 0) {
      setBannerDismissed(false);
      if (prefs.soundAlertEnabled) {
        playSoftServiceChime();
      }
      if (
        prefs.browserNotificationsEnabled &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        const top = evaluatedAlerts[0];
        try {
          new Notification('هشدار سررسید سرویس ماشین‌آلات — OMK.CMMS', {
            body: `${top.asset?.name || top.plan.equipmentId}: ${
              top.state === 'overdue' ? 'موعد سرویس رسیده/گذشته است' : 'نزدیک به سررسید سرویس'
            }`,
            icon: '/pwa-192x192.png'
          });
        } catch {
          // ignore notification failure
        }
      }
    }
    prevAlertCountRef.current = total;
  }, [evaluatedAlerts, prefs.soundAlertEnabled, prefs.browserNotificationsEnabled]);

  useEffect(() => {
    const openListener = () => setIsDrawerOpen(true);
    window.addEventListener('omk:open-service-alerts', openListener);
    return () => window.removeEventListener('omk:open-service-alerts', openListener);
  }, []);

  const handleEnableBrowserNotifs = async () => {
    if (typeof Notification === 'undefined') return;
    if (prefs.browserNotificationsEnabled) {
      updatePrefs({ browserNotificationsEnabled: false });
      return;
    }
    if (Notification.permission === 'granted') {
      updatePrefs({ browserNotificationsEnabled: true });
      return;
    }
    try {
      const res = await Notification.requestPermission();
      updatePrefs({ browserNotificationsEnabled: res === 'granted' });
    } catch {
      updatePrefs({ browserNotificationsEnabled: false });
    }
  };

  const handlePrintAlertSheet = (items = evaluatedAlerts) => {
    if (items.length === 0) return;
    openPrintPreview({
      title: 'برگ فوری سرویس‌های موعد رسیده و نزدیک سررسید (ابلاغ به سرویسکار)',
      subtitle: `${items.length} دستگاه نیازمند سرویس دوره‌ای`,
      documentCode: 'OMK-PM-ALERT',
      renderContent: (s) => renderTechnicianServiceDispatchSheet(items, s)
    });
    setIsDrawerOpen(false);
  };

  return (
    <>
      {/* Bottom-right floating alert pill ONLY when alerts exist & not dismissed */}
      {!bannerDismissed && evaluatedAlerts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-40 max-w-md animate-fade-in print:hidden">
          <div className="p-3.5 rounded-2xl bg-[#161c2b]/95 backdrop-blur-md border border-amber-500/45 shadow-2xl flex items-start gap-3">
            <div className="p-2 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 shrink-0 animate-pulse">
              <Bell className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold text-white">
                  هشدار سررسید سرویس دستگاه‌ها ({evaluatedAlerts.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                  title="بستن اعلان"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                {overdueCount > 0 && (
                  <strong className="text-red-400">{overdueCount} دستگاه در وضعیت فوری/گذشته </strong>
                )}
                {dueCount > 0 && (
                  <strong className="text-amber-300">· {dueCount} دستگاه نزدیک سررسید </strong>
                )}
                <span className="block text-slate-400 mt-0.5 truncate">
                  اولویت اول: {evaluatedAlerts[0].asset?.name || evaluatedAlerts[0].plan.equipmentId}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                >
                  مشاهده لیست هشدارها
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintAlertSheet()}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-teal-300 border border-teal-500/30 text-[11px] font-semibold cursor-pointer"
                >
                  <Printer className="w-3 h-3" />
                  <span>پرینت برای سرویسکار</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Service Alert Center Modal */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in print:hidden">
          <div className="w-full max-w-3xl rounded-2xl bg-[#121824] border border-white/10 shadow-2xl p-5 max-h-[90vh] flex flex-col gap-4">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    مرکز هشدارهای خودکار سررسید سرویس ماشین‌آلات
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    پایش همزمان ساعت/کیلومتر کارکرد و تاریخ‌های برنامه‌ریزی‌شده سرویس
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPrefs(!showPrefs)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                    showPrefs
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                      : 'bg-white/[0.05] border-white/[0.08] text-slate-300'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>تنظیم آستانه هشدار</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Alert Threshold Settings Panel */}
            {showPrefs && (
              <div className="p-4 rounded-xl bg-[#0b0f17] border border-white/[0.08] space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      هشدار پیش از موعد (ساعت کارکرد):
                    </label>
                    <input
                      type="number"
                      min={5}
                      value={prefs.defaultMeterThresholdHours}
                      onChange={(e) =>
                        updatePrefs({
                          defaultMeterThresholdHours: Math.max(1, Number(e.target.value) || 25)
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-[#121824] border border-white/10 text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      هشدار پیش از موعد (کیلومتر):
                    </label>
                    <input
                      type="number"
                      min={50}
                      value={prefs.defaultMeterThresholdKm}
                      onChange={(e) =>
                        updatePrefs({
                          defaultMeterThresholdKm: Math.max(50, Number(e.target.value) || 500)
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-[#121824] border border-white/10 text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      هشدار روزهای مانده به تاریخ سرویس:
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={prefs.defaultDaysBeforeAlert}
                      onChange={(e) =>
                        updatePrefs({
                          defaultDaysBeforeAlert: Math.max(1, Number(e.target.value) || 3)
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-[#121824] border border-white/10 text-teal-300 font-mono"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => updatePrefs({ soundAlertEnabled: !prefs.soundAlertEnabled })}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                      prefs.soundAlertEnabled
                        ? 'bg-teal-500/15 border-teal-500/40 text-teal-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    {prefs.soundAlertEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    <span>پخش صدای هشدار: {prefs.soundAlertEnabled ? 'فعال' : 'خاموش'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleEnableBrowserNotifs}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                      prefs.browserNotificationsEnabled
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>
                      اعلان دسکتاپ/موبایل: {prefs.browserNotificationsEnabled ? 'فعال' : 'غیرفعال (کلیک برای فعال‌سازی)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPrefsAndReset(updatePrefs)}
                    className="text-[11px] text-slate-400 hover:text-white mr-auto cursor-pointer"
                  >
                    بازنشانی پیش‌فرض
                  </button>
                </div>
              </div>
            )}

            {/* Alerts List */}
            <div className="flex-1 overflow-y-auto space-y-2.5">
              {evaluatedAlerts.length === 0 ? (
                <div className="p-10 text-center space-y-2 rounded-2xl bg-[#0b0f17] border border-white/[0.06]">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                  <h3 className="text-sm font-bold text-white">تمام سرویس‌های ناوگان به‌روز هستند</h3>
                  <p className="text-xs text-slate-400">
                    هیچ دستگاهی در وضعیت عقب‌افتاده یا نزدیک سررسید سرویس قرار ندارد.
                  </p>
                </div>
              ) : (
                evaluatedAlerts.map((item) => {
                  const unit = getAssetMeterUnit(item.asset, item.plan.unit);
                  const unitLabel = unit === 'km' ? 'کیلومتر' : 'ساعت';
                  const isOverdue = item.state === 'overdue';

                  return (
                    <div
                      key={item.plan.id}
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isOverdue
                          ? 'bg-red-950/25 border-red-500/45'
                          : 'bg-amber-950/20 border-amber-500/35'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 ${
                              isOverdue
                                ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            {isOverdue ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            {isOverdue ? 'موعد گذشته / فوری' : 'نزدیک سررسید'}
                          </span>
                          <span className="font-mono text-xs text-cyan-300 font-bold">
                            {item.plan.equipmentId}
                          </span>
                          <span className="text-xs font-bold text-white">
                            {item.asset?.name || item.plan.equipmentId}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300">
                          {item.plan.title || `سرویس دوره‌ای هر ${item.plan.interval.toLocaleString()} ${unitLabel}`}
                          {item.plan.assignedTechnician && (
                            <span className="text-teal-300 mr-2">
                              · سرویسکار: {item.plan.assignedTechnician}
                            </span>
                          )}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
                          {item.remaining !== null && (
                            <span className={isOverdue ? 'text-red-300 font-bold' : 'text-amber-300 font-bold'}>
                              {item.remaining <= 0
                                ? `${Math.abs(item.remaining).toLocaleString()} ${unitLabel} از موعد گذشته`
                                : `${item.remaining.toLocaleString()} ${unitLabel} مانده تا سرویس`}
                            </span>
                          )}
                          {item.plan.scheduledDate && (
                            <span>
                              تاریخ هدف: {formatPersianDateDisplay(item.plan.scheduledDate)}
                              {item.daysRemaining !== null &&
                                (item.daysRemaining <= 0
                                  ? ' (سررسید رسیده)'
                                  : ` (${item.daysRemaining} روز مانده)`)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlePrintAlertSheet([item])}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-100 border border-white/[0.1] text-xs font-semibold cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-amber-400" />
                          <span>برگه سرویسکار</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsDrawerOpen(false);
                            onNavigate('preventive');
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span>تابلوی PM</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer actions */}
            <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handlePrintAlertSheet()}
                disabled={evaluatedAlerts.length === 0}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>چاپ لیست کل سرویس‌های موعد رسیده برای سرویسکار</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  onNavigate('preventive');
                }}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 text-xs font-medium cursor-pointer"
              >
                ورود به زمان‌بندی سرویس‌ها
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

function setPrefsAndReset(updatePrefs: (patch: Partial<PMAlertPreferences>) => void) {
  updatePrefs(DEFAULT_PM_ALERT_PREFS);
}
