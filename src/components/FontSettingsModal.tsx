import React, { useState, useEffect } from 'react';
import { Type, Check, X, Hash } from 'lucide-react';
import { isPersianFontOption, PERSIAN_FONT_OPTIONS, PersianFontOption } from '../types/print';

interface FontSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTheme: AppTheme;
  onThemeChange: (theme: AppTheme) => void;
}

export type AppTheme = 'dark' | 'light' | 'ocean' | 'forest' | 'sand' | 'contrast';

const isFontOption = (font: string | null): font is PersianFontOption =>
  isPersianFontOption(font);

export const FontSettingsModal: React.FC<FontSettingsModalProps> = ({
  isOpen,
  onClose,
  selectedTheme,
  onThemeChange,
}) => {
  const [selectedFont, setSelectedFont] = useState<PersianFontOption>(() => {
    const saved = localStorage.getItem('omk_persian_font');
    return isFontOption(saved) ? saved : 'vazir';
  });

  const [persianDigits, setPersianDigits] = useState<boolean>(() => {
    return localStorage.getItem('omk_persian_digits') !== 'false';
  });

  useEffect(() => {
    PERSIAN_FONT_OPTIONS.forEach((font) => document.body.classList.remove(`font-${font}`));
    document.body.classList.add(`font-${selectedFont}`);
    localStorage.setItem('omk_persian_font', selectedFont);

    document.body.classList.remove('persian-nums-on', 'persian-nums-off');
    document.body.classList.add(persianDigits ? 'persian-nums-on' : 'persian-nums-off');
    localStorage.setItem('omk_persian_digits', String(persianDigits));
  }, [selectedFont, persianDigits]);

  if (!isOpen) return null;

  const fontList = [
    {
      id: 'vazir' as PersianFontOption,
      name: 'وزیرمتن (Vazirmatn)',
      author: 'فونت فارسی متن‌باز',
      description: 'خوانایی متوازن برای داشبوردها و جداول فنی',
      preview: 'سامانه مدیریت ماشین‌آلات OMK.CMMS - کارکرد ۲۵۰ ساعت',
      fontClass: 'font-vazir'
    },
    {
      id: 'noto' as PersianFontOption,
      name: 'نوتو عربیک (Noto Sans Arabic)',
      author: 'فونت فارسی و عربی متن‌باز',
      description: 'گزینه‌ای ساده و خوانا برای متن و فرم‌های کاری',
      preview: 'سامانه مدیریت ماشین‌آلات OMK.CMMS - کارکرد ۲۵۰ ساعت',
      fontClass: 'font-noto'
    },
    ...([
      ['b-nazanin', 'B Nazanin', 'رسمی و مناسب متن‌های طولانی'],
      ['b-zar', 'B Zar', 'خوانا برای متن و فرم‌های اداری'],
      ['b-titr', 'B Titr', 'نمایشی و مناسب تیترها'],
      ['b-mitra', 'B Mitra', 'سبک رسمی برای گزارش و متن'],
      ['b-yekan', 'B Yekan', 'ظاهر امروزی برای رابط کاربری'],
      ['tahoma', 'Tahoma', 'فونت سیستمی سازگار با فارسی'],
    ] as const).map(([id, name, description]) => ({
      id: id as PersianFontOption,
      name,
      author: id === 'tahoma' ? 'فونت سیستمی دستگاه' : 'فونت همراه برنامه',
      description: id === 'tahoma' ? description : `${description} · بدون نیاز به نصب جداگانه`,
      preview: 'سامانه مدیریت ماشین‌آلات OMK.CMMS - کارکرد ۲۵۰ ساعت',
      fontClass: `font-${id}`,
    }))
  ];

  const themes: Array<{ id: AppTheme; name: string; colors: [string, string, string] }> = [
    { id: 'dark', name: 'ذغالی', colors: ['#090d16', '#151e2e', '#f59e0b'] },
    { id: 'light', name: 'روشن', colors: ['#f1f5f9', '#ffffff', '#d97706'] },
    { id: 'ocean', name: 'اقیانوسی', colors: ['#071521', '#103148', '#38bdf8'] },
    { id: 'forest', name: 'جنگلی', colors: ['#0b1714', '#172b24', '#34d399'] },
    { id: 'sand', name: 'کویر', colors: ['#1b1511', '#30231a', '#fbbf24'] },
    { id: 'contrast', name: 'کنتراست بالا', colors: ['#000000', '#171717', '#facc15'] },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#121824] border border-white/10 shadow-2xl p-4 sm:p-6 space-y-5 max-h-[90dvh] overflow-y-auto">
        <div className="flex justify-between items-center pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/25">
              <Type className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">تنظیمات فونت و ارقام فارسی</h2>
              <p className="text-[11px] text-slate-400">شخصی‌سازی تایپوگرافی محیط کاربری</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <section className="space-y-2.5">
          <div>
            <h3 className="text-xs font-bold text-slate-200">پوستهٔ برنامه</h3>
            <p className="text-[11px] text-slate-400 mt-1">رنگ‌بندی هماهنگ برای محیط کار و نمایشگرهای مختلف</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {themes.map((theme) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => onThemeChange(theme.id)}
                className={`rounded-xl border p-2 text-right text-xs transition ${
                  selectedTheme === theme.id
                    ? 'border-amber-400 bg-amber-500/10 text-amber-200'
                    : 'border-white/10 bg-slate-950/50 text-slate-300'
                }`}
              >
                <span className="mb-2 flex gap-1">
                  {theme.colors.map((color) => (
                    <span key={color} className="h-4 flex-1 rounded" style={{ backgroundColor: color }} />
                  ))}
                </span>
                {theme.name}
              </button>
            ))}
          </div>
        </section>

        {/* Persian Digits Switcher */}
        <div className="p-3.5 rounded-xl bg-[#0b0f17] border border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Hash className="w-4 h-4 text-teal-400" />
            <div>
              <span className="text-xs font-bold text-slate-200 block">نمایش ارقام فارسی (۰۱۲۳۴۵۶۷۸۹)</span>
              <span className="text-[11px] text-slate-400">کدهای فنی دستگاه‌ها همواره با حروف لاتین خوانا می‌مانند</span>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={persianDigits}
              onChange={(e) => setPersianDigits(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500" />
          </label>
        </div>

        <p className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-2.5 text-[11px] leading-5 text-sky-100/80">
          فونت‌های Vazirmatn و Noto به‌همراه B Nazanin، B Zar، B Titr، B Mitra و B Yekan داخل برنامه هستند و بدون نصب جداگانه، حتی در حالت آفلاین، قابل استفاده‌اند.
        </p>

        {/* Font Cards */}
        <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
          {fontList.map((font) => {
            const isSelected = selectedFont === font.id;

            return (
              <button
                key={font.id}
                type="button"
                onClick={() => setSelectedFont(font.id)}
                className={`w-full p-3.5 rounded-2xl border transition cursor-pointer text-right space-y-1.5 ${
                  isSelected
                    ? 'bg-amber-500/10 border-amber-500/50'
                    : 'bg-[#0b0f17] border-white/[0.07] hover:border-white/15'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold ${isSelected ? 'text-amber-300' : 'text-slate-200'}`}>
                      {font.name}
                    </span>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                      isSelected ? 'bg-amber-500 border-amber-400 text-slate-950' : 'border-slate-700 bg-slate-900'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>

                <p className="text-[11px] text-slate-400">
                  {font.author} · {font.description}
                </p>

                <div
                  className={`p-2.5 rounded-xl bg-[#121824] border border-white/[0.06] text-xs text-slate-200 ${font.fontClass}`}
                >
                  {font.preview}
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-white/[0.08]">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
          >
            تایید و اعمال تنظیمات
          </button>
        </div>
      </div>
    </div>
  );
};
