import React from 'react';
import { PersianFontOption } from '../components/FontSettingsModal';

export type PrintPaperSize = 'A4' | 'A5' | 'Letter';
export type PrintOrientation = 'portrait' | 'landscape';

export interface PrintSettings {
  paperSize: PrintPaperSize;
  orientation: PrintOrientation;
  marginMm: 6 | 10 | 15 | 20;
  fontSizePt: 9 | 10.5 | 12;
  fontFamily: PersianFontOption;
  companyHeader: string;
  departmentSubtitle: string;
  showHeader: boolean;
  showFooter: boolean;
  showSignatures: boolean;
  showCostColumns: boolean;
  highContrastBW: boolean;
}

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  paperSize: 'A4',
  orientation: 'portrait',
  marginMm: 10,
  fontSizePt: 10.5,
  fontFamily: 'vazir',
  companyHeader: 'صنایع ماشین‌آلات صنعتی OMK',
  departmentSubtitle: 'اداره نگهداری و تعمیرات ماشین‌آلات (CMMS)',
  showHeader: true,
  showFooter: true,
  showSignatures: true,
  showCostColumns: true,
  highContrastBW: false,
};

export interface PrintDocumentPayload {
  title: string;
  subtitle?: string;
  documentCode?: string;
  suggestedOrientation?: PrintOrientation;
  renderContent: (settings: PrintSettings) => React.ReactNode;
}
