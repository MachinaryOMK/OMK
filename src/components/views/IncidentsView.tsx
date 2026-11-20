import React, { useState } from 'react';
import {
  AlertOctagon,
  Plus,
  AlertTriangle,
  CheckCircle,
  Wrench,
  User,
  MapPin,
  Pencil,
  Trash2,
  X
} from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { IncidentReport } from '../../types';

interface IncidentsViewProps {
  onOpenQuickIncident: () => void;
}

export const IncidentsView: React.FC<IncidentsViewProps> = ({ onOpenQuickIncident }) => {
  const {
    incidents,
    assets,
    convertIncidentToWorkOrder,
    updateIncident,
    deleteIncident
  } = useOfflineSync();

  const [assignModalIncident, setAssignModalIncident] = useState<IncidentReport | null>(null);
  const [technicianName, setTechnicianName] = useState('رضا سلیمانی (سرپرست مکانیک)');
  const [editingIncident, setEditingIncident] = useState<IncidentReport | null>(null);
  const [editOperator, setEditOperator] = useState('');
  const [editWorkshop, setEditWorkshop] = useState('');
  const [editPriority, setEditPriority] = useState<IncidentReport['priority']>('high');
  const [editIsLineStopped, setEditIsLineStopped] = useState(false);
  const [editStatus, setEditStatus] = useState<IncidentReport['status']>('pending');
  const [editDescription, setEditDescription] = useState('');
  const [editAssetId, setEditAssetId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<IncidentReport | null>(null);

  const handleConvert = () => {
    if (!assignModalIncident) return;
    convertIncidentToWorkOrder(assignModalIncident.id, technicianName);
    setAssignModalIncident(null);
  };

  const openEditModal = (inc: IncidentReport) => {
    setEditingIncident(inc);
    setEditAssetId(inc.assetId);
    setEditOperator(inc.operatorName);
    setEditWorkshop(inc.workshop);
    setEditPriority(inc.priority);
    setEditIsLineStopped(inc.isLineStopped);
    setEditStatus(inc.status);
    setEditDescription(inc.description);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIncident) return;
    const asset = assets.find((a) => a.id === editAssetId);
    updateIncident(editingIncident.id, {
      assetId: asset?.id || editingIncident.assetId,
      assetCode: asset?.code || editingIncident.assetCode,
      assetName: asset?.name || editingIncident.assetName,
      operatorName: editOperator.trim() || editingIncident.operatorName,
      workshop: editWorkshop.trim() || editingIncident.workshop,
      priority: editPriority,
      isLineStopped: editIsLineStopped,
      status: editStatus,
      description: editDescription.trim() || editingIncident.description
    });
    setEditingIncident(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-orange-400" />
            گزارشات خرابی و توقف خطوط تولید (Incident Requests)
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            درخواست‌های ثبت‌شده توسط اپراتورها جهت اعزام فوری تکنسین نت (قابل ویرایش و مدیریت در حالت آفلاین)
          </p>
        </div>

        <button
          onClick={onOpenQuickIncident}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition shadow-md shadow-red-950 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>ثبت فوری خرابی دستگاه</span>
        </button>
      </div>

      {/* Incidents List */}
      <div className="space-y-3">
        {incidents.map((inc) => (
          <div
            key={inc.id}
            className={`p-5 rounded-2xl border transition shadow-sm ${
              inc.isLineStopped && inc.status === 'pending'
                ? 'bg-red-950/20 border-red-500/50'
                : 'bg-slate-900 border-slate-800'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-950 text-orange-400 border border-slate-800">
                    {inc.reportNumber}
                  </span>

                  {inc.isLineStopped ? (
                    <span className="px-2.5 py-0.5 rounded-md bg-red-500/15 text-red-300 border border-red-500/35 font-bold text-[11px] flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      توقف کامل خط تولید (CRITICAL)
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px]">
                      نقص فنی بدون توقف خط
                    </span>
                  )}

                  {inc.status === 'pending' && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-950 text-amber-400 border border-amber-800 text-[10px]">
                      در انتظار اعزام نت
                    </span>
                  )}

                  {inc.status === 'converted_to_wo' && (
                    <span className="px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 text-[10px] font-semibold flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      تبدیل به دستور کار شده
                    </span>
                  )}

                  {inc.status === 'resolved' && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] font-semibold flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      رفع عیب و بسته‌شده
                    </span>
                  )}

                  <span className="text-[11px] text-slate-400 mr-auto font-mono">
                    {inc.reportedAt}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white mb-0.5 flex items-center gap-2">
                    <span>{inc.assetName}</span>
                    <span className="font-mono text-xs text-cyan-400">({inc.assetCode})</span>
                  </h3>
                  <p className="text-xs text-slate-400 flex items-center gap-4">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {inc.workshop}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3 text-slate-400" />
                      اپراتور گزارش‌دهنده: <strong className="text-slate-300">{inc.operatorName}</strong>
                    </span>
                  </p>
                </div>

                <p className="text-xs text-slate-300 bg-slate-950/70 p-3 rounded-xl border border-slate-800/80 leading-relaxed">
                  {inc.description}
                </p>
              </div>

              {/* Actions */}
              <div className="shrink-0 flex flex-wrap items-center gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-800">
                {inc.status === 'pending' && (
                  <button
                    onClick={() => setAssignModalIncident(inc)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md shadow-cyan-950 transition cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>صدور دستور کار</span>
                  </button>
                )}

                {inc.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => updateIncident(inc.id, { status: 'resolved', isLineStopped: false })}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold transition cursor-pointer"
                    title="ثبت رفع عیب گزارش"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>حل شد</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openEditModal(inc)}
                  className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-cyan-300 border border-white/[0.08] transition cursor-pointer"
                  title="ویرایش گزارش خرابی"
                >
                  <Pencil className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(inc)}
                  className="p-2 rounded-xl bg-white/[0.05] hover:bg-red-950/60 text-slate-400 hover:text-red-400 border border-white/[0.08] transition cursor-pointer"
                  title="حذف گزارش"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Convert to WO Modal */}
      {assignModalIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Wrench className="w-4 h-4 text-cyan-400" />
              <span>ارجاع به واحد نت و صدور دستور کار</span>
            </h3>
            <p className="text-xs text-slate-400">
              گزارش: {assignModalIncident.reportNumber} - {assignModalIncident.assetName}
            </p>

            <div>
              <label className="block text-xs text-slate-300 mb-1">تکنسین مسئول اعزامی:</label>
              <select
                value={technicianName}
                onChange={(e) => setTechnicianName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
              >
                <option value="رضا سلیمانی (سرپرست مکانیک)">رضا سلیمانی (سرپرست مکانیک)</option>
                <option value="سعید مرادی (سرپرست برق و کنترل)">سعید مرادی (سرپرست برق و کنترل)</option>
                <option value="تیم نت شیفت شب">تیم نت شیفت شب</option>
              </select>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleConvert}
                className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
              >
                تایید و صدور دستور کار WO
              </button>
              <button
                onClick={() => setAssignModalIncident(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Incident Modal */}
      {editingIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-cyan-400" />
                <span>ویرایش گزارش خرابی ({editingIncident.reportNumber})</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingIncident(null)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">دستگاه مربوطه:</label>
                <select
                  value={editAssetId}
                  onChange={(e) => setEditAssetId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                >
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">نام اپراتور / گزارش‌دهنده:</label>
                  <input
                    type="text"
                    required
                    value={editOperator}
                    onChange={(e) => setEditOperator(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">کارگاه / محل استقرار:</label>
                  <input
                    type="text"
                    required
                    value={editWorkshop}
                    onChange={(e) => setEditWorkshop(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">اولویت:</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as IncidentReport['priority'])}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="critical">بحرانی</option>
                    <option value="high">بالا</option>
                    <option value="normal">عادی</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">وضعیت:</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as IncidentReport['status'])}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="pending">در انتظار اقدام</option>
                    <option value="converted_to_wo">تبدیل به دستور کار</option>
                    <option value="resolved">حل شده</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-red-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editIsLineStopped}
                  onChange={(e) => setEditIsLineStopped(e.target.checked)}
                  className="accent-red-500"
                />
                <span>دستگاه متوقف است و خط تولید خوابیده (CRITICAL)</span>
              </label>

              <div>
                <label className="block text-xs text-slate-300 mb-1">شرح خرابی:</label>
                <textarea
                  rows={3}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                >
                  ذخیره تغییرات گزارش
                </button>
                <button
                  type="button"
                  onClick={() => setEditingIncident(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#121824] border border-red-500/35 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-sm font-bold text-white">حذف گزارش خرابی</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              آیا از حذف گزارش <strong className="text-amber-300">{deleteTarget.reportNumber}</strong> ({deleteTarget.assetName}) اطمینان دارید؟
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  deleteIncident(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
              >
                بله، حذف شود
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
