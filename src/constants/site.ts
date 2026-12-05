export const DEFAULT_WORKSHOP = 'کارگاه عملیاتی میناب';
export const DEFAULT_PROJECT = 'احداث مجتمع آموزشی شجره طیبه میناب';

const LEGACY_WORKSHOP_NAMES = new Set([
  'کارگاه عملیاتی چابهار',
  'کارگاه و سایت عملیاتی چابهار',
  'کارگاه بندر شهید بهشتی چابهار',
  'کارگاه چابهار',
]);

const LEGACY_PROJECT_NAMES = new Set([
  'پروژه راهسازی و زیرساخت چابهار',
  'پروژه راه‌آهن چابهار - زاهدان',
]);

export function normalizeWorkshopName(value?: string): string {
  return !value || LEGACY_WORKSHOP_NAMES.has(value) ? DEFAULT_WORKSHOP : value;
}

export function normalizeProjectName(value?: string): string {
  return !value || LEGACY_PROJECT_NAMES.has(value) ? DEFAULT_PROJECT : value;
}
