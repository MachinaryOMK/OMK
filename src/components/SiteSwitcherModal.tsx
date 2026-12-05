import React, { useState, useEffect } from 'react';
import { MapPin, FolderKanban, X, CheckCircle2, Building2 } from 'lucide-react';
import { useOfflineSync } from '../context/OfflineSyncContext';

interface SiteSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SiteSwitcherModal: React.FC<SiteSwitcherModalProps> = ({ isOpen, onClose }) => {
  const {
    activeWorkshop,
    activeProject,
    availableWorkshops,
    availableProjects,
    assets,
    setActiveSite
  } = useOfflineSync();

  const [workshop, setWorkshop] = useState(activeWorkshop);
  const [project, setProject] = useState(activeProject);
  const [applyToAllFleet, setApplyToAllFleet] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setWorkshop(activeWorkshop);
      setProject(activeProject);
      setApplyToAllFleet(false);
    }
  }, [isOpen, activeWorkshop, activeProject]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workshop.trim() || !project.trim()) return;
    setActiveSite(
      workshop.trim(),
      project.trim(),
      applyToAllFleet ? assets.map((a) => a.id) : undefined
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#121824] border border-white/10 shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/25">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">تغییر کارگاه و پروژه فعال</h2>
              <p className="text-[11px] text-slate-400">
                انتخاب یا تعریف کارگاه و پروژه جدید برای سامانه و ناوگان ماشین‌آلات
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Workshop Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              <span>نام کارگاه فعال:</span>
            </label>
            <input
              type="text"
              required
              value={workshop}
              onChange={(e) => setWorkshop(e.target.value)}
              placeholder="مثال: کارگاه عملیاتی میناب"
              className="w-full px-3 py-2.5 form-input-persian"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {availableWorkshops.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWorkshop(w)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border transition cursor-pointer ${
                    workshop === w
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 font-semibold'
                      : 'bg-[#0b0f17] text-slate-400 border-white/[0.08] hover:text-slate-200'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* Project Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <FolderKanban className="w-3.5 h-3.5 text-teal-400" />
              <span>نام پروژه فعال:</span>
            </label>
            <input
              type="text"
              required
              value={project}
              onChange={(e) => setProject(e.target.value)}
              placeholder="مثال: احداث مجتمع آموزشی شجره طیبه میناب"
              className="w-full px-3 py-2.5 form-input-persian"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {availableProjects.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProject(p)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border transition cursor-pointer ${
                    project === p
                      ? 'bg-teal-500/15 text-teal-300 border-teal-500/40 font-semibold'
                      : 'bg-[#0b0f17] text-slate-400 border-white/[0.08] hover:text-slate-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Apply to Fleet */}
          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#0b0f17] border border-white/[0.08] cursor-pointer">
            <input
              type="checkbox"
              checked={applyToAllFleet}
              onChange={(e) => setApplyToAllFleet(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
            <div>
              <span className="text-xs font-semibold text-slate-200 block">
                انتقال کل ناوگان ({assets.length} دستگاه) به این کارگاه و پروژه
              </span>
              <span className="text-[11px] text-slate-400">
                در صورت غیرفعال بودن، فقط عنوان کارگاه/پروژه فعال در داشبورد و فرم‌های جدید تغییر می‌کند و انتقال تکی دستگاه‌ها از بخش تجهیزات انجام می‌شود.
              </span>
            </div>
          </label>

          <div className="flex items-center gap-2 pt-2 border-t border-white/[0.08]">
            <button
              type="submit"
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>تایید و اعمال کارگاه و پروژه</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 text-xs cursor-pointer"
            >
              انصراف
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
