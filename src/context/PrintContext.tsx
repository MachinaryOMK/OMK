import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_PRINT_SETTINGS,
  PrintDocumentPayload,
  PrintSettings,
  isPersianFontOption
} from '../types/print';
import { applyDynamicPrintPageCSS } from '../utils/printHelper';

const PRINT_SETTINGS_KEY = 'omk_print_settings_v2';
const LEGACY_PRINT_SETTINGS_KEY = 'omk_print_settings_v1';

interface PrintContextType {
  settings: PrintSettings;
  updateSettings: (patch: Partial<PrintSettings>) => void;
  resetSettings: () => void;
  isPreviewOpen: boolean;
  activeTabInModal: 'preview' | 'settings';
  setActiveTabInModal: (tab: 'preview' | 'settings') => void;
  activeDocument: PrintDocumentPayload | null;
  openPrintPreview: (doc: PrintDocumentPayload) => void;
  openPrintSettings: () => void;
  closePrintPreview: () => void;
}

const PrintContext = createContext<PrintContextType | undefined>(undefined);

export const PrintProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<PrintSettings>(() => {
    try {
      const currentSettings = localStorage.getItem(PRINT_SETTINGS_KEY);
      const saved = currentSettings || localStorage.getItem(LEGACY_PRINT_SETTINGS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PrintSettings>;
        const nextSettings: PrintSettings = {
          ...DEFAULT_PRINT_SETTINGS,
          ...parsed,
          fontFamily: isPersianFontOption(parsed.fontFamily)
            ? parsed.fontFamily
            : 'vazir',
        };
        if (!currentSettings) {
          if (parsed.paperSize === 'A4') nextSettings.paperSize = 'A5';
          if (parsed.orientation === 'portrait') nextSettings.orientation = 'landscape';
          if (parsed.marginMm === 10) nextSettings.marginMm = 6;
          if (parsed.fontSizePt === 10.5) nextSettings.fontSizePt = 9;
          if (parsed.showFooter === true) nextSettings.showFooter = false;
          if (parsed.showCostColumns === true) nextSettings.showCostColumns = false;
        }
        return nextSettings;
      }
      return DEFAULT_PRINT_SETTINGS;
    } catch {
      return DEFAULT_PRINT_SETTINGS;
    }
  });

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [activeTabInModal, setActiveTabInModal] = useState<'preview' | 'settings'>('preview');
  const [activeDocument, setActiveDocument] = useState<PrintDocumentPayload | null>(null);
  const previousPaperSizeRef = useRef<PrintSettings['paperSize'] | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PRINT_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore quota errors
    }
    applyDynamicPrintPageCSS(settings);
  }, [settings]);

  const updateSettings = (patch: Partial<PrintSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const resetSettings = () => {
    setSettings(DEFAULT_PRINT_SETTINGS);
  };

  const openPrintPreview = (doc: PrintDocumentPayload) => {
    setActiveDocument(doc);
    const suggestedSettings: Partial<PrintSettings> = {};
    if (doc.suggestedOrientation) suggestedSettings.orientation = doc.suggestedOrientation;
    if (doc.suggestedPaperSize) {
      if (previousPaperSizeRef.current === null) {
        previousPaperSizeRef.current = settings.paperSize;
      }
      suggestedSettings.paperSize = doc.suggestedPaperSize;
    }
    if (Object.keys(suggestedSettings).length > 0) updateSettings(suggestedSettings);
    setActiveTabInModal('preview');
    setIsPreviewOpen(true);
  };

  const openPrintSettings = () => {
    if (!activeDocument) {
      setActiveDocument({
        title: 'فرم سرویس دوره‌ای',
        subtitle: 'چک‌لیست اجرای سرویس',
        documentCode: 'SRV-نمونه',
        renderContent: (s) => (
          <div className="space-y-2 text-slate-900">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
              <div className="border border-slate-300 rounded p-2">کد دستگاه: <strong>EXC-220-05</strong></div>
              <div className="border border-slate-300 rounded p-2">نام دستگاه: <strong>بیل مکانیکی</strong></div>
              <div className="border border-slate-300 rounded p-2">پلاک: <strong>۱۲۳ الف ۴۵</strong></div>
              <div className="border border-slate-300 rounded p-2">کارکرد فعلی: <strong>۲۵۰ ساعت</strong></div>
              <div className="border border-slate-300 rounded p-2">تاریخ سرویس: <strong>۱۴۰۵/۰۹/۱۵</strong></div>
            </div>
            <table className="w-full border border-slate-300 text-right text-[11px]">
              <thead className="bg-slate-200">
                <tr>
                  <th className="p-1.5 border border-slate-300 text-center">دوره</th>
                  <th className="p-1.5 border border-slate-300">شرح عملیات سرویس</th>
                  <th className="p-1.5 border border-slate-300 text-center">انجام شد</th>
                  <th className="p-1.5 border border-slate-300">ملاحظات</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-1.5 border border-slate-300 text-center">۱۰۰۰ KM</td>
                  <td className="p-1.5 border border-slate-300">بازدید روغن موتور و نشتی‌ها</td>
                  <td className="p-1.5 border border-slate-300 text-center">□ بله</td>
                  <td className="p-1.5 border border-slate-300"></td>
                </tr>
                <tr>
                  <td className="p-1.5 border border-slate-300 text-center">۵۰۰۰ KM</td>
                  <td className="p-1.5 border border-slate-300">تعویض روغن و فیلترها</td>
                  <td className="p-1.5 border border-slate-300 text-center">□ بله</td>
                  <td className="p-1.5 border border-slate-300"></td>
                </tr>
              </tbody>
            </table>
            {s.showSignatures && (
              <div className="grid grid-cols-3 gap-3 pt-2 text-center text-[11px]">
                <div>امضای سرویسکار<div className="h-8 border-b border-dashed border-slate-400" /></div>
                <div>تایید راننده<div className="h-8 border-b border-dashed border-slate-400" /></div>
                <div>تایید سرپرست<div className="h-8 border-b border-dashed border-slate-400" /></div>
              </div>
            )}
          </div>
        ),
      });
    }
    setActiveTabInModal('settings');
    setIsPreviewOpen(true);
  };

  const closePrintPreview = () => {
    setIsPreviewOpen(false);
    document.body.classList.remove('printing-portal');
    if (previousPaperSizeRef.current !== null) {
      const previousPaperSize = previousPaperSizeRef.current;
      previousPaperSizeRef.current = null;
      setSettings((previous) => ({ ...previous, paperSize: previousPaperSize }));
    }
  };

  return (
    <PrintContext.Provider
      value={{
        settings,
        updateSettings,
        resetSettings,
        isPreviewOpen,
        activeTabInModal,
        setActiveTabInModal,
        activeDocument,
        openPrintPreview,
        openPrintSettings,
        closePrintPreview,
      }}
    >
      {children}
    </PrintContext.Provider>
  );
};

export const usePrint = () => {
  const ctx = useContext(PrintContext);
  if (!ctx) {
    throw new Error('usePrint must be used within a PrintProvider');
  }
  return ctx;
};
