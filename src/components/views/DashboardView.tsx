import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Wrench,
  Gauge,
  ArrowUpRight,
  Truck,
  Layers,
  FileSpreadsheet,
  Download,
  AlertOctagon,
  Fuel,
  ClipboardCheck
} from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { NavigationTab } from '../Sidebar';
import { evaluateSitePMPlan, getAssetMeterUnit } from '../../utils/pmStatus';
import heroChabaharFleet from '../../assets/images/hero_chabahar_fleet_1795008761097.jpg';

interface DashboardViewProps {
  onNavigate: (tab: NavigationTab, assetQuery?: string) => void;
  onOpenQuickIncident: () => void;
  onOpenDownloadHub: () => void;
  onOpenSiteSwitcher: () => void;
}

type FleetFilterTab = 'all' | 'earthmoving' | 'haulage' | 'light';

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenQuickIncident,
  onOpenDownloadHub,
  onOpenSiteSwitcher
}) => {
  const {
    assets,
    workOrders,
    preventiveTasks,
    sitePMPlans,
    spareParts,
    incidents,
    fuelRecords,
    activeWorkshop,
    activeProject
  } = useOfflineSync();

  const [fleetFilter, setFleetFilter] = useState<FleetFilterTab>('all');
  const [heroImgError, setHeroImgError] = useState(false);

  // Live Fleet KPIs
  const totalAssets = assets.length;
  const operationalCount = assets.filter((a) => a.status === 'operational').length;
  const maintenanceCount = assets.filter((a) => a.status === 'maintenance').length;
  const breakdownCount = assets.filter((a) => a.status === 'breakdown').length;
  const standbyCount = assets.filter((a) => a.status === 'standby').length;

  const fleetAvailability =
    totalAssets > 0 ? Math.round(((operationalCount + standbyCount) / totalAssets) * 100) : 100;

  // Live Fuel Tanker Balance from fuelRecords
  const fuelSummary = useMemo(() => {
    const totalReceipt = fuelRecords
      .filter((r) => r.type === 'receipt')
      .reduce((acc, r) => acc + r.liters, 0);
    const totalIssue = fuelRecords
      .filter((r) => r.type === 'issue')
      .reduce((acc, r) => acc + r.liters, 0);
    return {
      balance: Math.max(0, totalReceipt - totalIssue),
      totalIssue,
      recordsCount: fuelRecords.length
    };
  }, [fuelRecords]);

  // Live Work Orders stats
  const pendingOrders = workOrders.filter((w) => w.status === 'pending').length;
  const inProgressOrders = workOrders.filter((w) => w.status === 'in_progress').length;
  const completedOrders = workOrders.filter((w) => w.status === 'completed').length;
  const activeOrders = pendingOrders + inProgressOrders;
  const criticalOrders = workOrders.filter(
    (w) => w.priority === 'critical' && w.status !== 'completed'
  ).length;
  const woCompletionRate =
    workOrders.length > 0 ? Math.round((completedOrders / workOrders.length) * 100) : 100;

  // Live Critical alerts
  const lowStockCount = spareParts.filter((p) => p.stockQuantity <= p.minReorderPoint).length;
  const siteOverduePMCount = sitePMPlans.filter((plan) => {
    const asset = assets.find((a) => a.code === plan.equipmentId || a.id === plan.equipmentId);
    return evaluateSitePMPlan(plan, asset).state === 'overdue';
  }).length;
  const overduePMCount =
    preventiveTasks.filter((t) => t.status === 'overdue').length + siteOverduePMCount;
  const pendingIncidentsCount = incidents.filter((i) => i.status === 'pending').length;

  // Filtered Fleet Preview
  const filteredFleetPreview = useMemo(() => {
    const list = assets.filter((asset) => {
      if (fleetFilter === 'all') return true;
      if (fleetFilter === 'earthmoving') {
        return ['excavator', 'loader', 'bulldozer', 'grader', 'roller'].includes(
          asset.machineType || ''
        );
      }
      if (fleetFilter === 'haulage') {
        return asset.machineType === 'dumptruck' || asset.category.includes('کمپرسی') || asset.category.includes('میکسر');
      }
      if (fleetFilter === 'light') {
        return asset.category.includes('سبک') || asset.category.includes('سواری') || asset.category.includes('تاسیسات');
      }
      return true;
    });
    // Sort attention-needed items first, then active machines
    return [...list]
      .sort((a, b) => {
        const rank = (s: string) => (s === 'breakdown' ? 0 : s === 'maintenance' ? 1 : 2);
        return rank(a.status) - rank(b.status);
      })
      .slice(0, 6);
  }, [assets, fleetFilter]);

  const getStatusMeta = (status: string) => {
    switch (status) {
      case 'operational':
        return { label: 'عملیاتی', dot: 'bg-teal-400', text: 'text-teal-300' };
      case 'maintenance':
        return { label: 'در دست سرویس', dot: 'bg-amber-400', text: 'text-amber-300' };
      case 'breakdown':
        return { label: 'توقف خرابی', dot: 'bg-red-400', text: 'text-red-300' };
      default:
        return { label: 'آماده‌باش', dot: 'bg-sky-400', text: 'text-sky-300' };
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 2-Column Chabahar Precision Hero */}
      <section className="rounded-2xl surface-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Right: Editorial Briefing & Actions */}
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="text-xs text-amber-400 font-semibold flex flex-wrap items-center gap-2 tabular-nums">
                <button
                  type="button"
                  onClick={onOpenSiteSwitcher}
                  className="hover:underline text-amber-400 font-semibold cursor-pointer"
                  title="کلیک جهت تغییر کارگاه و پروژه"
                >
                  {activeWorkshop}
                </button>
                <span className="text-slate-600">·</span>
                <span className="text-slate-300 font-medium">{activeProject}</span>
                <span className="text-slate-600">·</span>
                <span className="text-teal-400 font-medium">{totalAssets} دستگاه فعال</span>
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-white leading-snug">
                پایش لحظه‌ای ماشین‌آلات سنگین و مدیریت هوشمند تعمیرات
              </h1>

              <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed max-w-xl">
                کنترل ساعت کارکرد و کیلومتر ناوگان، زمان‌بندی سرویس‌های دوره‌ای PM، مدیریت موجودی تانکر سوخت و صدور دستور کار رسمی با پشتیبانی کامل از حالت آفلاین.
              </p>
            </div>

            {/* Action Hierarchy: 1 Primary Amber CTA + Clean Secondary Controls */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={() => onNavigate('workorders')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer shadow-sm"
              >
                <Wrench className="w-4 h-4" />
                <span>صدور دستور کار سرویس</span>
              </button>

              <button
                onClick={() => onNavigate('fuel_logs')}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/[0.08] text-xs font-semibold transition cursor-pointer"
              >
                <Fuel className="w-4 h-4 text-amber-400" />
                <span>سوخت و کارکرد روزانه</span>
              </button>

              <button
                onClick={() => onNavigate('reports')}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border border-white/[0.08] text-xs font-semibold transition cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-teal-400" />
                <span>گزارش و پرینت</span>
              </button>

              <button
                onClick={onOpenQuickIncident}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-red-500/12 hover:bg-red-500/20 text-red-300 border border-red-500/25 text-xs font-semibold transition cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <span>اعلام خرابی</span>
              </button>

              <button
                onClick={onOpenDownloadHub}
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] text-xs font-medium transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">نصب دسکتاپ و موبایل</span>
              </button>
            </div>
          </div>

          {/* Left: High-res Chabahar Machinery Visual */}
          <div className="lg:col-span-5 relative min-h-[210px] lg:min-h-full bg-gradient-to-br from-slate-800 via-[#151d2b] to-[#0b0f17] overflow-hidden">
            {!heroImgError && (
              <img
                src={heroChabaharFleet}
                alt="ناوگان ماشین‌آلات سنگین کارگاه میناب"
                onError={() => setHeroImgError(true)}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-l from-[#121824] via-[#121824]/35 to-transparent hidden lg:block" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f17]/90 via-black/25 to-transparent" />
            <div className="theme-dark-text relative h-full flex items-end justify-between p-4 sm:p-5">
              <div>
                <p className="text-xs font-bold text-white">{activeWorkshop}</p>
                <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                  {operationalCount} دستگاه در حال کار · {overduePMCount} سرویس در نوبت پیگیری
                </p>
              </div>
              <button
                onClick={() => onNavigate('assets')}
                className="px-3 py-1.5 rounded-lg bg-black/55 hover:bg-black/75 backdrop-blur-sm border border-white/15 text-[11px] text-white font-semibold flex items-center gap-1 transition cursor-pointer"
              >
                <span>فهرست ناوگان</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-amber-400" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Live Computed KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Fleet Availability */}
        <div className="p-4 sm:p-5 rounded-2xl surface-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-medium">آماده‌به‌کاری ناوگان</span>
            <Gauge className="w-4 h-4 text-teal-400" />
          </div>
          <div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-black text-white">{fleetAvailability}٪</span>
              <span className="text-[11px] text-teal-400 font-medium">هدف ۹۲٪</span>
            </div>
            <div className="mt-3 w-full bg-white/[0.06] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-teal-400 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${fleetAvailability}%` }}
              />
            </div>
          </div>
        </div>

        {/* 2. Fleet Operational Split */}
        <div className="p-4 sm:p-5 rounded-2xl surface-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-medium">وضعیت ناوگان کارگاه</span>
            <Truck className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-black text-white">{operationalCount}</span>
              <span className="text-xs text-slate-400">از {totalAssets} دستگاه فعال</span>
            </div>
            <p className="mt-2.5 text-[11px] text-slate-400 tabular-nums">
              <span className="text-amber-400 font-semibold">{maintenanceCount}</span> در سرویس ·{' '}
              <span className="text-red-400 font-semibold">{breakdownCount}</span> متوقف
            </p>
          </div>
        </div>

        {/* 3. Live Fuel Tanker Balance */}
        <div
          onClick={() => onNavigate('fuel_logs')}
          className="p-4 sm:p-5 rounded-2xl surface-card hover:border-amber-500/35 transition cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-medium">موجودی تانکر سوخت</span>
            <Fuel className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-black text-white">
                {fuelSummary.balance.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">لیتر</span>
            </div>
            <p className="mt-2.5 text-[11px] text-slate-400 tabular-nums">
              مصرف ثبت‌شده: {fuelSummary.totalIssue.toLocaleString()} لیتر ({fuelSummary.recordsCount} تراکنش)
            </p>
          </div>
        </div>

        {/* 4. Work Order Performance */}
        <div
          onClick={() => onNavigate('workorders')}
          className="p-4 sm:p-5 rounded-2xl surface-card hover:border-teal-500/35 transition cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-medium">عملکرد دستور کارها</span>
            <ClipboardCheck className="w-4 h-4 text-teal-400" />
          </div>
          <div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl font-black text-white">{woCompletionRate}٪</span>
              <span className="text-xs text-slate-400">نرخ تکمیل</span>
            </div>
            <p className="mt-2.5 text-[11px] text-slate-400 tabular-nums">
              <span className="text-amber-400 font-semibold">{activeOrders}</span> دستور کار باز ·{' '}
              <span className="text-teal-400 font-semibold">{completedOrders}</span> بسته شده
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Split: Fleet Monitor (2 cols) + Urgent Action Queue (1 col) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Fleet Monitor Panel */}
        <div className="lg:col-span-2 p-5 sm:p-6 rounded-2xl surface-card space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-400" />
                نمای سریع وضعیت ماشین‌آلات ناوگان
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                انتخاب هر ردیف جهت باز کردن شناسنامه فنی، راننده و مشخصات فیلتر دستگاه
              </p>
            </div>

            <button
              onClick={() => onNavigate('assets')}
              className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 transition cursor-pointer self-start sm:self-auto"
            >
              <span>مشاهده جدول کامل ({totalAssets})</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.08] pb-3">
            {[
              { id: 'all' as FleetFilterTab, label: 'همه ناوگان' },
              { id: 'earthmoving' as FleetFilterTab, label: 'راه‌سازی و خاکی' },
              { id: 'haulage' as FleetFilterTab, label: 'کمپرسی و میکسر' },
              { id: 'light' as FleetFilterTab, label: 'سبک و ترابری' }
            ].map((tab) => {
              const active = fleetFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setFleetFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Clean Unboxed Fleet Rows */}
          <div className="divide-y divide-white/[0.06]">
            {filteredFleetPreview.map((asset) => {
              const unit = getAssetMeterUnit(asset) === 'km' ? 'کیلومتر' : 'ساعت';
              const meta = getStatusMeta(asset.status);
              return (
                <div
                  key={asset.id}
                  onClick={() => onNavigate('assets', asset.code)}
                  className="flex items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-xl hover:bg-white/[0.03] transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1.5 rounded-lg shrink-0 tabular-nums">
                      {asset.code}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-[13px] font-bold text-slate-100 group-hover:text-amber-300 transition truncate">
                        {asset.name}
                      </h3>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {asset.driverName || asset.operatorInCharge} · {asset.workshopLocation}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="hidden sm:block text-left tabular-nums">
                      <span className="font-mono text-xs font-semibold text-slate-200">
                        {asset.runningHours.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-400 mr-1">{unit}</span>
                    </div>

                    <div className={`flex items-center gap-1.5 text-xs font-medium ${meta.text}`}>
                      <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                      <span>{meta.label}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Urgent Action Queue & Work Orders Breakdown */}
        <div className="space-y-4">
          <div className="p-5 rounded-2xl surface-card space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-amber-400" />
              هشدارهای نیازمند اقدام
            </h2>

            <div className="space-y-2.5">
              {criticalOrders > 0 && (
                <button
                  onClick={() => onNavigate('workorders')}
                  className="w-full text-right p-3.5 rounded-xl bg-red-500/10 hover:bg-red-500/15 border border-red-500/25 flex items-start gap-2.5 transition cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold text-red-300 tabular-nums">
                      {criticalOrders} دستور کار اضطراری باز
                    </h3>
                    <p className="text-[11px] text-slate-300/80 mt-0.5 leading-relaxed">
                      تجهیزات بحرانی با اولویت فوری در انتظار اعزام تعمیرکار.
                    </p>
                  </div>
                </button>
              )}

              {overduePMCount > 0 && (
                <button
                  onClick={() => onNavigate('preventive')}
                  className="w-full text-right p-3.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/25 flex items-start gap-2.5 transition cursor-pointer"
                >
                  <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold text-amber-300 tabular-nums">
                      {overduePMCount} سرویس دوره‌ای سررسید شده
                    </h3>
                    <p className="text-[11px] text-slate-300/80 mt-0.5 leading-relaxed">
                      چک‌لیست تعویض روغن و فیلتر دستگاه‌ها نیازمند ثبت سرویس است.
                    </p>
                  </div>
                </button>
              )}

              {lowStockCount > 0 && (
                <button
                  onClick={() => onNavigate('spareparts')}
                  className="w-full text-right p-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/25 flex items-start gap-2.5 transition cursor-pointer"
                >
                  <Layers className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold text-rose-300 tabular-nums">
                      {lowStockCount} قلم قطعه زیر نقطه سفارش
                    </h3>
                    <p className="text-[11px] text-slate-300/80 mt-0.5 leading-relaxed">
                      جهت بررسی موجودی انبار و ثبت درخواست خرید کلیک کنید.
                    </p>
                  </div>
                </button>
              )}

              {pendingIncidentsCount > 0 && (
                <button
                  onClick={() => onNavigate('incidents')}
                  className="w-full text-right p-3.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/15 border border-orange-500/25 flex items-start gap-2.5 transition cursor-pointer"
                >
                  <AlertOctagon className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold text-orange-300 tabular-nums">
                      {pendingIncidentsCount} گزارش خرابی جدید از اپراتور
                    </h3>
                    <p className="text-[11px] text-slate-300/80 mt-0.5 leading-relaxed">
                      جهت بررسی و تبدیل به دستور کار تعمیراتی کلیک کنید.
                    </p>
                  </div>
                </button>
              )}

              {criticalOrders === 0 &&
                overduePMCount === 0 &&
                lowStockCount === 0 &&
                pendingIncidentsCount === 0 && (
                  <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/25 text-xs text-teal-300">
                    تمامی سرویس‌ها و دستور کارهای ناوگان در وضعیت پایدار قرار دارند.
                  </div>
                )}
            </div>
          </div>

          {/* Work Orders Summary */}
          <div className="p-5 rounded-2xl surface-card text-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-100">خلاصه کارتابل دستور کارها</span>
              <span className="text-[11px] text-teal-400 font-mono tabular-nums">
                {workOrders.length} کل
              </span>
            </div>

            <div className="space-y-2 text-[11px] tabular-nums">
              <div className="flex justify-between items-center text-slate-300">
                <span>در انتظار اقدام / قطعه:</span>
                <span className="font-bold text-amber-400">{pendingOrders}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>در حال اجرا توسط تکنسین:</span>
                <span className="font-bold text-teal-400">{inProgressOrders}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>تکمیل و راه‌اندازی شده:</span>
                <span className="font-bold text-slate-100">{completedOrders}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
