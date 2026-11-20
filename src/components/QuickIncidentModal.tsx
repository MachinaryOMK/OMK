import React, { useState } from 'react';
import { AlertTriangle, X, CheckCircle2, MapPin, User, Cpu } from 'lucide-react';
import { useOfflineSync } from '../context/OfflineSyncContext';
import { useAuth } from '../context/AuthContext';

interface QuickIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickIncidentModal: React.FC<QuickIncidentModalProps> = ({ isOpen, onClose }) => {
  const { assets, submitIncident } = useOfflineSync();
  const { currentUser } = useAuth();

  const [selectedAssetId, setSelectedAssetId] = useState(assets[0]?.id || '');
  const [operatorName, setOperatorName] = useState(currentUser?.fullName || 'اپراتور شیفت');
  const [isLineStopped, setIsLineStopped] = useState(true);
  const [priority, setPriority] = useState<'critical' | 'high' | 'normal'>('critical');
  const [description, setDescription] = useState('');
  const [successNotice, setSuccessNotice] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const asset = assets.find((a) => a.id === selectedAssetId);
    if (!asset || !description) return;

    submitIncident({
      assetId: asset.id,
      assetCode: asset.code,
      assetName: asset.name,
      workshop: asset.workshopLocation,
      operatorName: operatorName || 'اپراتور خط',
      priority,
      description,
      isLineStopped
    });

    setSuccessNotice(true);
    setTimeout(() => {
      setSuccessNotice(false);
      onClose();
      setDescription('');
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#121824] border border-red-500/35 shadow-2xl p-5 overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-red-500/15 text-red-400 border border-red-500/30">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">اعلام سریع خرابی و توقف اضطراری دستگاه</h2>
              <p className="text-[11px] text-slate-400">ارسال فوری درخواست به سرپرستان و تکنسین‌های نت</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {successNotice ? (
          <div className="py-8 text-center space-y-3 animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/40">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-white">گزارش خرابی با موفقیت ثبت شد</h3>
            <p className="text-xs text-slate-300">
              درخواست در کارتابل سرپرستان نت قرار گرفت و وضعیت دستگاه بروزرسانی شد.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                ماشین‌آلات دچار مشکل *
              </label>
              <select
                required
                value={selectedAssetId}
                onChange={(e) => setSelectedAssetId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-red-500"
              >
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.code}) - {a.workshopLocation}
                  </option>
                ))}
              </select>
            </div>

            {/* Line stopped toggle */}
            <div className="p-3 rounded-xl bg-red-950/30 border border-red-500/40 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-red-300 block">آیا خط تولید متوقف شده است؟</span>
                <span className="text-[11px] text-red-200/70">در صورت توقف خط، اولویت به بحرانی تغییر می‌کند</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isLineStopped}
                  onChange={(e) => {
                    setIsLineStopped(e.target.checked);
                    if (e.target.checked) setPriority('critical');
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">اپراتور گزارش‌دهنده:</label>
                <input
                  type="text"
                  required
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">درجه اضطرار:</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'critical' | 'high' | 'normal')}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                >
                  <option value="critical">بحرانی (توقف فوری)</option>
                  <option value="high">بالا (افت راندمان شدید)</option>
                  <option value="normal">عادی (نقص جزئی)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                شرح عیب مشاهده شده *
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="توضیح دهید چه اتفاقی افتاد: صدای غیرعادی، دود، نشتی روغن، کد آلارم پنل یا توقف ناگهانی..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition shadow-lg shadow-red-950 cursor-pointer"
              >
                ارسال فوری گزارش خرابی
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
