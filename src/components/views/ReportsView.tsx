import React, { useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  Filter,
  Search,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Fuel,
  Truck,
  UserCheck,
  Calendar,
  Layers,
  Wrench,
  BarChart2,
  FileSpreadsheet,
  FileCheck,
  ClipboardList,
  SlidersHorizontal
} from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { usePrint } from '../../context/PrintContext';
import { MachineryAsset, WorkOrder } from '../../types';

export const ReportsView: React.FC = () => {
  const { assets, workOrders, preventiveTasks, spareParts, fuelRecords, activeWorkshop, activeProject } = useOfflineSync();
  const { openPrintPreview, openPrintSettings } = usePrint();

  const [activeReportTab, setActiveReportTab] = useState<'service_due' | 'fuel' | 'downtime' | 'print_sheets'>('service_due');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Selected printable template
  const [selectedTemplate, setSelectedTemplate] = useState<'pm_service' | 'driver_handover' | 'daily_checklist' | 'fleet_passport'>('pm_service');
  const [selectedMachineId, setSelectedMachineId] = useState<string>(assets[0]?.id || '');

  // Filtered Assets for Service Due
  const serviceDueList = assets.map((a) => {
    const diff = a.nextServiceHours - a.runningHours;
    let statusLabel: 'due_now' | 'due_soon' | 'normal' = 'normal';
    if (diff <= 0) statusLabel = 'due_now';
    else if (diff <= 50) statusLabel = 'due_soon';

    return {
      asset: a,
      diff,
      statusLabel
    };
  }).filter((item) => {
    const matchesSearch =
      item.asset.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.asset.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.asset.driverName && item.asset.driverName.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCat = filterCategory === 'all' || item.asset.category === filterCategory;
    return matchesSearch && matchesCat;
  }).sort((a, b) => a.diff - b.diff);

  // Fuel Summary calculation (machine issues only, excluding tank receipts)
  const fuelIssues = fuelRecords.filter((r) => r.type === 'issue');
  const totalFuelLiters = fuelIssues.reduce((sum, r) => sum + r.liters, 0);

  // Group fuel by machine
  const fuelByMachine = assets.map((asset) => {
    const records = fuelIssues.filter((r) => r.equipmentId === asset.code || r.equipmentId === asset.id);
    const liters = records.reduce((sum, r) => sum + r.liters, 0);
    return {
      asset,
      liters,
      count: records.length
    };
  }).filter((item) => item.liters > 0).sort((a, b) => b.liters - a.liters);

  // Export to CSV function
  const handleExportCSV = (filename: string, rows: string[][]) => {
    const csvContent = '\uFEFF' + rows.map((e) => e.map(item => `"${(item || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${filename}-${new Date().toLocaleDateString('fa-IR').replace(/\//g, '-')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportServiceDueCSV = () => {
    const headers = ['کد دستگاه', 'نام ماشین‌آلات', 'دسته‌بندی', 'نام راننده', 'شماره تماس', 'پلاک/شاسی', 'کارکرد فعلی (ساعت)', 'سرویس بعدی (ساعت)', 'مانده تا سرویس (ساعت)', 'وضعیت'];
    const rows = serviceDueList.map(({ asset, diff, statusLabel }) => [
      asset.code,
      asset.name,
      asset.category,
      asset.driverName || '-',
      asset.driverPhone || '-',
      asset.chassisNumber || '-',
      asset.runningHours.toString(),
      asset.nextServiceHours.toString(),
      diff.toString(),
      statusLabel === 'due_now' ? 'موعد گذشته / فوری' : statusLabel === 'due_soon' ? 'نزدیک به موعد (کمتر از ۵۰ ساعت)' : 'عادی'
    ]);
    handleExportCSV('گزارش-موعد-سرویس-ماشین-الات', [headers, ...rows]);
  };

  const exportFuelCSV = () => {
    const headers = ['کد دستگاه', 'نام ماشین‌آلات', 'نام راننده', 'پلاک/شاسی', 'تعداد دفعات سوخت‌گیری', 'مجموع گازوئیل مصرفی (لیتر)'];
    const rows = fuelByMachine.map((item) => [
      item.asset.code,
      item.asset.name,
      item.asset.driverName || '-',
      item.asset.chassisNumber || '-',
      item.count.toString(),
      item.liters.toString()
    ]);
    handleExportCSV('گزارش-مصرف-سوخت-سایت-چابهار', [headers, ...rows]);
  };

  const selectedMachine = assets.find((a) => a.id === selectedMachineId) || assets[0];

  const handlePrintActiveReport = () => {
    if (activeReportTab === 'service_due') {
      openPrintPreview({
        title: 'گزارش وضعیت موعد سرویس‌های دوره‌ای ماشین‌آلات (Service Due)',
        subtitle: `تعداد کل دستگاه‌های پایش شده: ${serviceDueList.length} دستگاه`,
        documentCode: 'OMK-RPT-PM',
        renderContent: (printSettings) => (
          <div className="space-y-4 text-slate-900 text-xs">
            <table className="w-full text-right border border-slate-300 text-[11px]">
              <thead className="bg-slate-200">
                <tr>
                  <th className="p-2 border border-slate-300">ردیف</th>
                  <th className="p-2 border border-slate-300">کد دستگاه</th>
                  <th className="p-2 border border-slate-300">نام و مدل ماشین‌آلات</th>
                  <th className="p-2 border border-slate-300">راننده مسئول</th>
                  <th className="p-2 border border-slate-300">پلاک / شاسی</th>
                  <th className="p-2 border border-slate-300">کارکرد فعلی</th>
                  <th className="p-2 border border-slate-300">سرویس بعدی</th>
                  <th className="p-2 border border-slate-300">مانده تا سرویس</th>
                  <th className="p-2 border border-slate-300">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {serviceDueList.map(({ asset, diff, statusLabel }, idx) => (
                  <tr key={asset.id}>
                    <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                    <td className="p-1.5 border border-slate-300 font-mono font-bold">{asset.code}</td>
                    <td className="p-1.5 border border-slate-300 font-bold">{asset.name}</td>
                    <td className="p-1.5 border border-slate-300">
                      {asset.driverName || '-'} {asset.driverPhone ? `(${asset.driverPhone})` : ''}
                    </td>
                    <td className="p-1.5 border border-slate-300 font-mono">{asset.chassisNumber || asset.serialNumber}</td>
                    <td className="p-1.5 border border-slate-300 font-mono">{asset.runningHours.toLocaleString()} h</td>
                    <td className="p-1.5 border border-slate-300 font-mono">{asset.nextServiceHours.toLocaleString()} h</td>
                    <td className="p-1.5 border border-slate-300 font-mono font-bold">{diff.toLocaleString()} h</td>
                    <td className="p-1.5 border border-slate-300 font-bold">
                      {statusLabel === 'due_now'
                        ? 'فوری / موعد گذشته'
                        : statusLabel === 'due_soon'
                        ? 'نزدیک به موعد'
                        : 'عادی'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {printSettings.showSignatures && (
              <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-slate-900 text-center text-[11px]">
                <div>
                  <p className="font-bold">تنظیم‌کننده (برنامه‌ریزی نت):</p>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
                </div>
                <div>
                  <p className="font-bold">سرپرست مکانیک و سرویسکاران:</p>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
                </div>
                <div>
                  <p className="font-bold">مدیر نگهداری و تعمیرات:</p>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
                </div>
              </div>
            )}
          </div>
        )
      });
      return;
    }

    if (activeReportTab === 'fuel') {
      openPrintPreview({
        title: 'گزارش تجمیعی مصرف سوخت و گازوئیل ناوگان',
        subtitle: `مجموع مصرف ثبت‌شده: ${totalFuelLiters.toLocaleString()} لیتر (${fuelByMachine.length} دستگاه فعال)`,
        documentCode: 'OMK-RPT-FUEL',
        renderContent: (printSettings) => (
          <div className="space-y-4 text-slate-900 text-xs">
            <div className="grid grid-cols-3 gap-3 p-3 bg-slate-100 border border-slate-300 rounded text-[11px]">
              <div>
                <span className="text-slate-500 block">مجموع گازوئیل مصرفی:</span>
                <strong className="font-mono text-sm">{totalFuelLiters.toLocaleString()} لیتر</strong>
              </div>
              <div>
                <span className="text-slate-500 block">ماشین‌آلات مصرف‌کننده:</span>
                <strong className="font-mono text-sm">{fuelByMachine.length} دستگاه</strong>
              </div>
              <div>
                <span className="text-slate-500 block">تعداد حواله‌های سوخت:</span>
                <strong className="font-mono text-sm">{fuelIssues.length} حواله</strong>
              </div>
            </div>

            <table className="w-full text-right border border-slate-300 text-[11px]">
              <thead className="bg-slate-200">
                <tr>
                  <th className="p-2 border border-slate-300">ردیف</th>
                  <th className="p-2 border border-slate-300">کد</th>
                  <th className="p-2 border border-slate-300">نام و مدل دستگاه</th>
                  <th className="p-2 border border-slate-300">راننده مسئول</th>
                  <th className="p-2 border border-slate-300">پلاک / شاسی</th>
                  <th className="p-2 border border-slate-300">دفعات حواله</th>
                  <th className="p-2 border border-slate-300">مجموع سوخت (لیتر)</th>
                  <th className="p-2 border border-slate-300">سهم مصرف</th>
                </tr>
              </thead>
              <tbody>
                {fuelByMachine.map((item, idx) => {
                  const pct = totalFuelLiters > 0 ? Math.round((item.liters / totalFuelLiters) * 100) : 0;
                  return (
                    <tr key={item.asset.id}>
                      <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                      <td className="p-1.5 border border-slate-300 font-mono font-bold">{item.asset.code}</td>
                      <td className="p-1.5 border border-slate-300 font-bold">{item.asset.name}</td>
                      <td className="p-1.5 border border-slate-300">{item.asset.driverName || '-'}</td>
                      <td className="p-1.5 border border-slate-300 font-mono">{item.asset.chassisNumber || '-'}</td>
                      <td className="p-1.5 border border-slate-300 font-mono text-center">{item.count}</td>
                      <td className="p-1.5 border border-slate-300 font-mono font-bold">{item.liters.toLocaleString()} L</td>
                      <td className="p-1.5 border border-slate-300 font-mono text-center">{pct}٪</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {printSettings.showSignatures && (
              <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-slate-900 text-center text-[11px]">
                <div>
                  <p className="font-bold">مسئول جایگاه و توزیع سوخت:</p>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
                </div>
                <div>
                  <p className="font-bold">سرپرست ماشین‌آلات کارگاه:</p>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
                </div>
                <div>
                  <p className="font-bold">مدیریت پروژه / مالی:</p>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
                </div>
              </div>
            )}
          </div>
        )
      });
      return;
    }

    if (activeReportTab === 'downtime') {
      openPrintPreview({
        title: 'گزارش دستور کارهای تعمیراتی و توقفات ناوگان',
        subtitle: `کل دستور کارها: ${workOrders.length} مورد · دستور کارهای باز: ${workOrders.filter((w) => w.status !== 'completed').length} مورد`,
        documentCode: 'OMK-RPT-WO',
        renderContent: (printSettings) => (
          <div className="space-y-4 text-slate-900 text-xs">
            <table className="w-full text-right border border-slate-300 text-[11px]">
              <thead className="bg-slate-200">
                <tr>
                  <th className="p-2 border border-slate-300">ردیف</th>
                  <th className="p-2 border border-slate-300">شماره دستور</th>
                  <th className="p-2 border border-slate-300">دستگاه مربوطه</th>
                  <th className="p-2 border border-slate-300">نوع</th>
                  <th className="p-2 border border-slate-300">شرح اقدام</th>
                  <th className="p-2 border border-slate-300">تکنسین مسئول</th>
                  <th className="p-2 border border-slate-300">مدت توقف</th>
                  <th className="p-2 border border-slate-300">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {workOrders.map((wo, idx) => (
                  <tr key={wo.id}>
                    <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                    <td className="p-1.5 border border-slate-300 font-mono font-bold">{wo.orderNumber}</td>
                    <td className="p-1.5 border border-slate-300">
                      <div className="font-bold">{wo.assetName}</div>
                      <div className="font-mono text-[10px]">{wo.assetCode}</div>
                    </td>
                    <td className="p-1.5 border border-slate-300 font-bold text-center">{wo.orderType}</td>
                    <td className="p-1.5 border border-slate-300">{wo.title}</td>
                    <td className="p-1.5 border border-slate-300">{wo.assignedToName}</td>
                    <td className="p-1.5 border border-slate-300 font-mono font-bold">{wo.downtimeMinutes} دقیقه</td>
                    <td className="p-1.5 border border-slate-300 font-bold">
                      {wo.status === 'completed' ? 'تکمیل شده' : 'در حال انجام'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {printSettings.showSignatures && (
              <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-slate-900 text-center text-[11px]">
                <div>
                  <p className="font-bold">برنامه‌ریزی و کنترل نت:</p>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
                </div>
                <div>
                  <p className="font-bold">سرپرست تعمیرات کارگاه:</p>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
                </div>
                <div>
                  <p className="font-bold">مدیر پروژه / ناوگان:</p>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
                </div>
              </div>
            )}
          </div>
        )
      });
      return;
    }

    if (!selectedMachine) return;
    const sheetTitles = {
      pm_service: 'کاربرگ رسمی سرویس دوره‌ای ماشین‌آلات راهسازی و سنگین',
      driver_handover: 'صورتجلسه رسمی تحویل و تحول ماشین‌آلات به راننده',
      daily_checklist: 'چک‌لیست بازرسی روزانه اپراتور قبل از استارت موتور',
      fleet_passport: 'شناسنامه فنی، فیلترها و روانکارهای استاندارد دستگاه'
    };

    openPrintPreview({
      title: sheetTitles[selectedTemplate],
      subtitle: `${selectedMachine.name} (${selectedMachine.code})`,
      documentCode: `OMK-FRM-${selectedMachine.code}`,
      renderContent: (printSettings) => (
        <div className="space-y-5 text-slate-900 text-xs">
          {/* Machine & Driver Box */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-100 border border-slate-300 rounded-lg text-[11px]">
            <div>
              <span className="text-slate-500 block">نام دستگاه:</span>
              <span className="font-bold text-slate-900">{selectedMachine.name}</span>
            </div>
            <div>
              <span className="text-slate-500 block">کد دستگاه / مدل:</span>
              <span className="font-bold text-slate-900 font-mono">{selectedMachine.code} / {selectedMachine.model}</span>
            </div>
            <div>
              <span className="text-slate-500 block">راننده مسئول:</span>
              <span className="font-bold text-slate-900">{selectedMachine.driverName || 'نامشخص'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">شماره تماس راننده:</span>
              <span className="font-bold text-slate-900 font-mono">{selectedMachine.driverPhone || '-'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">پلاک / شماره شاسی:</span>
              <span className="font-bold text-slate-900 font-mono">{selectedMachine.chassisNumber || selectedMachine.serialNumber}</span>
            </div>
            <div>
              <span className="text-slate-500 block">کارکرد فعلی کنتور:</span>
              <span className="font-bold text-slate-900 font-mono">{selectedMachine.runningHours.toLocaleString()} ساعت</span>
            </div>
            <div>
              <span className="text-slate-500 block">محل کارگاه مستقر:</span>
              <span className="font-bold text-slate-900">{selectedMachine.workshopLocation}</span>
            </div>
            <div>
              <span className="text-slate-500 block">مدل موتور:</span>
              <span className="font-bold text-slate-900 font-mono">{selectedMachine.serviceSpecs?.engineModel || '-'}</span>
            </div>
          </div>

          {selectedTemplate === 'pm_service' && (
            <div className="space-y-3">
              <h3 className="font-bold text-slate-900 border-b border-slate-300 pb-1">اقدامات سرویس دوره‌ای الزامی (۲۵۰ و ۵۰۰ ساعته):</h3>
              <table className="w-full text-right border border-slate-300 text-[11px]">
                <thead className="bg-slate-200">
                  <tr>
                    <th className="p-2 border border-slate-300">ردیف</th>
                    <th className="p-2 border border-slate-300">شرح عملیات سرویس</th>
                    <th className="p-2 border border-slate-300">مشخصات فنی و پارت نامبر</th>
                    <th className="p-2 border border-slate-300">مقدار / حجم</th>
                    <th className="p-2 border border-slate-300">وضعیت انجام</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-2 border border-slate-300 font-mono text-center">۱</td>
                    <td className="p-2 border border-slate-300 font-bold">تخلیه و تعویض کامل روغن موتور</td>
                    <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.engineOilType || '15W-40 CI-4'}</td>
                    <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.engineOilCapacity || 24} لیتر</td>
                    <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                  </tr>
                  <tr>
                    <td className="p-2 border border-slate-300 font-mono text-center">۲</td>
                    <td className="p-2 border border-slate-300 font-bold">تعویض فیلتر روغن موتور</td>
                    <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.engineOilFilterPart || 'LF3349'}</td>
                    <td className="p-2 border border-slate-300 font-mono">۱ عدد</td>
                    <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                  </tr>
                  <tr>
                    <td className="p-2 border border-slate-300 font-mono text-center">۳</td>
                    <td className="p-2 border border-slate-300 font-bold">تعویض فیلتر گازوئیل اولیه و آبگیر</td>
                    <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.fuelFilterPrimary || 'FS1280'}</td>
                    <td className="p-2 border border-slate-300 font-mono">۱ عدد</td>
                    <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                  </tr>
                  <tr>
                    <td className="p-2 border border-slate-300 font-mono text-center">۴</td>
                    <td className="p-2 border border-slate-300 font-bold">تعویض فیلتر گازوئیل ثانویه میکرونی</td>
                    <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.fuelFilterSecondary || 'FF5052'}</td>
                    <td className="p-2 border border-slate-300 font-mono">۱ عدد</td>
                    <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                  </tr>
                  <tr>
                    <td className="p-2 border border-slate-300 font-mono text-center">۵</td>
                    <td className="p-2 border border-slate-300 font-bold">بادگیری / تعویض فیلتر هواکش اصلی</td>
                    <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.airFilterPrimary || 'P181050'}</td>
                    <td className="p-2 border border-slate-300 font-mono">-</td>
                    <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                  </tr>
                  <tr>
                    <td className="p-2 border border-slate-300 font-mono text-center">۶</td>
                    <td className="p-2 border border-slate-300 font-bold">گریس‌کاری کلیه پین‌ها، بوش‌ها و جک‌ها</td>
                    <td className="p-2 border border-slate-300">{selectedMachine.serviceSpecs?.greaseType || 'گریس نسوز EP-2'}</td>
                    <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.dailyGreasePointsCount || 22} نقطه</td>
                    <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                  </tr>
                  <tr>
                    <td className="p-2 border border-slate-300 font-mono text-center">۷</td>
                    <td className="p-2 border border-slate-300 font-bold">بازدید کشش تسمه فن و دینام</td>
                    <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.fanBelt || '-'} / {selectedMachine.serviceSpecs?.alternatorBelt || '-'}</td>
                    <td className="p-2 border border-slate-300 font-mono">-</td>
                    <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {selectedTemplate === 'driver_handover' && (
            <div className="space-y-3">
              <h3 className="font-bold text-slate-900 border-b border-slate-300 pb-1">وضعیت فنی، تجهیزات جانبی و متعلقات هنگام تحویل دستگاه:</h3>
              <table className="w-full text-right border border-slate-300 text-[11px]">
                <thead className="bg-slate-200">
                  <tr>
                    <th className="p-2 border border-slate-300">ردیف</th>
                    <th className="p-2 border border-slate-300">شرح اقلام / وضعیت سیستم</th>
                    <th className="p-2 border border-slate-300">سالم و کامل</th>
                    <th className="p-2 border border-slate-300">نیازمند تعمیر / کسری</th>
                    <th className="p-2 border border-slate-300">توضیحات</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    'وضعیت ظاهری بدنه، کابین، شیشه‌ها و قفل درب‌ها',
                    'عملکرد موتور، سیستم سوخت‌رسانی و نبود نشتی روغن/گازوئیل',
                    'سیستم هیدرولیک، جک‌ها، شیلنگ‌ها و پمپ مادر',
                    'سیستم برق، استارت، دینام، باطری‌ها و چراغ‌های کار',
                    'وضعیت لاستیک‌ها / زنجیر زیربندی و رولیک‌ها',
                    'تجهیزات ایمنی (کپسول آتش‌نشانی، آژیر دنده عقب، آینه‌ها)',
                    'جعبه آچار، گریس‌پمپ، جک و کارت سوخت دستگاه'
                  ].map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-2 border border-slate-300 text-center font-mono">{idx + 1}</td>
                      <td className="p-2 border border-slate-300 font-bold">{item}</td>
                      <td className="p-2 border border-slate-300 text-center">☐ بله</td>
                      <td className="p-2 border border-slate-300 text-center">☐ خیر</td>
                      <td className="p-2 border border-slate-300"></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="p-3 bg-slate-50 border border-slate-300 rounded leading-relaxed text-[11px]">
                اینجانب <strong>{selectedMachine.driverName || '....................'}</strong> با شماره تماس <strong className="font-mono">{selectedMachine.driverPhone || '....................'}</strong> دستگاه فوق را در ساعت کارکرد <strong className="font-mono">{selectedMachine.runningHours.toLocaleString()}</strong> تحویل گرفته و متعهد به انجام بازرسی‌های روزانه، گریس‌کاری منظم و اعلام به موقع موعد سرویس‌ها می‌باشم.
              </p>
            </div>
          )}

          {selectedTemplate === 'daily_checklist' && (
            <div className="space-y-3">
              <h3 className="font-bold text-slate-900 border-b border-slate-300 pb-1">چک‌لیست کنترل روزانه اپراتور پیش از شروع شیفت کاری:</h3>
              <table className="w-full text-right border border-slate-300 text-[11px]">
                <thead className="bg-slate-200">
                  <tr>
                    <th className="p-2 border border-slate-300">ردیف</th>
                    <th className="p-2 border border-slate-300">مورد بازرسی روزانه</th>
                    <th className="p-2 border border-slate-300">مطلوب</th>
                    <th className="p-2 border border-slate-300">نامطلوب</th>
                    <th className="p-2 border border-slate-300">اقدام اصلاحی</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    'بازدید سطح روغن موتور با گیج قبل از روشن کردن',
                    'بازدید سطح آب و ضدیخ رادیاتور و مخزن انبساط',
                    'تخلیه آب تله آبگیر فیلتر گازوئیل اولیه',
                    'بازدید سطح روغن هیدرولیک از روی شیشه نشانگر تانک',
                    'بررسی وضعیت تسمه‌های پروانه، دینام و کولر',
                    `گریس‌کاری پین‌ها و بوش‌های بازو (${selectedMachine.serviceSpecs?.dailyGreasePointsCount || 22} نقطه روزانه)`,
                    'تست عملکرد ترمزها، فرمان و چراغ‌های هشدار صفحه نمایشگر',
                    'بررسی نبود نشتی روغن یا سوخت زیر دستگاه'
                  ].map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-2 border border-slate-300 text-center font-mono">{idx + 1}</td>
                      <td className="p-2 border border-slate-300 font-medium">{item}</td>
                      <td className="p-2 border border-slate-300 text-center">☐ تایید</td>
                      <td className="p-2 border border-slate-300 text-center">☐ ایراد</td>
                      <td className="p-2 border border-slate-300"></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedTemplate === 'fleet_passport' && (
            <div className="space-y-4">
              <h3 className="font-bold text-slate-900 border-b border-slate-300 pb-1">شناسنامه فنی فیلترها، تسمه‌ها و مقادیر روغن‌ها (بر اساس کاتالوگ فنی):</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px]">
                <div className="border border-slate-300 p-3 rounded space-y-1">
                  <h4 className="font-bold mb-2 border-b border-slate-200 pb-1">فیلترها و تسمه‌های مصرفی:</h4>
                  <div className="font-mono">فیلتر روغن موتور: <strong>{selectedMachine.serviceSpecs?.engineOilFilterPart || '-'}</strong></div>
                  <div className="font-mono">فیلتر سوخت اولیه: <strong>{selectedMachine.serviceSpecs?.fuelFilterPrimary || '-'}</strong></div>
                  <div className="font-mono">فیلتر سوخت ثانویه: <strong>{selectedMachine.serviceSpecs?.fuelFilterSecondary || '-'}</strong></div>
                  <div className="font-mono">فیلتر هوا بیرونی/داخلی: <strong>{selectedMachine.serviceSpecs?.airFilterPrimary || '-'} / {selectedMachine.serviceSpecs?.airFilterSecondary || '-'}</strong></div>
                  <div className="font-mono">فیلتر هیدرولیک برگشت/مکش: <strong>{selectedMachine.serviceSpecs?.hydraulicFilterPart || '-'} / {selectedMachine.serviceSpecs?.hydraulicSuctionFilter || '-'}</strong></div>
                  <div className="font-mono">فیلتر کابین / آب رادیاتور: <strong>{selectedMachine.serviceSpecs?.cabinAirFilterPart || '-'}</strong></div>
                  <div className="font-mono">تسمه فن / دینام: <strong>{selectedMachine.serviceSpecs?.fanBelt || '-'} / {selectedMachine.serviceSpecs?.alternatorBelt || '-'}</strong></div>
                </div>

                <div className="border border-slate-300 p-3 rounded space-y-1">
                  <h4 className="font-bold mb-2 border-b border-slate-200 pb-1">حجم‌ها و روانکارها:</h4>
                  <div className="font-mono">کارتر روغن موتور: <strong>{selectedMachine.serviceSpecs?.engineOilCapacity || 24} لیتر ({selectedMachine.serviceSpecs?.engineOilType || '15W-40'})</strong></div>
                  <div className="font-mono">تانک هیدرولیک: <strong>{selectedMachine.serviceSpecs?.hydraulicOilCapacity || 239} لیتر ({selectedMachine.serviceSpecs?.hydraulicOilType || 'ISO VG 68'})</strong></div>
                  <div className="font-mono">گیربکس / سوئینگ: <strong>{selectedMachine.serviceSpecs?.transmissionCapacity || 14} لیتر</strong></div>
                  <div className="font-mono">دیفرانسیل / چرخ: <strong>{selectedMachine.serviceSpecs?.differentialCapacity || 12} لیتر ({selectedMachine.serviceSpecs?.differentialOilType || '85W-90'})</strong></div>
                  <div className="font-mono">مایع خنک‌کننده رادیاتور: <strong>{selectedMachine.serviceSpecs?.coolantCapacity || 31} لیتر ({selectedMachine.serviceSpecs?.coolantType || 'ضدیخ اتیلن گلایکول'})</strong></div>
                  <div className="font-mono">ظرفیت باک سوخت: <strong>{selectedMachine.serviceSpecs?.fuelTankCapacity || '-'} لیتر</strong></div>
                </div>
              </div>

              {selectedMachine.serviceSpecs?.customSpecs && selectedMachine.serviceSpecs.customSpecs.length > 0 && (
                <div className="border border-slate-300 p-3 rounded text-[11px]">
                  <h4 className="font-bold mb-1.5">اقلام و مشخصات تکمیلی ثبت شده:</h4>
                  <div className="grid grid-cols-2 gap-1.5">
                    {selectedMachine.serviceSpecs.customSpecs.map((cs) => (
                      <div key={cs.id} className="font-mono">
                        {cs.label}: <strong>{cs.value}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {printSettings.showSignatures && (
            <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-slate-900 text-center text-[11px]">
              <div>
                <p className="font-bold text-slate-800">تکنسین سرویس‌کار:</p>
                <div className="h-12 mt-1 border-b border-dashed border-slate-400"></div>
                <p className="text-[10px] text-slate-500 mt-1">نام و امضاء</p>
              </div>
              <div>
                <p className="font-bold text-slate-800">راننده / اپراتور دستگاه:</p>
                <p className="text-[10px] text-slate-600 mt-0.5">{selectedMachine.driverName || 'راننده شیفت'}</p>
                <div className="h-9 mt-1 border-b border-dashed border-slate-400"></div>
                <p className="text-[10px] text-slate-500 mt-1">امضاء و تایید تحویل</p>
              </div>
              <div>
                <p className="font-bold text-slate-800">سرپرست اداره ماشین‌آلات:</p>
                <p className="text-[10px] text-slate-600 mt-0.5">مهندس محمودی</p>
                <div className="h-9 mt-1 border-b border-dashed border-slate-400"></div>
                <p className="text-[10px] text-slate-500 mt-1">مهر و امضاء تایید نت</p>
              </div>
            </div>
          )}
        </div>
      )
    });
  };

  return (
    <div className="space-y-6 animate-fade-in print:m-0 print:p-0">
      {/* Top Header & Print Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-800 border border-slate-800 shadow-lg print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded-md bg-cyan-950 text-cyan-300 font-mono text-[10px] font-bold border border-cyan-800">
              REPORTS & PRINT ENGINE
            </span>
            <h1 className="text-lg font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-cyan-400" />
              مرکز گزارش‌گیری مدیریتی، خروجی اکسل و پرینت کاربرگ‌های رسمی
            </h1>
          </div>
          <p className="text-xs text-slate-400">
            گزارش موعد سرویس‌های دوره‌ای، کارکرد رانندگان، مصرف سوخت گازوئیل و صدور فرم‌های خام و چاپی رسمی
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openPrintSettings}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-amber-400" />
            <span>تنظیمات پرینت</span>
          </button>
          <button
            type="button"
            onClick={handlePrintActiveReport}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold transition shadow-md shadow-cyan-950 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ گزارش فعال (Print A4)</span>
          </button>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex flex-wrap border-b border-slate-800 text-xs font-medium print:hidden">
        <button
          onClick={() => setActiveReportTab('service_due')}
          className={`flex items-center gap-1.5 px-4 py-3 border-b-2 transition cursor-pointer ${
            activeReportTab === 'service_due'
              ? 'border-cyan-500 text-cyan-400 font-bold bg-cyan-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>۱. گزارش موعد سرویس‌های دوره‌ای (Service Due)</span>
          {serviceDueList.filter((s) => s.statusLabel !== 'normal').length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-red-500/20 text-red-300 text-[10px] font-bold">
              {serviceDueList.filter((s) => s.statusLabel !== 'normal').length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveReportTab('fuel')}
          className={`flex items-center gap-1.5 px-4 py-3 border-b-2 transition cursor-pointer ${
            activeReportTab === 'fuel'
              ? 'border-cyan-500 text-cyan-400 font-bold bg-cyan-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Fuel className="w-4 h-4" />
          <span>۲. گزارش مصرف سوخت و گازوئیل سایت (Fuel Logs)</span>
        </button>

        <button
          onClick={() => setActiveReportTab('downtime')}
          className={`flex items-center gap-1.5 px-4 py-3 border-b-2 transition cursor-pointer ${
            activeReportTab === 'downtime'
              ? 'border-cyan-500 text-cyan-400 font-bold bg-cyan-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>۳. گزارش توقفات، تعمیرات و مصرف قطعات</span>
        </button>

        <button
          onClick={() => setActiveReportTab('print_sheets')}
          className={`flex items-center gap-1.5 px-4 py-3 border-b-2 transition cursor-pointer ${
            activeReportTab === 'print_sheets'
              ? 'border-cyan-500 text-cyan-400 font-bold bg-cyan-500/10'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>۴. صدور کاربرگ‌ها و فرم‌های رسمی چاپی</span>
        </button>
      </div>

      {/* TAB 1: Service Due Report */}
      {activeReportTab === 'service_due' && (
        <div className="space-y-4">
          {/* Controls & Export */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-slate-900 border border-slate-800 print:hidden">
            <div className="flex flex-1 items-center gap-2">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="جستجوی دستگاه، کد یا راننده..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
              >
                <option value="all">همه دسته‌بندی‌ها</option>
                <option value="ماشین‌آلات راهسازی و خاکی">راهسازی و خاکی</option>
                <option value="ماشین‌آلات بارگیری و راهسازی">بارگیری و لودر</option>
                <option value="کامیون و کمپرسی سنگین">کمپرسی سنگین</option>
                <option value="ناوگان سبک و ترابری کارگاه">ناوگان سبک</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={exportServiceDueCSV}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>خروجی اکسل / CSV</span>
              </button>
              <button
                type="button"
                onClick={handlePrintActiveReport}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-cyan-400" />
                <span>چاپ جدول</span>
              </button>
            </div>
          </div>

          {/* Official Printable Header */}
          <div className="hidden print:block p-4 border-b-2 border-slate-900 text-center mb-4 text-slate-900 font-sans">
            <h2 className="text-xl font-bold">سامانه مدیریت نگهداری و تعمیرات OMK.CMMS</h2>
            <h3 className="text-sm font-semibold mt-1">
              گزارش وضعیت موعد سرویس‌های دوره‌ای ماشین‌آلات ({activeWorkshop} · {activeProject})
            </h3>
            <div className="flex justify-between text-xs mt-3 pt-2 border-t border-slate-300">
              <span>تاریخ گزارش: {new Date().toLocaleDateString('fa-IR')}</span>
              <span>تعداد کل دستگاه‌های پایش شده: {serviceDueList.length} دستگاه</span>
              <span>واحد: اداره ماشین‌آلات و نت مرکزی</span>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900 shadow-sm">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 text-[11px]">
                <tr>
                  <th className="p-3">کد</th>
                  <th className="p-3">نام و مدل ماشین‌آلات</th>
                  <th className="p-3">راننده مسئول</th>
                  <th className="p-3">پلاک / شاسی</th>
                  <th className="p-3">کارکرد فعلی</th>
                  <th className="p-3">سرویس بعدی</th>
                  <th className="p-3">مانده تا سرویس</th>
                  <th className="p-3">وضعیت سرویس</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-200">
                {serviceDueList.map(({ asset, diff, statusLabel }) => (
                  <tr key={asset.id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3 font-mono font-bold text-cyan-300">{asset.code}</td>
                    <td className="p-3">
                      <div className="font-bold text-white">{asset.name}</div>
                      <div className="text-[10px] text-slate-400">{asset.category}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-slate-100">{asset.driverName || '-'}</div>
                      {asset.driverPhone && (
                        <div className="font-mono text-[10px] text-slate-400">{asset.driverPhone}</div>
                      )}
                    </td>
                    <td className="p-3 font-mono text-[11px] text-slate-300">{asset.chassisNumber || asset.serialNumber}</td>
                    <td className="p-3 font-mono font-bold text-cyan-300">{asset.runningHours.toLocaleString()} h</td>
                    <td className="p-3 font-mono text-slate-300">{asset.nextServiceHours.toLocaleString()} h</td>
                    <td className="p-3 font-mono font-bold">
                      <span className={diff <= 0 ? 'text-red-400' : diff <= 50 ? 'text-amber-400' : 'text-emerald-400'}>
                        {diff.toLocaleString()} ساعت
                      </span>
                    </td>
                    <td className="p-3">
                      {statusLabel === 'due_now' ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-950 text-red-300 border border-red-700/60 font-bold text-[10px]">
                          موعد گذشته (سرویس فوری)
                        </span>
                      ) : statusLabel === 'due_soon' ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-700/60 font-bold text-[10px]">
                          نزدیک به موعد ({diff} ساعت)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/60 text-[10px]">
                          عادی
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Fuel Consumption Report */}
      {activeReportTab === 'fuel' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 block mb-1">مجموع گازوئیل مصرفی ثبت شده</span>
              <div className="text-2xl font-black text-amber-400 font-mono">
                {totalFuelLiters.toLocaleString()} <span className="text-xs text-slate-400">لیتر</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">بر اساس ۱۰۱ سوابق حواله سوخت کارگاه چابهار</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 block mb-1">تعداد ماشین‌آلات فعال مصرف‌کننده</span>
              <div className="text-2xl font-black text-cyan-400 font-mono">
                {fuelByMachine.length} <span className="text-xs text-slate-400">دستگاه</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">لودرها، بیل‌ها، کمپرسی‌ها و دیزل ژنراتورها</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
              <span className="text-xs text-slate-400 block mb-1">خروجی اکسل و چاپ</span>
              <div className="flex gap-2">
                <button
                  onClick={exportFuelCSV}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود فایل اکسل سوخت</span>
                </button>
              </div>
            </div>
          </div>

          {/* Official Printable Header for Fuel Report */}
          <div className="hidden print:block p-4 border-b-2 border-slate-900 text-center mb-4 text-slate-900 font-sans">
            <h2 className="text-xl font-bold">سامانه مدیریت نگهداری و تعمیرات OMK.CMMS</h2>
            <h3 className="text-sm font-semibold mt-1">
              گزارش تجمیعی مصرف سوخت و گازوئیل ناوگان ({activeWorkshop} · {activeProject})
            </h3>
            <div className="flex justify-between text-xs mt-3 pt-2 border-t border-slate-300">
              <span>تاریخ گزارش: {new Date().toLocaleDateString('fa-IR')}</span>
              <span>مجموع مصرف: {totalFuelLiters.toLocaleString()} لیتر</span>
              <span>تعداد دستگاه‌های فعال: {fuelByMachine.length} دستگاه</span>
            </div>
          </div>

          {/* Fuel Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900 shadow-sm">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 text-[11px]">
                <tr>
                  <th className="p-3">کد</th>
                  <th className="p-3">نام و مدل دستگاه</th>
                  <th className="p-3">راننده مسئول</th>
                  <th className="p-3">پلاک / شاسی</th>
                  <th className="p-3">تعداد دفعات حواله</th>
                  <th className="p-3">مجموع سوخت (لیتر)</th>
                  <th className="p-3">نمودار سهم مصرف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-200">
                {fuelByMachine.map((item) => {
                  const pct = totalFuelLiters > 0 ? Math.round((item.liters / totalFuelLiters) * 100) : 0;
                  return (
                    <tr key={item.asset.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-3 font-mono font-bold text-cyan-300">{item.asset.code}</td>
                      <td className="p-3 font-bold text-white">{item.asset.name}</td>
                      <td className="p-3 text-slate-300">{item.asset.driverName || '-'}</td>
                      <td className="p-3 font-mono text-[11px] text-slate-400">{item.asset.chassisNumber || '-'}</td>
                      <td className="p-3 font-mono text-slate-300">{item.count} بار</td>
                      <td className="p-3 font-mono font-bold text-amber-300">{item.liters.toLocaleString()} L</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-slate-800 rounded-full h-2 overflow-hidden">
                            <div className="bg-amber-500 h-2 rounded-full" style={{ width: `${Math.max(5, pct)}%` }} />
                          </div>
                          <span className="font-mono text-[11px] text-slate-400">{pct}٪</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Downtime & Work Orders Summary */}
      {activeReportTab === 'downtime' && (
        <div className="space-y-4">
          {/* Official Printable Header for Downtime & WO Report */}
          <div className="hidden print:block p-4 border-b-2 border-slate-900 text-center mb-4 text-slate-900 font-sans">
            <h2 className="text-xl font-bold">سامانه مدیریت نگهداری و تعمیرات OMK.CMMS</h2>
            <h3 className="text-sm font-semibold mt-1">
              گزارش دستور کارهای تعمیراتی و توقفات ناوگان ({activeWorkshop} · {activeProject})
            </h3>
            <div className="flex justify-between text-xs mt-3 pt-2 border-t border-slate-300">
              <span>تاریخ گزارش: {new Date().toLocaleDateString('fa-IR')}</span>
              <span>کل دستور کارها: {workOrders.length} مورد</span>
              <span>دستور کارهای باز: {workOrders.filter((w) => w.status !== 'completed').length} مورد</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 print:hidden">
            <h3 className="text-sm font-bold text-white mb-2">خلاصه گزارش دستور کارهای صادر شده و توقفات کارگاه</h3>
            <p className="text-xs text-slate-400">
              تعداد کل دستور کارها: <strong className="text-cyan-300">{workOrders.length} مورد</strong> | دستور کارهای باز: <strong className="text-amber-300">{workOrders.filter(w => w.status !== 'completed').length} مورد</strong>
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900 shadow-sm">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 text-[11px]">
                <tr>
                  <th className="p-3">شماره دستور</th>
                  <th className="p-3">دستگاه مربوطه</th>
                  <th className="p-3">نوع دستور کار</th>
                  <th className="p-3">شرح اقدام</th>
                  <th className="p-3">تکنسین مسئول</th>
                  <th className="p-3">مدت توقف</th>
                  <th className="p-3">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-200">
                {workOrders.map((wo) => (
                  <tr key={wo.id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3 font-mono font-bold text-cyan-300">{wo.orderNumber}</td>
                    <td className="p-3">
                      <div className="font-bold text-white">{wo.assetName}</div>
                      <div className="font-mono text-[10px] text-slate-400">{wo.assetCode}</div>
                    </td>
                    <td className="p-3 font-bold">{wo.orderType}</td>
                    <td className="p-3 text-slate-300 max-w-xs truncate">{wo.title}</td>
                    <td className="p-3 text-slate-300">{wo.assignedToName}</td>
                    <td className="p-3 font-mono text-red-400 font-bold">{wo.downtimeMinutes} دقیقه</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        wo.status === 'completed' ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60' : 'bg-amber-950 text-amber-300 border border-amber-700/60'
                      }`}>
                        {wo.status === 'completed' ? 'تکمیل شده' : 'در حال انجام'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Printable Official Forms & Sheets (کاربرگ‌های رسمی چاپی) */}
      {activeReportTab === 'print_sheets' && (
        <div className="space-y-4">
          {/* Template Selector */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 print:hidden space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">انتخاب قالب فرم و دستگاه جهت چاپ رسمی:</h3>
                <p className="text-xs text-slate-400">فرمت‌های استاندارد سازمان مدیریت پروژه‌ها و ماشین‌آلات</p>
              </div>

              <button
                type="button"
                onClick={handlePrintActiveReport}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-cyan-950"
              >
                <Printer className="w-4 h-4" />
                <span>پرینت کاربرگ رسمی</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs text-slate-400 mb-1">نوع فرم رسمی:</label>
                <select
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                >
                  <option value="pm_service">۱. کاربرگ سرویس دوره‌ای ماشین‌آلات (سرویس ۲۵۰ و ۵۰۰ ساعته)</option>
                  <option value="driver_handover">۲. فرم صورتجلسه تحویل و تحول دستگاه به راننده</option>
                  <option value="daily_checklist">۳. چک‌لیست بازرسی روزانه اپراتور قبل از روشن کردن</option>
                  <option value="fleet_passport">۴. شناسنامه فنی و کارت فیلترها و روغن‌های دستگاه</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">انتخاب ماشین‌آلات:</label>
                <select
                  value={selectedMachineId}
                  onChange={(e) => setSelectedMachineId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                >
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.code}) - راننده: {a.driverName || 'شیفت'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Official Printable Sheet Container (Styled for Paper A4) */}
          {selectedMachine ? (
            <div className="p-6 md:p-8 rounded-2xl bg-white text-slate-900 border border-slate-300 shadow-xl space-y-6 font-sans print:border-none print:shadow-none print:p-0">
              {/* Header of the official form */}
              <div className="flex justify-between items-center border-b-2 border-slate-900 pb-4">
                <div className="text-right">
                  <h1 className="text-base font-black tracking-tight text-slate-900">صنایع ماشین‌آلات صنعتی OMK</h1>
                  <p className="text-xs text-slate-600 font-medium">
                    اداره نگهداری و تعمیرات (CMMS) · {activeWorkshop} · {activeProject}
                  </p>
                </div>
                <div className="text-center">
                  <span className="text-xs font-bold text-slate-500 block">عنوان سند:</span>
                  <h2 className="text-sm font-black text-slate-900">
                    {selectedTemplate === 'pm_service' && 'کاربرگ رسمی سرویس دوره‌ای ماشین‌آلات راهسازی و سنگین'}
                    {selectedTemplate === 'driver_handover' && 'صورتجلسه رسمی تحویل و تحول ماشین‌آلات به راننده'}
                    {selectedTemplate === 'daily_checklist' && 'چک‌لیست بازرسی روزانه اپراتور قبل از استارت موتور'}
                    {selectedTemplate === 'fleet_passport' && 'شناسنامه فنی، فیلترها و روانکارهای استاندارد دستگاه'}
                  </h2>
                </div>
                <div className="text-left font-mono text-xs space-y-1">
                  <div>شماره فرم: <span className="font-bold">OMK-FRM-{selectedMachine.code}</span></div>
                  <div>تاریخ: <span className="font-bold">{new Date().toLocaleDateString('fa-IR')}</span></div>
                </div>
              </div>

              {/* Machine & Driver Box */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-100 border border-slate-300 rounded-lg text-xs">
                <div>
                  <span className="text-slate-500 block">نام دستگاه:</span>
                  <span className="font-bold text-slate-900">{selectedMachine.name}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">کد دستگاه / مدل:</span>
                  <span className="font-bold text-slate-900 font-mono">{selectedMachine.code} / {selectedMachine.model}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">راننده مسئول:</span>
                  <span className="font-bold text-slate-900">{selectedMachine.driverName || 'نامشخص'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">شماره تماس راننده:</span>
                  <span className="font-bold text-slate-900 font-mono">{selectedMachine.driverPhone || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">پلاک / شماره شاسی:</span>
                  <span className="font-bold text-slate-900 font-mono">{selectedMachine.chassisNumber || selectedMachine.serialNumber}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">کارکرد فعلی کنتور:</span>
                  <span className="font-bold text-slate-900 font-mono">{selectedMachine.runningHours.toLocaleString()} ساعت</span>
                </div>
                <div>
                  <span className="text-slate-500 block">محل کارگاه مستقر:</span>
                  <span className="font-bold text-slate-900">{selectedMachine.workshopLocation}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">شماره گواهینامه ویژه:</span>
                  <span className="font-bold text-slate-900 font-mono">{selectedMachine.driverLicenseNumber || '-'}</span>
                </div>
              </div>

              {/* Specific Form Content based on selectedTemplate */}
              {selectedTemplate === 'pm_service' && (
                <div className="space-y-4 text-xs">
                  <h3 className="font-bold text-slate-900 border-b pb-1">اقدامات سرویس دوره‌ای الزامی (۲۵۰ ساعته و ۵۰۰ ساعته):</h3>
                  <table className="w-full text-right border border-slate-300">
                    <thead className="bg-slate-200">
                      <tr>
                        <th className="p-2 border border-slate-300">ردیف</th>
                        <th className="p-2 border border-slate-300">شرح عملیات سرویس</th>
                        <th className="p-2 border border-slate-300">مشخصات فنی و پارت نامبر</th>
                        <th className="p-2 border border-slate-300">مقدار / حجم</th>
                        <th className="p-2 border border-slate-300">وضعیت انجام</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="p-2 border border-slate-300 font-mono text-center">۱</td>
                        <td className="p-2 border border-slate-300 font-bold">تخلیه و تعویض کامل روغن موتور</td>
                        <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.engineOilType || '15W-40 CI-4'}</td>
                        <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.engineOilCapacity || 24} لیتر</td>
                        <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                      </tr>
                      <tr>
                        <td className="p-2 border border-slate-300 font-mono text-center">۲</td>
                        <td className="p-2 border border-slate-300 font-bold">تعویض فیلتر روغن موتور</td>
                        <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.engineOilFilterPart || 'LF3349'}</td>
                        <td className="p-2 border border-slate-300 font-mono">۱ عدد</td>
                        <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                      </tr>
                      <tr>
                        <td className="p-2 border border-slate-300 font-mono text-center">۳</td>
                        <td className="p-2 border border-slate-300 font-bold">تعویض فیلتر گازوئیل اولیه و آبگیر</td>
                        <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.fuelFilterPrimary || 'FS1280'}</td>
                        <td className="p-2 border border-slate-300 font-mono">۱ عدد</td>
                        <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                      </tr>
                      <tr>
                        <td className="p-2 border border-slate-300 font-mono text-center">۴</td>
                        <td className="p-2 border border-slate-300 font-bold">تعویض فیلتر گازوئیل ثانویه میکرونی</td>
                        <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.fuelFilterSecondary || 'FF5052'}</td>
                        <td className="p-2 border border-slate-300 font-mono">۱ عدد</td>
                        <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                      </tr>
                      <tr>
                        <td className="p-2 border border-slate-300 font-mono text-center">۵</td>
                        <td className="p-2 border border-slate-300 font-bold">بادگیری و بازدید فیلتر هواکش اصلی</td>
                        <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.airFilterPrimary || 'P181050'}</td>
                        <td className="p-2 border border-slate-300 font-mono">-</td>
                        <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                      </tr>
                      <tr>
                        <td className="p-2 border border-slate-300 font-mono text-center">۶</td>
                        <td className="p-2 border border-slate-300 font-bold">گریس‌کاری کلیه پین‌ها، بوش‌ها و جک‌ها</td>
                        <td className="p-2 border border-slate-300">{selectedMachine.serviceSpecs?.greaseType || 'گریس نسوز EP-2'}</td>
                        <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.dailyGreasePointsCount || 22} نقطه</td>
                        <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                      </tr>
                      <tr>
                        <td className="p-2 border border-slate-300 font-mono text-center">۷</td>
                        <td className="p-2 border border-slate-300 font-bold">بازدید کشش تسمه فن ({selectedMachine.serviceSpecs?.fanBelt || '8PK1420'}) و دینام</td>
                        <td className="p-2 border border-slate-300 font-mono">{selectedMachine.serviceSpecs?.alternatorBelt || '6732-82-3580'}</td>
                        <td className="p-2 border border-slate-300 font-mono">-</td>
                        <td className="p-2 border border-slate-300 text-center">☐ انجام شد</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {selectedTemplate === 'driver_handover' && (
                <div className="space-y-4 text-xs">
                  <h3 className="font-bold text-slate-900 border-b pb-1">وضعیت فنی، تجهیزات جانبی و متعلقات هنگام تحویل دستگاه:</h3>
                  <table className="w-full text-right border border-slate-300">
                    <thead className="bg-slate-200">
                      <tr>
                        <th className="p-2 border border-slate-300">ردیف</th>
                        <th className="p-2 border border-slate-300">شرح اقلام / وضعیت سیستم</th>
                        <th className="p-2 border border-slate-300">سالم و کامل</th>
                        <th className="p-2 border border-slate-300">نیازمند تعمیر / کسری</th>
                        <th className="p-2 border border-slate-300">توضیحات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        'وضعیت ظاهری بدنه، کابین، شیشه‌ها و قفل درب‌ها',
                        'عملکرد موتور، سیستم سوخت‌رسانی و نبود نشتی روغن/گازوئیل',
                        'سیستم هیدرولیک، جک‌ها، شیلنگ‌ها و پمپ مادر',
                        'سیستم برق، استارت، دینام، باطری‌ها و چراغ‌های کار',
                        'وضعیت لاستیک‌ها / زنجیر زیربندی و رولیک‌ها',
                        'تجهیزات ایمنی (کپسول آتش‌نشانی، آژیر دنده عقب، آینه‌ها)',
                        'جعبه آچار، گریس‌پمپ، جک و کارت سوخت دستگاه'
                      ].map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-2 border border-slate-300 text-center font-mono">{idx + 1}</td>
                          <td className="p-2 border border-slate-300 font-bold">{item}</td>
                          <td className="p-2 border border-slate-300 text-center">☐ بله</td>
                          <td className="p-2 border border-slate-300 text-center">☐ خیر</td>
                          <td className="p-2 border border-slate-300"></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="p-3 bg-slate-50 border border-slate-300 rounded leading-relaxed">
                    اینجانب <strong>{selectedMachine.driverName || '....................'}</strong> با شماره تماس <strong className="font-mono">{selectedMachine.driverPhone || '....................'}</strong> دستگاه فوق را در ساعت کارکرد <strong className="font-mono">{selectedMachine.runningHours.toLocaleString()}</strong> تحویل گرفته و متعهد به انجام بازرسی‌های روزانه، گریس‌کاری منظم و اعلام به موقع موعد سرویس‌ها می‌باشم.
                  </p>
                </div>
              )}

              {selectedTemplate === 'daily_checklist' && (
                <div className="space-y-4 text-xs">
                  <h3 className="font-bold text-slate-900 border-b pb-1">چک‌لیست کنترل روزانه اپراتور پیش از شروع شیفت کاری:</h3>
                  <table className="w-full text-right border border-slate-300">
                    <thead className="bg-slate-200">
                      <tr>
                        <th className="p-2 border border-slate-300">ردیف</th>
                        <th className="p-2 border border-slate-300">مورد بازرسی روزانه</th>
                        <th className="p-2 border border-slate-300">مطلوب</th>
                        <th className="p-2 border border-slate-300">نامطلوب</th>
                        <th className="p-2 border border-slate-300">اقدام اصلاحی</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        'بازدید سطح روغن موتور با گیج قبل از روشن کردن',
                        'بازدید سطح آب و ضدیخ رادیاتور و مخزن انبساط',
                        'تخلیه آب تله آبگیر فیلتر گازوئیل اولیه',
                        'بازدید سطح روغن هیدرولیک از روی شیشه نشانگر تانک',
                        'بررسی وضعیت تسمه‌های پروانه، دینام و کولر',
                        'گریس‌کاری پین‌ها و بوش‌های بازو ({points} نقطه روزانه)'.replace('{points}', String(selectedMachine.serviceSpecs?.dailyGreasePointsCount || 22)),
                        'تست عملکرد ترمزها، فرمان و چراغ‌های هشدار صفحه نمایشگر',
                        'بررسی نبود نشتی روغن یا سوخت زیر دستگاه'
                      ].map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-2 border border-slate-300 text-center font-mono">{idx + 1}</td>
                          <td className="p-2 border border-slate-300 font-medium">{item}</td>
                          <td className="p-2 border border-slate-300 text-center">☐ تایید</td>
                          <td className="p-2 border border-slate-300 text-center">☐ ایراد</td>
                          <td className="p-2 border border-slate-300"></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedTemplate === 'fleet_passport' && (
                <div className="space-y-4 text-xs">
                  <h3 className="font-bold text-slate-900 border-b pb-1">شناسنامه فنی فیلترها و مقادیر روغن‌ها (بر اساس کاتالوگ کارخانه سازنده):</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-slate-300 p-3 rounded">
                      <h4 className="font-bold mb-2">فیلترهای مصرفی:</h4>
                      <ul className="space-y-1 font-mono">
                        <li>فیلتر روغن موتور: <strong>{selectedMachine.serviceSpecs?.engineOilFilterPart || 'LF3349'}</strong></li>
                        <li>فیلتر سوخت اولیه: <strong>{selectedMachine.serviceSpecs?.fuelFilterPrimary || 'FS1280'}</strong></li>
                        <li>فیلتر سوخت ثانویه: <strong>{selectedMachine.serviceSpecs?.fuelFilterSecondary || 'FF5052'}</strong></li>
                        <li>فیلتر هوا بیرونی: <strong>{selectedMachine.serviceSpecs?.airFilterPrimary || 'P181050'}</strong></li>
                        <li>فیلتر هیدرولیک تانک: <strong>{selectedMachine.serviceSpecs?.hydraulicFilterPart || '07063-01100'}</strong></li>
                      </ul>
                    </div>

                    <div className="border border-slate-300 p-3 rounded">
                      <h4 className="font-bold mb-2">حجم‌ها و روانکارها:</h4>
                      <ul className="space-y-1 font-mono">
                        <li>کارتر روغن موتور: <strong>{selectedMachine.serviceSpecs?.engineOilCapacity || 24} لیتر ({selectedMachine.serviceSpecs?.engineOilType})</strong></li>
                        <li>تانک هیدرولیک: <strong>{selectedMachine.serviceSpecs?.hydraulicOilCapacity || 239} لیتر ({selectedMachine.serviceSpecs?.hydraulicOilType})</strong></li>
                        <li>گیربکس / سوئینگ: <strong>{selectedMachine.serviceSpecs?.transmissionCapacity || 14} لیتر</strong></li>
                        <li>دیفرانسیل / چرخ: <strong>{selectedMachine.serviceSpecs?.differentialCapacity || 12} لیتر ({selectedMachine.serviceSpecs?.differentialOilType})</strong></li>
                        <li>مایع خنک‌کننده رادیاتور: <strong>{selectedMachine.serviceSpecs?.coolantCapacity || 31} لیتر</strong></li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Signature Blocks */}
              <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-slate-900 text-center text-xs">
                <div>
                  <p className="font-bold text-slate-800">تکنسین سرویس‌کار:</p>
                  <div className="h-14 mt-1 border-b border-dashed border-slate-400"></div>
                  <p className="text-[11px] text-slate-500 mt-1">نام و امضاء</p>
                </div>

                <div>
                  <p className="font-bold text-slate-800">راننده / اپراتور دستگاه:</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">{selectedMachine.driverName || 'راننده شیفت'}</p>
                  <div className="h-11 mt-1 border-b border-dashed border-slate-400"></div>
                  <p className="text-[11px] text-slate-500 mt-1">امضاء و تایید تحویل</p>
                </div>

                <div>
                  <p className="font-bold text-slate-800">سرپرست اداره ماشین‌آلات:</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">مهندس محمودی</p>
                  <div className="h-11 mt-1 border-b border-dashed border-slate-400"></div>
                  <p className="text-[11px] text-slate-500 mt-1">مهر و امضاء تایید نت</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
              دستگاهی جهت صدور کاربرگ رسمی انتخاب نشده است.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
