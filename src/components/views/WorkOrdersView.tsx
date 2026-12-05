import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  Search,
  ClipboardList,
  Clock,
  Wrench,
  Package,
  CheckCircle,
  AlertTriangle,
  Play,
  Printer,
  X,
  FileText,
  Truck,
  Layers,
  Droplet,
  UserCheck,
  Phone,
  ShieldAlert,
  Sparkles,
  CheckSquare,
  Square,
  CheckCircle2,
  Pencil,
  Trash2
} from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { usePrint } from '../../context/PrintContext';
import { WorkOrder, OrderType, OrderPriority, OrderStatus, MachineryAsset } from '../../types';

export const WorkOrdersView: React.FC = () => {
  const {
    workOrders,
    assets,
    spareParts,
    activeWorkshop,
    activeProject,
    addWorkOrder,
    updateWorkOrder,
    deleteWorkOrder,
    updateWorkOrderStatus,
    bulkUpdateWorkOrderStatus,
    addPartsToWorkOrder
  } = useOfflineSync();
  const { openPrintPreview } = usePrint();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkToast, setBulkToast] = useState<string | null>(null);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isServiceOrderModalOpen, setIsServiceOrderModalOpen] = useState(false);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<WorkOrder | null>(null);
  const [isPartsModalOpen, setIsPartsModalOpen] = useState(false);
  const [selectedPartId, setSelectedPartId] = useState<string>('');
  const [partQuantity, setPartQuantity] = useState<number>(1);
  const [completeModalOrder, setCompleteModalOrder] = useState<WorkOrder | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [actualDowntime, setActualDowntime] = useState(0);

  // Edit & Delete Order State
  const [editingOrder, setEditingOrder] = useState<WorkOrder | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editType, setEditType] = useState<OrderType>('CM');
  const [editPriority, setEditPriority] = useState<OrderPriority>('high');
  const [editStatus, setEditStatus] = useState<OrderStatus>('pending');
  const [editAssignee, setEditAssignee] = useState('');
  const [editEstimatedHours, setEditEstimatedHours] = useState(2);
  const [editDowntimeMinutes, setEditDowntimeMinutes] = useState(0);
  const [deleteConfirmOrder, setDeleteConfirmOrder] = useState<WorkOrder | null>(null);

  // New Standard Work Order form state
  const [newAssetId, setNewAssetId] = useState(assets[0]?.id || '');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newType, setNewType] = useState<OrderType>('CM');
  const [newPriority, setNewPriority] = useState<OrderPriority>('high');
  const [newAssignee, setNewAssignee] = useState('رضا سلیمانی (سرپرست مکانیک)');
  const [newAssigneeRole, setNewAssigneeRole] = useState('سرپرست فنی مکانیک');
  const [newEstimatedHours, setNewEstimatedHours] = useState(2);

  // Service Work Order Modal State (سرویس‌های دوره‌ای)
  const [serviceMachineId, setServiceMachineId] = useState<string>(assets[0]?.id || '');
  const [serviceInterval, setServiceInterval] = useState<'250' | '500' | '1000' | '2000'>('250');
  const [serviceTechnician, setServiceTechnician] = useState<string>('تیم سرویس‌کاران سیار نت');

  const selectedServiceMachine = assets.find((a) => a.id === serviceMachineId) || assets[0];

  // Filter
  const filteredOrders = workOrders.filter((wo) => {
    const s = searchTerm.toLowerCase();
    const matchesSearch =
      wo.orderNumber.toLowerCase().includes(s) ||
      wo.title.toLowerCase().includes(s) ||
      wo.assetName.toLowerCase().includes(s) ||
      wo.assetCode.toLowerCase().includes(s) ||
      wo.assignedToName.toLowerCase().includes(s);

    const matchesType = selectedType === 'all' || wo.orderType === selectedType;
    const matchesStatus = selectedStatus === 'all' || wo.status === selectedStatus;

    return matchesSearch && matchesType && matchesStatus;
  });

  const allFilteredSelected =
    filteredOrders.length > 0 && filteredOrders.every((wo) => selectedIds.includes(wo.id));

  const toggleSelectOrder = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredOrders.map((w) => w.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredOrders.map((w) => w.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const handleBulkStatusChange = (status: 'in_progress' | 'completed') => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    bulkUpdateWorkOrderStatus(selectedIds, status);
    setSelectedIds([]);
    setBulkToast(
      `وضعیت ${count} دستور کار به «${status === 'completed' ? 'تکمیل شده' : 'در حال انجام'}» تغییر یافت.`
    );
    setTimeout(() => setBulkToast(null), 3500);
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const asset = assets.find((a) => a.id === newAssetId);
    if (!asset || !newTitle) return;

    addWorkOrder({
      assetId: asset.id,
      assetCode: asset.code,
      assetName: asset.name,
      title: newTitle,
      description: newDescription,
      orderType: newType,
      priority: newPriority,
      status: 'pending',
      assignedToName: newAssignee,
      assignedToRole: newAssigneeRole,
      reportedBy: 'واحد برنامه‌ریزی نت OMK',
      downtimeMinutes: 0,
      estimatedHours: Number(newEstimatedHours) || 2,
      actualHours: 0,
      partsUsed: []
    });

    setIsAddModalOpen(false);
    setNewTitle('');
    setNewDescription('');
  };

  // Issue Routine Service Order (صدور دستور کار سرویس دوره‌ای)
  const handleIssueServiceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedServiceMachine) return;

    const specs = selectedServiceMachine.serviceSpecs;
    let title = '';
    let description = '';

    if (serviceInterval === '250') {
      title = `سرویس ۲۵۰ ساعته (تعویض روغن موتور و فیلترها) - ${selectedServiceMachine.name}`;
      description = `عملیات سرویس دوره ۲۵۰ ساعته شامل: تخلیه و شارژ ${specs?.engineOilCapacity || 24} لیتر روغن موتور (${specs?.engineOilType || '15W-40'})، تعویض فیلتر روغن موتور به شماره فنی ${specs?.engineOilFilterPart || 'LF3349'}، گریس‌کاری ${specs?.dailyGreasePointsCount || 22} نقطه، بادگیری فیلتر هواکش و بازدید آب رادیاتور و باطری. راننده مسئول: ${selectedServiceMachine.driverName || '-'}.`;
    } else if (serviceInterval === '500') {
      title = `سرویس ۵۰۰ ساعته (تعویض فیلترهای گازوئیل و روغن) - ${selectedServiceMachine.name}`;
      description = `عملیات سرویس ۵۰۰ ساعته شامل: تعویض فیلتر گازوئیل اولیه آبگیر (${specs?.fuelFilterPrimary || 'FS1280'})، تعویض فیلتر سوخت ثانویه (${specs?.fuelFilterSecondary || 'FF5052'})، تعویض روغن و فیلتر روغن موتور (${specs?.engineOilFilterPart || 'LF3349'})، تنظیم کشش تسمه پروانه و دینام.`;
    } else if (serviceInterval === '1000') {
      title = `سرویس ۱۰۰۰ ساعته (سرویس گیربکس و فیلتر هواکش) - ${selectedServiceMachine.name}`;
      description = `عملیات سرویس ۱۰۰۰ ساعته شامل: تعویض فیلتر گیربکس / توربین (${specs?.transmissionFilterPart || '07063-51100'})، تعویض روغن گیربکس (${specs?.transmissionCapacity || 14} لیتر)، تعویض فیلتر هواکش اصلی (${specs?.airFilterPrimary || 'P181050'})، آچارکشی اتصالات و بازدید واسکازین چرخ‌ها.`;
    } else {
      title = `سرویس ۲۰۰۰ ساعته (اورهال و تعویض روغن هیدرولیک) - ${selectedServiceMachine.name}`;
      description = `عملیات جامع ۲۰۰۰ ساعته: تعویض کامل روغن هیدرولیک (${specs?.hydraulicOilCapacity || 239} لیتر ${specs?.hydraulicOilType || 'ISO VG 68'})، تعویض المنت فیلتر تانک هیدرولیک (${specs?.hydraulicFilterPart || '07063-01100'})، تعویض فیلتر هواکش ایمنی (${specs?.airFilterSecondary || 'P119374'}) و کالیبراسیون فشار پمپ‌ها.`;
    }

    addWorkOrder({
      assetId: selectedServiceMachine.id,
      assetCode: selectedServiceMachine.code,
      assetName: selectedServiceMachine.name,
      title,
      description,
      orderType: 'PM',
      priority: 'high',
      status: 'pending',
      assignedToName: serviceTechnician,
      assignedToRole: 'تکنسین سرویس و روانکاری',
      reportedBy: `سامانه نت خودکار OMK (بر مبنای کارکرد ${selectedServiceMachine.runningHours} ساعت)`,
      downtimeMinutes: 0,
      estimatedHours: serviceInterval === '250' ? 2 : serviceInterval === '500' ? 3 : 5,
      actualHours: 0,
      partsUsed: []
    });

    setIsServiceOrderModalOpen(false);
  };

  const handleAllocatePart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderDetails || !selectedPartId || partQuantity <= 0) return;

    const ok = addPartsToWorkOrder(selectedOrderDetails.id, selectedPartId, partQuantity);
    if (ok) {
      const updated = workOrders.find((w) => w.id === selectedOrderDetails.id);
      if (updated) setSelectedOrderDetails(updated);
      setIsPartsModalOpen(false);
      setSelectedPartId('');
      setPartQuantity(1);
    }
  };

  const handleCompleteOrder = () => {
    if (!completeModalOrder) return;
    updateWorkOrderStatus(completeModalOrder.id, 'completed', completionNotes, actualDowntime);
    setCompleteModalOrder(null);
    setCompletionNotes('');
  };

  const openEditOrderModal = (wo: WorkOrder) => {
    setEditingOrder(wo);
    setEditTitle(wo.title);
    setEditDescription(wo.description);
    setEditType(wo.orderType);
    setEditPriority(wo.priority);
    setEditStatus(wo.status);
    setEditAssignee(wo.assignedToName);
    setEditEstimatedHours(wo.estimatedHours);
    setEditDowntimeMinutes(wo.downtimeMinutes);
  };

  const handleSaveEditOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder || !editTitle.trim()) return;
    updateWorkOrder(editingOrder.id, {
      title: editTitle.trim(),
      description: editDescription.trim(),
      orderType: editType,
      priority: editPriority,
      status: editStatus,
      assignedToName: editAssignee.trim() || editingOrder.assignedToName,
      estimatedHours: Number(editEstimatedHours) || 1,
      downtimeMinutes: Number(editDowntimeMinutes) || 0,
      completedAt:
        editStatus === 'completed'
          ? editingOrder.completedAt || new Date().toLocaleDateString('fa-IR')
          : undefined
    });
    if (selectedOrderDetails?.id === editingOrder.id) {
      setSelectedOrderDetails((prev) =>
        prev
          ? {
              ...prev,
              title: editTitle.trim(),
              description: editDescription.trim(),
              orderType: editType,
              priority: editPriority,
              status: editStatus,
              assignedToName: editAssignee.trim() || prev.assignedToName,
              estimatedHours: Number(editEstimatedHours) || 1,
              downtimeMinutes: Number(editDowntimeMinutes) || 0
            }
          : null
      );
    }
    setEditingOrder(null);
    setBulkToast(`دستور کار ${editingOrder.orderNumber} با موفقیت ویرایش شد.`);
    setTimeout(() => setBulkToast(null), 3000);
  };

  const handleConfirmDeleteOrder = () => {
    if (!deleteConfirmOrder) return;
    const code = deleteConfirmOrder.orderNumber;
    deleteWorkOrder(deleteConfirmOrder.id);
    setSelectedIds((prev) => prev.filter((id) => id !== deleteConfirmOrder.id));
    if (selectedOrderDetails?.id === deleteConfirmOrder.id) {
      setSelectedOrderDetails(null);
    }
    setDeleteConfirmOrder(null);
    setBulkToast(`دستور کار ${code} حذف شد.`);
    setTimeout(() => setBulkToast(null), 3000);
  };

  const handlePrintWorkOrder = (wo: WorkOrder) => {
    openPrintPreview({
      title: 'برگ دستور کار تعمیرات و نگهداری (Work Order)',
      subtitle: wo.title,
      documentCode: wo.orderNumber,
      renderContent: (printSettings) => {
        const totalPartsCost = wo.partsUsed.reduce(
          (sum, p) => sum + p.quantity * p.unitCost,
          0
        );
        return (
          <div className="space-y-4 text-slate-900 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 bg-slate-100 border border-slate-300 rounded text-[11px]">
              <div>
                <span className="text-slate-500 block">نام ماشین‌آلات:</span>
                <span className="font-bold text-slate-900">{wo.assetName}</span>
              </div>
              <div>
                <span className="text-slate-500 block">کدینگ فنی:</span>
                <span className="font-bold text-slate-900 font-mono">{wo.assetCode}</span>
              </div>
              <div>
                <span className="text-slate-500 block">تکنسین مسئول:</span>
                <span className="font-bold text-slate-900">{wo.assignedToName}</span>
              </div>
              <div>
                <span className="text-slate-500 block">زمان توقف ثبت شده:</span>
                <span className="font-bold text-red-700 font-mono">{wo.downtimeMinutes} دقیقه</span>
              </div>
              <div>
                <span className="text-slate-500 block">تاریخ صدور:</span>
                <span className="font-mono font-bold">{wo.createdAt}</span>
              </div>
              <div>
                <span className="text-slate-500 block">نوع و اولویت:</span>
                <span className="font-bold">{wo.orderType} ({wo.priority})</span>
              </div>
              <div>
                <span className="text-slate-500 block">نفر-ساعت تخمینی:</span>
                <span className="font-mono font-bold">{wo.estimatedHours} ساعت</span>
              </div>
              <div>
                <span className="text-slate-500 block">وضعیت فعلی:</span>
                <span className="font-bold">
                  {wo.status === 'completed'
                    ? 'تکمیل شده'
                    : wo.status === 'in_progress'
                    ? 'در حال انجام'
                    : wo.status === 'waiting_parts'
                    ? 'در انتظار قطعه'
                    : 'در انتظار اقدام'}
                </span>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 mb-1">شرح عیب، نیازمندی‌ها و دستورات اجرایی:</h4>
              <div className="p-3 bg-slate-50 border border-slate-300 rounded leading-relaxed">
                {wo.description || 'شرحی ثبت نشده است.'}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 mb-1">قطعات، فیلترها و روانکارهای مصرفی:</h4>
              {wo.partsUsed.length === 0 ? (
                <p className="p-2.5 text-center text-slate-500 border border-dashed border-slate-300 rounded text-[11px]">
                  قطعه مصرفی برای این دستور کار ثبت نشده است.
                </p>
              ) : (
                <table className="w-full text-right border border-slate-300 text-[11px]">
                  <thead className="bg-slate-200">
                    <tr>
                      <th className="p-1.5 border border-slate-300">ردیف</th>
                      <th className="p-1.5 border border-slate-300">کد قطعه</th>
                      <th className="p-1.5 border border-slate-300">نام کالا / فیلتر / روغن</th>
                      <th className="p-1.5 border border-slate-300">تعداد</th>
                      {printSettings.showCostColumns && (
                        <>
                          <th className="p-1.5 border border-slate-300">قیمت واحد (تومان)</th>
                          <th className="p-1.5 border border-slate-300">جمع (تومان)</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {wo.partsUsed.map((p, idx) => (
                      <tr key={p.partId}>
                        <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                        <td className="p-1.5 border border-slate-300 font-mono">{p.partCode}</td>
                        <td className="p-1.5 border border-slate-300 font-bold">{p.partName}</td>
                        <td className="p-1.5 border border-slate-300 font-mono text-center">{p.quantity}</td>
                        {printSettings.showCostColumns && (
                          <>
                            <td className="p-1.5 border border-slate-300 font-mono">{p.unitCost.toLocaleString()}</td>
                            <td className="p-1.5 border border-slate-300 font-mono font-bold">
                              {(p.quantity * p.unitCost).toLocaleString()}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                    {printSettings.showCostColumns && (
                      <tr className="bg-slate-100 font-bold">
                        <td colSpan={5} className="p-1.5 border border-slate-300 text-left">
                          جمع کل هزینه قطعات مصرفی:
                        </td>
                        <td className="p-1.5 border border-slate-300 font-mono">
                          {totalPartsCost.toLocaleString()} تومان
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>

            {wo.technicianNotes && (
              <div>
                <h4 className="font-bold text-slate-900 mb-1">گزارش اقدامات تکنسین:</h4>
                <div className="p-2.5 bg-slate-50 border border-slate-300 rounded text-slate-900">
                  {wo.technicianNotes}
                </div>
              </div>
            )}

            {printSettings.showSignatures && (
              <div className="grid grid-cols-3 gap-3 pt-6 border-t-2 border-slate-900 text-center text-[11px]">
                <div>
                  <span className="font-bold block">تکنسین مجری:</span>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400"></div>
                  <span className="text-slate-500 block mt-0.5">امضاء</span>
                </div>
                <div>
                  <span className="font-bold block">راننده / اپراتور:</span>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400"></div>
                  <span className="text-slate-500 block mt-0.5">امضاء تایید رفع عیب</span>
                </div>
                <div>
                  <span className="font-bold block">سرپرست نت و ماشین‌آلات:</span>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400"></div>
                  <span className="text-slate-500 block mt-0.5">مهر و امضاء</span>
                </div>
              </div>
            )}
          </div>
        );
      }
    });
  };

  const getTypeBadge = (type: OrderType) => {
    switch (type) {
      case 'EM':
        return <span className="px-2 py-0.5 rounded-full bg-red-950 text-red-300 border border-red-700/60 font-bold text-[10px]">EM - اضطراری</span>;
      case 'PM':
        return <span className="px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-700/60 font-bold text-[10px]">PM - سرویس دوره‌ای</span>;
      case 'CM':
        return <span className="px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-700/60 font-bold text-[10px]">CM - تعمیرات اصلاحی</span>;
      case 'CAL':
        return <span className="px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-700/60 font-bold text-[10px]">CAL - کالیبراسیون و تست</span>;
    }
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'pending':
        return <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px]">در انتظار اقدام</span>;
      case 'in_progress':
        return <span className="px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 text-[10px] font-semibold">در حال انجام</span>;
      case 'waiting_parts':
        return <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px]">در انتظار قطعه</span>;
      case 'completed':
        return <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-semibold">تکمیل شده</span>;
      case 'cancelled':
        return <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px]">لغو شده</span>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in print:p-0">
      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl surface-card print:hidden">
        <div>
          <p className="text-[11px] font-semibold text-amber-400 mb-1">
            {activeWorkshop} · {activeProject}
          </p>
          <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-amber-400" />
            دستور کارهای نت، صدور سرویس دوره‌ای و مدیریت تعمیرات
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            صدور دستور کارهای اضطراری (EM)، سرویس‌های ساعتی (PM)، عملیات گروهی و چاپ کاربرگ رسمی
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsServiceOrderModalOpen(true)}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer shadow-sm"
          >
            <Wrench className="w-4 h-4" />
            <span>صدور دستور کار سرویس دوره‌ای</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-100 border border-white/[0.1] text-xs font-bold transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-teal-400" />
            <span>دستور کار تعمیراتی جدید</span>
          </button>
        </div>
      </div>

      {/* Filter / Search */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 p-3.5 rounded-2xl surface-card print:hidden">
        <div className="md:col-span-2 relative">
          <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="جستجوی شماره دستور (مثال: WO-2401)، عنوان، نام دستگاه یا تکنسین..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-9 pl-3 py-2 form-input-persian"
          />
        </div>

        <div>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full px-3 py-2 form-input-persian"
          >
            <option value="all">همه انواع دستور کار</option>
            <option value="PM">سرویس پیشگیرانه دوره‌ای (PM)</option>
            <option value="EM">تعمیرات اضطراری (EM)</option>
            <option value="CM">تعمیرات اصلاحی (CM)</option>
            <option value="CAL">تست و کالیبراسیون (CAL)</option>
          </select>
        </div>

        <div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 form-input-persian"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="pending">در انتظار اقدام</option>
            <option value="in_progress">در حال انجام</option>
            <option value="waiting_parts">در انتظار قطعه</option>
            <option value="completed">تکمیل شده</option>
          </select>
        </div>
      </div>

      {/* Bulk Toast */}
      {bulkToast && (
        <div className="p-3 rounded-xl bg-teal-950/70 border border-teal-500/40 text-teal-200 text-xs flex items-center gap-2 animate-fade-in print:hidden">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{bulkToast}</span>
        </div>
      )}

      {/* Selection Bar + Bulk Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-2 print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleSelectAllFiltered}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#121824] hover:bg-white/[0.06] border border-white/[0.08] text-xs font-medium text-slate-200 transition cursor-pointer"
          >
            {allFilteredSelected ? (
              <CheckSquare className="w-4 h-4 text-amber-400" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
            <span className="tabular-nums">
              {allFilteredSelected
                ? `لغو انتخاب همه (${filteredOrders.length})`
                : `انتخاب همه (${filteredOrders.length})`}
            </span>
          </button>

          <span className="text-xs text-slate-400 tabular-nums">
            {filteredOrders.length} دستور کار نمایش داده می‌شود
          </span>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-[#161e2e] border border-amber-500/35 shadow-lg animate-fade-in">
            <span className="text-xs font-bold text-amber-300 px-2 tabular-nums">
              {selectedIds.length} مورد انتخاب‌شده
            </span>

            <button
              type="button"
              onClick={() => handleBulkStatusChange('in_progress')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/35 text-xs font-semibold transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>تغییر به «در حال انجام»</span>
            </button>

            <button
              type="button"
              onClick={() => handleBulkStatusChange('completed')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 text-xs font-semibold transition cursor-pointer"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>تغییر به «تکمیل شده»</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
              title="پاک کردن انتخاب"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Work Orders List */}
      <div className={`space-y-3 ${selectedOrderDetails ? 'print:hidden' : ''}`}>
        {filteredOrders.map((wo) => {
          const isSelected = selectedIds.includes(wo.id);
          return (
            <div
              key={wo.id}
              className={`p-4 rounded-2xl border transition flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                isSelected
                  ? 'bg-[#161e2e] border-amber-500/45 shadow-md'
                  : 'surface-card hover:border-white/15'
              }`}
            >
              <div className="flex items-start gap-3 flex-1">
                {/* Multi-select Checkbox */}
                <button
                  type="button"
                  onClick={() => toggleSelectOrder(wo.id)}
                  aria-label={`انتخاب دستور کار ${wo.orderNumber}`}
                  className="mt-1 p-1 rounded-lg hover:bg-white/[0.06] transition cursor-pointer shrink-0 print:hidden"
                >
                  {isSelected ? (
                    <CheckSquare className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-500 hover:text-slate-300" />
                  )}
                </button>

                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-xs text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/25 tabular-nums">
                      {wo.orderNumber}
                    </span>
                    {getTypeBadge(wo.orderType)}
                    {getStatusBadge(wo.status)}
                    {wo.priority === 'critical' && (
                      <span className="text-[10px] font-bold text-red-400 bg-red-950/40 px-1.5 py-0.5 rounded border border-red-500/30">
                        اولویت بحرانی
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400 mr-auto font-mono tabular-nums">
                      {wo.createdAt}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white mb-0.5">{wo.title}</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-2">
                      <span className="text-teal-300 font-semibold">{wo.assetName}</span>
                      <span className="font-mono text-[11px] bg-white/[0.05] px-1.5 py-0.5 rounded text-slate-300">
                        {wo.assetCode}
                      </span>
                    </p>
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {wo.description}
                  </p>

                  {/* Meta indicators */}
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1 tabular-nums">
                    <span>
                      تکنسین مسئول: <strong className="text-slate-200">{wo.assignedToName}</strong>
                    </span>
                    {wo.downtimeMinutes > 0 && (
                      <span className="text-red-300 font-mono">
                        توقف خط: {wo.downtimeMinutes} دقیقه
                      </span>
                    )}
                    {wo.partsUsed.length > 0 && (
                      <span className="text-teal-300 font-medium">
                        قطعات مصرفی: {wo.partsUsed.length} قلم
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 border-white/[0.07] shrink-0">
                {wo.status === 'pending' && (
                  <button
                    onClick={() => updateWorkOrderStatus(wo.id, 'in_progress')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-xs font-semibold transition cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>شروع کار</span>
                  </button>
                )}

                {wo.status === 'in_progress' && (
                  <button
                    onClick={() => {
                      setCompleteModalOrder(wo);
                      setActualDowntime(wo.downtimeMinutes);
                      setCompletionNotes(wo.technicianNotes || '');
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition cursor-pointer"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>تکمیل و راه‌اندازی</span>
                  </button>
                )}

                <button
                  onClick={() => setSelectedOrderDetails(wo)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 border border-white/[0.08] text-xs font-medium transition cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-400" />
                  <span>مشاهده و پرینت</span>
                </button>

                <button
                  type="button"
                  onClick={() => openEditOrderModal(wo)}
                  title="ویرایش دستور کار"
                  className="p-1.5 rounded-xl bg-white/[0.05] hover:bg-amber-500/20 text-amber-300 border border-white/[0.08] transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteConfirmOrder(wo)}
                  title="حذف دستور کار"
                  className="p-1.5 rounded-xl bg-white/[0.05] hover:bg-red-500/20 text-red-400 border border-white/[0.08] transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Issue Routine Service Order (صدور دستور کار سرویس دوره‌ای) */}
      {isServiceOrderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-950 border border-amber-800 text-amber-400">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">صدور دستور کار سرویس دوره‌ای ماشین‌آلات (PM)</h2>
                  <p className="text-xs text-slate-400">تکمیل خودکار پارت نامبر فیلترها و مقادیر روغن بر اساس کاتالوگ</p>
                </div>
              </div>
              <button
                onClick={() => setIsServiceOrderModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueServiceOrder} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1">انتخاب دستگاه ناوگان *</label>
                <select
                  required
                  value={serviceMachineId}
                  onChange={(e) => setServiceMachineId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                >
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.code}) - راننده: {a.driverName || 'شیفت'} - کارکرد: {a.runningHours} h
                    </option>
                  ))}
                </select>
              </div>

              {/* Machine & Driver Quick Details */}
              {selectedServiceMachine && (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">راننده مسئول:</span>
                    <span className="font-bold text-white">{selectedServiceMachine.driverName || 'ثبت نشده'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">تماس راننده:</span>
                    <span className="font-mono text-cyan-300">{selectedServiceMachine.driverPhone || '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">کارکرد کنتور:</span>
                    <span className="font-mono text-amber-300 font-bold">{selectedServiceMachine.runningHours} ساعت</span>
                  </div>
                </div>
              )}

              {/* Service Interval Selection */}
              <div>
                <label className="block text-xs text-slate-300 mb-1.5 font-bold">نوع و موعد سرویس دوره‌ای:</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: '250', title: 'سرویس ۲۵۰ ساعت', desc: 'روغن موتور و فیلتر' },
                    { id: '500', title: 'سرویس ۵۰۰ ساعت', desc: 'فیلتر گازوئیل و روغن' },
                    { id: '1000', title: 'سرویس ۱۰۰۰ ساعت', desc: 'گیربکس و هواکش' },
                    { id: '2000', title: 'سرویس ۲۰۰۰ ساعت', desc: 'هیدرولیک و کامل' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setServiceInterval(s.id as any)}
                      className={`p-2.5 rounded-xl border text-right transition cursor-pointer ${
                        serviceInterval === s.id
                          ? 'bg-amber-600/20 border-amber-500 text-amber-300 shadow'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className="font-bold text-xs block">{s.title}</span>
                      <span className="text-[10px] block opacity-80">{s.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Auto-suggested Parts & Specifications */}
              {selectedServiceMachine && (
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-2">
                  <h4 className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-cyan-400" />
                    مشخصات فنی و فیلترهای استخراج شده دستگاه:
                  </h4>
                  <ul className="space-y-1 text-slate-300 text-[11px]">
                    <li>• روغن موتور: <span className="font-mono text-cyan-300 font-bold">{selectedServiceMachine.serviceSpecs?.engineOilCapacity || 24} لیتر</span> ({selectedServiceMachine.serviceSpecs?.engineOilType || '15W-40'})</li>
                    <li>• پارت نامبر فیلتر روغن موتور: <span className="font-mono text-amber-300 font-bold">{selectedServiceMachine.serviceSpecs?.engineOilFilterPart || 'LF3349'}</span></li>
                    {serviceInterval !== '250' && (
                      <>
                        <li>• فیلتر گازوئیل اولیه آبگیر: <span className="font-mono text-cyan-300">{selectedServiceMachine.serviceSpecs?.fuelFilterPrimary || 'FS1280'}</span></li>
                        <li>• فیلتر گازوئیل ثانویه: <span className="font-mono text-cyan-300">{selectedServiceMachine.serviceSpecs?.fuelFilterSecondary || 'FF5052'}</span></li>
                      </>
                    )}
                    {serviceInterval === '2000' && (
                      <li>• روغن هیدرولیک: <span className="font-mono text-amber-300 font-bold">{selectedServiceMachine.serviceSpecs?.hydraulicOilCapacity || 239} لیتر ({selectedServiceMachine.serviceSpecs?.hydraulicOilType})</span></li>
                    )}
                    <li>• نقاط گریس‌کاری: <span className="font-bold text-amber-300">{selectedServiceMachine.serviceSpecs?.dailyGreasePointsCount || 22} نقطه ({selectedServiceMachine.serviceSpecs?.greaseType})</span></li>
                  </ul>
                </div>
              )}

              <div>
                <label className="block text-xs text-slate-300 mb-1">تکنسین / تیم سرویس‌کار مسئول:</label>
                <input
                  type="text"
                  required
                  value={serviceTechnician}
                  onChange={(e) => setServiceTechnician(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-bold transition shadow-lg shadow-orange-950 cursor-pointer"
                >
                  صدور قطعی دستور کار سرویس دوره‌ای
                </button>
                <button
                  type="button"
                  onClick={() => setIsServiceOrderModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details & Official Printable Work Order Sheet */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in print-modal-overlay">
          <div className="relative w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-5 max-h-[90vh] overflow-y-auto print-modal-card">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800 print:hidden">
              <div>
                <span className="font-mono text-cyan-400 text-xs font-bold">{selectedOrderDetails.orderNumber}</span>
                <h2 className="text-base font-bold text-white">{selectedOrderDetails.title}</h2>
              </div>
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Official Printable Work Order Sheet (A4 Styled) */}
            <div className="my-4 p-6 rounded-xl bg-white text-slate-900 border border-slate-300 space-y-4 font-sans text-xs print:my-0 print:border-none print:p-0">
              {/* Header */}
              <div className="flex justify-between items-center border-b-2 border-slate-900 pb-3">
                <div className="text-right">
                  <h1 className="text-sm font-black text-slate-900">سامانه CMMS ماشین‌آلات OMK</h1>
                  <p className="text-[11px] text-slate-600">{activeWorkshop} · {activeProject}</p>
                </div>
                <div className="text-center">
                  <h2 className="text-sm font-black text-slate-900">برگ دستور کار تعمیرات و نگهداری (Work Order)</h2>
                  <span className="text-[11px] font-mono text-slate-600">شماره: {selectedOrderDetails.orderNumber}</span>
                </div>
                <div className="text-left font-mono text-[11px] space-y-0.5">
                  <div>تاریخ صدور: {selectedOrderDetails.createdAt}</div>
                  <div>نوع: <span className="font-bold">{selectedOrderDetails.orderType}</span></div>
                </div>
              </div>

              {/* Machine & Technician Box */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-2.5 bg-slate-100 border border-slate-300 rounded text-[11px]">
                <div>
                  <span className="text-slate-500 block">نام ماشین‌آلات:</span>
                  <span className="font-bold text-slate-900">{selectedOrderDetails.assetName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">کدینگ فنی:</span>
                  <span className="font-bold text-slate-900 font-mono">{selectedOrderDetails.assetCode}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">تکنسین مسئول:</span>
                  <span className="font-bold text-slate-900">{selectedOrderDetails.assignedToName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">زمان توقف ثبت شده:</span>
                  <span className="font-bold text-red-600 font-mono">{selectedOrderDetails.downtimeMinutes} دقیقه</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">شرح عیب، نیازمندی‌ها و دستورات اجرایی:</h4>
                <div className="p-3 bg-slate-50 border border-slate-300 rounded leading-relaxed">
                  {selectedOrderDetails.description}
                </div>
              </div>

              {/* Spare parts */}
              <div>
                <div className="flex justify-between items-center mb-1 print:hidden">
                  <h4 className="font-bold text-slate-900">قطعات و فیلترهای مصرف شده:</h4>
                  <button
                    onClick={() => setIsPartsModalOpen(true)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-600 text-white text-[11px] font-bold"
                  >
                    <Plus className="w-3 h-3" />
                    <span>تخصیص قطعه/روغن از انبار</span>
                  </button>
                </div>

                {selectedOrderDetails.partsUsed.length === 0 ? (
                  <p className="p-2 text-center text-slate-500 border border-dashed border-slate-300 rounded text-[11px]">
                    قطعه مصرفی برای این دستور کار ثبت نشده است.
                  </p>
                ) : (
                  <table className="w-full text-right border border-slate-300 text-[11px]">
                    <thead className="bg-slate-200">
                      <tr>
                        <th className="p-1.5 border border-slate-300">ردیف</th>
                        <th className="p-1.5 border border-slate-300">کد قطعه</th>
                        <th className="p-1.5 border border-slate-300">نام کالا / فیلتر / روغن</th>
                        <th className="p-1.5 border border-slate-300">تعداد</th>
                        <th className="p-1.5 border border-slate-300">قیمت واحد (تومان)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrderDetails.partsUsed.map((p, idx) => (
                        <tr key={p.partId}>
                          <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                          <td className="p-1.5 border border-slate-300 font-mono">{p.partCode}</td>
                          <td className="p-1.5 border border-slate-300 font-bold">{p.partName}</td>
                          <td className="p-1.5 border border-slate-300 font-mono text-center">{p.quantity}</td>
                          <td className="p-1.5 border border-slate-300 font-mono">{p.unitCost.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {selectedOrderDetails.technicianNotes && (
                <div>
                  <h4 className="font-bold text-slate-900 mb-1">گزارش اقدامات تکنسین:</h4>
                  <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded text-emerald-900">
                    {selectedOrderDetails.technicianNotes}
                  </div>
                </div>
              )}

              {/* Signatures */}
              <div className="grid grid-cols-3 gap-3 pt-6 border-t-2 border-slate-900 text-center text-[11px]">
                <div>
                  <span className="font-bold block">تکنسین مجری:</span>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400"></div>
                  <span className="text-slate-500 block mt-0.5">امضاء</span>
                </div>
                <div>
                  <span className="font-bold block">راننده / اپراتور:</span>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400"></div>
                  <span className="text-slate-500 block mt-0.5">امضاء تایید رفع عیب</span>
                </div>
                <div>
                  <span className="font-bold block">سرپرست نت و ماشین‌آلات:</span>
                  <div className="h-10 mt-1 border-b border-dashed border-slate-400"></div>
                  <span className="text-slate-500 block mt-0.5">مهر و امضاء</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-800 print:hidden">
              <button
                onClick={() => handlePrintWorkOrder(selectedOrderDetails)}
                className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-cyan-950"
              >
                <Printer className="w-4 h-4" />
                <span>پیش‌نمایش و چاپ رسمی دستور کار</span>
              </button>
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Allocate Part Modal */}
      {isPartsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-3">تخصیص قطعه یدکی از انبار کارخانه</h3>

            <form onSubmit={handleAllocatePart} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">انتخاب قطعه یا فیلتر یدکی:</label>
                <select
                  required
                  value={selectedPartId}
                  onChange={(e) => setSelectedPartId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                >
                  <option value="">-- انتخاب کالا از انبار --</option>
                  {spareParts.map((sp) => (
                    <option key={sp.id} value={sp.id} disabled={sp.stockQuantity <= 0}>
                      {sp.name} ({sp.code}) - موجودی: {sp.stockQuantity} {sp.unit}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">تعداد مصرفی:</label>
                <input
                  type="number"
                  min="1"
                  value={partQuantity}
                  onChange={(e) => setPartQuantity(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
                >
                  ثبت خروج از انبار
                </button>
                <button
                  type="button"
                  onClick={() => setIsPartsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete Order Modal */}
      {completeModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl space-y-3">
            <h3 className="text-sm font-bold text-white">تکمیل دستور کار و راه‌اندازی دستگاه</h3>
            <p className="text-xs text-slate-400">
              {completeModalOrder.orderNumber}: {completeModalOrder.title}
            </p>

            <div>
              <label className="block text-xs text-slate-300 mb-1">کل مدت زمان توقف ماشین (دقیقه):</label>
              <input
                type="number"
                value={actualDowntime}
                onChange={(e) => setActualDowntime(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">گزارش اقدامات تکنسین / شرح رفع عیب:</label>
              <textarea
                rows={3}
                required
                value={completionNotes}
                onChange={(e) => setCompletionNotes(e.target.value)}
                placeholder="توضیح تعویض فیلتر، تست فشار هیدرولیک، روغن‌کاری مجدد..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleCompleteOrder}
                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                تایید اتمام کار و راه‌اندازی
              </button>
              <button
                onClick={() => setCompleteModalOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Standard Add Work Order Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                صدور دستور کار تعمیراتی جدید (Work Order)
              </h2>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">انتخاب ماشین‌آلات / تجهیز *</label>
                <select
                  required
                  value={newAssetId}
                  onChange={(e) => setNewAssetId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                >
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.code}) - {a.workshopLocation}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">عنوان دستور کار *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: تعویض فیلترهای هیدرولیک و رفع نشتی شیلنگ جک باکت"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs form-input-persian"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">نوع دستور کار</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as OrderType)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="EM">اضطراری (Emergency - EM)</option>
                    <option value="PM">پیشگیرانه (Preventive - PM)</option>
                    <option value="CM">اصلاحی (Corrective - CM)</option>
                    <option value="CAL">کالیبراسیون و تست (CAL)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">اولویت</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as OrderPriority)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="critical">بحرانی (توقف فوری)</option>
                    <option value="high">بالا</option>
                    <option value="medium">متوسط</option>
                    <option value="low">پایین</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">تکنسین مسئول</label>
                  <input
                    type="text"
                    value={newAssignee}
                    onChange={(e) => setNewAssignee(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs form-input-persian"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">تخمین نفر ساعت کار</label>
                  <input
                    type="number"
                    value={newEstimatedHours}
                    onChange={(e) => setNewEstimatedHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">شرح کامل عیب و اقدامات مورد نیاز</label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="جزئیات عیب گزارش شده، تست فشار هیدرولیک، صدای غیرعادی یا قطعات نیازمند تعویض..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs form-input-persian"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
                >
                  ثبت و ارجاع دستور کار
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Work Order Modal */}
      {editingOrder && (
        createPortal(
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-amber-400" />
                ویرایش دستور کار ({editingOrder.orderNumber})
              </h2>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditOrder} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">عنوان دستور کار *</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs form-input-persian"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">نوع</label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as OrderType)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="EM">EM - اضطراری</option>
                    <option value="PM">PM - پیشگیرانه</option>
                    <option value="CM">CM - اصلاحی</option>
                    <option value="CAL">CAL - کالیبراسیون</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">اولویت</label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as OrderPriority)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="critical">بحرانی</option>
                    <option value="high">بالا</option>
                    <option value="medium">متوسط</option>
                    <option value="low">پایین</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">وضعیت</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="pending">در انتظار اقدام</option>
                    <option value="in_progress">در حال انجام</option>
                    <option value="waiting_parts">در انتظار قطعه</option>
                    <option value="completed">تکمیل شده</option>
                    <option value="cancelled">لغو شده</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-1 sm:col-span-1">
                  <label className="block text-xs text-slate-300 mb-1">تکنسین مسئول</label>
                  <input
                    type="text"
                    value={editAssignee}
                    onChange={(e) => setEditAssignee(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs form-input-persian"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">ساعت تخمینی</label>
                  <input
                    type="number"
                    min={0}
                    value={editEstimatedHours}
                    onChange={(e) => setEditEstimatedHours(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">توقف (دقیقه)</label>
                  <input
                    type="number"
                    min={0}
                    value={editDowntimeMinutes}
                    onChange={(e) => setEditDowntimeMinutes(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">شرح کامل عیب و اقدامات</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs form-input-persian"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  ذخیره تغییرات دستور کار
                </button>
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
        )
      )}

      {/* Delete Work Order Confirmation Modal */}
      {deleteConfirmOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#121824] border border-red-500/35 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-sm font-bold text-white">حذف دستور کار</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              آیا از حذف دستور کار <strong className="font-mono text-amber-300">{deleteConfirmOrder.orderNumber}</strong> («{deleteConfirmOrder.title}») اطمینان دارید؟ این عملیات غیرقابل بازگشت است.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleConfirmDeleteOrder}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition cursor-pointer"
              >
                بله، حذف شود
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmOrder(null)}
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
