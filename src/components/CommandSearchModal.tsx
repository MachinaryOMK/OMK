import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  X,
  Truck,
  LayoutDashboard,
  ClipboardList,
  CalendarCheck2,
  Fuel,
  FileSpreadsheet,
  Package,
  AlertOctagon,
  BarChart3,
  DownloadCloud,
  UserCheck,
  AlertTriangle,
  Type,
  ArrowLeft
} from 'lucide-react';
import { useOfflineSync } from '../context/OfflineSyncContext';
import { NavigationTab } from './Sidebar';

interface CommandSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: NavigationTab, assetQuery?: string) => void;
  onOpenQuickIncident: () => void;
  onOpenFontSettings: () => void;
}

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onOpenQuickIncident,
  onOpenFontSettings
}) => {
  const { assets } = useOfflineSync();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const navActions: {
    id: NavigationTab | 'quick-incident' | 'quick-font';
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = useMemo(
    () => [
      { id: 'dashboard', label: 'داشبورد پایش ناوگان', subtitle: 'نمای کلی و وضعیت لحظه‌ای کارگاه', icon: LayoutDashboard },
      { id: 'assets', label: 'شناسنامه ماشین‌آلات (۳۹ دستگاه)', subtitle: 'فهرست تجهیزات، رانندگان و مشخصات فنی', icon: Truck },
      { id: 'workorders', label: 'صدور و مدیریت دستور کار (WO)', subtitle: 'تعمیرات اضطراری، پیشگیرانه و پرینت فرم رسمی', icon: ClipboardList },
      { id: 'preventive', label: 'سرویس پیشگیرانه و PM', subtitle: 'جدول موعد تعویض روغن، فیلترها و چک‌لیست‌ها', icon: CalendarCheck2 },
      { id: 'fuel_logs', label: 'سوخت و کارکرد روزانه', subtitle: 'ثبت تحویل گازوئیل تانکر و کارکرد کنتور', icon: Fuel },
      { id: 'reports', label: 'گزارش‌گیری و پرینت‌های رسمی', subtitle: 'خروجی Excel، کارنامه هزینه و چاپ فرم‌ها', icon: FileSpreadsheet },
      { id: 'spareparts', label: 'انبار قطعات یدکی و فیلترها', subtitle: 'موجودی انبار و هشدار نقطه سفارش', icon: Package },
      { id: 'incidents', label: 'گزارش خرابی اپراتور', subtitle: 'خرابی‌های ثبت‌شده در خط و تبدیل به WO', icon: AlertOctagon },
      { id: 'analytics', label: 'تحلیل شاخص‌ها و هزینه‌ها', subtitle: 'نمودار هزینه نگهداری، MTBF و MTTR', icon: BarChart3 },
      { id: 'quick-incident', label: 'ثبت سریع اعلام خرابی جدید', subtitle: 'باز کردن فرم فوری توقف دستگاه', icon: AlertTriangle },
      { id: 'quick-font', label: 'تنظیم فونت و ارقام فارسی', subtitle: 'وزیرمتن، ایران‌یکان، شبنم، ارقام فارسی/انگلیسی', icon: Type },
      { id: 'downloads', label: 'نصب دسکتاپ و موبایل', subtitle: 'راه‌انداز ویندوز و نصب مستقیم PWA اندروید/آیفون', icon: DownloadCloud },
      { id: 'profile', label: 'پرسنل، حضور و غیاب و مرخصی', subtitle: 'افزودن/ویرایش/حذف پرسنل، تردد روزانه و مرخصی', icon: UserCheck }
    ],
    []
  );

  const q = query.trim().toLowerCase();

  const matchedAssets = useMemo(() => {
    if (!q) return assets.slice(0, 6);
    return assets
      .filter(
        (a) =>
          a.code.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          (a.driverName && a.driverName.toLowerCase().includes(q)) ||
          (a.model && a.model.toLowerCase().includes(q)) ||
          (a.chassisNumber && a.chassisNumber.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [assets, q]);

  const matchedActions = useMemo(() => {
    if (!q) return navActions.slice(0, 6);
    return navActions.filter(
      (item) => item.label.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q)
    );
  }, [navActions, q]);

  if (!isOpen) return null;

  const handleSelectAction = (id: NavigationTab | 'quick-incident' | 'quick-font') => {
    onClose();
    if (id === 'quick-incident') {
      onOpenQuickIncident();
    } else if (id === 'quick-font') {
      onOpenFontSettings();
    } else {
      onNavigate(id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/75 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#121824] border border-white/10 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08] bg-[#0e131d]">
          <Search className="w-4 h-4 text-amber-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی کد دستگاه (مثلاً 11307)، نام ماشین، راننده، پلاک یا بخش سامانه..."
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
            title="بستن (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4">
          {/* Matched Machines */}
          <div>
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-[11px] font-semibold text-slate-400">
                ماشین‌آلات ناوگان چابهار ({matchedAssets.length})
              </span>
              {q && (
                <span className="text-[10px] text-amber-400">
                  انتخاب جهت نمایش شناسنامه دستگاه
                </span>
              )}
            </div>

            {matchedAssets.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-500">دستگاهی با این مشخصات یافت نشد.</p>
            ) : (
              <div className="space-y-1">
                {matchedAssets.map((asset) => (
                  <button
                    key={asset.id}
                    onClick={() => {
                      onClose();
                      onNavigate('assets', asset.code);
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.05] text-right transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2 py-1 rounded-lg shrink-0">
                        {asset.code}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-100 truncate">
                          {asset.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          راننده: {asset.driverName || 'ثبت نشده'} · {asset.workshopLocation}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums hidden sm:inline">
                        {asset.runningHours.toLocaleString()}
                      </span>
                      <ArrowLeft className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 transition" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Matched Modules / Quick Actions */}
          <div className="pt-2 border-t border-white/[0.06]">
            <span className="block px-2 mb-2 text-[11px] font-semibold text-slate-400">
              بخش‌ها و اقدامات سریع
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {matchedActions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectAction(item.id)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/[0.05] text-right transition cursor-pointer group"
                  >
                    <div className="p-2 rounded-lg bg-white/[0.04] text-teal-400 group-hover:text-amber-400 transition shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-200 truncate">{item.label}</p>
                      <p className="text-[10px] text-slate-500 truncate">{item.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2.5 border-t border-white/[0.06] bg-[#0e131d] flex items-center justify-between text-[11px] text-slate-500">
          <span>میانبر باز کردن سریع: <kbd className="font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300">Ctrl+K</kbd> یا <kbd className="font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300">/</kbd></span>
          <span>بستن با <kbd className="font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300">Esc</kbd></span>
        </div>
      </div>
    </div>
  );
};
