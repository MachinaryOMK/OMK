import React, { useState, useEffect } from 'react';
import { Type, Check, X, Hash } from 'lucide-react';

interface FontSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export type PersianFontOption = 'vazir' | 'yekan' | 'shabnam' | 'iransans';

export const FontSettingsModal: React.FC<FontSettingsModalProps> = ({ isOpen, onClose }) => {
  const [selectedFont, setSelectedFont] = useState<PersianFontOption>(() => {
    return (localStorage.getItem('omk_persian_font') as PersianFontOption) || 'vazir';
  });

  const [persianDigits, setPersianDigits] = useState<boolean>(() => {
    return localStorage.getItem('omk_persian_digits') !== 'false';
  });

  useEffect(() => {
    document.body.classList.remove('font-vazir', 'font-yekan', 'font-shabnam', 'font-iransans');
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
      author: 'استاندارد مدرن وب فارسی',
      description: 'خوانایی متوازن برای داشبوردهای صنعتی و جداول فنی',
      preview: 'سامانه مدیریت ماشین‌آلات OMK.CMMS - کارکرد ۲۵۰ ساعت',
      fontClass: 'font-vazir'
    },
    {
      id: 'yekan' as PersianFontOption,
      name: 'ایران‌یکان استایل (Yekan)',
      author: 'طراحی هندسی مدرن',
      description: 'سبک فشرده و متداول در اپلیکیشن‌های سازمانی فارسی',
      preview: 'سامانه مدیریت ماشین‌آلات OMK.CMMS - کارکرد ۲۵۰ ساعت',
      fontClass: 'font-yekan'
    },
    {
      id: 'shabnam' as PersianFontOption,
      name: 'شبنم (Shabnam)',
      author: 'خوانایی بالا در متون فشرده',
      description: 'مناسب چک‌لیست‌های تعمیراتی و فرم‌های چاپی',
      preview: 'سامانه مدیریت ماشین‌آلات OMK.CMMS - کارکرد ۲۵۰ ساعت',
      fontClass: 'font-shabnam'
    },
    {
      id: 'iransans' as PersianFontOption,
      name: 'ایران‌سنس استایل (IRANSans)',
      author: 'فونت رسمی سازمانی',
      description: 'مناسب گزارشات فنی و مکاتبات اداری کارگاه',
      preview: 'سامانه مدیریت ماشین‌آلات OMK.CMMS - کارکرد ۲۵۰ ساعت',
      fontClass: 'font-iransans'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#121824] border border-white/10 shadow-2xl p-6 space-y-5">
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

        {/* Font Cards */}
        <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
          {fontList.map((font) => {
            const isSelected = selectedFont === font.id;

            return (
              <div
                key={font.id}
                onClick={() => setSelectedFont(font.id)}
                className={`p-3.5 rounded-2xl border transition cursor-pointer text-right space-y-1.5 ${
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
              </div>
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
