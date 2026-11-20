import React, { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  X,
  FileCheck2,
  Calendar,
  Search,
  Wrench,
  Package,
  Gauge,
  Pencil,
  Trash2,
  Printer,
  Bell,
  CheckSquare,
  Square,
  Sliders
} from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { useAuth } from '../../context/AuthContext';
import { usePrint } from '../../context/PrintContext';
import { PreventiveTask, SitePMStatus, SiteServicePlan } from '../../types';
import {
  evaluateSitePMPlan,
  EvaluatedPMPlan,
  formatPersianDateDisplay,
  getAssetMeterUnit,
  loadPMAlertPrefs,
  PM_STATE_RANK,
  todayISODate
} from '../../utils/pmStatus';
import { renderTechnicianServiceDispatchSheet } from '../../utils/serviceSheetRenderer';

export const PreventiveView: React.FC = () => {
  const {
    preventiveTasks,
    sitePMPlans,
    assets,
    spareParts,
    updateChecklistItem,
    addPreventiveTask,
    updatePreventiveTask,
    deletePreventiveTask,
    recordSitePMService,
    addSitePMPlan,
    updateSitePMPlan,
    deleteSitePMPlan
  } = useOfflineSync();
  const { users } = useAuth();
  const { openPrintPreview, openPrintSettings } = usePrint();

  const [activeTab, setActiveTab] = useState<'service_board' | 'custom_checklists'>('service_board');
  const [statusFilter, setStatusFilter] = useState<'all' | SitePMStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPlanIds, setSelectedPlanIds] = useState<string[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    kind: 'sitePlan' | 'customTask';
    id: string;
    label: string;
  } | null>(null);

  // Custom PM modal (Add / Edit)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<PreventiveTask | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newAssetId, setNewAssetId] = useState(assets[0]?.id || '');
  const [frequencyType, setFrequencyType] = useState<'calendar' | 'hours'>('calendar');
  const [intervalDays, setIntervalDays] = useState(30);
  const [intervalHours, setIntervalHours] = useState(500);
  const [taskNextDueDate, setTaskNextDueDate] = useState('');
  const [taskNextDueHours, setTaskNextDueHours] = useState<number>(0);
  const [taskStatus, setTaskStatus] = useState<PreventiveTask['status']>('scheduled');
  const [technician, setTechnician] = useState('رضا سلیمانی');
  const [checklistInputs, setChecklistInputs] = useState<string[]>([
    'بررسی سطح روغن و سیستم روانکاری اتوماتیک',
    'آچارکشی و بازرسی سفتی پیچ‌های فونداسیون و پایه‌ها',
    'سنجش لرزش بیرینگ‌ها و دمای محفظه بلبرینگ'
  ]);

  // Add / Edit Site PM Plan modal (زمان‌بندی دقیق سرویس و هشدار)
  const [isSitePlanModalOpen, setIsSitePlanModalOpen] = useState(false);
  const [editingSitePlan, setEditingSitePlan] = useState<SiteServicePlan | null>(null);
  const [planAssetCode, setPlanAssetCode] = useState(assets[0]?.code || '');
  const [planTitle, setPlanTitle] = useState('');
  const [planInterval, setPlanInterval] = useState(250);
  const [planUnit, setPlanUnit] = useState<'h' | 'km'>('h');
  const [planLastMeter, setPlanLastMeter] = useState<string>('');
  const [planScheduledMeter, setPlanScheduledMeter] = useState<string>('');
  const [planScheduledDate, setPlanScheduledDate] = useState<string>('');
  const [planTechnician, setPlanTechnician] = useState<string>('رضا سلیمانی (سرپرست مکانیک)');
  const [planAlertBeforeMeter, setPlanAlertBeforeMeter] = useState<string>('30');
  const [planAlertBeforeDays, setPlanAlertBeforeDays] = useState<string>('3');
  const [planPriority, setPlanPriority] = useState<'critical' | 'high' | 'normal'>('high');
  const [planTasksText, setPlanTasksText] = useState(
    'تعویض روغن موتور و فیلتر روغن\nبازدید فیلتر هواکش و تخلیه آبگیر گازوئیل\nگریس‌کاری کلیه پین‌ها و بوش‌ها'
  );

  // Record Service modal
  const [serviceTarget, setServiceTarget] = useState<EvaluatedPMPlan | null>(null);
  const [serviceMeter, setServiceMeter] = useState<number>(0);
  const [serviceDate, setServiceDate] = useState<string>(todayISODate());
  const [serviceTech, setServiceTech] = useState<string>('رضا سلیمانی');
  const [serviceNotes, setServiceNotes] = useState<string>('');
  const [checkedTaskIndexes, setCheckedTaskIndexes] = useState<number[]>([]);
  const [selectedParts, setSelectedParts] = useState<{ partId: string; quantity: number }[]>([]);

  const technicianChoices = useMemo(() => {
    const names = users.map((u) => `${u.fullName} (${u.role.split(' ')[0]})`);
    return Array.from(
      new Set([
        ...names,
        'رضا سلیمانی (سرپرست مکانیک)',
        'سعید مرادی (برق و کنترل)',
        'تیم سرویس و روانکاری سیار'
      ])
    );
  }, [users]);

  const assetByCode = useMemo(() => {
    const map = new Map<string, (typeof assets)[number]>();
    assets.forEach((a) => {
      map.set(a.code, a);
      map.set(a.id, a);
    });
    return map;
  }, [assets]);

  const alertPrefs = useMemo(() => loadPMAlertPrefs(), [sitePMPlans, assets]);

  const evaluatedPlans = useMemo(() => {
    return sitePMPlans
      .map((plan) => evaluateSitePMPlan(plan, assetByCode.get(plan.equipmentId), alertPrefs))
      .sort(
        (a, b) =>
          PM_STATE_RANK[a.state] - PM_STATE_RANK[b.state] ||
          (a.remaining ?? 1e12) / Math.max(1, a.plan.interval) -
            (b.remaining ?? 1e12) / Math.max(1, b.plan.interval)
      );
  }, [sitePMPlans, assetByCode, alertPrefs]);

  const counts = useMemo(() => {
    return {
      all: evaluatedPlans.length,
      overdue: evaluatedPlans.filter((p) => p.state === 'overdue').length,
      due: evaluatedPlans.filter((p) => p.state === 'due').length,
      ok: evaluatedPlans.filter((p) => p.state === 'ok').length,
      unknown: evaluatedPlans.filter((p) => p.state === 'unknown').length
    };
  }, [evaluatedPlans]);

  const filteredSitePlans = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return evaluatedPlans.filter((item) => {
      if (statusFilter !== 'all' && item.state !== statusFilter) return false;
      if (!q) return true;
      return (
        item.plan.equipmentId.toLowerCase().includes(q) ||
        (item.plan.title && item.plan.title.toLowerCase().includes(q)) ||
        (item.plan.assignedTechnician && item.plan.assignedTechnician.toLowerCase().includes(q)) ||
        (item.asset?.name && item.asset.name.toLowerCase().includes(q)) ||
        (item.asset?.driverName && item.asset.driverName.toLowerCase().includes(q)) ||
        item.plan.tasks.some((t) => t.fa.toLowerCase().includes(q) || t.en.toLowerCase().includes(q))
      );
    });
  }, [evaluatedPlans, statusFilter, searchTerm]);

  const toggleSelectPlan = (id: string) => {
    setSelectedPlanIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectDuePlans = () => {
    const dueIds = evaluatedPlans
      .filter((p) => p.state === 'overdue' || p.state === 'due')
      .map((p) => p.plan.id);
    setSelectedPlanIds(dueIds);
  };

  const handlePrintDispatchSheets = (itemsToPrint: EvaluatedPMPlan[]) => {
    if (itemsToPrint.length === 0) return;
    const single = itemsToPrint.length === 1 ? itemsToPrint[0] : null;
    openPrintPreview({
      title: single
        ? `برگ دستور سرویس دوره‌ای — ${single.asset?.name || single.plan.equipmentId}`
        : `برنامه و دستور سرویس‌های دوره‌ای ناوگان (${itemsToPrint.length} دستگاه)`,
      subtitle: single?.plan.assignedTechnician
        ? `سرویسکار مسئول: ${single.plan.assignedTechnician}`
        : 'جهت ابلاغ و اجرا توسط تیم سرویس و روانکاری',
      documentCode: single ? `PM-${single.plan.equipmentId}` : 'OMK-PM-DISPATCH',
      renderContent: (s) => renderTechnicianServiceDispatchSheet(itemsToPrint, s)
    });
  };

  const openRecordServiceModal = (item: EvaluatedPMPlan) => {
    setServiceTarget(item);
    setServiceMeter(item.asset?.runningHours ?? item.plan.lastMeter ?? 0);
    setServiceDate(todayISODate());
    setServiceTech(item.plan.assignedTechnician || 'رضا سلیمانی');
    setServiceNotes('');
    setCheckedTaskIndexes(item.plan.tasks.map((_, i) => i));
    setSelectedParts([]);
  };

  const openCreateSitePlanModal = () => {
    const firstAsset = assets[0];
    setEditingSitePlan(null);
    setPlanAssetCode(firstAsset?.code || '');
    setPlanTitle('');
    setPlanInterval(250);
    setPlanUnit(firstAsset ? getAssetMeterUnit(firstAsset) : 'h');
    setPlanLastMeter(firstAsset ? String(firstAsset.runningHours) : '0');
    setPlanScheduledMeter(firstAsset ? String(firstAsset.runningHours + 250) : '');
    setPlanScheduledDate('');
    setPlanTechnician(technicianChoices[0] || 'رضا سلیمانی');
    setPlanAlertBeforeMeter('30');
    setPlanAlertBeforeDays('3');
    setPlanPriority('high');
    setPlanTasksText(
      'تعویض روغن موتور و فیلتر روغن\nبازدید فیلتر هواکش و تخلیه آبگیر گازوئیل\nگریس‌کاری کلیه پین‌ها و بوش‌ها'
    );
    setIsSitePlanModalOpen(true);
  };

  const openEditSitePlanModal = (item: EvaluatedPMPlan) => {
    const p = item.plan;
    setEditingSitePlan(p);
    setPlanAssetCode(p.equipmentId);
    setPlanTitle(p.title || '');
    setPlanInterval(p.interval);
    setPlanUnit(p.unit === 'km' ? 'km' : 'h');
    setPlanLastMeter(p.lastMeter != null ? String(p.lastMeter) : '');
    setPlanScheduledMeter(
      p.scheduledMeter != null
        ? String(p.scheduledMeter)
        : p.lastMeter != null
        ? String(p.lastMeter + p.interval)
        : ''
    );
    setPlanScheduledDate(p.scheduledDate || '');
    setPlanTechnician(p.assignedTechnician || technicianChoices[0] || 'رضا سلیمانی');
    setPlanAlertBeforeMeter(p.alertBeforeMeter != null ? String(p.alertBeforeMeter) : '30');
    setPlanAlertBeforeDays(p.alertBeforeDays != null ? String(p.alertBeforeDays) : '3');
    setPlanPriority(p.priority || 'high');
    setPlanTasksText(p.tasks.map((t) => t.fa).join('\n'));
    setIsSitePlanModalOpen(true);
  };

  const handleSaveSitePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const asset = assetByCode.get(planAssetCode);
    if (!planAssetCode || planInterval <= 0) return;

    const tasks = planTasksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({ fa: line, en: line }));
    if (tasks.length === 0) return;

    const parsedLastMeter =
      planLastMeter.trim() !== '' && !Number.isNaN(Number(planLastMeter))
        ? Number(planLastMeter)
        : asset?.runningHours ?? 0;

    const parsedScheduledMeter =
      planScheduledMeter.trim() !== '' && !Number.isNaN(Number(planScheduledMeter))
        ? Number(planScheduledMeter)
        : null;

    const payload: Omit<SiteServicePlan, 'id'> = {
      equipmentId: asset?.code || planAssetCode,
      title: planTitle.trim() || undefined,
      interval: Number(planInterval),
      unit: planUnit,
      tasks,
      lastMeter: parsedLastMeter,
      lastDate: editingSitePlan?.lastDate ?? todayISODate(),
      scheduledDate: planScheduledDate.trim() || undefined,
      scheduledMeter: parsedScheduledMeter,
      assignedTechnician: planTechnician.trim() || undefined,
      alertBeforeMeter:
        planAlertBeforeMeter.trim() !== '' ? Math.max(1, Number(planAlertBeforeMeter)) : undefined,
      alertBeforeDays:
        planAlertBeforeDays.trim() !== '' ? Math.max(1, Number(planAlertBeforeDays)) : undefined,
      priority: planPriority
    };

    if (editingSitePlan) {
      updateSitePMPlan(editingSitePlan.id, payload);
    } else {
      addSitePMPlan(payload);
    }
    setIsSitePlanModalOpen(false);
    setEditingSitePlan(null);
  };

  const openCreateTaskModal = () => {
    setEditingTask(null);
    setNewTitle('');
    setNewAssetId(assets[0]?.id || '');
    setFrequencyType('calendar');
    setIntervalDays(30);
    setIntervalHours(500);
    setTaskNextDueDate('');
    setTaskNextDueHours(assets[0] ? assets[0].runningHours + 500 : 500);
    setTaskStatus('scheduled');
    setTechnician(technicianChoices[0] || 'رضا سلیمانی');
    setChecklistInputs([
      'بررسی سطح روغن و سیستم روانکاری اتوماتیک',
      'آچارکشی و بازرسی سفتی پیچ‌های فونداسیون و پایه‌ها',
      'سنجش لرزش بیرینگ‌ها و دمای محفظه بلبرینگ'
    ]);
    setIsAddModalOpen(true);
  };

  const openEditTaskModal = (task: PreventiveTask) => {
    setEditingTask(task);
    setNewTitle(task.title);
    setNewAssetId(task.assetId);
    setFrequencyType(task.frequencyType);
    setIntervalDays(task.intervalDays || 30);
    setIntervalHours(task.intervalHours || 500);
    setTaskNextDueDate(task.nextDueDate || '');
    setTaskNextDueHours(task.nextDueHours || 0);
    setTaskStatus(task.status);
    setTechnician(task.technician);
    setChecklistInputs(task.checklist.length > 0 ? task.checklist.map((c) => c.text) : ['']);
    setIsAddModalOpen(true);
  };

  const handleToggleServicePart = (partId: string) => {
    setSelectedParts((prev) => {
      const exists = prev.find((p) => p.partId === partId);
      if (exists) return prev.filter((p) => p.partId !== partId);
      return [...prev, { partId, quantity: 1 }];
    });
  };

  const handlePartQuantityChange = (partId: string, qty: number) => {
    setSelectedParts((prev) =>
      prev.map((p) => (p.partId === partId ? { ...p, quantity: Math.max(0, qty) } : p))
    );
  };

  const handleSaveRecordedService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceTarget || !serviceTarget.asset) return;

    recordSitePMService({
      planId: serviceTarget.plan.id,
      assetId: serviceTarget.asset.id,
      newMeter: Number(serviceMeter),
      date: serviceDate,
      technician: serviceTech,
      notes: serviceNotes,
      parts: selectedParts
    });
    setServiceTarget(null);
  };

  const handleAddChecklistField = () => {
    setChecklistInputs([...checklistInputs, '']);
  };

  const handleUpdateChecklistField = (index: number, val: string) => {
    const updated = [...checklistInputs];
    updated[index] = val;
    setChecklistInputs(updated);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    const asset = assets.find((a) => a.id === newAssetId);
    if (!asset || !newTitle.trim()) return;

    const checklistItems = checklistInputs
      .filter((t) => t.trim().length > 0)
      .map((text, idx) => ({
        id: editingTask?.checklist[idx]?.id || `c-${Date.now()}-${idx}`,
        text,
        status: editingTask?.checklist[idx]?.status || ('pending' as const)
      }));

    if (editingTask) {
      updatePreventiveTask(editingTask.id, {
        title: newTitle.trim(),
        assetId: asset.id,
        assetCode: asset.code,
        assetName: asset.name,
        frequencyType,
        intervalDays: frequencyType === 'calendar' ? Number(intervalDays) : undefined,
        intervalHours: frequencyType === 'hours' ? Number(intervalHours) : undefined,
        nextDueDate: frequencyType === 'calendar' ? taskNextDueDate || editingTask.nextDueDate : undefined,
        nextDueHours: frequencyType === 'hours' ? Number(taskNextDueHours) || asset.runningHours + Number(intervalHours) : undefined,
        status: taskStatus,
        technician,
        checklist: checklistItems
      });
    } else {
      addPreventiveTask({
        title: newTitle.trim(),
        assetId: asset.id,
        assetCode: asset.code,
        assetName: asset.name,
        frequencyType,
        intervalDays: frequencyType === 'calendar' ? Number(intervalDays) : undefined,
        intervalHours: frequencyType === 'hours' ? Number(intervalHours) : undefined,
        lastDoneDate: new Date().toLocaleDateString('fa-IR'),
        nextDueDate: frequencyType === 'calendar' ? taskNextDueDate || '1405/09/15' : undefined,
        nextDueHours:
          frequencyType === 'hours'
            ? Number(taskNextDueHours) || asset.runningHours + Number(intervalHours)
            : undefined,
        status: taskStatus,
        technician,
        checklist: checklistItems
      });
    }

    setIsAddModalOpen(false);
    setEditingTask(null);
    setNewTitle('');
  };

  const handlePrintCustomTask = (task: PreventiveTask) => {
    openPrintPreview({
      title: `چک‌لیست بازرسی و سرویس تخصصی — ${task.title}`,
      subtitle: `${task.assetName} (${task.assetCode}) · مسئول: ${task.technician}`,
      documentCode: task.taskCode,
      renderContent: (s) => (
        <div className="space-y-4 text-slate-900">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 bg-slate-100 border border-slate-300 rounded text-xs">
            <div>
              <span className="text-slate-500 block text-[11px]">شماره برنامه:</span>
              <strong className="font-mono">{task.taskCode}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">دستگاه:</span>
              <strong>{task.assetName} ({task.assetCode})</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">دوره / سررسید:</span>
              <strong className="font-mono">
                {task.frequencyType === 'calendar'
                  ? `هر ${task.intervalDays} روز (${task.nextDueDate || '-'})`
                  : `هر ${task.intervalHours} ساعت (${task.nextDueHours || '-'})`}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">سرویسکار مسئول:</span>
              <strong>{task.technician}</strong>
            </div>
          </div>

          <table className="w-full border border-slate-300 text-right text-xs">
            <thead className="bg-slate-200">
              <tr>
                <th className="p-2 border border-slate-300 w-12 text-center">ردیف</th>
                <th className="p-2 border border-slate-300">شرح مورد بازرسی / سرویس</th>
                <th className="p-2 border border-slate-300 w-24 text-center">تایید</th>
                <th className="p-2 border border-slate-300 w-24 text-center">هشدار/رد</th>
                <th className="p-2 border border-slate-300 w-40">ملاحظات سرویسکار</th>
              </tr>
            </thead>
            <tbody>
              {task.checklist.map((item, idx) => (
                <tr key={item.id}>
                  <td className="p-2 border border-slate-300 text-center font-mono">{idx + 1}</td>
                  <td className="p-2 border border-slate-300 font-medium">{item.text}</td>
                  <td className="p-2 border border-slate-300 text-center">
                    {item.status === 'pass' ? '☑ تایید' : '☐ تایید'}
                  </td>
                  <td className="p-2 border border-slate-300 text-center">
                    {item.status === 'fail' ? '☑ رد' : item.status === 'warn' ? '☑ هشدار' : '☐'}
                  </td>
                  <td className="p-2 border border-slate-300"></td>
                </tr>
              ))}
            </tbody>
          </table>

          {s.showSignatures && (
            <div className="grid grid-cols-3 gap-4 pt-6 border-t-2 border-slate-900 text-center text-xs">
              <div>
                <span className="font-bold block">امضاء سرویسکار مجری</span>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <span className="font-bold block">تایید اپراتور دستگاه</span>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <span className="font-bold block">تایید سرپرست نت</span>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
            </div>
          )}
        </div>
      )
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-cyan-400" />
            زمان‌بندی سرویس‌های دوره‌ای، هشدار سررسید و برگ سرویسکار (PM)
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            تعیین دقیق نوع سرویس، تاریخ و کنتور انجام، هشدار خودکار سررسید و چاپ مستقیم برگه دستور کار جهت ارائه به سرویسکار
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('omk:open-service-alerts'))}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/12 hover:bg-amber-500/20 text-amber-300 border border-amber-500/35 text-xs font-bold transition cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span>هشدارهای سرویس ({counts.overdue + counts.due})</span>
          </button>

          <button
            type="button"
            onClick={openPrintSettings}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 border border-white/[0.1] text-xs font-medium transition cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            <span>تنظیمات پرینت</span>
          </button>

          {activeTab === 'service_board' ? (
            <button
              type="button"
              onClick={openCreateSitePlanModal}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>زمان‌بندی سرویس جدید</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openCreateTaskModal}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>تعریف برنامه PM جدید</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('service_board')}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'service_board'
                ? 'bg-cyan-600 text-white font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            تابلوی زمان‌بندی سرویس ناوگان ({counts.all})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('custom_checklists')}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'custom_checklists'
                ? 'bg-cyan-600 text-white font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            چک‌لیست‌های تخصصی کارگاهی ({preventiveTasks.length})
          </button>
        </div>

        {/* Batch Print Dispatch Toolbar */}
        {activeTab === 'service_board' && (
          <div className="flex flex-wrap items-center gap-2">
            {(counts.overdue + counts.due > 0) && (
              <button
                type="button"
                onClick={() =>
                  handlePrintDispatchSheets(
                    evaluatedPlans.filter((p) => p.state === 'overdue' || p.state === 'due')
                  )
                }
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>پرینت سرویس‌های موعد رسیده ({counts.overdue + counts.due})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSelectDuePlans}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs cursor-pointer"
            >
              انتخاب خودکار فوری‌ها
            </button>

            {selectedPlanIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  handlePrintDispatchSheets(
                    evaluatedPlans.filter((p) => selectedPlanIds.includes(p.plan.id))
                  )
                }
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>پرینت برگ انتخاب‌شده ({selectedPlanIds.length})</span>
              </button>
            )}
          </div>
        )}
      </div>

      {activeTab === 'service_board' ? (
        <div className="space-y-4">
          {/* Status KPI Filter Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`p-3.5 rounded-2xl border text-right transition cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-slate-800 border-cyan-500/60'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <span className="text-[11px] text-slate-400 block">کل برنامه‌های سرویس</span>
              <span className="text-xl font-black font-mono tabular-nums text-white mt-1 block">
                {counts.all}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('overdue')}
              className={`p-3.5 rounded-2xl border text-right transition cursor-pointer ${
                statusFilter === 'overdue'
                  ? 'bg-red-950/50 border-red-500'
                  : 'bg-slate-900 border-slate-800 hover:border-red-500/50'
              }`}
            >
              <span className="text-[11px] text-red-400 block">عقب‌افتاده (هشدار فوری)</span>
              <span className="text-xl font-black font-mono tabular-nums text-red-400 mt-1 block">
                {counts.overdue}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('due')}
              className={`p-3.5 rounded-2xl border text-right transition cursor-pointer ${
                statusFilter === 'due'
                  ? 'bg-amber-950/50 border-amber-500'
                  : 'bg-slate-900 border-slate-800 hover:border-amber-500/50'
              }`}
            >
              <span className="text-[11px] text-amber-400 block">نزدیک سررسید (هشدار فعال)</span>
              <span className="text-xl font-black font-mono tabular-nums text-amber-400 mt-1 block">
                {counts.due}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('ok')}
              className={`p-3.5 rounded-2xl border text-right transition cursor-pointer ${
                statusFilter === 'ok'
                  ? 'bg-emerald-950/50 border-emerald-500'
                  : 'bg-slate-900 border-slate-800 hover:border-emerald-500/50'
              }`}
            >
              <span className="text-[11px] text-emerald-400 block">به‌موقع و نرمال</span>
              <span className="text-xl font-black font-mono tabular-nums text-emerald-400 mt-1 block">
                {counts.ok}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('unknown')}
              className={`p-3.5 rounded-2xl border text-right transition cursor-pointer ${
                statusFilter === 'unknown'
                  ? 'bg-slate-800 border-slate-500'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <span className="text-[11px] text-slate-400 block">بدون ثبت کنتور پایه</span>
              <span className="text-xl font-black font-mono tabular-nums text-slate-300 mt-1 block">
                {counts.unknown}
              </span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative max-w-md">
            <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="جستجو بر اساس کد دستگاه، نام ماشین، سرویسکار یا شرح سرویس..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-9 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Plans Grid */}
          {filteredSitePlans.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
              موردی مطابق فیلتر انتخاب‌شده یافت نشد.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredSitePlans.map((item) => {
                const { plan, asset, state, used, remaining, ratio, nextDue, daysRemaining } = item;
                const unitLabel = plan.unit === 'km' ? 'کیلومتر' : 'ساعت';
                const meterUnit = getAssetMeterUnit(asset, plan.unit);
                const progressPct = Math.min(100, Math.round(ratio * 100));
                const isSelected = selectedPlanIds.includes(plan.id);

                return (
                  <div
                    key={plan.id}
                    className={`p-4 rounded-2xl border flex flex-col justify-between gap-4 transition ${
                      isSelected
                        ? 'bg-cyan-950/20 border-cyan-500/50'
                        : state === 'overdue'
                        ? 'bg-slate-900 border-red-500/40'
                        : state === 'due'
                        ? 'bg-slate-900 border-amber-500/35'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Header row */}
                      <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleSelectPlan(plan.id)}
                            className="mt-1 p-0.5 text-slate-400 hover:text-cyan-400 cursor-pointer shrink-0"
                            title="انتخاب برای چاپ گروهی برگ سرویسکار"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-cyan-400" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-cyan-400 font-mono tabular-nums">
                              <span>{plan.equipmentId}</span>
                              <span className="text-slate-600" aria-hidden="true">·</span>
                              <span>هر {plan.interval.toLocaleString()} {unitLabel}</span>
                              {plan.assignedTechnician && (
                                <>
                                  <span className="text-slate-600" aria-hidden="true">·</span>
                                  <span className="font-sans text-[11px] text-teal-300 font-semibold">
                                    {plan.assignedTechnician}
                                  </span>
                                </>
                              )}
                            </div>
                            <h3 className="text-sm font-bold text-white mt-0.5 truncate">
                              {plan.title ? `${plan.title} — ` : ''}
                              {asset?.name || `دستگاه کد ${plan.equipmentId}`}
                            </h3>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              راننده: {asset?.driverName || 'نامشخص'} · شاسی:{' '}
                              <span className="font-mono">{asset?.chassisNumber || '-'}</span>
                            </p>
                          </div>
                        </div>

                        <div className="text-left shrink-0">
                          <span
                            className={`text-xs font-bold ${
                              state === 'overdue'
                                ? 'text-red-400'
                                : state === 'due'
                                ? 'text-amber-400'
                                : state === 'ok'
                                ? 'text-emerald-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {state === 'overdue' && 'عقب‌افتاده (فوری)'}
                            {state === 'due' && 'نزدیک سررسید'}
                            {state === 'ok' && 'به‌موقع'}
                            {state === 'unknown' && 'بدون کنتور پایه'}
                          </span>
                          {asset && (
                            <div className="text-[11px] font-mono tabular-nums text-slate-300 mt-0.5">
                              کنتور: {asset.runningHours.toLocaleString()} {meterUnit}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Scheduled Date Badge if set */}
                      {plan.scheduledDate && (
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px]">
                          <span className="flex items-center gap-1.5 text-slate-300">
                            <Calendar className="w-3.5 h-3.5 text-amber-400" />
                            <span>تاریخ هدف سرویس:</span>
                            <strong className="font-mono text-white">
                              {formatPersianDateDisplay(plan.scheduledDate)}
                            </strong>
                          </span>
                          {daysRemaining !== null && (
                            <span
                              className={`font-bold ${
                                daysRemaining <= 0
                                  ? 'text-red-400'
                                  : daysRemaining <= (plan.alertBeforeDays ?? 3)
                                  ? 'text-amber-300'
                                  : 'text-teal-300'
                              }`}
                            >
                              {daysRemaining === 0
                                ? 'سررسید امروز!'
                                : daysRemaining < 0
                                ? `${Math.abs(daysRemaining)} روز گذشته`
                                : `${daysRemaining} روز مانده`}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Progress & Meters */}
                      <div className="space-y-1.5 text-xs tabular-nums">
                        <div className="flex items-center justify-between text-[11px] text-slate-300">
                          <span>
                            آخرین سرویس:{' '}
                            <strong className="font-mono text-white">
                              {plan.lastMeter != null ? `${plan.lastMeter.toLocaleString()} ${meterUnit}` : 'ثبت نشده'}
                            </strong>
                            {plan.lastDate && (
                              <span className="text-slate-400 mr-1.5">
                                ({formatPersianDateDisplay(plan.lastDate)})
                              </span>
                            )}
                          </span>
                          <span>
                            {remaining != null ? (
                              remaining <= 0 ? (
                                <strong className="text-red-400 font-mono">
                                  {Math.abs(remaining).toLocaleString()} {meterUnit} گذشته
                                </strong>
                              ) : (
                                <strong className="text-cyan-300 font-mono">
                                  {remaining.toLocaleString()} {meterUnit} مانده
                                </strong>
                              )
                            ) : (
                              <span className="text-slate-500">نیازمند ثبت اولیه</span>
                            )}
                          </span>
                        </div>

                        <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              state === 'overdue'
                                ? 'bg-red-500'
                                : state === 'due'
                                ? 'bg-amber-500'
                                : state === 'ok'
                                ? 'bg-emerald-500'
                                : 'bg-slate-700'
                            }`}
                            style={{ width: `${state === 'unknown' ? 0 : Math.max(4, progressPct)}%` }}
                          />
                        </div>

                        {nextDue != null && used != null && (
                          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                            <span>کارکرد از سرویس قبل: {used.toLocaleString()} {meterUnit}</span>
                            <span>موعد بعدی: {nextDue.toLocaleString()} {meterUnit}</span>
                          </div>
                        )}
                      </div>

                      {/* Tasks List */}
                      <ul className="space-y-1 text-xs text-slate-300 border-t border-slate-800/80 pt-2.5">
                        {plan.tasks.map((t, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-cyan-400 font-mono text-[11px] mt-0.5">•</span>
                            <span>{t.fa}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Footer Actions: Print Dispatch Sheet, Edit Schedule, Delete, Record Service */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePrintDispatchSheets([item])}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-amber-300 border border-white/[0.08] text-[11px] font-semibold transition cursor-pointer"
                          title="پرینت برگ سرویسکار برای این دستگاه"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>پرینت سرویسکار</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditSitePlanModal(item)}
                          className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-cyan-300 border border-white/[0.08] transition cursor-pointer"
                          title="ویرایش و زمان‌بندی سرویس"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({
                              kind: 'sitePlan',
                              id: plan.id,
                              label: `برنامه سرویس ${plan.equipmentId} (هر ${plan.interval} ${unitLabel})`
                            })
                          }
                          className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-red-950/60 text-slate-400 hover:text-red-400 border border-white/[0.08] transition cursor-pointer"
                          title="حذف برنامه سرویس"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {asset && (
                        <button
                          type="button"
                          onClick={() => openRecordServiceModal(item)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span>ثبت انجام سرویس</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: Custom PM Tasks Cards */
        <div className="space-y-4">
          {preventiveTasks.map((task) => (
            <div
              key={task.id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm space-y-4"
            >
              {/* Top row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/80">
                    {task.taskCode}
                  </span>
                  <h3 className="text-sm font-bold text-white">{task.title}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {task.status === 'overdue' && (
                    <span className="text-red-400 font-bold">موعد گذشته (فوری)</span>
                  )}
                  {task.status === 'scheduled' && (
                    <span className="text-cyan-300 font-medium">برنامه‌ریزی شده</span>
                  )}
                  {task.status === 'completed' && (
                    <span className="text-emerald-400 font-bold">تکمیل شده</span>
                  )}
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-400 font-medium">
                    مسئول: <strong className="text-slate-200">{task.technician}</strong>
                  </span>

                  <button
                    type="button"
                    onClick={() => handlePrintCustomTask(task)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-amber-300 border border-white/[0.08] text-[11px] font-semibold cursor-pointer"
                  >
                    <Printer className="w-3 h-3" />
                    <span>پرینت</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditTaskModal(task)}
                    className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-cyan-300 border border-white/[0.08] cursor-pointer"
                    title="ویرایش چک‌لیست"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteConfirm({
                        kind: 'customTask',
                        id: task.id,
                        label: `${task.taskCode}: ${task.title}`
                      })
                    }
                    className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-red-950/60 text-slate-400 hover:text-red-400 border border-white/[0.08] cursor-pointer"
                    title="حذف چک‌لیست"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Asset info & due date */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">دستگاه:</span>
                  <span className="font-bold text-slate-200">{task.assetName}</span>
                  <span className="font-mono text-cyan-400 text-[11px]">({task.assetCode})</span>
                </div>

                <div className="flex items-center gap-4">
                  {task.frequencyType === 'calendar' ? (
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                      <span>دوره: هر {task.intervalDays} روز</span>
                      {task.nextDueDate && (
                        <span className="text-amber-300 mr-2">موعد: {task.nextDueDate}</span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-cyan-400" />
                      <span>دوره: هر {task.intervalHours} ساعت</span>
                      {task.nextDueHours && (
                        <span className="text-amber-300 mr-2">در ساعت: {task.nextDueHours}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive Checklist */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-cyan-400" />
                  آیتم‌های چک‌لیست بازرسی و آزمون نت:
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {task.checklist.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-slate-200 flex-1 leading-relaxed">{item.text}</span>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateChecklistItem(task.id, item.id, 'pass')}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition cursor-pointer ${
                            item.status === 'pass'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-800 text-slate-400 hover:text-emerald-400'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>تایید</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => updateChecklistItem(task.id, item.id, 'warn')}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition cursor-pointer ${
                            item.status === 'warn'
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-800 text-slate-400 hover:text-amber-400'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3" />
                          <span>هشدار</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => updateChecklistItem(task.id, item.id, 'fail')}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition cursor-pointer ${
                            item.status === 'fail'
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-800 text-slate-400 hover:text-red-400'
                          }`}
                        >
                          <XCircle className="w-3 h-3" />
                          <span>رد</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Record Site PM Service */}
      {serviceTarget && serviceTarget.asset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-800">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-cyan-400" />
                  ثبت انجام سرویس دوره‌ای ({serviceTarget.plan.interval.toLocaleString()}{' '}
                  {serviceTarget.plan.unit === 'km' ? 'کیلومتری' : 'ساعته'})
                </h2>
                <p className="text-[11px] text-cyan-400 mt-0.5">
                  {serviceTarget.asset.name} ({serviceTarget.asset.code})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setServiceTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRecordedService} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  تایید موارد انجام‌شده سرویس:
                </label>
                <div className="space-y-1.5 bg-slate-950 border border-slate-800 rounded-xl p-3">
                  {serviceTarget.plan.tasks.map((t, idx) => {
                    const checked = checkedTaskIndexes.includes(idx);
                    return (
                      <label key={idx} className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setCheckedTaskIndexes((prev) =>
                              checked ? prev.filter((i) => i !== idx) : [...prev, idx]
                            )
                          }
                          className="accent-cyan-500 rounded"
                        />
                        <span>{t.fa}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1 flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                    <span>کارکرد زمان سرویس *</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={serviceMeter}
                    onChange={(e) => setServiceMeter(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">تاریخ انجام *</label>
                  <input
                    type="date"
                    required
                    value={serviceDate}
                    onChange={(e) => setServiceDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">تکنسین / سرویس‌کار</label>
                  <input
                    type="text"
                    value={serviceTech}
                    onChange={(e) => setServiceTech(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-emerald-400" />
                  <span>روغن و فیلترهای مصرفی (کسر خودکار از انبار و ثبت در هزینه نت):</span>
                </label>
                <div className="max-h-40 overflow-y-auto space-y-1.5 bg-slate-950 border border-slate-800 rounded-xl p-2.5">
                  {spareParts.map((sp) => {
                    const sel = selectedParts.find((p) => p.partId === sp.id);
                    return (
                      <div key={sp.id} className="flex items-center justify-between gap-2 text-xs py-1">
                        <label className="flex items-center gap-2 text-slate-200 cursor-pointer min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={Boolean(sel)}
                            onChange={() => handleToggleServicePart(sp.id)}
                            className="accent-cyan-500"
                          />
                          <span className="truncate">{sp.name}</span>
                          <span className="text-[11px] font-mono text-slate-400 shrink-0">
                            (موجودی: {sp.stockQuantity} {sp.unit})
                          </span>
                        </label>
                        {sel && (
                          <input
                            type="number"
                            min={1}
                            max={Math.max(1, sp.stockQuantity)}
                            value={sel.quantity}
                            onChange={(e) => handlePartQuantityChange(sp.id, Number(e.target.value))}
                            className="w-16 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-center font-mono text-xs text-cyan-300"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">یادداشت فنی سرویس‌کار</label>
                <textarea
                  rows={2}
                  value={serviceNotes}
                  onChange={(e) => setServiceNotes(e.target.value)}
                  placeholder="مثال: تعویض روغن بهران ۱۵W40 (۲۴ لیتر) + فیلتر روغن و آبگیر گازوئیل انجام شد."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                >
                  تایید و ثبت نهایی سرویس
                </button>
                <button
                  type="button"
                  onClick={() => setServiceTarget(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Schedule / Edit Site PM Plan (نوع سرویس، زمان انجام، سرویسکار و آستانه هشدار) */}
      {isSitePlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 text-cyan-400" />
                {editingSitePlan
                  ? `ویرایش زمان‌بندی سرویس (${editingSitePlan.equipmentId})`
                  : 'تعریف و زمان‌بندی سرویس جدید برای ماشین‌آلات'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsSitePlanModalOpen(false);
                  setEditingSitePlan(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSitePlan} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">دستگاه مورد نظر *</label>
                  <select
                    value={planAssetCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      setPlanAssetCode(code);
                      const a = assetByCode.get(code);
                      if (a && !editingSitePlan) {
                        const u = getAssetMeterUnit(a);
                        setPlanUnit(u);
                        setPlanLastMeter(String(a.runningHours));
                        setPlanScheduledMeter(String(a.runningHours + planInterval));
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    {assets.map((a) => (
                      <option key={a.id} value={a.code}>
                        {a.name} ({a.code}) - کارکرد: {a.runningHours}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">عنوان سرویس (اختیاری)</label>
                  <input
                    type="text"
                    placeholder="مثال: سرویس کامل موتور و فیلترهای ۲۵۰ ساعته"
                    value={planTitle}
                    onChange={(e) => setPlanTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">بازه تناوب سرویس *</label>
                  <input
                    type="number"
                    required
                    min={10}
                    value={planInterval}
                    onChange={(e) => setPlanInterval(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">واحد شمارش</label>
                  <select
                    value={planUnit}
                    onChange={(e) => setPlanUnit(e.target.value as 'h' | 'km')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="h">ساعت کارکرد (h)</option>
                    <option value="km">کیلومتر پیمایش (km)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">کنتور آخرین سرویس</label>
                  <input
                    type="number"
                    min={0}
                    value={planLastMeter}
                    onChange={(e) => setPlanLastMeter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">کنتور هدف بعدی</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="خودکار"
                    value={planScheduledMeter}
                    onChange={(e) => setPlanScheduledMeter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">تاریخ هدف انجام سرویس</label>
                  <input
                    type="date"
                    value={planScheduledDate}
                    onChange={(e) => setPlanScheduledDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">سرویسکار مسئول</label>
                  <input
                    type="text"
                    list="omk-tech-list"
                    value={planTechnician}
                    onChange={(e) => setPlanTechnician(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  />
                  <datalist id="omk-tech-list">
                    {technicianChoices.map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">اولویت سرویس</label>
                  <select
                    value={planPriority}
                    onChange={(e) => setPlanPriority(e.target.value as 'critical' | 'high' | 'normal')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="critical">بحرانی / فوری</option>
                    <option value="high">بالا</option>
                    <option value="normal">عادی</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/70 border border-amber-500/25">
                <div>
                  <label className="block text-[11px] text-amber-300 mb-1">
                    هشدار خودکار ({planUnit === 'km' ? 'کیلومتر' : 'ساعت'} قبل از سررسید):
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={planAlertBeforeMeter}
                    onChange={(e) => setPlanAlertBeforeMeter(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-amber-300 mb-1">
                    هشدار تقویمی (روز مانده به تاریخ هدف):
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={planAlertBeforeDays}
                    onChange={(e) => setPlanAlertBeforeDays(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  موارد چک‌لیست عملیات سرویسکار (هر مورد در یک خط):
                </label>
                <textarea
                  rows={4}
                  required
                  value={planTasksText}
                  onChange={(e) => setPlanTasksText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                >
                  {editingSitePlan ? 'ذخیره تغییرات زمان‌بندی سرویس' : 'ثبت در تابلوی سرویس'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsSitePlanModalOpen(false);
                    setEditingSitePlan(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Custom PM Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <CalendarCheck2 className="w-4 h-4 text-cyan-400" />
                {editingTask ? `ویرایش برنامه PM (${editingTask.taskCode})` : 'تعریف برنامه نگهداری پیشگیرانه جدید (PM)'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingTask(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">دستگاه مورد نظر *</label>
                <select
                  required
                  value={newAssetId}
                  onChange={(e) => setNewAssetId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                >
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">عنوان برنامه PM *</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: بازرسی ماهانه پمپ هیدرولیک و تعویض المنت فیلتر مکش"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">مبنای زمان‌بندی</label>
                  <select
                    value={frequencyType}
                    onChange={(e) => setFrequencyType(e.target.value as 'calendar' | 'hours')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="calendar">تقویمی (روزانه/هفتگی/ماهانه)</option>
                    <option value="hours">ساعت کارکرد کنتور دستگاه</option>
                  </select>
                </div>

                <div>
                  {frequencyType === 'calendar' ? (
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">دوره تکرار (روز):</label>
                      <input
                        type="number"
                        min="1"
                        value={intervalDays}
                        onChange={(e) => setIntervalDays(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">دوره تکرار (ساعت کارکرد):</label>
                      <input
                        type="number"
                        min="10"
                        value={intervalHours}
                        onChange={(e) => setIntervalHours(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  {frequencyType === 'calendar' ? (
                    <>
                      <label className="block text-xs text-slate-300 mb-1">تاریخ سررسید بعدی</label>
                      <input
                        type="text"
                        placeholder="مثال: 1405/09/15"
                        value={taskNextDueDate}
                        onChange={(e) => setTaskNextDueDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                      />
                    </>
                  ) : (
                    <>
                      <label className="block text-xs text-slate-300 mb-1">ساعت سررسید بعدی</label>
                      <input
                        type="number"
                        value={taskNextDueHours}
                        onChange={(e) => setTaskNextDueHours(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs"
                      />
                    </>
                  )}
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">وضعیت</label>
                  <select
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value as PreventiveTask['status'])}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                  >
                    <option value="scheduled">برنامه‌ریزی شده</option>
                    <option value="overdue">موعد گذشته (فوری)</option>
                    <option value="completed">تکمیل شده</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">تکنسین بازرس مسئول:</label>
                <input
                  type="text"
                  value={technician}
                  onChange={(e) => setTechnician(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-slate-300">موارد چک‌لیست بازرسی:</label>
                  <button
                    type="button"
                    onClick={handleAddChecklistField}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 font-bold cursor-pointer"
                  >
                    + افزودن بند جدید
                  </button>
                </div>

                <div className="space-y-2">
                  {checklistInputs.map((text, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={text}
                      onChange={(e) => handleUpdateChecklistField(idx, e.target.value)}
                      placeholder={`بند شماره ${idx + 1}...`}
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs"
                    />
                  ))}
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                >
                  {editingTask ? 'ذخیره تغییرات برنامه PM' : 'ثبت برنامه PM در تقویم'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingTask(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#121824] border border-red-500/35 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-sm font-bold text-white">تایید حذف برنامه سرویس</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              آیا از حذف <strong className="text-amber-300">«{deleteConfirm.label}»</strong> اطمینان دارید؟
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (deleteConfirm.kind === 'sitePlan') deleteSitePMPlan(deleteConfirm.id);
                  else deletePreventiveTask(deleteConfirm.id);
                  setDeleteConfirm(null);
                }}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
              >
                بله، حذف شود
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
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
