import React, { useMemo, useState } from 'react';
import { CalendarDays, Printer, Truck } from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { usePrint } from '../../context/PrintContext';
import { formatPersianDateDisplay, todayISODate } from '../../utils/pmStatus';

type ReportMode = 'daily' | 'monthly';

const incidentStatusLabel = (status: string) => {
  if (status === 'resolved') return 'رفع‌شده';
  if (status === 'converted_to_wo') return 'تبدیل به دستورکار';
  return 'در انتظار رسیدگی';
};

export const DailyOperationsReport: React.FC = () => {
  const { assets, dailyLogs, incidents, activeWorkshop, activeProject } = useOfflineSync();
  const { openPrintPreview } = usePrint();
  const [mode, setMode] = useState<ReportMode>('daily');
  const [selectedDate, setSelectedDate] = useState(todayISODate());
  const [selectedMonth, setSelectedMonth] = useState(todayISODate().slice(0, 7));

  const periodPrefix = mode === 'daily' ? selectedDate : selectedMonth;
  const periodLabel =
    mode === 'daily'
      ? formatPersianDateDisplay(selectedDate)
      : new Date(`${selectedMonth}-01T12:00:00`).toLocaleDateString('fa-IR', {
          year: 'numeric',
          month: 'long',
        });

  const assetById = useMemo(
    () => new Map(assets.map((asset) => [asset.id, asset])),
    [assets]
  );
  const reportLogs = useMemo(
    () =>
      dailyLogs
        .filter((log) => log.date.startsWith(periodPrefix))
        .sort((a, b) => a.date.localeCompare(b.date) || a.assetCode.localeCompare(b.assetCode)),
    [dailyLogs, periodPrefix]
  );
  const reportIncidents = useMemo(
    () =>
      incidents
        .filter((incident) => incident.reportedAt.slice(0, 10).startsWith(periodPrefix))
        .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt)),
    [incidents, periodPrefix]
  );
  const summary = useMemo(() => {
    const drivers = new Set(
      reportLogs
        .map((log) => log.operator.trim() || assetById.get(log.assetId)?.driverName || '')
        .filter(Boolean)
    );
    return {
      machines: new Set(reportLogs.map((log) => log.assetId)).size,
      loads: reportLogs.reduce((sum, log) => sum + Math.max(0, log.loadCount || 0), 0),
      workHours: reportLogs.reduce((sum, log) => sum + Math.max(0, log.workHours || 0), 0),
      drivers: drivers.size,
      incidents: reportIncidents.length,
    };
  }, [assetById, reportIncidents, reportLogs]);

  const handlePrint = () => {
    const reportTitle =
      mode === 'daily' ? 'گزارش روزانه عملیات ماشین‌آلات' : 'گزارش ماهانه عملیات ماشین‌آلات';
    openPrintPreview({
      title: reportTitle,
      subtitle: `${periodLabel} · ${activeWorkshop} · ${activeProject}`,
      documentCode: mode === 'daily' ? 'OMK-RPT-DAY' : 'OMK-RPT-MONTH',
      suggestedPaperSize: 'A4',
      suggestedOrientation: 'landscape',
      renderContent: (printSettings) => (
        <div className="space-y-3 text-slate-900 text-[10px]">
          <div className="grid grid-cols-5 gap-2">
            {[
              ['دستگاه‌های دارای گزارش', summary.machines],
              ['مجموع بار', summary.loads],
              ['ساعت کارکرد ثبت‌شده', summary.workHours],
              ['رانندگان / اپراتورها', summary.drivers],
              ['گزارش‌های خرابی', summary.incidents],
            ].map(([label, value]) => (
              <div key={label} className="rounded border border-slate-300 bg-slate-50 p-2 text-center">
                <div className="text-[9px] text-slate-600">{label}</div>
                <strong className="font-mono text-sm">{Number(value).toLocaleString('fa-IR')}</strong>
              </div>
            ))}
          </div>

          <h3 className="font-bold">کارکرد روزانه و عملیات</h3>
          <table className="w-full border-collapse border border-slate-400 text-right text-[9px]">
            <thead className="bg-slate-200">
              <tr>
                <th className="border border-slate-400 p-1">تاریخ</th>
                <th className="border border-slate-400 p-1">کد / ماشین‌آلات</th>
                <th className="border border-slate-400 p-1">قرائت کنتور</th>
                <th className="border border-slate-400 p-1">ساعت کار</th>
                <th className="border border-slate-400 p-1">تعداد بار</th>
                <th className="border border-slate-400 p-1">راننده / اپراتور</th>
                <th className="border border-slate-400 p-1">محل کارکرد</th>
                <th className="border border-slate-400 p-1">علت توقف</th>
              </tr>
            </thead>
            <tbody>
              {reportLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="border border-slate-400 p-3 text-center">
                    برای این بازه گزارش کارکردی ثبت نشده است.
                  </td>
                </tr>
              ) : (
                reportLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="border border-slate-400 p-1 whitespace-nowrap">
                      {formatPersianDateDisplay(log.date)}
                    </td>
                    <td className="border border-slate-400 p-1">
                      <strong>{log.assetCode}</strong> · {log.assetName}
                    </td>
                    <td className="border border-slate-400 p-1 text-center font-mono">
                      {log.meterReading == null ? '-' : `${log.meterReading.toLocaleString('fa-IR')} ${log.unit}`}
                    </td>
                    <td className="border border-slate-400 p-1 text-center">
                      {log.workHours.toLocaleString('fa-IR')}
                    </td>
                    <td className="border border-slate-400 p-1 text-center font-bold">
                      {(log.loadCount || 0).toLocaleString('fa-IR')}
                    </td>
                    <td className="border border-slate-400 p-1">
                      {log.operator || assetById.get(log.assetId)?.driverName || '-'}
                    </td>
                    <td className="border border-slate-400 p-1">
                      {log.location || activeWorkshop}
                    </td>
                    <td className="border border-slate-400 p-1">{log.idleReason || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <h3 className="font-bold">خرابی‌ها و گزارش اپراتورها</h3>
          <table className="w-full border-collapse border border-slate-400 text-right text-[9px]">
            <thead className="bg-slate-200">
              <tr>
                <th className="border border-slate-400 p-1">تاریخ</th>
                <th className="border border-slate-400 p-1">کد / ماشین‌آلات</th>
                <th className="border border-slate-400 p-1">راننده / گزارش‌دهنده</th>
                <th className="border border-slate-400 p-1">محل</th>
                <th className="border border-slate-400 p-1">شرح خرابی</th>
                <th className="border border-slate-400 p-1">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {reportIncidents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="border border-slate-400 p-3 text-center">
                    در این بازه گزارش خرابی ثبت نشده است.
                  </td>
                </tr>
              ) : (
                reportIncidents.map((incident) => (
                  <tr key={incident.id}>
                    <td className="border border-slate-400 p-1 whitespace-nowrap">
                      {formatPersianDateDisplay(incident.reportedAt)}
                    </td>
                    <td className="border border-slate-400 p-1">
                      <strong>{incident.assetCode}</strong> · {incident.assetName}
                    </td>
                    <td className="border border-slate-400 p-1">{incident.operatorName}</td>
                    <td className="border border-slate-400 p-1">{incident.workshop}</td>
                    <td className="border border-slate-400 p-1">{incident.description}</td>
                    <td className="border border-slate-400 p-1">{incidentStatusLabel(incident.status)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {printSettings.showSignatures && (
            <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-700 text-center text-[9px]">
              <div>تنظیم‌کننده گزارش<div className="h-7 border-b border-dashed border-slate-500" /></div>
              <div>سرپرست ماشین‌آلات<div className="h-7 border-b border-dashed border-slate-500" /></div>
              <div>مدیر پروژه<div className="h-7 border-b border-dashed border-slate-500" /></div>
            </div>
          )}
        </div>
      ),
    });
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:flex-row sm:items-end sm:justify-between print:hidden">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <span className="mb-1 block text-xs text-slate-400">نوع گزارش</span>
            <div className="flex rounded-xl border border-slate-700 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setMode('daily')}
                className={`rounded-lg px-3 py-2 text-xs ${mode === 'daily' ? 'bg-cyan-600 font-bold text-white' : 'text-slate-300'}`}
              >
                روزانه
              </button>
              <button
                type="button"
                onClick={() => setMode('monthly')}
                className={`rounded-lg px-3 py-2 text-xs ${mode === 'monthly' ? 'bg-cyan-600 font-bold text-white' : 'text-slate-300'}`}
              >
                ماهانه
              </button>
            </div>
          </div>
          <label className="text-xs text-slate-400">
            {mode === 'daily' ? 'تاریخ گزارش' : 'ماه گزارش'}
            <input
              type={mode === 'daily' ? 'date' : 'month'}
              value={mode === 'daily' ? selectedDate : selectedMonth}
              onChange={(event) =>
                mode === 'daily'
                  ? setSelectedDate(event.target.value)
                  : setSelectedMonth(event.target.value)
              }
              className="mt-1 block rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100"
            />
          </label>
          <div className="text-xs text-slate-400">
            <div className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-cyan-300" />{periodLabel}</div>
            <div className="mt-1">{activeWorkshop} · {activeProject}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-cyan-500"
        >
          <Printer className="h-4 w-4" />
          چاپ {mode === 'daily' ? 'روزانه' : 'ماهانه'} روی A4
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          ['دستگاه‌ها', summary.machines],
          ['مجموع بار', summary.loads],
          ['ساعت کار', summary.workHours],
          ['راننده / اپراتور', summary.drivers],
          ['خرابی‌ها', summary.incidents],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <span className="block text-xs text-slate-400">{label}</span>
            <strong className="mt-1 block font-mono text-xl text-white">
              {Number(value).toLocaleString('fa-IR')}
            </strong>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
        <div className="flex items-center gap-2 p-4 text-sm font-bold text-white">
          <Truck className="h-4 w-4 text-cyan-300" />
          کارکرد و بار ماشین‌آلات · {reportLogs.length} ردیف
        </div>
        <table className="w-full min-w-[900px] text-right text-xs">
          <thead className="bg-slate-950 text-slate-400">
            <tr>
              <th className="p-3">تاریخ</th>
              <th className="p-3">ماشین‌آلات</th>
              <th className="p-3">بار</th>
              <th className="p-3">ساعت</th>
              <th className="p-3">راننده / اپراتور</th>
              <th className="p-3">محل کارکرد</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            {reportLogs.map((log) => (
              <tr key={log.id}>
                <td className="p-3 whitespace-nowrap">{formatPersianDateDisplay(log.date)}</td>
                <td className="p-3">{log.assetCode} · {log.assetName}</td>
                <td className="p-3 font-mono">{(log.loadCount || 0).toLocaleString('fa-IR')}</td>
                <td className="p-3 font-mono">{log.workHours.toLocaleString('fa-IR')}</td>
                <td className="p-3">{log.operator || assetById.get(log.assetId)?.driverName || '-'}</td>
                <td className="p-3">{log.location || activeWorkshop}</td>
              </tr>
            ))}
            {reportLogs.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-slate-400">برای این بازه کارکردی ثبت نشده است.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
        <div className="p-4 text-sm font-bold text-white">خرابی‌ها و گزارش رانندگان · {reportIncidents.length} مورد</div>
        <table className="w-full min-w-[780px] text-right text-xs">
          <thead className="bg-slate-950 text-slate-400">
            <tr>
              <th className="p-3">تاریخ</th>
              <th className="p-3">ماشین‌آلات</th>
              <th className="p-3">گزارش‌دهنده</th>
              <th className="p-3">محل</th>
              <th className="p-3">شرح</th>
              <th className="p-3">وضعیت</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            {reportIncidents.map((incident) => (
              <tr key={incident.id}>
                <td className="p-3 whitespace-nowrap">{formatPersianDateDisplay(incident.reportedAt)}</td>
                <td className="p-3">{incident.assetCode} · {incident.assetName}</td>
                <td className="p-3">{incident.operatorName}</td>
                <td className="p-3">{incident.workshop}</td>
                <td className="p-3">{incident.description}</td>
                <td className="p-3">{incidentStatusLabel(incident.status)}</td>
              </tr>
            ))}
            {reportIncidents.length === 0 && (
              <tr><td colSpan={6} className="p-8 text-center text-slate-400">در این بازه گزارشی ثبت نشده است.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs leading-5 text-slate-400">
        تعداد بار و ساعات کار بر اساس فرم «ثبت کارکرد روزانه» محاسبه می‌شود؛ خرابی‌ها از گزارش‌های ثبت‌شده در بخش خرابی‌ها نمایش داده می‌شوند.
      </p>
    </section>
  );
};
