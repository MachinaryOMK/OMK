import React from 'react';
import { EvaluatedPMPlan, formatPersianDateDisplay, getAssetMeterUnit } from './pmStatus';
import { PrintSettings } from '../types/print';

export function renderTechnicianServiceDispatchSheet(
  items: EvaluatedPMPlan[],
  settings: PrintSettings
): React.ReactNode {
  return (
    <div className="space-y-6 text-slate-900">
      <div className="p-3 rounded-lg bg-slate-100 border border-slate-300 flex flex-wrap justify-between items-center gap-2 text-xs">
        <div>
          <span className="font-bold">خلاصه برنامه ابلاغی به سرویسکار:</span>{' '}
          <span>{items.length} برنامه سرویس دوره‌ای انتخاب‌شده</span>
        </div>
        <div className="font-mono text-[11px]">
          تاریخ ابلاغ: {new Date().toLocaleDateString('fa-IR')}
        </div>
      </div>

      {items.map((item, idx) => {
        const { plan, asset, state, nextDue, remaining, daysRemaining } = item;
        const meterUnit = getAssetMeterUnit(asset, plan.unit);
        const unitLabel = meterUnit === 'km' ? 'کیلومتر' : 'ساعت';
        const specs = asset?.serviceSpecs;

        return (
          <div
            key={plan.id}
            className="border-2 border-slate-800 rounded-lg p-4 space-y-3 bg-white print-avoid-break"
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

              <div className="text-left text-[11px] space-y-0.5">
                <div>
                  وضعیت:{' '}
                  <strong className="font-bold">
                    {state === 'overdue'
                      ? 'فوری / موعد گذشته'
                      : state === 'due'
                      ? 'در سررسید نزدیک'
                      : 'برنامه‌ریزی شده'}
                  </strong>
                </div>
                <div>
                  سرویسکار مسئول:{' '}
                  <strong>{plan.assignedTechnician || 'تیم سرویس و روانکاری'}</strong>
                </div>
              </div>
            </div>

            {/* Machine & Timing Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 bg-slate-50 border border-slate-300 rounded text-[11px]">
              <div>
                <span className="text-slate-500 block">راننده / تماس:</span>
                <span className="font-bold">
                  {asset?.driverName || '-'} {asset?.driverPhone ? `(${asset.driverPhone})` : ''}
                </span>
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

            {/* Oil & Filter Specs if available */}
            {specs && (
              <div className="p-2.5 rounded border border-slate-300 bg-slate-50 text-[11px] space-y-1">
                <div className="font-bold text-slate-800">مشخصات فنی فیلترها و روغن‌های مورد نیاز این دستگاه:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1">
                  <div>
                    روغن موتور: <strong className="font-mono">{specs.engineOilCapacity} L</strong> ({specs.engineOilType})
                  </div>
                  <div>
                    فیلتر روغن: <strong className="font-mono">{specs.engineOilFilterPart}</strong>
                  </div>
                  <div>
                    فیلتر سوخت اولیه/ثانویه: <strong className="font-mono">{specs.fuelFilterPrimary} / {specs.fuelFilterSecondary}</strong>
                  </div>
                  <div>
                    فیلتر هواکش اصلی: <strong className="font-mono">{specs.airFilterPrimary}</strong>
                  </div>
                  <div>
                    روغن هیدرولیک: <strong className="font-mono">{specs.hydraulicOilCapacity} L</strong> ({specs.hydraulicOilType})
                  </div>
                  <div>
                    گریس‌کاری: <strong>{specs.dailyGreasePointsCount} نقطه</strong> ({specs.greaseType})
                  </div>
                </div>
              </div>
            )}

            {/* Technician Checklist Table */}
            <table className="w-full border border-slate-300 text-[11px] text-right">
              <thead className="bg-slate-200">
                <tr>
                  <th className="p-1.5 border border-slate-300 w-10 text-center">ردیف</th>
                  <th className="p-1.5 border border-slate-300">شرح عملیات و بازرسی الزامی سرویسکار</th>
                  <th className="p-1.5 border border-slate-300 w-24 text-center">انجام شد</th>
                  <th className="p-1.5 border border-slate-300 w-28 text-center">نیاز به تعویض/تعمیر</th>
                  <th className="p-1.5 border border-slate-300 w-36">ملاحظات / شماره قطعه مصرفی</th>
                </tr>
              </thead>
              <tbody>
                {plan.tasks.map((t, tIdx) => (
                  <tr key={tIdx}>
                    <td className="p-1.5 border border-slate-300 text-center font-mono">{tIdx + 1}</td>
                    <td className="p-1.5 border border-slate-300 font-medium">{t.fa}</td>
                    <td className="p-1.5 border border-slate-300 text-center">☐ بله</td>
                    <td className="p-1.5 border border-slate-300 text-center">☐ بله</td>
                    <td className="p-1.5 border border-slate-300"></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Field completion lines */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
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
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-300 text-center text-[11px]">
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
