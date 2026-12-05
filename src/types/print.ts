import React from 'react';

export type PrintPaperSize = 'A4' | 'A5' | 'Letter';
export type PrintOrientation = 'portrait' | 'landscape';
export type PersianFontOption =
  | 'vazir'
  | 'noto'
  | 'b-nazanin'
  | 'b-zar'
  | 'b-titr'
  | 'b-mitra'
  | 'b-yekan'
  | 'tahoma';

export const PERSIAN_FONT_OPTIONS: readonly PersianFontOption[] = [
  'vazir',
  'noto',
  'b-nazanin',
  'b-zar',
  'b-titr',
  'b-mitra',
  'b-yekan',
  'tahoma',
];

export function isPersianFontOption(value: unknown): value is PersianFontOption {
  return typeof value === 'string' && PERSIAN_FONT_OPTIONS.includes(value as PersianFontOption);
}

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
  paperSize: 'A5',
  orientation: 'landscape',
  marginMm: 6,
  fontSizePt: 9,
  fontFamily: 'vazir',
  companyHeader: 'صنایع ماشین‌آلات صنعتی OMK',
  departmentSubtitle: 'اداره نگهداری و تعمیرات ماشین‌آلات (CMMS)',
  showHeader: true,
  showFooter: false,
  showSignatures: true,
  showCostColumns: false,
  highContrastBW: false,
};

export interface PrintDocumentPayload {
  title: string;
  subtitle?: string;
  documentCode?: string;
  suggestedOrientation?: PrintOrientation;
  suggestedPaperSize?: PrintPaperSize;
  renderContent: (settings: PrintSettings) => React.ReactNode;
}
