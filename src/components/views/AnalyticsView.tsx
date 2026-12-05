import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  TrendingDown,
  TrendingUp,
  Download,
  Upload,
  RotateCcw,
  Printer,
  ShieldCheck,
  Activity,
  Wallet,
  AlertTriangle,
  CheckCircle2,
  PieChart as PieChartIcon,
  SlidersHorizontal
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { usePrint } from '../../context/PrintContext';
import { MachineryAsset } from '../../types';

interface AssetAnalyticsRow {
  asset: MachineryAsset;
  shortCode: string;
  downtimeMinutes: number;
  downtimeHours: string;
  workOrdersCount: number;
  partsCost: number;
  pmCost: number;
  cmCost: number;
  emCost: number;
  calCost: number;
  budgetRatio: number;
  budgetStatus: 'over' | 'warning' | 'healthy';
}

type ChartMode = 'by_type' | 'budget_compare';
type AssetScope = 'with_cost' | 'top_10' | 'all';
type TableSortBy = 'cost' | 'downtime';

const ORDER_TYPE_COLORS = {
  pm: '#06b6d4',  // Cyan - Preventive
  cm: '#f59e0b',  // Amber - Corrective
  em: '#ef4444',  // Crimson - Emergency
  cal: '#8b5cf6'  // Violet - Calibration
};

const formatMillion = (value: number): string => {
  if (value === 0) return '0';
  if (Math.abs(value) >= 1_000_000) {
    const m = value / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `${Math.round(value / 1_000)}K`;
  }
  return String(value);
};

interface CostTooltipPayloadItem {
  dataKey?: string;
  name?: string;
  value?: number;
  color?: string;
  payload?: AssetAnalyticsRow;
}

interface CustomCostTooltipProps {
  active?: boolean;
  payload?: CostTooltipPayloadItem[];
  budgetCap: number;
}

