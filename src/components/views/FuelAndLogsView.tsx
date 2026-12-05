import React, { useMemo, useState } from 'react';
import {
  Fuel,
  Gauge,
  Plus,
  Search,
  Download,
  Trash2,
  Pencil,
  AlertTriangle,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Clock
} from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { DailyMeterLog, FuelRecord } from '../../types';
import { formatPersianDateDisplay, getAssetMeterUnit, todayISODate } from '../../utils/pmStatus';
import { DEFAULT_WORKSHOP } from '../../constants/site';

export const FuelAndLogsView: React.FC = () => {
  const {
    assets,
    fuelRecords,
    dailyLogs,
    addFuelRecord,
    updateFuelRecord,
    deleteFuelRecord,
    addDailyLog,
    updateDailyLog,
    deleteDailyLog
  } = useOfflineSync();

  const [activeTab, setActiveTab] = useState<'fuel' | 'logs'>('fuel');
  const [searchTerm, setSearchTerm] = useState('');
  const [fuelTypeFilter, setFuelTypeFilter] = useState<'all' | 'issue' | 'receipt'>('all');

  // Fuel modal state
  const [isFuelModalOpen, setIsFuelModalOpen] = useState(false);
  const [editingFuelRecord, setEditingFuelRecord] = useState<FuelRecord | null>(null);
  const [fuelEntryType, setFuelEntryType] = useState<'issue' | 'receipt'>('issue');
  const [fuelEquipmentCode, setFuelEquipmentCode] = useState(assets[0]?.code || '');
  const [fuelDate, setFuelDate] = useState(todayISODate());
  const [fuelLiters, setFuelLiters] = useState<number>(150);
  const [fuelNote, setFuelNote] = useState('');

  // Daily meter log modal state
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingDailyLog, setEditingDailyLog] = useState<DailyMeterLog | null>(null);
  const [logAssetId, setLogAssetId] = useState(assets[0]?.id || '');
  const [logDate, setLogDate] = useState(todayISODate());
  const [logMeterReading, setLogMeterReading] = useState<string>(
    assets[0] ? String(assets[0].runningHours) : ''
  );
  const [logWorkHours, setLogWorkHours] = useState<number>(8);
  const [logLoadCount, setLogLoadCount] = useState<number>(0);
  const [logOperator, setLogOperator] = useState(assets[0]?.driverName || '');
  const [logLocation, setLogLocation] = useState(assets[0]?.workshopLocation || DEFAULT_WORKSHOP);
  const [logIdleReason, setLogIdleReason] = useState('');

  const [deleteConfirm, setDeleteConfirm] = useState<{ kind: 'fuel' | 'log'; id: string; label: string } | null>(null);

  const assetByCode = useMemo(() => {
    const map = new Map<string, (typeof assets)[number]>();
    assets.forEach((a) => {
      map.set(a.code, a);
      map.set(a.id, a);
    });
    return map;
  }, [assets]);

  // Tank balance summary
  const tankStats = useMemo(() => {
    let receiptsTotal = 0;
    let issuesTotal = 0;
    for (const r of fuelRecords) {
      if (r.type === 'receipt') receiptsTotal += r.liters;
      else issuesTotal += r.liters;
    }
    return {
      receiptsTotal,
      issuesTotal,
      balance: receiptsTotal - issuesTotal,
      count: fuelRecords.length,
    };
  }, [fuelRecords]);

  const filteredFuelRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return fuelRecords
      .filter((r) => {
        if (fuelTypeFilter !== 'all' && r.type !== fuelTypeFilter) return false;
        if (!q) return true;
        const machine = assetByCode.get(r.equipmentId);
        return (
          r.equipmentId.toLowerCase().includes(q) ||
          (machine?.name && machine.name.toLowerCase().includes(q)) ||
          (machine?.driverName && machine.driverName.toLowerCase().includes(q)) ||
          (r.note && r.note.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [fuelRecords, fuelTypeFilter, searchTerm, assetByCode]);

  const fuelByMachineSummary = useMemo(() => {
    const totals = new Map<string, { liters: number; count: number }>();
    for (const r of fuelRecords) {
      if (r.type !== 'issue' || !r.equipmentId) continue;
      const cur = totals.get(r.equipmentId) || { liters: 0, count: 0 };
      totals.set(r.equipmentId, { liters: cur.liters + r.liters, count: cur.count + 1 });
    }
    return Array.from(totals.entries())
      .map(([code, data]) => ({
        code,
        asset: assetByCode.get(code),
        ...data,
      }))
      .sort((a, b) => b.liters - a.liters);
  }, [fuelRecords, assetByCode]);

  const filteredDailyLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return dailyLogs
      .filter((l) => {
        if (!q) return true;
        return (
          l.assetCode.toLowerCase().includes(q) ||
          l.assetName.toLowerCase().includes(q) ||
          l.operator.toLowerCase().includes(q) ||
          l.location.toLowerCase().includes(q) ||
          (l.idleReason && l.idleReason.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [dailyLogs, searchTerm]);

  const openNewFuelModal = () => {
    setEditingFuelRecord(null);
    setFuelEntryType('issue');
    setFuelEquipmentCode(assets[0]?.code || '');
    setFuelDate(todayISODate());
    setFuelLiters(150);
    setFuelNote('');
    setIsFuelModalOpen(true);
  };

  const openEditFuelModal = (rec: FuelRecord) => {
    setEditingFuelRecord(rec);
    setFuelEntryType(rec.type);
    setFuelEquipmentCode(rec.equipmentId || assets[0]?.code || '');
    setFuelDate(rec.date);
    setFuelLiters(rec.liters);
    setFuelNote(rec.note || '');
    setIsFuelModalOpen(true);
  };

  const handleSaveFuel = (e: React.FormEvent) => {
    e.preventDefault();
    if (fuelLiters <= 0) return;

    const machine = fuelEntryType === 'issue' ? assetByCode.get(fuelEquipmentCode) : undefined;
    const payload = {
      equipmentId: fuelEntryType === 'receipt' ? '' : fuelEquipmentCode,
      equipmentName: machine?.name,
      date: fuelDate,
      liters: Number(fuelLiters),
      type: fuelEntryType,
      note: fuelNote.trim() || undefined,
    };

    if (editingFuelRecord) {
      updateFuelRecord(editingFuelRecord.id, payload);
    } else {
      addFuelRecord(payload);
    }
    setFuelNote('');
    setEditingFuelRecord(null);
    setIsFuelModalOpen(false);
  };

  const handleSelectLogAsset = (id: string) => {
    setLogAssetId(id);
    const asset = assets.find((a) => a.id === id);
    if (asset) {
      setLogMeterReading(String(asset.runningHours));
      setLogOperator(asset.driverName || '');
      setLogLocation(asset.workshopLocation || DEFAULT_WORKSHOP);
    }
  };

  const openNewLogModal = () => {
    setEditingDailyLog(null);
    const first = assets[0];
    setLogAssetId(first?.id || '');
    setLogDate(todayISODate());
    setLogMeterReading(first ? String(first.runningHours) : '');
    setLogWorkHours(8);
    setLogLoadCount(0);
    setLogOperator(first?.driverName || '');
    setLogLocation(first?.workshopLocation || DEFAULT_WORKSHOP);
    setLogIdleReason('');
    setIsLogModalOpen(true);
  };

  const openEditLogModal = (log: DailyMeterLog) => {
    setEditingDailyLog(log);
    setLogAssetId(log.assetId);
    setLogDate(log.date);
    setLogMeterReading(log.meterReading != null ? String(log.meterReading) : '');
    setLogWorkHours(log.workHours);
    setLogLoadCount(log.loadCount || 0);
    setLogOperator(log.operator);
    setLogLocation(log.location);
    setLogIdleReason(log.idleReason || '');
    setIsLogModalOpen(true);
  };

  const handleSaveDailyLog = (e: React.FormEvent) => {
    e.preventDefault();
    const asset = assets.find((a) => a.id === logAssetId);
    if (!asset) return;

    const unit = getAssetMeterUnit(asset);
    const parsedMeter = logMeterReading.trim() === '' ? null : Number(logMeterReading);
    const payload = {
      assetId: asset.id,
      assetCode: asset.code,
      assetName: asset.name,
      date: logDate,
      meterReading: parsedMeter != null && !Number.isNaN(parsedMeter) ? parsedMeter : null,
      unit,
      workHours: Number(logWorkHours) || 0,
      loadCount: Math.max(0, Math.floor(Number(logLoadCount) || 0)),
      operator: logOperator.trim() || asset.driverName || 'شیفت کارگاه',
      location: logLocation.trim() || asset.workshopLocation,
      idleReason: logIdleReason.trim() || undefined,
    };

    if (editingDailyLog) {
      updateDailyLog(editingDailyLog.id, payload);
    } else {
      addDailyLog(payload);
    }
    setLogIdleReason('');
    setEditingDailyLog(null);
    setIsLogModalOpen(false);
  };

  const handleExportFuelCSV = () => {
    const headers = ['تاریخ', 'نوع تراکنش', 'کد دستگاه', 'نام دستگاه', 'مقدار (لیتر)', 'توضیحات'];
    const rows = filteredFuelRecords.map((r) => {
      const m = assetByCode.get(r.equipmentId);
      return [
        formatPersianDateDisplay(r.date),
        r.type === 'receipt' ? 'رسید تحویل به مخزن' : 'حواله مصرف دستگاه',
        r.equipmentId || '-',
        m?.name || (r.type === 'receipt' ? 'مخزن اصلی گازوئیل کارگاه' : '-'),
        String(r.liters),
        r.note || '-',
      ];
    });
    const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OMK-Fuel-Ledger-${todayISODate()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedLogAsset = assets.find((a) => a.id === logAssetId);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Fuel className="w-5 h-5 text-amber-400" />
            مدیریت سوخت، تانکر کارگاه و کارکرد روزانه کنتور
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            ثبت حواله‌های گازوئیل، پایش موجودی تانکر کارگاه و ثبت روزانه ساعت/کیلومتر کارکرد جهت بروزرسانی خودکار سررسید سرویس‌ها
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeTab === 'fuel' ? (
            <>
              <button
                type="button"
                onClick={handleExportFuelCSV}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>خروجی اکسل</span>
              </button>
              <button
                type="button"
                onClick={openNewFuelModal}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>ثبت سوخت‌گیری / رسید تانکر</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={openNewLogModal}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>ثبت کارکرد روزانه دستگاه</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('fuel')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'fuel'
              ? 'bg-amber-600 text-white font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Fuel className="w-3.5 h-3.5" />
          <span>دفتر سوخت و تانکر ({fuelRecords.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'logs'
              ? 'bg-cyan-600 text-white font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Gauge className="w-3.5 h-3.5" />
          <span>ثبت کارکرد روزانه کنتور ({dailyLogs.length})</span>
        </button>
      </div>

      {activeTab === 'fuel' ? (
        <div className="space-y-6">
          {/* Tank KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 block mb-1">کل سوخت تحویلی به مخزن</span>
              <div className="text-2xl font-black text-emerald-400 font-mono">
                {tankStats.receiptsTotal.toLocaleString()} <span className="text-xs text-slate-400 font-sans">لیتر</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 block mb-1">کل مصرف ناوگان (حواله‌ها)</span>
              <div className="text-2xl font-black text-amber-400 font-mono">
                {tankStats.issuesTotal.toLocaleString()} <span className="text-xs text-slate-400 font-sans">لیتر</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 block mb-1">موجودی فعلی تانکر کارگاه</span>
              <div
                className={`text-2xl font-black font-mono ${
                  tankStats.balance <= 2000 ? 'text-red-400' : 'text-cyan-400'
                }`}
              >
                {tankStats.balance.toLocaleString()} <span className="text-xs text-slate-400 font-sans">لیتر</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 block mb-1">تعداد حواله‌ها و رسیدها</span>
              <div className="text-2xl font-black text-white font-mono">
                {tankStats.count.toLocaleString()} <span className="text-xs text-slate-400 font-sans">تراکنش</span>
              </div>
            </div>
          </div>

          {/* Per-machine Summary + Ledger */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
            {/* Per-machine Fuel Ranking */}
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h2 className="text-sm font-bold text-white">جمع مصرف سوخت به تفکیک دستگاه</h2>
              <div className="divide-y divide-slate-800 text-xs tabular-nums">
                {fuelByMachineSummary.map((item) => (
                  <div key={item.code} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-200 truncate">
                        {item.asset?.name || `دستگاه ${item.code}`}
                      </div>
                      <div className="text-[11px] font-mono text-cyan-400">
                        {item.code} · {item.count} نوبت سوخت‌گیری
                      </div>
                    </div>
                    <div className="font-mono font-bold text-amber-400 shrink-0">
                      {item.liters.toLocaleString()} L
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Fuel Chronological Ledger */}
            <div className="xl:col-span-2 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="جستجوی کد، دستگاه، راننده یا شرح..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setFuelTypeFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      fuelTypeFilter === 'all' ? 'bg-slate-800 text-white' : 'text-slate-400'
                    }`}
                  >
                    همه
                  </button>
                  <button
                    type="button"
                    onClick={() => setFuelTypeFilter('issue')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      fuelTypeFilter === 'issue' ? 'bg-slate-800 text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    حواله مصرف
                  </button>
                  <button
                    type="button"
                    onClick={() => setFuelTypeFilter('receipt')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      fuelTypeFilter === 'receipt' ? 'bg-slate-800 text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    ورودی مخزن
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
                <table className="w-full text-right text-xs tabular-nums">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 text-[11px]">
                    <tr>
                      <th className="p-3">تاریخ</th>
                      <th className="p-3">نوع</th>
                      <th className="p-3">دستگاه / مخزن</th>
                      <th className="p-3">مقدار (لیتر)</th>
                      <th className="p-3">توضیحات</th>
                      <th className="p-3 text-center">ویرایش / حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-slate-200">
                    {filteredFuelRecords.map((rec) => {
                      const machine = rec.equipmentId ? assetByCode.get(rec.equipmentId) : undefined;
                      return (
                        <tr key={rec.id} className="hover:bg-slate-800/40 transition">
                          <td className="p-3 font-mono text-slate-300 whitespace-nowrap">
                            {formatPersianDateDisplay(rec.date)}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            {rec.type === 'receipt' ? (
                              <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                                <ArrowDownLeft className="w-3.5 h-3.5" />
                                رسید مخزن
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                                <ArrowUpRight className="w-3.5 h-3.5" />
                                حواله دستگاه
                              </span>
                            )}
                          </td>
                          <td className="p-3">
                            {rec.type === 'receipt' ? (
                              <span className="font-bold text-emerald-300">مخزن اصلی گازوئیل کارگاه</span>
                            ) : (
                              <div>
                                <div className="font-bold text-white">
                                  {machine?.name || rec.equipmentName || `کد ${rec.equipmentId}`}
                                </div>
                                <div className="font-mono text-[11px] text-cyan-400">
                                  {rec.equipmentId} {machine?.driverName ? `· ${machine.driverName}` : ''}
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-100">
                            {rec.liters.toLocaleString()} L
                          </td>
                          <td className="p-3 text-slate-400 max-w-xs truncate">{rec.note || '-'}</td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditFuelModal(rec)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition cursor-pointer"
                                title="ویرایش رکورد"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteConfirm({
                                    kind: 'fuel',
                                    id: rec.id,
                                    label: `${rec.liters.toLocaleString()} لیتر (${rec.equipmentId || 'مخزن'})`
                                  })
                                }
                                className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-950/40 transition cursor-pointer"
                                title="حذف رکورد"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: Daily Meter & Operation Logs */
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="جستجوی دستگاه، راننده، کارگاه یا علت توقف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
            />
          </div>

          {filteredDailyLogs.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-900 border border-dashed border-slate-800 text-center space-y-2">
              <Clock className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-300">هنوز گزارش کارکرد روزانه‌ای ثبت نشده است</p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                با ثبت عدد کنتور روزانه هر دستگاه، ساعت کارکرد کل دستگاه و وضعیت سررسید سرویس‌های ۹۶‌گانه به صورت خودکار به‌روزرسانی می‌شوند.
              </p>
              <button
                type="button"
                onClick={openNewLogModal}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>ثبت اولین کارکرد روزانه</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
              <table className="w-full text-right text-xs tabular-nums">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 text-[11px]">
                  <tr>
                    <th className="p-3">تاریخ</th>
                    <th className="p-3">دستگاه</th>
                    <th className="p-3">قرائت کنتور</th>
                    <th className="p-3">ساعت کار شیفت</th>
                    <th className="p-3">تعداد بار</th>
                    <th className="p-3">راننده / اپراتور</th>
                    <th className="p-3">محل کار / علت توقف</th>
                    <th className="p-3 text-center">ویرایش / حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-slate-200">
                  {filteredDailyLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-3 font-mono text-slate-300 whitespace-nowrap">
                        {formatPersianDateDisplay(log.date)}
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-white">{log.assetName}</div>
                        <div className="font-mono text-[11px] text-cyan-400">{log.assetCode}</div>
                      </td>
                      <td className="p-3 font-mono font-bold text-cyan-300">
                        {log.meterReading != null
                          ? `${log.meterReading.toLocaleString()} ${log.unit}`
                          : '-'}
                      </td>
                      <td className="p-3 font-mono text-slate-200">{log.workHours} ساعت</td>
                      <td className="p-3 font-mono font-bold text-amber-300">{log.loadCount || 0}</td>
                      <td className="p-3 text-slate-300">{log.operator}</td>
                      <td className="p-3 text-slate-300">
                        <div>{log.location}</div>
                        {log.idleReason && (
                          <div className="text-[11px] text-amber-400 mt-0.5">توقف: {log.idleReason}</div>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditLogModal(log)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition cursor-pointer"
                            title="ویرایش گزارش کارکرد"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({
                                kind: 'log',
                                id: log.id,
                                label: `${log.assetName} (${formatPersianDateDisplay(log.date)})`
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-950/40 transition cursor-pointer"
                            title="حذف گزارش"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: New / Edit Fuel Record */}
      {isFuelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Fuel className="w-4 h-4 text-amber-400" />
                {editingFuelRecord ? 'ویرایش تراکنش سوخت / رسید تانکر' : 'ثبت حواله سوخت یا رسید تحویل تانکر'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsFuelModalOpen(false);
                  setEditingFuelRecord(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFuel} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFuelEntryType('issue')}
                  className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    fuelEntryType === 'issue'
                      ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  حواله سوخت به دستگاه
                </button>
                <button
                  type="button"
                  onClick={() => setFuelEntryType('receipt')}
                  className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    fuelEntryType === 'receipt'
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  رسید ورود به مخزن کارگاه
                </button>
              </div>

              {fuelEntryType === 'issue' && (
                <div>
                  <label className="block text-xs text-slate-300 mb-1">دستگاه دریافت‌کننده *</label>
                  <select
                    value={fuelEquipmentCode}
                    onChange={(e) => setFuelEquipmentCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    {assets.map((a) => (
                      <option key={a.id} value={a.code}>
                        {a.name} ({a.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">مقدار گازوئیل (لیتر) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={fuelLiters}
                    onChange={(e) => setFuelLiters(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">تاریخ *</label>
                  <input
                    type="date"
                    required
                    value={fuelDate}
                    onChange={(e) => setFuelDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">شماره حواله / توضیحات</label>
                <input
                  type="text"
                  value={fuelNote}
                  onChange={(e) => setFuelNote(e.target.value)}
                  placeholder={fuelEntryType === 'receipt' ? 'مثال: حواله شرکت نفت شماره ۴۸۲۰' : 'مثال: سوخت‌گیری شیفت صبح'}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                >
                  {editingFuelRecord ? 'ذخیره تغییرات تراکنش' : 'ثبت در دفتر سوخت'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsFuelModalOpen(false);
                    setEditingFuelRecord(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New Daily Operation Log */}
      {isLogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-800">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Gauge className="w-4 h-4 text-cyan-400" />
                {editingDailyLog ? 'ویرایش گزارش کارکرد روزانه کنتور' : 'ثبت کارکرد روزانه کنتور و وضعیت شیفت'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsLogModalOpen(false);
                  setEditingDailyLog(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDailyLog} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">انتخاب دستگاه *</label>
                <select
                  value={logAssetId}
                  onChange={(e) => handleSelectLogAsset(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                >
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.code}) - فعلی: {a.runningHours.toLocaleString()} {getAssetMeterUnit(a)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    قرائت کنتور ({getAssetMeterUnit(selectedLogAsset)})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={logMeterReading}
                    onChange={(e) => setLogMeterReading(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">ساعت کار مفید شیفت</label>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step="0.5"
                    value={logWorkHours}
                    onChange={(e) => setLogWorkHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">تعداد بار حمل‌شده</label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={logLoadCount}
                    onChange={(e) => setLogLoadCount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">تاریخ *</label>
                  <input
                    type="date"
                    required
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">راننده / اپراتور</label>
                  <input
                    type="text"
                    value={logOperator}
                    onChange={(e) => setLogOperator(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">محل جبهه کاری / کارگاه</label>
                  <input
                    type="text"
                    value={logLocation}
                    onChange={(e) => setLogLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">علت توقف / بیکاری (در صورت عدم کارکرد)</label>
                <input
                  type="text"
                  value={logIdleReason}
                  onChange={(e) => setLogIdleReason(e.target.value)}
                  placeholder="اختیاری — مثال: انتظار قطعه، شرایط جوی، سرویس دوره‌ای"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                >
                  {editingDailyLog ? 'ذخیره تغییرات گزارش کارکرد' : 'ثبت گزارش و بروزرسانی کنتور'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsLogModalOpen(false);
                    setEditingDailyLog(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#121824] border border-red-500/35 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-sm font-bold text-white">تایید حذف رکورد</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              آیا از حذف <strong className="text-amber-300">«{deleteConfirm.label}»</strong> اطمینان دارید؟
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (deleteConfirm.kind === 'fuel') deleteFuelRecord(deleteConfirm.id);
                  else deleteDailyLog(deleteConfirm.id);
                  setDeleteConfirm(null);
                }}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
              >
                بله، حذف شود
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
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
