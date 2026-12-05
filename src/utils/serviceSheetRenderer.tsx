import React from 'react';
import { EvaluatedPMPlan, formatPersianDateDisplay, getAssetMeterUnit } from './pmStatus';
import { PrintSettings } from '../types/print';
import workbookServiceTemplates from '../data/workbookServiceTemplates.json';

type WorkbookServiceTemplate = {
  equipmentCode: string | null;
  equipmentName: string;
  tasks: { interval: string; description: string; partReference: string }[];
};

const serviceTemplates = workbookServiceTemplates as WorkbookServiceTemplate[];

function normalizeEquipmentName(value: string): string {
  return value.toLocaleLowerCase().replace(/[\s‌\-_/()[\]]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک');
}

export function renderTechnicianServiceDispatchSheet(
  items: EvaluatedPMPlan[],
  settings: PrintSettings
): React.ReactNode {
  return (
    <div className="space-y-3 text-slate-900">
      {items.map((item, idx) => {
        const { plan, asset, nextDue, remaining, daysRemaining } = item;
        const meterUnit = getAssetMeterUnit(asset, plan.unit);
        const unitLabel = meterUnit === 'km' ? 'کیلومتر' : 'ساعت';
        const normalizedAssetName = normalizeEquipmentName(asset?.name || '');
        const template = serviceTemplates.find((entry) =>
          entry.equipmentCode === (asset?.code || plan.equipmentId)
        ) || serviceTemplates.find((entry) => {
          if (entry.equipmentCode || !normalizedAssetName || !entry.equipmentName) return false;
          const normalizedTemplateName = normalizeEquipmentName(entry.equipmentName);
          return normalizedAssetName.includes(normalizedTemplateName) ||
            normalizedTemplateName.includes(normalizedAssetName);
        });
        const checklist = template?.tasks.length
          ? template.tasks.map((task) => ({
              interval: task.interval,
              description: task.description,
              note: task.partReference,
            }))
          : plan.tasks.map((task) => ({
              interval: `هر ${plan.interval.toLocaleString()} ${unitLabel}`,
              description: task.fa,
              note: '',
            }));

        return (
          <div
            key={plan.id}
            className="border-2 border-slate-800 rounded-lg p-2.5 space-y-2 bg-white service-dispatch-item"
          >
            {/* Card Header */}
            <div className="flex flex-wrap justify-between items-start gap-3 border-b border-slate-300 pb-2.5">
              <div>
                <div className="text-[11px] font-mono text-slate-600">
                  ردیف {idx + 1} · کد دستگاه: <strong className="text-slate-900">{plan.equipmentId}</strong>
                </div>
                <h3 className="text-sm font-black text-slate-900 mt-0.5">
                  {plan.title || `سرویس دوره‌ای هر ${plan.interval.toLocaleString()} ${unitLabel}`} —{' '}
                  {asset?.name || plan.equipmentId}
                </h3>
              </div>

              <div className="text-left text-[11px]">
                <div>
                  سرویسکار مسئول:{' '}
                  <strong>{plan.assignedTechnician || 'تیم سرویس و روانکاری'}</strong>
                </div>
              </div>
            </div>

            {/* Machine & Timing Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-2 bg-slate-50 border border-slate-300 rounded text-[11px]">
              <div>
                <span className="text-slate-500 block">راننده:</span>
                <span className="font-bold">
                  {asset?.driverName || '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">کد / پلاک:</span>
                <span className="font-bold font-mono">{asset?.code || plan.equipmentId} / {asset?.plateNumber || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">کارکرد کنتور فعلی:</span>
                <span className="font-mono font-bold">
                  {asset ? `${asset.runningHours.toLocaleString()} ${unitLabel}` : '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">زمان / کنتور انجام سرویس:</span>
                <span className="font-mono font-bold">
                  {nextDue != null ? `${nextDue.toLocaleString()} ${unitLabel}` : `هر ${plan.interval} ${unitLabel}`}
                  {remaining != null && (
                    <span className="text-slate-600 font-normal">
                      {' '}
                      ({remaining <= 0 ? `${Math.abs(remaining)} گذشته` : `${remaining} مانده`})
                    </span>
                  )}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">تاریخ هدف انجام سرویس:</span>
                <span className="font-mono font-bold">
                  {plan.scheduledDate ? formatPersianDateDisplay(plan.scheduledDate) : 'طبق کارکرد کنتور'}
                  {daysRemaining !== null && (
                    <span className="font-normal text-slate-600">
                      {' '}
                      ({daysRemaining <= 0 ? 'امروز / گذشته' : `${daysRemaining} روز مانده`})
                    </span>
                  )}
                </span>
              </div>
            </div>

            {/* Technician Checklist Table */}
            <table className="w-full border border-slate-300 text-[11px] text-right">
              <thead className="bg-slate-200">
                <tr>
                  <th className="p-1.5 border border-slate-300 w-24 text-center">دوره / کارکرد</th>
                  <th className="p-1.5 border border-slate-300">شرح عملیات و بازرسی الزامی سرویسکار</th>
                  <th className="p-1.5 border border-slate-300 w-24 text-center">انجام شد</th>
                  <th className="p-1.5 border border-slate-300 w-28 text-center">نیاز به تعویض/تعمیر</th>
                  <th className="p-1.5 border border-slate-300 w-36">ملاحظات / شماره قطعه مصرفی</th>
                </tr>
              </thead>
              <tbody>
                {checklist.map((task, tIdx) => (
                  <tr key={`${task.interval}-${tIdx}`}>
                    <td className="p-1.5 border border-slate-300 text-center font-mono">{task.interval}</td>
                    <td className="p-1.5 border border-slate-300 font-medium">{task.description}</td>
                    <td className="p-1.5 border border-slate-300 text-center">☐ بله</td>
                    <td className="p-1.5 border border-slate-300 text-center">☐ بله</td>
                    <td className="p-1.5 border border-slate-300">{task.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Field completion lines */}
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <div className="p-2 border border-dashed border-slate-400 rounded">
                ساعت/کیلومتر ثبت‌شده حین سرویس: ....................
              </div>
              <div className="p-2 border border-dashed border-slate-400 rounded">
                تاریخ و ساعت اتمام عملیات: ....................
              </div>
              <div className="p-2 border border-dashed border-slate-400 rounded">
                اقلام تحویلی از انبار: ....................
              </div>
            </div>

            {settings.showSignatures && (
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-300 text-center text-[11px]">
                <div>
                  <span className="font-bold block">امضاء سرویسکار مجری</span>
                  <div className="h-9 mt-1 border-b border-dashed border-slate-400" />
                </div>
                <div>
                  <span className="font-bold block">تایید راننده / اپراتور دستگاه</span>
                  <div className="h-9 mt-1 border-b border-dashed border-slate-400" />
                </div>
                <div>
                  <span className="font-bold block">تایید سرپرست نت کارگاه</span>
                  <div className="h-9 mt-1 border-b border-dashed border-slate-400" />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
