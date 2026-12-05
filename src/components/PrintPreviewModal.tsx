import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Printer,
  Settings2,
  Download,
  X,
  RotateCcw,
  CheckCircle2,
  FileText,
  Info
} from 'lucide-react';
import { usePrint } from '../context/PrintContext';
import { useOfflineSync } from '../context/OfflineSyncContext';
import {
  applyDynamicPrintPageCSS,
  buildStandalonePrintHTML,
  printViaHiddenIframe
} from '../utils/printHelper';
import { isPersianFontOption, PrintPaperSize } from '../types/print';

export const PrintPreviewModal: React.FC = () => {
  const {
    settings,
    updateSettings,
    resetSettings,
    isPreviewOpen,
    activeTabInModal,
    setActiveTabInModal,
    activeDocument,
    closePrintPreview
  } = usePrint();
  const { activeWorkshop, activeProject } = useOfflineSync();

  const sheetRef = useRef<HTMLDivElement>(null);
  const [printStatus, setPrintStatus] = useState<string | null>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    let el = document.getElementById('omk-print-root');
    if (!el) {
      el = document.createElement('div');
      el.id = 'omk-print-root';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
    setPortalContainer(el);
  }, []);

  if (!isPreviewOpen || !activeDocument) return null;

  const fontStackClass = `font-${settings.fontFamily}`;

  const paperPreviewWidth =
    settings.paperSize === 'A5'
      ? settings.orientation === 'landscape'
        ? '210mm'
        : '148mm'
      : settings.orientation === 'landscape'
      ? '297mm'
      : '210mm';

  const paperPreviewHeight =
    settings.paperSize === 'A5'
      ? settings.orientation === 'landscape'
        ? '148mm'
        : '210mm'
      : settings.paperSize === 'Letter'
      ? settings.orientation === 'landscape'
        ? '8.5in'
        : '11in'
      : settings.orientation === 'landscape'
      ? '210mm'
      : '297mm';

  const renderPaperBody = () => (
    <div
      dir="rtl"
      className={`print-sheet bg-white text-slate-900 ${fontStackClass} ${
        settings.highContrastBW ? 'grayscale contrast-125' : ''
      }`}
      style={{
        fontSize: `${settings.fontSizePt}pt`,
        padding: `${settings.marginMm}mm`,
        lineHeight: 1.55
      }}
    >
      {settings.showHeader && (
        <div className="flex flex-wrap justify-between items-center gap-3 border-b-2 border-slate-900 pb-3 mb-4">
          <div className="text-right">
            <h1 className="text-sm font-black text-slate-900">
              {settings.companyHeader || 'صنایع ماشین‌آلات صنعتی OMK'}
            </h1>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {settings.departmentSubtitle} · {activeWorkshop} · {activeProject}
            </p>
          </div>
          <div className="text-center flex-1 min-w-[180px]">
            <h2 className="text-sm font-black text-slate-900">{activeDocument.title}</h2>
            {activeDocument.subtitle && (
              <p className="text-[11px] text-slate-600 mt-0.5">{activeDocument.subtitle}</p>
            )}
          </div>
          <div className="text-left font-mono text-[11px] text-slate-700 space-y-0.5">
            {activeDocument.documentCode && (
              <div>کد سند: <strong>{activeDocument.documentCode}</strong></div>
            )}
            <div>تاریخ چاپ: {new Date().toLocaleDateString('fa-IR')}</div>
          </div>
        </div>
      )}

      <div>{activeDocument.renderContent(settings)}</div>

      {settings.showFooter && (
        <div className="mt-6 pt-2.5 border-t border-slate-300 flex flex-wrap justify-between items-center text-[10px] text-slate-500">
          <span>
            سامانه مدیریت نگهداری و تعمیرات OMK.CMMS · {activeWorkshop}
          </span>
          <span className="font-mono">
            {new Date().toLocaleDateString('fa-IR')} · {new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      )}
    </div>
  );

  const handleExecutePrint = async () => {
    applyDynamicPrintPageCSS(settings);
    document.body.classList.add('printing-portal');

    const rawHtml = sheetRef.current?.innerHTML || '';
    const fullHtml = buildStandalonePrintHTML(activeDocument.title, rawHtml, settings);

    const iframePrinted = await printViaHiddenIframe(fullHtml);
    if (!iframePrinted) {
      try {
        window.print();
      } catch {
        // Ignore sandbox error
      }
    }

    setPrintStatus(
      'فرمان چاپ به مرورگر/پرینتر ارسال شد. در صورت عدم نمایش پنجره چاپ در محیط پیش‌نمایش، از کلید «ذخیره برگه آماده چاپ (HTML)» یا Ctrl+P استفاده کنید.'
    );
    setTimeout(() => {
      document.body.classList.remove('printing-portal');
    }, 1500);
    setTimeout(() => setPrintStatus(null), 6500);
  };

  const handleDownloadPrintableHtml = () => {
    const rawHtml = sheetRef.current?.innerHTML || '';
    const fullHtml = buildStandalonePrintHTML(activeDocument.title, rawHtml, settings);
    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDocument.documentCode || 'OMK-Print-Sheet'}-${new Date()
      .toISOString()
      .slice(0, 10)}.html`;
    a.click();
    URL.revokeObjectURL(url);

    setPrintStatus('فایل آماده چاپ (HTML استاندارد A4) با موفقیت دانلود شد. با باز کردن آن در مرورگر می‌توانید مستقیماً چاپ یا PDF بگیرید.');
    setTimeout(() => setPrintStatus(null), 5000);
  };

  return (
    <>
      {/* Isolated Print Portal for direct window.print() / Ctrl+P */}
      {portalContainer &&
        createPortal(
          <div className="hidden print:block">{renderPaperBody()}</div>,
          portalContainer
        )}

      {/* Interactive Print Preview & Active Settings Modal */}
      <div className="fixed inset-0 z-[70] flex flex-col bg-black/85 backdrop-blur-sm animate-fade-in print:hidden">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 sm:px-6 py-2 sm:py-3 bg-[#0e131d] border-b border-white/[0.09]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-white truncate">
                صفحه پیش‌نمایش و تنظیمات پرینت — {activeDocument.title}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                قالب فعال: {settings.paperSize} ({settings.orientation === 'portrait' ? 'عمودی' : 'افقی'}) · حاشیه {settings.marginMm}mm · قلم {settings.fontSizePt}pt
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Mobile view switch */}
            <div className="flex lg:hidden items-center gap-1 p-1 rounded-xl bg-[#0b0f17] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setActiveTabInModal('preview')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  activeTabInModal === 'preview' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300'
                }`}
              >
                پیش‌نمایش
              </button>
              <button
                type="button"
                onClick={() => setActiveTabInModal('settings')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  activeTabInModal === 'settings' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300'
                }`}
              >
                تنظیمات پرینت
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadPrintableHtml}
              className="flex items-center gap-1.5 px-2 sm:px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-teal-300 border border-teal-500/30 text-xs font-semibold transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">ذخیره فایل آماده چاپ (HTML)</span>
            </button>

            <button
              type="button"
              onClick={handleExecutePrint}
              className="flex items-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition shadow-lg cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">چاپ نهایی / ذخیره PDF</span>
            </button>

            <button
              type="button"
              onClick={closePrintPreview}
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-red-500/20 text-slate-300 hover:text-red-300 border border-white/[0.08] transition cursor-pointer"
              title="بستن صفحه پرینت"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Feedback */}
        {printStatus && (
          <div className="mx-4 sm:mx-6 mt-3 p-3 rounded-xl bg-teal-950/80 border border-teal-500/40 text-teal-200 text-xs flex items-center gap-2">
            <Info className="w-4 h-4 text-teal-400 shrink-0" />
            <span>{printStatus}</span>
          </div>
        )}

        {/* Main Body: Print Settings Sidebar + White Paper Live Preview */}
        <div className="min-h-0 flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Active Print Settings Panel */}
          <aside
            className={`min-h-0 lg:col-span-4 xl:col-span-3 bg-[#101622] border-l border-white/[0.08] p-4 overflow-y-auto space-y-4 ${
              activeTabInModal === 'settings' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.08]">
              <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Settings2 className="w-4 h-4 text-amber-400" />
                <span>تنظیمات پرینت (فعال و ذخیره خودکار)</span>
              </h3>
              <button
                type="button"
                onClick={resetSettings}
                className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-amber-300 cursor-pointer"
                title="بازگشت به پیش‌فرض"
              >
                <RotateCcw className="w-3 h-3" />
                <span>پیش‌فرض</span>
              </button>
            </div>

            {/* Paper Size */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-300">اندازه کاغذ (Paper Size)</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['A4', 'A5', 'Letter'] as PrintPaperSize[]).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => updateSettings({ paperSize: size })}
                    className={`py-2 rounded-xl text-xs font-mono font-bold border transition cursor-pointer ${
                      settings.paperSize === size
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-[#0b0f17] border-white/[0.08] text-slate-400 hover:text-white'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Orientation */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-300">جهت صفحه (Orientation)</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateSettings({ orientation: 'portrait' })}
                  className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    settings.orientation === 'portrait'
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                      : 'bg-[#0b0f17] border-white/[0.08] text-slate-400 hover:text-white'
                  }`}
                >
                  عمودی (Portrait)
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ orientation: 'landscape' })}
                  className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    settings.orientation === 'landscape'
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                      : 'bg-[#0b0f17] border-white/[0.08] text-slate-400 hover:text-white'
                  }`}
                >
                  افقی (Landscape)
                </button>
              </div>
            </div>

            {/* Margin & Font Size */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">حاشیه (Margin)</label>
                <select
                  value={settings.marginMm}
                  onChange={(e) =>
                    updateSettings({ marginMm: Number(e.target.value) as 6 | 10 | 15 | 20 })
                  }
                  className="w-full px-2.5 py-2 rounded-xl bg-[#0b0f17] border border-white/[0.08] text-slate-100 text-xs"
                >
                  <option value={6}>فشرده (6mm)</option>
                  <option value={10}>استاندارد (10mm)</option>
                  <option value={15}>متوسط (15mm)</option>
                  <option value={20}>گسترده (20mm)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">اندازه قلم چاپ</label>
                <select
                  value={settings.fontSizePt}
                  onChange={(e) =>
                    updateSettings({ fontSizePt: Number(e.target.value) as 9 | 10.5 | 12 })
                  }
                  className="w-full px-2.5 py-2 rounded-xl bg-[#0b0f17] border border-white/[0.08] text-slate-100 text-xs"
                >
                  <option value={9}>کوچک (9pt)</option>
                  <option value={10.5}>استاندارد (10.5pt)</option>
                  <option value={12}>درشت (12pt)</option>
                </select>
              </div>
            </div>

            {/* Print Font */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">فونت چاپی</label>
              <select
                value={settings.fontFamily}
                onChange={(e) => {
                  if (isPersianFontOption(e.target.value)) {
                    updateSettings({ fontFamily: e.target.value });
                  }
                }}
                className="w-full px-2.5 py-2 rounded-xl bg-[#0b0f17] border border-white/[0.08] text-slate-100 text-xs"
              >
                <option value="vazir">وزیرمتن (Vazirmatn)</option>
                <option value="noto">نوتو عربیک (Noto Sans Arabic)</option>
                <option value="b-nazanin">بی نازنین (همراه برنامه)</option>
                <option value="b-zar">بی زر (همراه برنامه)</option>
                <option value="b-titr">بی تیتر (همراه برنامه)</option>
                <option value="b-mitra">بی میترا (همراه برنامه)</option>
                <option value="b-yekan">بی یکان (همراه برنامه)</option>
                <option value="tahoma">Tahoma</option>
              </select>
            </div>

            {/* Header customization */}
            <div className="space-y-2 pt-1 border-t border-white/[0.06]">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">عنوان سربرگ سازمان</label>
                <input
                  type="text"
                  value={settings.companyHeader}
                  onChange={(e) => updateSettings({ companyHeader: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-[#0b0f17] border border-white/[0.08] text-slate-100 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">زیرعنوان واحد فنی</label>
                <input
                  type="text"
                  value={settings.departmentSubtitle}
                  onChange={(e) => updateSettings({ departmentSubtitle: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-[#0b0f17] border border-white/[0.08] text-slate-100 text-xs"
                />
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-2 pt-2 border-t border-white/[0.06] text-xs">
              {[
                { key: 'showHeader', label: 'نمایش سربرگ کارگاه و تاریخ چاپ' },
                { key: 'showSignatures', label: 'نمایش کادر مهر و امضای تحویل‌گیرنده' },
                { key: 'showFooter', label: 'نمایش پانویس و ساعت چاپ' },
                { key: 'showCostColumns', label: 'نمایش مقادیر مالی و قیمت واحد' },
                { key: 'highContrastBW', label: 'حالت پرینت سیاه‌وسفید پررنگ (لیزری)' },
              ].map((item) => {
                const checked = settings[item.key as keyof typeof settings] as boolean;
                return (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#0b0f17] border border-white/[0.06] cursor-pointer hover:border-white/15"
                  >
                    <span className="text-slate-200 text-[11px]">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
                      className="accent-amber-500 w-4 h-4 rounded"
                    />
                  </label>
                );
              })}
            </div>

            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/25 text-[11px] text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>تمام تنظیمات پرینت بلافاصله ذخیره شده و در پیش‌نمایش سمت چپ اعمال می‌شوند.</span>
            </div>
          </aside>

          {/* Live Paper Preview Canvas */}
          <div
            className={`min-h-0 lg:col-span-8 xl:col-span-9 bg-[#1a2232] p-2 sm:p-8 overflow-auto flex justify-center items-start ${
              activeTabInModal === 'preview' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div
              className="bg-white rounded-lg shadow-2xl border border-slate-300 overflow-hidden transition-all duration-200"
              style={{
                width: '100%',
                maxWidth: paperPreviewWidth,
                minHeight: paperPreviewHeight
              }}
            >
              <div ref={sheetRef}>{renderPaperBody()}</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