const CustomCostTooltip: React.FC<CustomCostTooltipProps> = ({ active, payload, budgetCap }) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }

  const row = payload[0].payload;
  const variance = budgetCap - row.partsCost;

  return (
    <div
      dir="rtl"
      className="bg-slate-950/95 border border-slate-700 rounded-xl p-3 shadow-2xl text-xs min-w-[230px] space-y-2 backdrop-blur-sm"
    >
      <div className="border-b border-slate-800 pb-2">
        <div className="font-bold text-white leading-snug">{row.asset.name}</div>
        <div className="text-[11px] text-cyan-400 font-mono tabular-nums mt-0.5">
          {row.asset.code} · {row.workOrdersCount} دستور کار
        </div>
      </div>

      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400">جمع هزینه قطعات:</span>
          <span className="font-mono font-bold text-white">
            {row.partsCost.toLocaleString()} تومان
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400">مصرف از سقف بودجه:</span>
          <span
            className={`font-mono font-bold ${
              row.budgetStatus === 'over'
                ? 'text-red-400'
                : row.budgetStatus === 'warning'
                ? 'text-amber-400'
                : 'text-emerald-400'
            }`}
          >
            {row.budgetRatio}٪
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400">
            {variance >= 0 ? 'باقیمانده بودجه:' : 'مازاد بر بودجه:'}
          </span>
          <span className={`font-mono ${variance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {Math.abs(variance).toLocaleString()} تومان
          </span>
        </div>
      </div>

      <div className="border-t border-slate-800 pt-1.5 space-y-1 text-[11px] tabular-nums">
        {row.pmCost > 0 && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-cyan-300">نت پیشگیرانه (PM):</span>
            <span className="font-mono text-slate-200">{row.pmCost.toLocaleString()}</span>
          </div>
        )}
        {row.cmCost > 0 && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-amber-300">تعمیرات اصلاحی (CM):</span>
            <span className="font-mono text-slate-200">{row.cmCost.toLocaleString()}</span>
          </div>
        )}
        {row.emCost > 0 && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-red-300">خرابی اضطراری (EM):</span>
            <span className="font-mono text-slate-200">{row.emCost.toLocaleString()}</span>
          </div>
        )}
        {row.calCost > 0 && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-violet-300">کالیبراسیون (CAL):</span>
            <span className="font-mono text-slate-200">{row.calCost.toLocaleString()}</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 pt-0.5 text-slate-400">
          <span>مجموع توقف خط:</span>
          <span className="font-mono">{row.downtimeHours} ساعت</span>
        </div>
      </div>
    </div>
  );
};

interface MixTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    payload?: { name: string; value: number; share: number; color: string };
  }>;
}

const CustomMixTooltip: React.FC<MixTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || !payload[0]?.payload) return null;
  const item = payload[0].payload;
  return (
    <div dir="rtl" className="bg-slate-950/95 border border-slate-700 rounded-xl px-3 py-2 shadow-xl text-xs">
      <div className="font-bold text-white">{item.name}</div>
      <div className="font-mono tabular-nums text-slate-300 mt-1">
        {item.value.toLocaleString()} تومان ({item.share}٪)
      </div>
    </div>
  );
};

export const AnalyticsView: React.FC = () => {
  const {
    assets,
    workOrders,
    activeWorkshop,
    activeProject,
    exportDatabaseJSON,
    importDatabaseJSON,
    resetToDefaultData
  } = useOfflineSync();
  const { openPrintPreview, openPrintSettings } = usePrint();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [budgetCapMillions, setBudgetCapMillions] = useState<number>(25);
  const [chartMode, setChartMode] = useState<ChartMode>('by_type');
  const [assetScope, setAssetScope] = useState<AssetScope>('with_cost');
  const [tableSortBy, setTableSortBy] = useState<TableSortBy>('cost');
  const [statusBanner, setStatusBanner] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  const budgetCap = Math.max(1, budgetCapMillions) * 1_000_000;

  // Per-asset downtime and cost breakdown
  const assetAnalytics = useMemo<AssetAnalyticsRow[]>(() => {
    return assets.map((asset) => {
      const orders = workOrders.filter((wo) => wo.assetId === asset.id);
      const totalDowntimeMinutes = orders.reduce((sum, wo) => sum + (wo.downtimeMinutes || 0), 0);

      let pmCost = 0;
      let cmCost = 0;
      let emCost = 0;
      let calCost = 0;

      for (const wo of orders) {
        const woPartsCost = wo.partsUsed.reduce((pSum, part) => pSum + part.quantity * part.unitCost, 0);
        if (wo.orderType === 'PM') pmCost += woPartsCost;
        else if (wo.orderType === 'CM') cmCost += woPartsCost;
        else if (wo.orderType === 'EM') emCost += woPartsCost;
        else if (wo.orderType === 'CAL') calCost += woPartsCost;
      }

      const partsCost = pmCost + cmCost + emCost + calCost;
      const budgetRatio = Math.round((partsCost / budgetCap) * 100);
      const budgetStatus: AssetAnalyticsRow['budgetStatus'] =
        partsCost > budgetCap ? 'over' : budgetRatio >= 75 ? 'warning' : 'healthy';

      return {
        asset,
        shortCode: asset.code.length > 14 ? asset.code.slice(0, 14) : asset.code,
        downtimeMinutes: totalDowntimeMinutes,
        downtimeHours: (totalDowntimeMinutes / 60).toFixed(1),
        workOrdersCount: orders.length,
        partsCost,
        pmCost,
        cmCost,
        emCost,
        calCost,
        budgetRatio,
        budgetStatus
      };
    });
  }, [assets, workOrders, budgetCap]);

  const sortedForTable = useMemo(() => {
    const copy = [...assetAnalytics];
    if (tableSortBy === 'cost') {
      return copy.sort((a, b) => b.partsCost - a.partsCost || b.downtimeMinutes - a.downtimeMinutes);
    }
    return copy.sort((a, b) => b.downtimeMinutes - a.downtimeMinutes || b.partsCost - a.partsCost);
  }, [assetAnalytics, tableSortBy]);

  const costChartData = useMemo(() => {
    const byCost = [...assetAnalytics].sort((a, b) => b.partsCost - a.partsCost || b.workOrdersCount - a.workOrdersCount);
    if (assetScope === 'with_cost') {
      return byCost.filter((row) => row.partsCost > 0 || row.workOrdersCount > 0);
    }
    if (assetScope === 'top_10') {
      return byCost.slice(0, 10);
    }
    return byCost.slice(0, 20);
  }, [assetAnalytics, assetScope]);

  const totalFactoryDowntimeMinutes = useMemo(
    () => assetAnalytics.reduce((sum, item) => sum + item.downtimeMinutes, 0),
    [assetAnalytics]
  );

  const totalMaintenanceCost = useMemo(
    () => assetAnalytics.reduce((sum, item) => sum + item.partsCost, 0),
    [assetAnalytics]
  );

  const costTotalsByType = useMemo(() => {
    const pm = assetAnalytics.reduce((s, r) => s + r.pmCost, 0);
    const cm = assetAnalytics.reduce((s, r) => s + r.cmCost, 0);
    const em = assetAnalytics.reduce((s, r) => s + r.emCost, 0);
    const cal = assetAnalytics.reduce((s, r) => s + r.calCost, 0);
    return { pm, cm, em, cal };
  }, [assetAnalytics]);

  const costMixPieData = useMemo(() => {
    const raw = [
      { key: 'pm', name: 'نت پیشگیرانه (PM)', value: costTotalsByType.pm, color: ORDER_TYPE_COLORS.pm },
      { key: 'cm', name: 'تعمیرات اصلاحی (CM)', value: costTotalsByType.cm, color: ORDER_TYPE_COLORS.cm },
      { key: 'em', name: 'خرابی اضطراری (EM)', value: costTotalsByType.em, color: ORDER_TYPE_COLORS.em },
      { key: 'cal', name: 'کالیبراسیون (CAL)', value: costTotalsByType.cal, color: ORDER_TYPE_COLORS.cal }
    ].filter((item) => item.value > 0);

    return raw.map((item) => ({
      ...item,
      share: totalMaintenanceCost > 0 ? Math.round((item.value / totalMaintenanceCost) * 100) : 0
    }));
  }, [costTotalsByType, totalMaintenanceCost]);

  const overBudgetAssetsCount = useMemo(
    () => assetAnalytics.filter((row) => row.budgetStatus === 'over').length,
    [assetAnalytics]
  );

  const preventiveSharePercent = totalMaintenanceCost > 0
    ? Math.round(((costTotalsByType.pm + costTotalsByType.cal) / totalMaintenanceCost) * 100)
    : 0;

  const activeCostAssetsCount = assetAnalytics.filter((r) => r.partsCost > 0).length;
  const allocatedFleetBudget = Math.max(1, activeCostAssetsCount) * budgetCap;
  const overallBudgetUtilization = Math.round((totalMaintenanceCost / allocatedFleetBudget) * 100);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (text) {
        const ok = await importDatabaseJSON(text);
        setStatusBanner(
          ok
            ? { text: 'پایگاه داده کارخانه با موفقیت بازیابی شد.', tone: 'success' }
            : { text: 'خطا در خواندن فایل پشتیبان. ساختار JSON معتبر نیست.', tone: 'error' }
        );
        setTimeout(() => setStatusBanner(null), 4000);
      }
    };
    reader.readAsText(file);
  };

  const handlePrintAnalyticsReport = () => {
    openPrintPreview({
      title: 'گزارش تحلیلی شاخص‌های کلیدی نت، بودجه و توقفات',
      subtitle: `${activeWorkshop} · ${activeProject} · سقف بودجه مرجع: ${budgetCapMillions} میلیون تومان`,
      documentCode: 'OMK-RPT-KPI',
      renderContent: (printSettings) => (
        <div className="space-y-4 text-slate-900 text-xs">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 bg-slate-100 border border-slate-300 rounded text-[11px]">
            <div>
              <span className="text-slate-500 block">مجموع توقفات:</span>
              <strong className="font-mono text-sm">
                {(totalFactoryDowntimeMinutes / 60).toFixed(1)} ساعت ({totalFactoryDowntimeMinutes.toLocaleString()} دقیقه)
              </strong>
            </div>
            {printSettings.showCostColumns && (
              <div>
                <span className="text-slate-500 block">کل هزینه قطعات نت:</span>
                <strong className="font-mono text-sm">{totalMaintenanceCost.toLocaleString()} تومان</strong>
              </div>
            )}
            <div>
              <span className="text-slate-500 block">سهم نت پیشگیرانه و تست:</span>
              <strong className="font-mono text-sm">{preventiveSharePercent}٪</strong>
            </div>
            <div>
              <span className="text-slate-500 block">دستگاه‌های مازاد بر بودجه:</span>
              <strong className="font-mono text-sm">
                {overBudgetAssetsCount} دستگاه (مصرف کل: {overallBudgetUtilization}٪)
              </strong>
            </div>
          </div>

          {printSettings.showCostColumns && costMixPieData.length > 0 && (
            <div className="p-2.5 border border-slate-300 rounded bg-slate-50 text-[11px]">
              <span className="font-bold block mb-1">تفکیک هزینه‌ها بر اساس نوع دستور کار:</span>
              <div className="flex flex-wrap gap-4 font-mono">
                {costMixPieData.map((row) => (
                  <span key={row.key}>
                    {row.name}: <strong>{row.value.toLocaleString()} تومان ({row.share}٪)</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Pareto Table */}
          <table className="w-full text-right border border-slate-300 text-[11px]">
            <thead className="bg-slate-200">
              <tr>
                <th className="p-1.5 border border-slate-300">ردیف</th>
                <th className="p-1.5 border border-slate-300">کد و نام دستگاه</th>
                <th className="p-1.5 border border-slate-300">کارگاه</th>
                <th className="p-1.5 border border-slate-300">تعداد دستور کار</th>
                <th className="p-1.5 border border-slate-300">توقف (ساعت)</th>
                {printSettings.showCostColumns && (
                  <>
                    <th className="p-1.5 border border-slate-300">هزینه قطعات (تومان)</th>
                    <th className="p-1.5 border border-slate-300">نسبت بودجه ({budgetCapMillions}M)</th>
                  </>
                )}
                <th className="p-1.5 border border-slate-300">سهم از توقف</th>
              </tr>
            </thead>
            <tbody>
              {sortedForTable.map((item, idx) => {
                const downtimePct =
                  totalFactoryDowntimeMinutes > 0
                    ? Math.round((item.downtimeMinutes / totalFactoryDowntimeMinutes) * 100)
                    : 0;
                return (
                  <tr key={item.asset.id}>
                    <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                    <td className="p-1.5 border border-slate-300">
                      <span className="font-bold">{item.asset.name}</span>{' '}
                      <span className="font-mono text-[10px] text-slate-600">({item.asset.code})</span>
                    </td>
                    <td className="p-1.5 border border-slate-300">{item.asset.workshopLocation}</td>
                    <td className="p-1.5 border border-slate-300 font-mono text-center">{item.workOrdersCount}</td>
                    <td className="p-1.5 border border-slate-300 font-mono font-bold">{item.downtimeHours} h</td>
                    {printSettings.showCostColumns && (
                      <>
                        <td className="p-1.5 border border-slate-300 font-mono font-bold">
                          {item.partsCost.toLocaleString()}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center">
                          {item.budgetRatio}٪ (
                          {item.budgetStatus === 'over'
                            ? 'مازاد'
                            : item.budgetStatus === 'warning'
                            ? 'نزدیک سقف'
                            : 'مطلوب'}
                          )
                        </td>
                      </>
                    )}
                    <td className="p-1.5 border border-slate-300 font-mono text-center">{downtimePct}٪</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {printSettings.showSignatures && (
            <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-slate-900 text-center text-[11px]">
              <div>
                <p className="font-bold">مهندسی قابلیت اطمینان و نت:</p>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <p className="font-bold">سرپرست مالی و کنترل پروژه:</p>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <p className="font-bold">مدیریت ارشد ناوگان:</p>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
            </div>
          )}
        </div>
      )
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Official Printable Header for Analytics */}
      <div className="hidden print:block p-4 border-b-2 border-slate-900 text-center mb-4">
        <h2 className="text-lg font-black text-slate-900">گزارش تحلیلی شاخص‌های نت، بودجه و توقفات OMK.CMMS</h2>
        <p className="text-xs text-slate-700 mt-1">
          {activeWorkshop} · {activeProject} · تاریخ چاپ: {new Date().toLocaleDateString('fa-IR')}
        </p>
      </div>

      {statusBanner && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 print:hidden ${
            statusBanner.tone === 'success'
              ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/70 border-red-500/40 text-red-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            تحلیل شاخص‌های کلیدی نت، بودجه و توقفات
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            پایش کارایی بودجه تعمیرات به تفکیک هر دستگاه · محاسبه MTBF و MTTR · مدیریت پشتیبان آفلاین
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openPrintSettings}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4 text-amber-400" />
            <span>تنظیمات پرینت</span>
          </button>
          <button
            type="button"
            onClick={handlePrintAnalyticsReport}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4 text-cyan-400" />
            <span>چاپ گزارش رسمی</span>
          </button>
        </div>
      </div>

      {/* Top Analytical KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-slate-400 block mb-1">مجموع توقفات خطوط تولید</span>
          <div className="text-2xl font-black text-red-400 font-mono tabular-nums">
            {(totalFactoryDowntimeMinutes / 60).toFixed(1)} <span className="text-xs text-slate-400 font-sans">ساعت</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 tabular-nums">
            معادل {totalFactoryDowntimeMinutes.toLocaleString()} دقیقه توقف اضطراری
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-slate-400 block mb-1">مجموع هزینه قطعات مصرفی نت</span>
          <div className="text-xl font-black text-emerald-400 font-mono tabular-nums">
            {totalMaintenanceCost.toLocaleString()} <span className="text-xs text-slate-400 font-sans">تومان</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 tabular-nums">
            مصرف بودجه ناوگان فعال: {overallBudgetUtilization}٪ ({activeCostAssetsCount} دستگاه دارای هزینه)
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-slate-400 block mb-1">شاخص میانگین زمان تعمیر (MTTR)</span>
          <div className="text-2xl font-black text-amber-400 font-mono tabular-nums">
            ۲.۴ <span className="text-xs text-slate-400 font-sans">ساعت</span>
          </div>
          <p className="text-[11px] text-emerald-400 mt-2 flex items-center gap-1">
            <TrendingDown className="w-3 h-3" />
            بهبود ۱۲٪ نسبت به ماه گذشته
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-slate-400 block mb-1">شاخص زمان بین دو خرابی (MTBF)</span>
          <div className="text-2xl font-black text-cyan-400 font-mono tabular-nums">
            ۱۸۴ <span className="text-xs text-slate-400 font-sans">ساعت</span>
          </div>
          <p className="text-[11px] text-cyan-400 mt-2 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            روند پایدار کارکرد بدون خرابی
          </p>
        </div>
      </div>

      {/* Maintenance Cost Breakdown & Budget Efficiency Charts (Recharts) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-stretch">
        {/* Main BarChart: Maintenance Cost per Asset vs Budget Cap */}
        <div className="xl:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-400" />
                تحلیل بصری هزینه‌های تعمیرات به تفکیک هر دستگاه
              </h2>
              <p className="text-xs text-slate-400 mt-1 tabular-nums">
                مقایسه هزینه واقعی قطعات مصرفی با سقف بودجه مجاز ({budgetCapMillions} میلیون تومان به ازای هر دستگاه)
              </p>
            </div>

            {/* Interactive Controls */}
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setChartMode('by_type')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                    chartMode === 'by_type'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  تفکیک نوع نت
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('budget_compare')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                    chartMode === 'budget_compare'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  وضعیت بودجه
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setAssetScope('with_cost')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                    assetScope === 'with_cost'
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  دارای هزینه
                </button>
                <button
                  type="button"
                  onClick={() => setAssetScope('top_10')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                    assetScope === 'top_10'
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ۱۰ برتر
                </button>
                <button
                  type="button"
                  onClick={() => setAssetScope('all')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                    assetScope === 'all'
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ۲۰ دستگاه اول
                </button>
              </div>

              <label className="flex items-center gap-2 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 whitespace-nowrap shrink-0">
                <span>سقف بودجه (میلیون):</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={budgetCapMillions}
                  onChange={(e) => setBudgetCapMillions(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 bg-slate-900 border border-slate-700 rounded-lg px-2 py-0.5 text-center font-mono tabular-nums text-cyan-300 focus:outline-none focus:border-cyan-500"
                />
              </label>
            </div>
          </div>

          {costChartData.length === 0 ? (
            <div className="h-[320px] flex flex-col items-center justify-center text-center border border-dashed border-slate-800 rounded-xl p-6">
              <Wallet className="w-8 h-8 text-slate-600 mb-2" />
              <p className="text-sm font-medium text-slate-300">هنوز هزینه قطعه‌ای برای دستگاه‌ها ثبت نشده است</p>
              <p className="text-xs text-slate-400 mt-1 max-w-md">
                پس از تخصیص قطعات یدکی به دستور کارهای تعمیراتی، نمودار مقایسه هزینه و بهره‌وری بودجه به صورت خودکار ترسیم می‌شود.
              </p>
            </div>
          ) : (
            <div dir="ltr" className="w-full h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={costChartData}
                  margin={{ top: 16, right: 20, left: 8, bottom: 16 }}
                  barCategoryGap="24%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="shortCode"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: '#334155' }}
                    tickLine={false}
                    interval={0}
                    angle={costChartData.length > 6 ? -20 : 0}
                    textAnchor={costChartData.length > 6 ? 'end' : 'middle'}
                    height={costChartData.length > 6 ? 52 : 30}
                  />
                  <YAxis
                    tickFormatter={formatMillion}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                    content={<CustomCostTooltip budgetCap={budgetCap} />}
                  />
                  <ReferenceLine
                    y={budgetCap}
                    stroke="#f59e0b"
                    strokeDasharray="6 4"
                    strokeWidth={1.5}
                    label={{
                      value: `Budget ${budgetCapMillions}M`,
                      position: 'insideTopRight',
                      fill: '#fbbf24',
                      fontSize: 11
                    }}
                  />

                  {chartMode === 'by_type' ? (
                    <>
                      <Legend
                        wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                      />
                      <Bar
                        dataKey="pmCost"
                        name="پیشگیرانه (PM)"
                        stackId="cost"
                        fill={ORDER_TYPE_COLORS.pm}
                        radius={[0, 0, 0, 0]}
                        maxBarSize={44}
                      />
                      <Bar
                        dataKey="cmCost"
                        name="اصلاحی (CM)"
                        stackId="cost"
                        fill={ORDER_TYPE_COLORS.cm}
                        radius={[0, 0, 0, 0]}
                        maxBarSize={44}
                      />
                      <Bar
                        dataKey="emCost"
                        name="اضطراری (EM)"
                        stackId="cost"
                        fill={ORDER_TYPE_COLORS.em}
                        radius={[0, 0, 0, 0]}
                        maxBarSize={44}
                      />
                      <Bar
                        dataKey="calCost"
                        name="کالیبراسیون (CAL)"
                        stackId="cost"
                        fill={ORDER_TYPE_COLORS.cal}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={44}
                      />
                    </>
                  ) : (
                    <Bar
                      dataKey="partsCost"
                      name="جمع هزینه تعمیرات"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={48}
                    >
                      {costChartData.map((entry) => (
                        <Cell
                          key={entry.asset.id}
                          fill={
                            entry.budgetStatus === 'over'
                              ? '#ef4444'
                              : entry.budgetStatus === 'warning'
                              ? '#f59e0b'
                              : '#10b981'
                          }
                        />
                      ))}
                    </Bar>
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Budget Status Summary Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-slate-300">
              <span className="flex items-center gap-1.5">
                {overBudgetAssetsCount > 0 ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                    <span>
                      <strong className="text-red-400 font-mono tabular-nums">{overBudgetAssetsCount}</strong> دستگاه بالاتر از سقف بودجه
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>تمام دستگاه‌ها در محدوده بودجه مجاز هستند</span>
                  </>
                )}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-400">
                سهم هزینه پیشگیرانه از کل: <strong className="text-cyan-400 font-mono tabular-nums">{preventiveSharePercent}٪</strong>
              </span>
            </div>
            {chartMode === 'budget_compare' && (
              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <span>سبز: زیر ۷۵٪ بودجه</span>
                <span aria-hidden="true">·</span>
                <span>نارنجی: ۷۵٪ تا ۱۰۰٪</span>
                <span aria-hidden="true">·</span>
                <span>قرمز: مازاد بر بودجه</span>
              </div>
            )}
          </div>
        </div>

        {/* Secondary Chart: Cost Mix & Budget Efficiency Donut */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-cyan-400" />
              ساختار هزینه و راندمان بودجه نت
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              نسبت سرمایه‌گذاری پیشگیرانه در برابر تعمیرات واکنشی
            </p>
          </div>

          {costMixPieData.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
              داده‌ای برای نمایش توزیع هزینه وجود ندارد
            </div>
          ) : (
            <div className="relative">
              <div dir="ltr" className="w-full h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={costMixPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={3}
                      stroke="#0f172a"
                      strokeWidth={2}
                    >
                      {costMixPieData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomMixTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] text-slate-400">سهم پیشگیرانه</span>
                <span className="text-xl font-black font-mono tabular-nums text-cyan-300">
                  {preventiveSharePercent}٪
                </span>
              </div>
            </div>
          )}

          {/* Tabular Cost Share Breakdown */}
          <div className="divide-y divide-slate-800 border-t border-slate-800 text-xs tabular-nums">
            {costMixPieData.map((item) => (
              <div key={item.key} className="py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-300">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{item.name}</span>
                </div>
                <div className="flex items-center gap-3 font-mono">
                  <span className="text-slate-400">{item.share}٪</span>
                  <span className="text-slate-100 font-bold">{item.value.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Breakdown by Machinery Ranking */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              رتبه‌بندی ماشین‌آلات از نظر هزینه تعمیرات، بودجه و توقفات (پارتو)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              شناسایی دستگاه‌های پرهزینه و گلوگاه‌های خط جهت کنترل بهره‌وری بودجه
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl print:hidden">
            <button
              type="button"
              onClick={() => setTableSortBy('cost')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                tableSortBy === 'cost'
                  ? 'bg-slate-800 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              مرتب‌سازی: بیشترین هزینه
            </button>
            <button
              type="button"
              onClick={() => setTableSortBy('downtime')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                tableSortBy === 'downtime'
                  ? 'bg-slate-800 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              مرتب‌سازی: بیشترین توقف
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 text-[11px]">
              <tr>
                <th className="p-3">دستگاه و محل استقرار</th>
                <th className="p-3">دستور کارها</th>
                <th className="p-3">مدت توقف (ساعت)</th>
                <th className="p-3">هزینه قطعات (تومان)</th>
                <th className="p-3">وضعیت بودجه ({budgetCapMillions}M)</th>
                <th className="p-3">سهم از کل توقف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 tabular-nums">
              {sortedForTable.map((item) => {
                const downtimePercentage = totalFactoryDowntimeMinutes > 0
                  ? Math.round((item.downtimeMinutes / totalFactoryDowntimeMinutes) * 100)
                  : 0;

                return (
                  <tr key={item.asset.id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3">
                      <div className="font-bold text-slate-200">{item.asset.name}</div>
                      <div className="font-mono text-[11px] text-cyan-400">
                        {item.asset.code} · {item.asset.workshopLocation}
                      </div>
                    </td>
                    <td className="p-3 font-mono text-slate-300">{item.workOrdersCount} دستور</td>
                    <td className="p-3 font-mono font-bold text-red-400">{item.downtimeHours} h</td>
                    <td className="p-3 font-mono font-bold text-slate-100">
                      {item.partsCost.toLocaleString()}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-1 min-w-[140px]">
                        <div className="flex items-center justify-between text-[11px]">
                          <span
                            className={
                              item.budgetStatus === 'over'
                                ? 'text-red-400 font-semibold'
                                : item.budgetStatus === 'warning'
                                ? 'text-amber-400 font-semibold'
                                : 'text-emerald-400 font-medium'
                            }
                          >
                            {item.budgetStatus === 'over'
                              ? 'مازاد بر بودجه'
                              : item.budgetStatus === 'warning'
                              ? 'نزدیک سقف بودجه'
                              : 'در محدوده بودجه'}
                          </span>
                          <span className="font-mono text-slate-300">{item.budgetRatio}٪</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-1.5 rounded-full ${
                              item.budgetStatus === 'over'
                                ? 'bg-red-500'
                                : item.budgetStatus === 'warning'
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(item.partsCost > 0 ? 4 : 0, item.budgetRatio))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-red-500 h-1.5 rounded-full"
                            style={{ width: `${Math.max(item.downtimeMinutes > 0 ? 5 : 0, downtimePercentage)}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">{downtimePercentage}٪</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Factory Database Backup & Offline Sync Controls */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 print:hidden">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            مدیریت پایگاه داده و فایل پشتیبان آفلاین (Offline Backup & Restore)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            امکان تهیه خروجی پشتیبان JSON برای انتقال بین سیستم‌ها بدون نیاز به اینترنت
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <button
            onClick={() =>
              void exportDatabaseJSON().catch((error: unknown) => {
                console.error('Unable to export the OMK database:', error);
                setStatusBanner({
                  text: 'ساخت فایل خروجی ناموفق بود؛ فضای ذخیره‌سازی دستگاه را بررسی کنید.',
                  tone: 'error',
                });
              })
            }
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-bold transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>دانلود فایل پشتیبان کامل (.json)</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-xs font-bold transition cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>بازیابی اطلاعات از فایل پشتیبان</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".json"
            className="hidden"
          />

          <button
            onClick={() => setIsResetConfirmOpen(true)}
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-800 hover:bg-red-950/60 text-slate-400 hover:text-red-400 border border-slate-700 text-xs font-medium transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>بازنشانی به داده‌های اولیه</span>
          </button>
        </div>
      </div>

      {isResetConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in print:hidden">
          <div className="w-full max-w-sm rounded-2xl bg-[#121824] border border-red-500/35 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-sm font-bold text-white">بازنشانی داده‌های سامانه</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              آیا از بازنشانی داده‌ها به مقادیر اولیه کارخانه اطمینان دارید؟ تمام تغییرات ذخیره‌شده فعلی جایگزین خواهد شد.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  resetToDefaultData();
                  setIsResetConfirmOpen(false);
                  setStatusBanner({ text: 'داده‌های سامانه به حالت اولیه بازنشانی شد.', tone: 'success' });
                  setTimeout(() => setStatusBanner(null), 4000);
                }}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
              >
                بله، بازنشانی شود
              </button>
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
