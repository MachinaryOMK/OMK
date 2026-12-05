import React, { useMemo, useState } from 'react';
import { Printer, Search, Truck } from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { usePrint } from '../../context/PrintContext';
import { MachineryAsset } from '../../types';

const ASSET_STATUS_LABELS: Record<MachineryAsset['status'], string> = {
  operational: 'عملیاتی',
  maintenance: 'در تعمیر',
  breakdown: 'خراب',
  standby: 'آماده‌به‌کار',
};

export const FleetInventoryReport: React.FC = () => {
  const { assets, activeWorkshop, activeProject } = useOfflineSync();
  const { openPrintPreview } = usePrint();
  const [search, setSearch] = useState('');

  const filteredAssets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return assets
      .filter((asset) =>
        !query ||
        [
          asset.code,
          asset.name,
          asset.model,
          asset.driverName,
          asset.plateNumber,
          asset.chassisNumber,
          asset.workshopLocation,
        ].some((value) => value?.toLocaleLowerCase().includes(query))
      )
      .sort((a, b) => a.code.localeCompare(b.code, 'fa'));
  }, [assets, search]);

  const handlePrint = () => {
    openPrintPreview({
      title: 'فهرست موجودی ماشین‌آلات',
      subtitle: `${activeWorkshop} · ${activeProject} · ${filteredAssets.length} دستگاه`,
      documentCode: 'OMK-RPT-FLEET',
      suggestedPaperSize: 'A4',
      suggestedOrientation: 'landscape',
      renderContent: () => (
        <table className="w-full border-collapse border border-slate-400 text-right text-[9px] text-slate-900">
          <thead className="bg-slate-200">
            <tr>
              <th className="border border-slate-400 p-1">ردیف</th>
              <th className="border border-slate-400 p-1">کد / ماشین‌آلات</th>
              <th className="border border-slate-400 p-1">دسته‌بندی / مدل</th>
              <th className="border border-slate-400 p-1">پلاک / شاسی</th>
              <th className="border border-slate-400 p-1">راننده / تماس</th>
              <th className="border border-slate-400 p-1">کارکرد</th>
              <th className="border border-slate-400 p-1">وضعیت</th>
              <th className="border border-slate-400 p-1">محل استقرار</th>
            </tr>
          </thead>
          <tbody>
            {filteredAssets.map((asset, index) => (
              <tr key={asset.id}>
                <td className="border border-slate-400 p-1 text-center">{index + 1}</td>
                <td className="border border-slate-400 p-1">
                  <strong>{asset.code}</strong> · {asset.name}
                </td>
                <td className="border border-slate-400 p-1">{asset.category} · {asset.model}</td>
                <td className="border border-slate-400 p-1 font-mono">
                  {asset.plateNumber || asset.chassisNumber || asset.serialNumber || '-'}
                </td>
                <td className="border border-slate-400 p-1">
                  {asset.driverName || 'ثبت‌نشده'}{asset.driverPhone ? ` · ${asset.driverPhone}` : ''}
                </td>
                <td className="border border-slate-400 p-1 text-center font-mono">
                  {asset.runningHours.toLocaleString('fa-IR')}
                </td>
                <td className="border border-slate-400 p-1">{ASSET_STATUS_LABELS[asset.status]}</td>
                <td className="border border-slate-400 p-1">{asset.workshopLocation}</td>
              </tr>
            ))}
            {filteredAssets.length === 0 && (
              <tr><td colSpan={8} className="border border-slate-400 p-3 text-center">ماشین‌آلاتی یافت نشد.</td></tr>
            )}
          </tbody>
        </table>
      ),
    });
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <Truck className="h-4 w-4 text-cyan-300" />
            فهرست ماشین‌آلات موجود
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {filteredAssets.length} دستگاه · {activeWorkshop} · {activeProject}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative">
            <Search className="absolute right-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جستجوی کد، دستگاه، راننده یا پلاک"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-3 pr-9 text-xs text-slate-100 sm:w-72"
            />
          </label>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-500"
          >
            <Printer className="h-4 w-4" />
            چاپ فهرست روی A4
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
        <table className="w-full min-w-[980px] text-right text-xs">
          <thead className="bg-slate-950 text-slate-400">
            <tr>
              <th className="p-3">کد</th>
              <th className="p-3">ماشین‌آلات / مدل</th>
              <th className="p-3">پلاک / شاسی</th>
              <th className="p-3">راننده</th>
              <th className="p-3">کارکرد</th>
              <th className="p-3">وضعیت</th>
              <th className="p-3">محل</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            {filteredAssets.map((asset) => (
              <tr key={asset.id}>
                <td className="p-3 font-mono font-bold text-cyan-300">{asset.code}</td>
                <td className="p-3">{asset.name} · {asset.model}</td>
                <td className="p-3 font-mono">{asset.plateNumber || asset.chassisNumber || '-'}</td>
                <td className="p-3">{asset.driverName || 'ثبت‌نشده'}</td>
                <td className="p-3 font-mono">{asset.runningHours.toLocaleString('fa-IR')}</td>
                <td className="p-3">{ASSET_STATUS_LABELS[asset.status]}</td>
                <td className="p-3">{asset.workshopLocation}</td>
              </tr>
            ))}
            {filteredAssets.length === 0 && (
              <tr><td colSpan={7} className="p-8 text-center text-slate-400">ماشین‌آلاتی یافت نشد.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
