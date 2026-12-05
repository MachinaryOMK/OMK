import React, { useMemo, useState } from 'react';
import { Bot, Send, Sparkles, Wrench } from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { evaluateSitePMPlan } from '../../utils/pmStatus';

type Message = { role: 'user' | 'assistant'; text: string };

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/[\s‌\-_/()[\]]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک');
}

export const AssistantView: React.FC = () => {
  const { assets, workOrders, sitePMPlans, spareParts, fuelRecords } = useOfflineSync();
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', text: 'من دستیار آفلاین OMK هستم؛ بدون ارسال اطلاعات به سرور، داده‌های همین دستگاه را بررسی می‌کنم. کد یا پلاک ماشین، سرویس، سوخت یا موجودی قطعات را بپرسید.' },
  ]);
  const overdueAssets = useMemo(() => assets.filter((asset) =>
    asset.nextServiceHours > 0 && asset.runningHours >= asset.nextServiceHours
  ), [assets]);
  const lowStockParts = useMemo(() => spareParts.filter((part) =>
    part.stockQuantity <= part.minReorderPoint
  ), [spareParts]);

  const answerQuestion = (question: string): string => {
    const text = normalize(question);
    const matchingAsset = assets.find((asset) =>
      normalize(asset.code) === text ||
      Boolean(asset.plateNumber && normalize(asset.plateNumber) === text) ||
      normalize(asset.name).includes(text)
    );
    if (matchingAsset) {
      const due = matchingAsset.nextServiceHours - matchingAsset.runningHours;
      const plans = sitePMPlans.filter((plan) =>
        plan.equipmentId === matchingAsset.code || plan.equipmentId === matchingAsset.id
      ).map((plan) => evaluateSitePMPlan(plan, matchingAsset));
      const overduePlans = plans.filter((plan) => plan.state === 'overdue').length;
      return [
        `${matchingAsset.name} — کد ${matchingAsset.code}، پلاک ${matchingAsset.plateNumber || 'ثبت‌نشده'}.`,
        `مدل ${matchingAsset.model || 'نامشخص'}، راننده ${matchingAsset.driverName || 'ثبت‌نشده'}، کارکرد ${matchingAsset.runningHours.toLocaleString('fa-IR')}، وضعیت ${matchingAsset.status}.`,
        due <= 0 ? `سرویس دوره‌ای اصلی ${Math.abs(due).toLocaleString('fa-IR')} واحد از موعد گذشته است.` : `تا موعد سرویس اصلی ${due.toLocaleString('fa-IR')} واحد باقی مانده است.`,
        overduePlans ? `${overduePlans} برنامه سرویس ثبت‌شده نیز عقب‌افتاده است.` : 'برنامه PM ثبت‌شده‌ای با وضعیت عقب‌افتاده برای این دستگاه پیدا نشد.',
      ].join('\n');
    }

    if (text.includes('قطعه') || text.includes('انبار') || text.includes('موجودی')) {
      if (!lowStockParts.length) return 'در حال حاضر قطعه‌ای در سطح هشدار حداقل موجودی نیست.';
      return `اقلام در سطح سفارش مجدد (${lowStockParts.length} مورد):\n${lowStockParts.slice(0, 8).map((part) => `• ${part.name}: موجودی ${part.stockQuantity} ${part.unit} (حداقل ${part.minReorderPoint})`).join('\n')}`;
    }
    if (text.includes('سوخت') || text.includes('گازوئیل')) {
      const total = fuelRecords.filter((record) => record.type === 'issue').reduce((sum, record) => sum + record.liters, 0);
      return `جمع سوخت ثبت‌شده در داده‌های فعلی: ${total.toLocaleString('fa-IR')} لیتر در ${fuelRecords.filter((record) => record.type === 'issue').length.toLocaleString('fa-IR')} حواله. این جمع همه بازه‌های ذخیره‌شده را در بر می‌گیرد.`;
    }
    if (text.includes('دستورکار') || text.includes('خرابی') || text.includes('تعمیر')) {
      const openOrders = workOrders.filter((order) => !['completed', 'cancelled'].includes(order.status));
      if (!openOrders.length) return 'دستورکار باز یا در حال انجامی ثبت نشده است.';
      return `تعداد دستورکارهای باز: ${openOrders.length}. موارد فوری:\n${openOrders.slice(0, 6).map((order) => `• ${order.orderNumber} — ${order.assetCode} — ${order.title} (${order.status})`).join('\n')}`;
    }
    if (text.includes('سرویس') || text.includes('pm') || text.includes('موعد')) {
      if (!overdueAssets.length) return 'هیچ دستگاهی از روی شمارنده اصلی سرویس عقب‌افتاده نیست.';
      return `دستگاه‌های عقب‌افتاده از روی شمارنده اصلی (${overdueAssets.length} مورد):\n${overdueAssets.slice(0, 8).map((asset) => `• ${asset.code} ${asset.name}: ${Math.max(0, asset.runningHours - asset.nextServiceHours).toLocaleString('fa-IR')} واحد تأخیر`).join('\n')}`;
    }

    return `خلاصه پایگاه آفلاین: ${assets.length} دستگاه، ${workOrders.filter((order) => !['completed', 'cancelled'].includes(order.status)).length} دستورکار باز، ${overdueAssets.length} دستگاه عقب‌افتاده از سرویس و ${lowStockParts.length} قلم کم‌موجودی.\nبرای پاسخ دقیق‌تر، کد/پلاک دستگاه یا موضوع «سرویس»، «قطعات»، «سوخت» یا «دستورکار» را وارد کنید.`;
  };

  const submitQuestion = (question = query) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    setMessages((current) => [
      ...current,
      { role: 'user', text: trimmed },
      { role: 'assistant', text: answerQuestion(trimmed) },
    ]);
    setQuery('');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex items-center gap-3">
        <div className="rounded-2xl border border-violet-400/20 bg-violet-400/10 p-3 text-violet-300"><Bot className="h-6 w-6" /></div>
        <div>
          <p className="text-xs font-semibold text-violet-300">دستیار آفلاین و بدون هزینه API</p>
          <h1 className="text-xl font-black text-white">دستیار نگهداری و ناوگان</h1>
        </div>
      </header>
      <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] p-3 text-xs text-cyan-100">
        این نسخه تحلیل‌گر محلیِ مبتنی بر داده‌های برنامه است، نه مدل زبانی مولد. پرسش‌ها و داده‌ها به سرویس بیرونی ارسال نمی‌شوند.
      </div>
      <section className="surface-elevated flex min-h-[50vh] flex-col rounded-2xl">
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6" aria-live="polite">
          {messages.map((message, index) => (
            <div key={`${message.role}-${index}`} className={`max-w-[95%] whitespace-pre-line rounded-2xl p-3 text-sm leading-7 ${message.role === 'user' ? 'mr-auto bg-amber-500/10 text-amber-100' : 'ml-auto bg-white/[0.05] text-slate-200'}`}>
              {message.role === 'assistant' && <Sparkles className="inline h-4 w-4 ml-2 text-violet-300" />}
              {message.text}
            </div>
          ))}
        </div>
        <div className="border-t border-white/[0.08] p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {['موعد سرویس‌ها', 'قطعات کم‌موجودی', 'دستورکارهای باز', 'خلاصه ناوگان'].map((prompt) => (
              <button key={prompt} type="button" onClick={() => submitQuestion(prompt)} className="rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-slate-300 hover:border-violet-400/40 hover:text-white">
                <Wrench className="inline h-3 w-3 ml-1" />{prompt}
              </button>
            ))}
          </div>
          <form onSubmit={(event) => { event.preventDefault(); submitQuestion(); }} className="flex gap-2">
            <input value={query} onChange={(event) => setQuery(event.target.value)} className="form-input-persian flex-1" aria-label="پرسش از دستیار" placeholder="مثلاً وضعیت دستگاه 14231 یا موجودی روغن..." />
            <button type="submit" className="rounded-xl bg-violet-500 px-4 text-white hover:bg-violet-400" aria-label="ارسال پرسش"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      </section>
    </div>
  );
};
