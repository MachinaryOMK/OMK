import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_PRINT_SETTINGS,
  PrintDocumentPayload,
  PrintSettings
} from '../types/print';
import { applyDynamicPrintPageCSS } from '../utils/printHelper';

const PRINT_SETTINGS_KEY = 'omk_print_settings_v1';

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
      const saved = localStorage.getItem(PRINT_SETTINGS_KEY);
      if (saved) {
        return { ...DEFAULT_PRINT_SETTINGS, ...JSON.parse(saved) };
      }
      return DEFAULT_PRINT_SETTINGS;
    } catch {
      return DEFAULT_PRINT_SETTINGS;
    }
  });

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [activeTabInModal, setActiveTabInModal] = useState<'preview' | 'settings'>('preview');
  const [activeDocument, setActiveDocument] = useState<PrintDocumentPayload | null>(null);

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
    setActiveTabInModal('preview');
    setIsPreviewOpen(true);
  };

  const openPrintSettings = () => {
    if (!activeDocument) {
      setActiveDocument({
        title: 'نمونه برگه پیش‌نمایش و تست تنظیمات چاپ',
        subtitle: 'پیش‌نمایش زنده قالب کاغذ، فونت و حاشیه برگه چاپی OMK.CMMS',
        documentCode: 'OMK-PRT-SAMPLE',
        renderContent: (s) => (
          <div className="space-y-4 text-slate-900">
            <div className="p-3 rounded border border-slate-300 bg-slate-50">
              <p className="font-bold mb-1">برگه آزمایشی تنظیمات چاپ فعال</p>
              <p className="text-slate-600">
                تغییرات شما در اندازه کاغذ ({s.paperSize})، جهت صفحه (
                {s.orientation === 'portrait' ? 'عمودی' : 'افقی'})، حاشیه ({s.marginMm} میلی‌متر) و اندازه قلم ({s.fontSizePt}pt) به صورت آنی در تمام گزارش‌ها، دستور کارها و برگه‌های سرویسکار اعمال می‌شود.
              </p>
            </div>
            <table className="w-full border border-slate-300 text-right">
              <thead className="bg-slate-200">
                <tr>
                  <th className="p-2 border border-slate-300">ردیف</th>
                  <th className="p-2 border border-slate-300">شرح نمونه سند چاپی</th>
                  <th className="p-2 border border-slate-300">وضعیت قالب</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border border-slate-300 font-mono text-center">۱</td>
                  <td className="p-2 border border-slate-300">برگ دستور سرویس دوره‌ای سرویسکار</td>
                  <td className="p-2 border border-slate-300">آماده چاپ</td>
                </tr>
                <tr>
                  <td className="p-2 border border-slate-300 font-mono text-center">۲</td>
                  <td className="p-2 border border-slate-300">دستور کار تعمیراتی و شناسنامه فنی دستگاه</td>
                  <td className="p-2 border border-slate-300">آماده چاپ</td>
                </tr>
              </tbody>
            </table>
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
