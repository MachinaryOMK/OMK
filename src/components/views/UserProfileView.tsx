import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  User as UserIcon,
  Mail,
  Phone,
  Briefcase,
  Building,
  ShieldCheck,
  CheckCircle2,
  Save,
  LogOut,
  Users,
  Camera,
  UserPlus,
  Pencil,
  Trash2,
  CalendarClock,
  CalendarOff,
  Search,
  Printer,
  Download,
  Check,
  X,
  AlertTriangle,
  Clock,
  MapPin
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import {
  User,
  UserRole,
  WorkShift,
  EmploymentStatus,
  AttendanceStatus,
  LeaveType,
  LeaveRequest
} from '../../types';
import {
  getTodayISODate,
  shiftISODate,
  formatPersianDate,
  calculateDaysInclusive
} from '../../utils/dateUtils';
import { usePrint } from '../../context/PrintContext';
import { compressAvatarImage } from '../../utils/imageCompression';
import avatarFleetDirector from '../../assets/images/avatar_fleet_director_1795008761098.jpg';
import avatarMechSupervisor from '../../assets/images/avatar_mech_supervisor_1795008762521.jpg';
import avatarElecSupervisor from '../../assets/images/avatar_elec_supervisor_1795008762856.jpg';
import avatarEngineerLead from '../../assets/images/avatar_engineer_lead_1795008758294.jpg';
import avatarTechMech from '../../assets/images/avatar_tech_mech_1795008758693.jpg';

export type PersonnelSubTab = 'personnel' | 'attendance' | 'leaves' | 'profile';

interface UserProfileViewProps {
  onOpenAuthModal: () => void;
  initialSubTab?: PersonnelSubTab;
}

const ROLE_OPTIONS: UserRole[] = [
  'مدیر ارشد نت و نگهداری',
  'سرپرست فنی مکانیک',
  'سرپرست برق و کنترل',
  'تکنسین فنی نت',
  'اپراتور خط تولید',
  'راننده ماشین‌آلات سنگین',
  'انباردار و تدارکات',
  'مکانیک',
  'سرویسکار'
];

const SHIFT_LABELS: Record<WorkShift, string> = {
  morning: 'شیفت روز (صبح)',
  afternoon: 'شیفت عصر',
  night: 'شیفت شب',
  rotation: 'چرخشی / اقماری'
};

const EMPLOYMENT_STATUS_LABELS: Record<EmploymentStatus, string> = {
  active: 'شاغل / فعال',
  on_leave: 'در مرخصی',
  inactive: 'غیرفعال'
};

const ATTENDANCE_STATUS_META: Record<
  AttendanceStatus,
  { label: string; badgeClass: string; printLabel: string }
> = {
  present: {
    label: 'حاضر',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    printLabel: 'حاضر'
  },
  half_day: {
    label: 'نصف روز',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    printLabel: 'نصف روز'
  },
  leave: {
    label: 'مرخصی',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    printLabel: 'مرخصی استحقاقی'
  },
  sick_leave: {
    label: 'استعلاجی',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
    printLabel: 'مرخصی استعلاجی'
  },
  mission: {
    label: 'مأموریت',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/35',
    printLabel: 'مأموریت کاری'
  },
  absent: {
    label: 'غایب',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/35',
    printLabel: 'غایب'
  }
};

const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  annual: 'مرخصی استحقاقی',
  sick: 'مرخصی استعلاجی',
  emergency: 'مرخصی اضطراری / ساعتی',
  unpaid: 'مرخصی بدون حقوق',
  mission: 'مأموریت اداری / کارگاهی'
};

const SAMPLE_AVATARS = [
  avatarFleetDirector,
  avatarMechSupervisor,
  avatarElecSupervisor,
  avatarEngineerLead,
  avatarTechMech
];

const getAvatarInitials = (fullName: string): string =>
  fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('') || '؟';

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  onOpenAuthModal,
  initialSubTab = 'personnel'
}) => {
  const {
    currentUser,
    cloudUser,
    isLocallyAuthenticated,
    updateProfile,
    addPersonnel,
    updatePersonnel,
    deletePersonnel,
    setLocalPin,
    logout,
    users,
    personnelSyncError
  } = useAuth();

  const {
    activeWorkshop,
    activeProject,
    availableWorkshops,
    attendanceRecords,
    leaveRequests,
    upsertAttendanceRecord,
    bulkMarkAttendance,
    deleteAttendanceRecord,
    addLeaveRequest,
    updateLeaveRequestStatus,
    deleteLeaveRequest,
    customJobTitles,
    addCustomJobTitle
  } = useOfflineSync();
  const { openPrintPreview } = usePrint();

  const [activeSubTab, setActiveSubTab] = useState<PersonnelSubTab>(initialSubTab);

  useEffect(() => {
    setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  // Shared toast / banner feedback
  const [toastMessage, setToastMessage] = useState<{ text: string; tone?: 'success' | 'error' } | null>(null);
  const showToast = (text: string, tone: 'success' | 'error' = 'success') => {
    setToastMessage({ text, tone });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // ---------------- TAB 1: Personnel CRUD State ----------------
  const [personnelSearch, setPersonnelSearch] = useState('');
  const [personnelRoleFilter, setPersonnelRoleFilter] = useState<string>('all');
  const [personnelWorkshopFilter, setPersonnelWorkshopFilter] = useState<string>('all');

  const [isPersonnelModalOpen, setIsPersonnelModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<User | null>(null);
  const [personForm, setPersonForm] = useState<{
    fullName: string;
    personnelCode: string;
    nationalId: string;
    email: string;
    phone: string;
    role: UserRole;
    department: string;
    workshopLocation: string;
    shift: WorkShift;
    employmentStatus: EmploymentStatus;
    leaveBalanceDays: number;
    avatarUrl: string;
  }>({
    fullName: '',
    personnelCode: '',
    nationalId: '',
    email: '',
    phone: '',
    role: 'تکنسین فنی نت',
    department: 'واحد نگهداری و تعمیرات (CMMS)',
    workshopLocation: activeWorkshop,
    shift: 'morning',
    employmentStatus: 'active',
    leaveBalanceDays: 26,
    avatarUrl: SAMPLE_AVATARS[4]
  });
  const [newJobTitle, setNewJobTitle] = useState('');
  const [personPin, setPersonPin] = useState('');
  const roleOptions = useMemo(
    () => Array.from(new Set([...ROLE_OPTIONS, ...customJobTitles])),
    [customJobTitles]
  );

  const handleAddJobTitle = () => {
    const cleanTitle = newJobTitle.trim();
    if (!addCustomJobTitle(cleanTitle)) {
      showToast('عنوان شغلی خالی یا تکراری است.', 'error');
      return;
    }
    setPersonForm((previous) => ({ ...previous, role: cleanTitle as UserRole }));
    setNewJobTitle('');
    showToast(`عنوان شغلی «${cleanTitle}» ثبت شد.`);
  };

  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<
    | { kind: 'person'; id: string; label: string }
    | { kind: 'attendance'; id: string; label: string }
    | { kind: 'leave'; id: string; label: string }
    | null
  >(null);

  // ---------------- TAB 2: Attendance State ----------------
  const [attendanceDate, setAttendanceDate] = useState<string>(getTodayISODate());
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [attendanceWorkshopFilter, setAttendanceWorkshopFilter] = useState<string>('all');

  // ---------------- TAB 3: Leave State ----------------
  const [leaveFilterStatus, setLeaveFilterStatus] = useState<string>('all');
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [printableLeave, setPrintableLeave] = useState<LeaveRequest | null>(null);
  const [leaveForm, setLeaveForm] = useState<{
    personnelId: string;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
  }>({
    personnelId: users[0]?.id || '',
    leaveType: 'annual',
    startDate: getTodayISODate(),
    endDate: getTodayISODate(),
    reason: ''
  });

  // ---------------- TAB 4: My Profile Form State ----------------
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('مدیر ارشد نت و نگهداری');
  const [company, setCompany] = useState('');
  const [department, setDepartment] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarError, setAvatarError] = useState(false);
  const profilePhotoInputRef = useRef<HTMLInputElement>(null);
  const personnelPhotoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName);
      setEmail(currentUser.email);
      setPhone(currentUser.phone);
      setRole(currentUser.role);
      setCompany(currentUser.company);
      setDepartment(currentUser.department);
      setAvatarUrl(currentUser.avatarUrl || '');
      setAvatarError(false);
    }
  }, [currentUser]);

  // Filtered Personnel
  const filteredPersonnel = useMemo(() => {
    const q = personnelSearch.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        (u.personnelCode || '').toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q);
      const matchesRole = personnelRoleFilter === 'all' || u.role === personnelRoleFilter;
      const matchesWorkshop =
        personnelWorkshopFilter === 'all' || u.workshopLocation === personnelWorkshopFilter;
      return matchesSearch && matchesRole && matchesWorkshop;
    });
  }, [users, personnelSearch, personnelRoleFilter, personnelWorkshopFilter]);

  // Attendance rows for selected date
  const attendanceDayMap = useMemo(() => {
    const map = new Map<string, (typeof attendanceRecords)[number]>();
    attendanceRecords
      .filter((r) => r.date === attendanceDate)
      .forEach((r) => map.set(r.personnelId, r));
    return map;
  }, [attendanceRecords, attendanceDate]);

  const filteredAttendanceUsers = useMemo(() => {
    const q = attendanceSearch.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        (u.personnelCode || '').toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q);
      const matchesWorkshop =
        attendanceWorkshopFilter === 'all' || u.workshopLocation === attendanceWorkshopFilter;
      return matchesSearch && matchesWorkshop;
    });
  }, [users, attendanceSearch, attendanceWorkshopFilter]);

  const attendanceSummary = useMemo(() => {
    let present = 0;
    let leave = 0;
    let mission = 0;
    let absent = 0;
    let totalOvertime = 0;
    users.forEach((u) => {
      const rec = attendanceDayMap.get(u.id);
      if (!rec) return;
      if (rec.status === 'present' || rec.status === 'half_day') present++;
      else if (rec.status === 'leave' || rec.status === 'sick_leave') leave++;
      else if (rec.status === 'mission') mission++;
      else if (rec.status === 'absent') absent++;
      totalOvertime += Number(rec.overtimeHours || 0);
    });
    return {
      total: users.length,
      recorded: attendanceDayMap.size,
      present,
      leave,
      mission,
      absent,
      totalOvertime
    };
  }, [users, attendanceDayMap]);

  // Filtered Leave Requests
  const filteredLeaveRequests = useMemo(() => {
    return leaveRequests.filter(
      (l) => leaveFilterStatus === 'all' || l.status === leaveFilterStatus
    );
  }, [leaveRequests, leaveFilterStatus]);

  // CSV Export helper
  const downloadCSV = (filename: string, rows: string[][]) => {
    const csvContent =
      '\uFEFF' +
      rows
        .map((row) => row.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}-${attendanceDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Personnel modal handlers
  const openAddPersonnelModal = () => {
    setEditingPerson(null);
    setPersonPin('');
    setPersonForm({
      fullName: '',
      personnelCode: `OMK-${101 + users.length}`,
      nationalId: '',
      email: '',
      phone: '',
      role: 'تکنسین فنی نت',
      department: 'واحد نگهداری و تعمیرات (CMMS)',
      workshopLocation: activeWorkshop,
      shift: 'morning',
      employmentStatus: 'active',
      leaveBalanceDays: 26,
      avatarUrl: SAMPLE_AVATARS[users.length % SAMPLE_AVATARS.length]
    });
    setIsPersonnelModalOpen(true);
  };

  const openEditPersonnelModal = (person: User) => {
    setEditingPerson(person);
    setPersonPin('');
    setPersonForm({
      fullName: person.fullName,
      personnelCode: person.personnelCode || '',
      nationalId: person.nationalId || '',
      email: person.email,
      phone: person.phone,
      role: person.role,
      department: person.department,
      workshopLocation: person.workshopLocation || activeWorkshop,
      shift: person.shift || 'morning',
      employmentStatus: person.employmentStatus || 'active',
      leaveBalanceDays: person.leaveBalanceDays ?? 24,
      avatarUrl: person.avatarUrl || ''
    });
    setIsPersonnelModalOpen(true);
  };

  const handleSubmitPersonnelModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = personPin.trim();
    if (cleanPin && !/^\d{5,12}$/.test(cleanPin)) {
      showToast('PIN محلی باید بین ۵ تا ۱۲ رقم باشد.', 'error');
      return;
    }
    if (editingPerson) {
      const updated = updatePersonnel(editingPerson.id, {
        fullName: personForm.fullName.trim(),
        personnelCode: personForm.personnelCode.trim(),
        nationalId: personForm.nationalId.trim() || undefined,
        email: personForm.email.trim(),
        phone: personForm.phone.trim(),
        role: personForm.role,
        department: personForm.department.trim(),
        workshopLocation: personForm.workshopLocation.trim(),
        shift: personForm.shift,
        employmentStatus: personForm.employmentStatus,
        leaveBalanceDays: Number(personForm.leaveBalanceDays) || 0,
        avatarUrl: personForm.avatarUrl
      });
      if (!updated) {
        showToast('تغییر این حساب مجاز نیست.', 'error');
        return;
      }
      if (cleanPin) {
        const pinResult = await setLocalPin(
          editingPerson.id,
          cleanPin,
          personForm.personnelCode.trim()
        );
        if (!pinResult.success) {
          setIsPersonnelModalOpen(false);
          showToast(`مشخصات ذخیره شد؛ تنظیم PIN ناموفق بود: ${pinResult.error}`, 'error');
          return;
        }
      }
      setIsPersonnelModalOpen(false);
      showToast(`مشخصات «${personForm.fullName}» با موفقیت ویرایش شد.`);
    } else {
      const res = addPersonnel({
        fullName: personForm.fullName,
        personnelCode: personForm.personnelCode,
        nationalId: personForm.nationalId,
        email: personForm.email,
        phone: personForm.phone,
        role: personForm.role,
        department: personForm.department,
        workshopLocation: personForm.workshopLocation,
        shift: personForm.shift,
        employmentStatus: personForm.employmentStatus,
        leaveBalanceDays: Number(personForm.leaveBalanceDays) || 26,
        avatarUrl: personForm.avatarUrl
      });
      if (!res.success) {
        showToast(res.error || 'خطا در افزودن پرسنل', 'error');
        return;
      }
      if (cleanPin && res.user) {
        const pinResult = await setLocalPin(
          res.user.id,
          cleanPin,
          res.user.personnelCode
        );
        if (!pinResult.success) {
          setIsPersonnelModalOpen(false);
          showToast(`پرسنل ذخیره شد؛ تنظیم PIN ناموفق بود: ${pinResult.error}`, 'error');
          return;
        }
      }
      setIsPersonnelModalOpen(false);
      showToast(`پرسنل جدید «${personForm.fullName}» به سامانه اضافه شد.`);
    }
  };

  // Attendance Handlers
  const handleStatusChange = (person: User, status: AttendanceStatus) => {
    const existing = attendanceDayMap.get(person.id);
    const isWorking = status === 'present' || status === 'half_day' || status === 'mission';
    upsertAttendanceRecord({
      personnelId: person.id,
      personnelName: person.fullName,
      personnelCode: person.personnelCode,
      role: person.role,
      workshopLocation: person.workshopLocation || activeWorkshop,
      date: attendanceDate,
      status,
      checkIn: isWorking ? existing?.checkIn || '07:00' : '',
      checkOut:
        status === 'present' || status === 'mission'
          ? existing?.checkOut || '16:00'
          : status === 'half_day'
          ? existing?.checkOut || '12:00'
          : '',
      overtimeHours: existing?.overtimeHours ?? 0,
      note: existing?.note || ''
    });
  };

  const handleFieldChange = (
    person: User,
    patch: Partial<{ checkIn: string; checkOut: string; overtimeHours: number; note: string }>
  ) => {
    const existing = attendanceDayMap.get(person.id);
    upsertAttendanceRecord({
      personnelId: person.id,
      personnelName: person.fullName,
      personnelCode: person.personnelCode,
      role: person.role,
      workshopLocation: person.workshopLocation || activeWorkshop,
      date: attendanceDate,
      status: existing?.status || 'present',
      checkIn: patch.checkIn !== undefined ? patch.checkIn : existing?.checkIn ?? '07:00',
      checkOut: patch.checkOut !== undefined ? patch.checkOut : existing?.checkOut ?? '16:00',
      overtimeHours:
        patch.overtimeHours !== undefined ? patch.overtimeHours : existing?.overtimeHours ?? 0,
      note: patch.note !== undefined ? patch.note : existing?.note ?? ''
    });
  };

  const handleBulkMarkPresent = () => {
    const activeStaff = filteredAttendanceUsers.filter(
      (u) => (u.employmentStatus || 'active') === 'active'
    );
    if (activeStaff.length === 0) return;
    bulkMarkAttendance(
      attendanceDate,
      activeStaff.map((u) => ({
        personnelId: u.id,
        personnelName: u.fullName,
        personnelCode: u.personnelCode,
        role: u.role,
        workshopLocation: u.workshopLocation || activeWorkshop,
        status: 'present',
        checkIn: '07:00',
        checkOut: '16:00',
        overtimeHours: 0,
        note: 'ثبت حضور گروهی شیفت'
      }))
    );
    showToast(`حضور ${activeStaff.length} نفر برای تاریخ ${formatPersianDate(attendanceDate)} ثبت شد.`);
  };

  // Leave Handlers
  const handleCreateLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const person = users.find((u) => u.id === leaveForm.personnelId) || users[0];
    if (!person || !leaveForm.reason.trim()) return;
    const daysCount = calculateDaysInclusive(leaveForm.startDate, leaveForm.endDate);
    addLeaveRequest({
      personnelId: person.id,
      personnelName: person.fullName,
      personnelCode: person.personnelCode,
      role: person.role,
      workshopLocation: person.workshopLocation || activeWorkshop,
      leaveType: leaveForm.leaveType,
      startDate: leaveForm.startDate,
      endDate: leaveForm.endDate,
      daysCount,
      reason: leaveForm.reason.trim()
    });
    setIsLeaveModalOpen(false);
    setLeaveForm({
      personnelId: users[0]?.id || '',
      leaveType: 'annual',
      startDate: getTodayISODate(),
      endDate: getTodayISODate(),
      reason: ''
    });
    showToast(`درخواست مرخصی برای «${person.fullName}» (${daysCount} روز) ثبت شد.`);
  };

  const handleApproveLeave = (req: LeaveRequest) => {
    updateLeaveRequestStatus(req.id, 'approved', currentUser?.fullName || 'مدیریت نت');
    const person = users.find((u) => u.id === req.personnelId);
    if (person && req.leaveType === 'annual') {
      const currentBal = person.leaveBalanceDays ?? 24;
      updatePersonnel(person.id, {
        leaveBalanceDays: Math.max(0, currentBal - req.daysCount)
      });
    }
    showToast(`مرخصی ${req.requestNumber} تایید و در لیست حضور و غیاب اعمال شد.`);
  };

  const handleRejectLeave = (req: LeaveRequest) => {
    updateLeaveRequestStatus(req.id, 'rejected', currentUser?.fullName || 'مدیریت نت');
    showToast(`درخواست ${req.requestNumber} رد شد.`, 'error');
  };

  // Confirm Delete Execution
  const handleConfirmDelete = () => {
    if (!deleteConfirmTarget) return;
    if (deleteConfirmTarget.kind === 'person') {
      const res = deletePersonnel(deleteConfirmTarget.id);
      if (!res.success) {
        showToast(res.error || 'حذف امکان‌پذیر نیست.', 'error');
      } else {
        showToast(`پرسنل «${deleteConfirmTarget.label}» از سامانه حذف شد.`);
      }
    } else if (deleteConfirmTarget.kind === 'attendance') {
      deleteAttendanceRecord(deleteConfirmTarget.id);
      showToast('رکورد حضور و غیاب حذف شد.');
    } else if (deleteConfirmTarget.kind === 'leave') {
      deleteLeaveRequest(deleteConfirmTarget.id);
      showToast('درخواست مرخصی حذف شد.');
    }
    setDeleteConfirmTarget(null);
  };

  // My Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = await updateProfile({
      fullName,
      email,
      phone,
      role,
      company,
      department,
      avatarUrl
    });
    showToast(
      saved
        ? 'اطلاعات پروفایل کاربری با موفقیت بروزرسانی شد.'
        : 'ذخیرهٔ پروفایل در فضای ابری انجام نشد؛ اتصال و مجوزهای Firebase را بررسی کنید.',
      saved ? 'success' : 'error'
    );
  };

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    setPhoto: (dataUrl: string) => void,
    resetError?: () => void
  ) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressAvatarImage(file);
      setPhoto(dataUrl);
      resetError?.();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'بارگذاری تصویر ناموفق بود.', 'error');
    }
  };

  const handlePrintPersonnelList = () => {
    openPrintPreview({
      title: 'فهرست رسمی پرسنل واحد نگهداری و تعمیرات',
      subtitle: `${activeWorkshop} · ${activeProject} · تعداد: ${filteredPersonnel.length} نفر`,
      documentCode: 'OMK-HR-LIST',
      renderContent: (printSettings) => (
        <div className="space-y-4 text-slate-900 text-xs">
          <table className="w-full text-right border border-slate-300 text-[11px]">
            <thead className="bg-slate-200">
              <tr>
                <th className="p-2 border border-slate-300">ردیف</th>
                <th className="p-2 border border-slate-300">کد پرسنلی</th>
                <th className="p-2 border border-slate-300">نام و نام خانوادگی</th>
                <th className="p-2 border border-slate-300">سمت و دپارتمان</th>
                <th className="p-2 border border-slate-300">کارگاه و شیفت</th>
                <th className="p-2 border border-slate-300">تلفن تماس</th>
                <th className="p-2 border border-slate-300">مانده مرخصی</th>
                <th className="p-2 border border-slate-300">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {filteredPersonnel.map((person, idx) => (
                <tr key={person.id}>
                  <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                  <td className="p-1.5 border border-slate-300 font-mono font-bold">{person.personnelCode || 'OMK-100'}</td>
                  <td className="p-1.5 border border-slate-300 font-bold">{person.fullName}</td>
                  <td className="p-1.5 border border-slate-300">
                    <div>{person.role}</div>
                    <div className="text-[10px] text-slate-500">{person.department}</div>
                  </td>
                  <td className="p-1.5 border border-slate-300">
                    {person.workshopLocation || activeWorkshop} · {SHIFT_LABELS[person.shift || 'morning']}
                  </td>
                  <td className="p-1.5 border border-slate-300 font-mono">{person.phone || '-'}</td>
                  <td className="p-1.5 border border-slate-300 font-mono text-center">{person.leaveBalanceDays ?? 24} روز</td>
                  <td className="p-1.5 border border-slate-300 font-bold">
                    {EMPLOYMENT_STATUS_LABELS[person.employmentStatus || 'active']}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {printSettings.showSignatures && (
            <div className="grid grid-cols-3 gap-6 pt-8 border-t-2 border-slate-900 text-center text-[11px]">
              <div>
                <p className="font-bold">واحد منابع انسانی و اداری</p>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <p className="font-bold">سرپرست کارگاه / نت مرکزی</p>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <p className="font-bold">مدیریت پروژه</p>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
            </div>
          )}
        </div>
      )
    });
  };

  const handlePrintAttendanceSheet = () => {
    openPrintPreview({
      title: 'کاربرگ رسمی حضور و غیاب روزانه پرسنل نت',
      subtitle: `تاریخ شیفت: ${formatPersianDate(attendanceDate)} · تعداد پرسنل: ${filteredAttendanceUsers.length} نفر`,
      documentCode: `OMK-ATT-${attendanceDate}`,
      renderContent: (printSettings) => (
        <div className="space-y-4 text-slate-900 text-xs">
          <div className="grid grid-cols-5 gap-2 p-2.5 bg-slate-100 border border-slate-300 rounded text-[11px] text-center">
            <div>حاضر: <strong className="font-mono">{attendanceSummary.present} نفر</strong></div>
            <div>مرخصی: <strong className="font-mono">{attendanceSummary.leave} نفر</strong></div>
            <div>مأموریت: <strong className="font-mono">{attendanceSummary.mission} نفر</strong></div>
            <div>غایب: <strong className="font-mono">{attendanceSummary.absent} نفر</strong></div>
            <div>اضافه‌کاری کل: <strong className="font-mono">{attendanceSummary.totalOvertime} ساعت</strong></div>
          </div>

          <table className="w-full text-right border border-slate-300 text-[11px]">
            <thead className="bg-slate-200">
              <tr>
                <th className="p-2 border border-slate-300">ردیف</th>
                <th className="p-2 border border-slate-300">کد</th>
                <th className="p-2 border border-slate-300">نام پرسنل و سمت</th>
                <th className="p-2 border border-slate-300">وضعیت تردد</th>
                <th className="p-2 border border-slate-300">ورود</th>
                <th className="p-2 border border-slate-300">خروج</th>
                <th className="p-2 border border-slate-300">اضافه‌کار</th>
                <th className="p-2 border border-slate-300">توضیحات</th>
              </tr>
            </thead>
            <tbody>
              {filteredAttendanceUsers.map((person, idx) => {
                const rec = attendanceDayMap.get(person.id);
                const st = rec?.status;
                return (
                  <tr key={person.id}>
                    <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                    <td className="p-1.5 border border-slate-300 font-mono font-bold">{person.personnelCode || '-'}</td>
                    <td className="p-1.5 border border-slate-300">
                      <span className="font-bold">{person.fullName}</span>{' '}
                      <span className="text-[10px] text-slate-600">({person.role})</span>
                    </td>
                    <td className="p-1.5 border border-slate-300 font-bold">
                      {st ? ATTENDANCE_STATUS_META[st].printLabel : 'ثبت نشده'}
                    </td>
                    <td className="p-1.5 border border-slate-300 font-mono text-center">{rec?.checkIn || '-'}</td>
                    <td className="p-1.5 border border-slate-300 font-mono text-center">{rec?.checkOut || '-'}</td>
                    <td className="p-1.5 border border-slate-300 font-mono text-center">
                      {rec?.overtimeHours ? `${rec.overtimeHours} ساعت` : '۰'}
                    </td>
                    <td className="p-1.5 border border-slate-300">{rec?.note || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {printSettings.showSignatures && (
            <div className="grid grid-cols-3 gap-6 pt-8 border-t-2 border-slate-900 text-center text-[11px]">
              <div>
                <p className="font-bold">سرپرست کارگاه / کنترل تردد</p>
                <div className="h-12 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <p className="font-bold">مسئول اداری و منابع انسانی</p>
                <div className="h-12 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <p className="font-bold">مدیریت پروژه / نت مرکزی</p>
                <div className="h-12 mt-1 border-b border-dashed border-slate-400" />
              </div>
            </div>
          )}
        </div>
      )
    });
  };

  const handlePrintLeavesList = () => {
    openPrintPreview({
      title: 'گزارش وضعیت مرخصی‌ها و مأموریت‌های پرسنل',
      subtitle: `${activeWorkshop} · ${activeProject} · تعداد: ${filteredLeaveRequests.length} درخواست`,
      documentCode: 'OMK-HR-LEAVES',
      renderContent: (printSettings) => (
        <div className="space-y-4 text-slate-900 text-xs">
          <table className="w-full text-right border border-slate-300 text-[11px]">
            <thead className="bg-slate-200">
              <tr>
                <th className="p-2 border border-slate-300">ردیف</th>
                <th className="p-2 border border-slate-300">شماره فرم</th>
                <th className="p-2 border border-slate-300">نام پرسنل</th>
                <th className="p-2 border border-slate-300">نوع مرخصی</th>
                <th className="p-2 border border-slate-300">بازه زمانی و مدت</th>
                <th className="p-2 border border-slate-300">علت / شرح درخواست</th>
                <th className="p-2 border border-slate-300">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeaveRequests.map((req, idx) => (
                <tr key={req.id}>
                  <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                  <td className="p-1.5 border border-slate-300 font-mono font-bold">{req.requestNumber}</td>
                  <td className="p-1.5 border border-slate-300">
                    <div className="font-bold">{req.personnelName}</div>
                    <div className="text-[10px] text-slate-600">{req.personnelCode || '-'} · {req.role}</div>
                  </td>
                  <td className="p-1.5 border border-slate-300 font-semibold">{LEAVE_TYPE_LABELS[req.leaveType]}</td>
                  <td className="p-1.5 border border-slate-300 font-mono">
                    {formatPersianDate(req.startDate)} تا {formatPersianDate(req.endDate)} ({req.daysCount} روز)
                  </td>
                  <td className="p-1.5 border border-slate-300">{req.reason}</td>
                  <td className="p-1.5 border border-slate-300 font-bold">
                    {req.status === 'approved' ? 'تایید شده' : req.status === 'rejected' ? 'رد شده' : 'در انتظار تایید'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {printSettings.showSignatures && (
            <div className="grid grid-cols-3 gap-6 pt-8 border-t-2 border-slate-900 text-center text-[11px]">
              <div>
                <p className="font-bold">مسئول اداری و کارگزینی</p>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <p className="font-bold">سرپرست نت و ماشین‌آلات</p>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <p className="font-bold">مدیریت کارگاه</p>
                <div className="h-10 mt-1 border-b border-dashed border-slate-400" />
              </div>
            </div>
          )}
        </div>
      )
    });
  };

  const handlePrintSingleLeave = (req: LeaveRequest) => {
    openPrintPreview({
      title: 'برگ رسمی مرخصی / مأموریت پرسنل',
      subtitle: `${req.personnelName} (${req.personnelCode || '-'})`,
      documentCode: req.requestNumber,
      renderContent: (printSettings) => (
        <div className="space-y-5 text-slate-900 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-slate-100 border border-slate-300 rounded text-[11px]">
            <div>
              <span className="text-slate-500 block">نام و نام خانوادگی:</span>
              <span className="font-bold text-slate-900">{req.personnelName}</span>
            </div>
            <div>
              <span className="text-slate-500 block">کد پرسنلی:</span>
              <span className="font-mono font-bold text-slate-900">{req.personnelCode || '-'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">سمت سازمانی:</span>
              <span className="font-bold text-slate-900">{req.role}</span>
            </div>
            <div>
              <span className="text-slate-500 block">نوع مرخصی / مأموریت:</span>
              <span className="font-bold text-slate-900">{LEAVE_TYPE_LABELS[req.leaveType]}</span>
            </div>
            <div>
              <span className="text-slate-500 block">بازه زمانی:</span>
              <span className="font-mono font-bold text-slate-900">
                {formatPersianDate(req.startDate)} تا {formatPersianDate(req.endDate)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">مدت کل و وضعیت:</span>
              <span className="font-mono font-bold text-slate-900">
                {req.daysCount} روز کاری (
                {req.status === 'approved' ? 'تایید شده' : req.status === 'rejected' ? 'رد شده' : 'در انتظار تایید'})
              </span>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 mb-1">شرح درخواست و توضیحات متقاضی:</h4>
            <div className="p-3 bg-slate-50 border border-slate-300 rounded leading-relaxed">
              {req.reason}
            </div>
          </div>

          {printSettings.showSignatures && (
            <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-slate-900 text-center text-[11px]">
              <div>
                <span className="font-bold block">امضاء متقاضی</span>
                <div className="h-12 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <span className="font-bold block">تایید سرپرست مستقیم</span>
                <div className="h-12 mt-1 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <span className="font-bold block">تایید مدیریت و اداری</span>
                <div className="h-12 mt-1 border-b border-dashed border-slate-400" />
              </div>
            </div>
          )}
        </div>
      )
    });
  };

  const isPrintModalOpen = Boolean(printableLeave);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Main View Content (hidden when Leave Print Modal is printing) */}
      <div className={isPrintModalOpen ? 'print:hidden space-y-6' : 'space-y-6'}>
        {personnelSyncError && activeSubTab === 'personnel' && (
          <p role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-200">
            {personnelSyncError}
          </p>
        )}
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl surface-card print:hidden">
          <div>
            <p className="text-[11px] font-semibold text-amber-400 mb-1">
              {activeWorkshop} · {activeProject}
            </p>
            <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-400" />
              مدیریت پرسنل، حضور و غیاب و مرخصی‌ها
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              افزودن، ویرایش و حذف پرسنل فنی و رانندگان · ثبت تردد و اضافه‌کاری روزانه · تایید و چاپ مرخصی
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddPersonnelModal}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>افزودن پرسنل جدید</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLeaveForm((prev) => ({
                  ...prev,
                  personnelId: users[0]?.id || '',
                  startDate: getTodayISODate(),
                  endDate: getTodayISODate()
                }));
                setIsLeaveModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-100 border border-white/[0.1] text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <CalendarOff className="w-4 h-4 text-teal-400" />
              <span>ثبت مرخصی</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#121824] border border-white/[0.08] print:hidden">
          {[
            {
              id: 'personnel' as PersonnelSubTab,
              label: `مدیریت پرسنل (${users.length})`,
              icon: Users
            },
            {
              id: 'attendance' as PersonnelSubTab,
              label: 'حضور و غیاب روزانه',
              icon: CalendarClock
            },
            {
              id: 'leaves' as PersonnelSubTab,
              label: `مرخصی و مأموریت (${leaveRequests.filter((l) => l.status === 'pending').length} در انتظار)`,
              icon: CalendarOff
            },
            {
              id: 'profile' as PersonnelSubTab,
              label: 'پروفایل کاربری فعال',
              icon: UserIcon
            }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 animate-fade-in print:hidden ${
              toastMessage.tone === 'error'
                ? 'bg-red-950/70 border-red-500/40 text-red-200'
                : 'bg-teal-950/70 border-teal-500/40 text-teal-200'
            }`}
          >
            {toastMessage.tone === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        )}

        {/* ==================== SUB-TAB 1: PERSONNEL CRUD ==================== */}
        {activeSubTab === 'personnel' && (
          <div className="space-y-4">
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 print:hidden">
              <div className="p-4 rounded-2xl surface-card">
                <span className="text-xs text-slate-400 block mb-1">کل پرسنل ثبت‌شده</span>
                <div className="text-2xl font-black text-white font-mono tabular-nums">
                  {users.length} <span className="text-xs font-sans text-slate-400">نفر</span>
                </div>
              </div>
              <div className="p-4 rounded-2xl surface-card">
                <span className="text-xs text-slate-400 block mb-1">پرسنل شاغل فعال</span>
                <div className="text-2xl font-black text-teal-400 font-mono tabular-nums">
                  {users.filter((u) => (u.employmentStatus || 'active') === 'active').length}{' '}
                  <span className="text-xs font-sans text-slate-400">نفر</span>
                </div>
              </div>
              <div className="p-4 rounded-2xl surface-card">
                <span className="text-xs text-slate-400 block mb-1">حاضرین تاریخ انتخاب‌شده</span>
                <div className="text-2xl font-black text-emerald-400 font-mono tabular-nums">
                  {attendanceSummary.present}{' '}
                  <span className="text-xs font-sans text-slate-400">نفر</span>
                </div>
              </div>
              <div className="p-4 rounded-2xl surface-card">
                <span className="text-xs text-slate-400 block mb-1">درخواست مرخصی در انتظار</span>
                <div className="text-2xl font-black text-amber-400 font-mono tabular-nums">
                  {leaveRequests.filter((l) => l.status === 'pending').length}{' '}
                  <span className="text-xs font-sans text-slate-400">مورد</span>
                </div>
              </div>
            </div>

            {/* Filter & Print Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5 rounded-2xl surface-card print:hidden">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
                <div className="relative">
                  <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    value={personnelSearch}
                    onChange={(e) => setPersonnelSearch(e.target.value)}
                    placeholder="جستجوی نام، کد پرسنلی، موبایل..."
                    className="w-full pr-9 pl-3 py-2 form-input-persian"
                  />
                </div>
                <select
                  value={personnelRoleFilter}
                  onChange={(e) => setPersonnelRoleFilter(e.target.value)}
                  className="w-full px-3 py-2 form-input-persian"
                >
                  <option value="all">همه سمت‌های سازمانی</option>
                  {roleOptions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <select
                  value={personnelWorkshopFilter}
                  onChange={(e) => setPersonnelWorkshopFilter(e.target.value)}
                  className="w-full px-3 py-2 form-input-persian"
                >
                  <option value="all">همه کارگاه‌ها</option>
                  {availableWorkshops.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadCSV('personnel-list', [
                      ['کد پرسنلی', 'نام و نام خانوادگی', 'سمت', 'کارگاه', 'شیفت', 'تلفن', 'ایمیل', 'مانده مرخصی', 'وضعیت'],
                      ...filteredPersonnel.map((u) => [
                        u.personnelCode || '-',
                        u.fullName,
                        u.role,
                        u.workshopLocation || activeWorkshop,
                        SHIFT_LABELS[u.shift || 'morning'],
                        u.phone,
                        u.email,
                        String(u.leaveBalanceDays ?? 24),
                        EMPLOYMENT_STATUS_LABELS[u.employmentStatus || 'active']
                      ])
                    ])
                  }
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/35 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>خروجی CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintPersonnelList}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.1] text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>چاپ لیست پرسنل</span>
                </button>
              </div>
            </div>

            {/* Print Header for Personnel Directory */}
            <div className="hidden print:block p-4 border-b-2 border-slate-900 text-center mb-4">
              <h2 className="text-lg font-black text-slate-900">فهرست رسمی پرسنل واحد نگهداری و تعمیرات OMK.CMMS</h2>
              <p className="text-xs text-slate-700 mt-1">
                {activeWorkshop} · {activeProject} · تاریخ چاپ: {new Date().toLocaleDateString('fa-IR')} · تعداد: {filteredPersonnel.length} نفر
              </p>
            </div>

            {/* Personnel Table */}
            <div className="overflow-x-auto rounded-2xl surface-card">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#0b0f17] text-slate-400 border-b border-white/[0.08] text-[11px]">
                  <tr>
                    <th className="p-3">کد پرسنلی</th>
                    <th className="p-3">نام و مشخصات تماس</th>
                    <th className="p-3">سمت و دپارتمان</th>
                    <th className="p-3">کارگاه مستقر و شیفت</th>
                    <th className="p-3">مانده مرخصی</th>
                    <th className="p-3">وضعیت شغلی</th>
                    <th className="p-3 print:hidden">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] tabular-nums">
                  {filteredPersonnel.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        پرسنلی مطابق با فیلتر جستجو یافت نشد.
                      </td>
                    </tr>
                  ) : (
                    filteredPersonnel.map((person) => {
                      const isCurrent = currentUser?.id === person.id;
                      const empStatus = person.employmentStatus || 'active';
                      return (
                        <tr key={person.id} className="hover:bg-white/[0.03] transition">
                          <td className="p-3 font-mono font-bold text-amber-300 whitespace-nowrap">
                            {person.personnelCode || 'OMK-100'}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2.5">
                              {person.avatarUrl ? (
                                <img
                                  src={person.avatarUrl}
                                  alt={person.fullName}
                                  referrerPolicy="no-referrer"
                                  className="w-8 h-8 rounded-lg object-cover border border-white/10 shrink-0 print:hidden"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-lg bg-slate-800 border border-white/10 shrink-0 print:hidden flex items-center justify-center text-[10px] font-bold text-amber-300">
                                  {getAvatarInitials(person.fullName)}
                                </div>
                              )}
                              <div>
                                <div className="font-bold text-white flex items-center gap-1.5">
                                  <span>{person.fullName}</span>
                                  {isCurrent && (
                                    <span className="text-[10px] text-teal-400 font-semibold print:hidden">
                                      (کاربر فعال)
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono">
                                  {person.phone || '-'} · {person.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="font-semibold text-slate-200">{person.role}</div>
                            <div className="text-[11px] text-slate-400">{person.department}</div>
                          </td>
                          <td className="p-3">
                            <div className="text-slate-200 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-amber-400 shrink-0 print:hidden" />
                              <span>{person.workshopLocation || activeWorkshop}</span>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {SHIFT_LABELS[person.shift || 'morning']}
                            </div>
                          </td>
                          <td className="p-3 font-mono font-bold text-teal-300">
                            {person.leaveBalanceDays ?? 24} روز
                          </td>
                          <td className="p-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                                empStatus === 'active'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                  : empStatus === 'on_leave'
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                                  : 'bg-slate-800 text-slate-400 border-slate-700'
                              }`}
                            >
                              {EMPLOYMENT_STATUS_LABELS[empStatus]}
                            </span>
                          </td>
                          <td className="p-3 print:hidden">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditPersonnelModal(person)}
                                className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-amber-500/20 text-amber-300 border border-white/[0.08] transition cursor-pointer"
                                title="ویرایش مشخصات"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteConfirmTarget({
                                    kind: 'person',
                                    id: person.id,
                                    label: person.fullName
                                  })
                                }
                                className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-red-500/20 text-red-400 border border-white/[0.08] transition cursor-pointer"
                                title="حذف پرسنل"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 2: DAILY ATTENDANCE ==================== */}
        {activeSubTab === 'attendance' && (
          <div className="space-y-4">
            {/* Date & Bulk Controls */}
            <div className="p-4 rounded-2xl surface-card space-y-3 print:hidden">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2 bg-[#0b0f17] border border-white/[0.1] rounded-xl px-3 py-1.5">
                    <span className="text-xs text-slate-400">تاریخ حضور و غیاب:</span>
                    <input
                      type="date"
                      value={attendanceDate}
                      onChange={(e) => setAttendanceDate(e.target.value || getTodayISODate())}
                      className="bg-transparent text-xs font-mono text-amber-300 focus:outline-none"
                    />
                    <span className="text-xs font-bold text-teal-300 border-r border-white/10 pr-2">
                      {formatPersianDate(attendanceDate)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setAttendanceDate(shiftISODate(attendanceDate, -1))}
                    className="px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 text-xs transition cursor-pointer"
                  >
                    روز قبل
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendanceDate(getTodayISODate())}
                    className="px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-amber-300 text-xs font-semibold transition cursor-pointer"
                  >
                    امروز
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleBulkMarkPresent}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/35 text-xs font-bold transition cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>ثبت حضور همه پرسنل فعال</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadCSV('daily-attendance', [
                        ['تاریخ', 'کد پرسنلی', 'نام و نام خانوادگی', 'سمت', 'کارگاه', 'وضعیت', 'ورود', 'خروج', 'اضافه کار (ساعت)', 'توضیحات'],
                        ...filteredAttendanceUsers.map((u) => {
                          const rec = attendanceDayMap.get(u.id);
                          return [
                            formatPersianDate(attendanceDate),
                            u.personnelCode || '-',
                            u.fullName,
                            u.role,
                            u.workshopLocation || activeWorkshop,
                            rec ? ATTENDANCE_STATUS_META[rec.status].label : 'ثبت نشده',
                            rec?.checkIn || '-',
                            rec?.checkOut || '-',
                            String(rec?.overtimeHours ?? 0),
                            rec?.note || ''
                          ];
                        })
                      ])
                    }
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-teal-300 border border-white/[0.1] text-xs font-semibold transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>اکسل / CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintAttendanceSheet}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>چاپ برگه حضور و غیاب (A4)</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    value={attendanceSearch}
                    onChange={(e) => setAttendanceSearch(e.target.value)}
                    placeholder="فیلتر بر اساس نام یا کد پرسنلی..."
                    className="w-full pr-9 pl-3 py-2 form-input-persian"
                  />
                </div>
                <select
                  value={attendanceWorkshopFilter}
                  onChange={(e) => setAttendanceWorkshopFilter(e.target.value)}
                  className="w-full px-3 py-2 form-input-persian"
                >
                  <option value="all">همه کارگاه‌ها</option>
                  {availableWorkshops.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Daily Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 print:hidden">
              <div className="p-3.5 rounded-2xl surface-card">
                <span className="text-[11px] text-slate-400 block">حاضر در کارگاه</span>
                <span className="text-xl font-black text-emerald-400 font-mono tabular-nums">
                  {attendanceSummary.present} نفر
                </span>
              </div>
              <div className="p-3.5 rounded-2xl surface-card">
                <span className="text-[11px] text-slate-400 block">مرخصی / استعلاجی</span>
                <span className="text-xl font-black text-amber-400 font-mono tabular-nums">
                  {attendanceSummary.leave} نفر
                </span>
              </div>
              <div className="p-3.5 rounded-2xl surface-card">
                <span className="text-[11px] text-slate-400 block">مأموریت کاری</span>
                <span className="text-xl font-black text-teal-400 font-mono tabular-nums">
                  {attendanceSummary.mission} نفر
                </span>
              </div>
              <div className="p-3.5 rounded-2xl surface-card">
                <span className="text-[11px] text-slate-400 block">غایب</span>
                <span className="text-xl font-black text-red-400 font-mono tabular-nums">
                  {attendanceSummary.absent} نفر
                </span>
              </div>
              <div className="p-3.5 rounded-2xl surface-card col-span-2 sm:col-span-1">
                <span className="text-[11px] text-slate-400 block">مجموع اضافه‌کاری</span>
                <span className="text-xl font-black text-white font-mono tabular-nums">
                  {attendanceSummary.totalOvertime} ساعت
                </span>
              </div>
            </div>

            {/* Official Printable Header for Daily Attendance */}
            <div className="hidden print:block p-4 border-b-2 border-slate-900 mb-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-slate-900">کاربرگ رسمی حضور و غیاب روزانه پرسنل نت</h2>
                  <p className="text-xs text-slate-700 mt-0.5">
                    {activeWorkshop} · {activeProject}
                  </p>
                </div>
                <div className="text-left text-xs font-mono">
                  <div>تاریخ شیفت: <strong>{formatPersianDate(attendanceDate)}</strong></div>
                  <div>تعداد پرسنل: <strong>{filteredAttendanceUsers.length} نفر</strong></div>
                </div>
              </div>
            </div>

            {/* Daily Attendance Sheet Table */}
            <div className="overflow-x-auto rounded-2xl surface-card">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#0b0f17] text-slate-400 border-b border-white/[0.08] text-[11px]">
                  <tr>
                    <th className="p-3">کد</th>
                    <th className="p-3">نام پرسنل و سمت</th>
                    <th className="p-3">وضعیت تردد ({formatPersianDate(attendanceDate)})</th>
                    <th className="p-3">ساعت ورود</th>
                    <th className="p-3">ساعت خروج</th>
                    <th className="p-3">اضافه‌کار (ساعت)</th>
                    <th className="p-3">توضیحات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] tabular-nums">
                  {filteredAttendanceUsers.map((person) => {
                    const rec = attendanceDayMap.get(person.id);
                    const currentStatus = rec?.status;
                    return (
                      <tr key={person.id} className="hover:bg-white/[0.03] transition">
                        <td className="p-3 font-mono font-bold text-amber-300 whitespace-nowrap">
                          {person.personnelCode || '-'}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-white">{person.fullName}</div>
                          <div className="text-[11px] text-slate-400">
                            {person.role} · {person.workshopLocation || activeWorkshop}
                          </div>
                        </td>
                        <td className="p-3">
                          {/* Interactive buttons for screen */}
                          <div className="flex flex-wrap gap-1 print:hidden">
                            {(Object.keys(ATTENDANCE_STATUS_META) as AttendanceStatus[]).map((st) => {
                              const meta = ATTENDANCE_STATUS_META[st];
                              const selected = currentStatus === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handleStatusChange(person, st)}
                                  className={`px-2 py-1 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                                    selected
                                      ? meta.badgeClass + ' font-bold'
                                      : 'bg-[#0b0f17] border-white/[0.08] text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  {meta.label}
                                </button>
                              );
                            })}
                          </div>
                          {/* Clean label for Print */}
                          <span className="hidden print:inline font-bold">
                            {currentStatus ? ATTENDANCE_STATUS_META[currentStatus].printLabel : 'ثبت نشده'}
                          </span>
                        </td>
                        <td className="p-3">
                          <input
                            type="time"
                            value={rec?.checkIn || ''}
                            onChange={(e) => handleFieldChange(person, { checkIn: e.target.value })}
                            className="px-2 py-1 rounded-lg bg-[#0b0f17] border border-white/[0.1] text-slate-100 font-mono text-xs print:hidden"
                          />
                          <span className="hidden print:inline font-mono">{rec?.checkIn || '-'}</span>
                        </td>
                        <td className="p-3">
                          <input
                            type="time"
                            value={rec?.checkOut || ''}
                            onChange={(e) => handleFieldChange(person, { checkOut: e.target.value })}
                            className="px-2 py-1 rounded-lg bg-[#0b0f17] border border-white/[0.1] text-slate-100 font-mono text-xs print:hidden"
                          />
                          <span className="hidden print:inline font-mono">{rec?.checkOut || '-'}</span>
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            min={0}
                            max={16}
                            step={0.5}
                            value={rec?.overtimeHours ?? 0}
                            onChange={(e) =>
                              handleFieldChange(person, {
                                overtimeHours: Math.max(0, Number(e.target.value) || 0)
                              })
                            }
                            className="w-16 px-2 py-1 rounded-lg bg-[#0b0f17] border border-white/[0.1] text-amber-300 font-mono text-center text-xs print:hidden"
                          />
                          <span className="hidden print:inline font-mono">
                            {rec?.overtimeHours ? `${rec.overtimeHours} ساعت` : '۰'}
                          </span>
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={rec?.note || ''}
                            onChange={(e) => handleFieldChange(person, { note: e.target.value })}
                            placeholder="توضیح شیفت یا محل..."
                            className="w-full min-w-[140px] px-2.5 py-1 rounded-lg bg-[#0b0f17] border border-white/[0.1] text-slate-200 text-xs print:hidden"
                          />
                          <span className="hidden print:inline">{rec?.note || '-'}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Print Signatures for Attendance Sheet */}
            <div className="hidden print:grid grid-cols-3 gap-6 pt-8 text-center text-xs">
              <div>
                <p className="font-bold">سرپرست کارگاه / کنترل تردد</p>
                <div className="h-12 mt-2 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <p className="font-bold">مسئول اداری و منابع انسانی</p>
                <div className="h-12 mt-2 border-b border-dashed border-slate-400" />
              </div>
              <div>
                <p className="font-bold">مدیریت پروژه / نت مرکزی</p>
                <div className="h-12 mt-2 border-b border-dashed border-slate-400" />
              </div>
            </div>

            {/* Recent Attendance Records History */}
            <div className="p-4 rounded-2xl surface-card space-y-3 print:hidden">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-teal-400" />
                  سوابق اخیر ثبت حضور و غیاب ({attendanceRecords.length} رکورد)
                </h3>
              </div>
              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-[#0b0f17] text-slate-400 text-[11px] sticky top-0">
                    <tr>
                      <th className="p-2.5">تاریخ</th>
                      <th className="p-2.5">پرسنل</th>
                      <th className="p-2.5">وضعیت</th>
                      <th className="p-2.5">ورود / خروج</th>
                      <th className="p-2.5">اضافه‌کار</th>
                      <th className="p-2.5">توضیحات</th>
                      <th className="p-2.5">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] tabular-nums">
                    {attendanceRecords.slice(0, 30).map((rec) => (
                      <tr key={rec.id} className="hover:bg-white/[0.03]">
                        <td className="p-2.5 font-mono text-slate-300">
                          {formatPersianDate(rec.date)}
                        </td>
                        <td className="p-2.5 font-semibold text-white">
                          {rec.personnelName}
                          {rec.personnelCode && (
                            <span className="font-mono text-[10px] text-slate-400 mr-1.5">
                              ({rec.personnelCode})
                            </span>
                          )}
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                              ATTENDANCE_STATUS_META[rec.status].badgeClass
                            }`}
                          >
                            {ATTENDANCE_STATUS_META[rec.status].label}
                          </span>
                        </td>
                        <td className="p-2.5 font-mono text-slate-300">
                          {rec.checkIn || '-'} تا {rec.checkOut || '-'}
                        </td>
                        <td className="p-2.5 font-mono text-amber-300">
                          {rec.overtimeHours ? `${rec.overtimeHours} ساعت` : '-'}
                        </td>
                        <td className="p-2.5 text-slate-400 max-w-xs truncate">
                          {rec.note || '-'}
                        </td>
                        <td className="p-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirmTarget({
                                kind: 'attendance',
                                id: rec.id,
                                label: `${rec.personnelName} (${formatPersianDate(rec.date)})`
                              })
                            }
                            className="p-1 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                            title="حذف رکورد"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 3: LEAVE MANAGEMENT ==================== */}
        {activeSubTab === 'leaves' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl surface-card print:hidden">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: `همه (${leaveRequests.length})` },
                  {
                    id: 'pending',
                    label: `در انتظار تایید (${leaveRequests.filter((l) => l.status === 'pending').length})`
                  },
                  {
                    id: 'approved',
                    label: `تایید شده (${leaveRequests.filter((l) => l.status === 'approved').length})`
                  },
                  {
                    id: 'rejected',
                    label: `رد شده (${leaveRequests.filter((l) => l.status === 'rejected').length})`
                  }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLeaveFilterStatus(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      leaveFilterStatus === f.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-[#0b0f17] text-slate-400 hover:text-white border border-white/[0.08]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/35 text-xs font-bold transition cursor-pointer"
                >
                  <CalendarOff className="w-3.5 h-3.5" />
                  <span>درخواست مرخصی جدید</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintLeavesList}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.1] text-xs font-semibold transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>چاپ لیست مرخصی‌ها</span>
                </button>
              </div>
            </div>

            <div className="hidden print:block p-4 border-b-2 border-slate-900 mb-3">
              <h2 className="text-lg font-black text-slate-900">گزارش وضعیت مرخصی‌ها و مأموریت‌های پرسنل</h2>
              <p className="text-xs text-slate-700 mt-1">
                {activeWorkshop} · {activeProject} · تاریخ گزارش: {new Date().toLocaleDateString('fa-IR')}
              </p>
            </div>

            <div className="overflow-x-auto rounded-2xl surface-card">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#0b0f17] text-slate-400 border-b border-white/[0.08] text-[11px]">
                  <tr>
                    <th className="p-3">شماره فرم</th>
                    <th className="p-3">نام پرسنل</th>
                    <th className="p-3">نوع مرخصی</th>
                    <th className="p-3">بازه زمانی و مدت</th>
                    <th className="p-3">علت / شرح درخواست</th>
                    <th className="p-3">وضعیت</th>
                    <th className="p-3 print:hidden">اقدامات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] tabular-nums">
                  {filteredLeaveRequests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        درخواست مرخصی در این بخش ثبت نشده است.
                      </td>
                    </tr>
                  ) : (
                    filteredLeaveRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-white/[0.03] transition">
                        <td className="p-3 font-mono font-bold text-amber-300 whitespace-nowrap">
                          {req.requestNumber}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-white">{req.personnelName}</div>
                          <div className="text-[11px] text-slate-400">
                            {req.personnelCode || '-'} · {req.role}
                          </div>
                        </td>
                        <td className="p-3 font-semibold text-slate-200">
                          {LEAVE_TYPE_LABELS[req.leaveType]}
                        </td>
                        <td className="p-3">
                          <div className="font-mono text-slate-200">
                            {formatPersianDate(req.startDate)} تا {formatPersianDate(req.endDate)}
                          </div>
                          <div className="text-[11px] text-teal-300 font-bold">
                            مدت: {req.daysCount} روز
                          </div>
                        </td>
                        <td className="p-3 text-slate-300 max-w-xs">{req.reason}</td>
                        <td className="p-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                              req.status === 'approved'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                : req.status === 'rejected'
                                ? 'bg-red-500/15 text-red-300 border-red-500/35'
                                : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                            }`}
                          >
                            {req.status === 'approved'
                              ? 'تایید شده'
                              : req.status === 'rejected'
                              ? 'رد شده'
                              : 'در انتظار تایید'}
                          </span>
                        </td>
                        <td className="p-3 print:hidden">
                          <div className="flex items-center gap-1.5">
                            {req.status === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveLeave(req)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/35 text-[11px] font-bold transition cursor-pointer"
                                >
                                  تایید
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectLeave(req)}
                                  className="px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/35 text-[11px] font-semibold transition cursor-pointer"
                                >
                                  رد
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => setPrintableLeave(req)}
                              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-amber-300 border border-white/[0.08] transition cursor-pointer"
                              title="چاپ فرم رسمی مرخصی"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteConfirmTarget({
                                  kind: 'leave',
                                  id: req.id,
                                  label: `${req.requestNumber} (${req.personnelName})`
                                })
                              }
                              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-red-500/20 text-red-400 border border-white/[0.08] transition cursor-pointer"
                              title="حذف درخواست"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 4: ACTIVE USER PROFILE ==================== */}
        {activeSubTab === 'profile' && (
          <>
            {!currentUser ? (
              <div className="p-8 text-center rounded-2xl surface-card space-y-4 max-w-md mx-auto my-8">
                <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400">
                  <UserIcon className="w-6 h-6" />
                </div>
                <h2 className="text-base font-bold text-white">شما هنوز وارد حساب کاربری نشده‌اید</h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  جهت مشاهده و ویرایش مشخصات پروفایل شخصی خود وارد سامانه شوید.
                </p>
                <button
                  onClick={onOpenAuthModal}
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                >
                  ورود یا ثبت‌نام در سامانه
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Left Column */}
                <div className="space-y-4">
                  <div className="p-5 rounded-2xl surface-card text-center space-y-3">
                    <div className="relative inline-block mx-auto">
                      {avatarUrl && !avatarError ? (
                        <img
                          src={avatarUrl}
                          alt={fullName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarError(true)}
                          className="w-24 h-24 rounded-full object-cover border-2 border-amber-500/70 shadow-lg"
                        />
                      ) : (
                        <div className="w-24 h-24 rounded-full bg-slate-800 border-2 border-amber-500/60 flex items-center justify-center text-2xl font-bold text-amber-400">
                          {getAvatarInitials(fullName)}
                        </div>
                      )}
                      <div className="absolute bottom-0 right-0 p-1.5 rounded-full bg-amber-500 text-slate-950 shadow">
                        <Camera className="w-3.5 h-3.5" />
                      </div>
                    </div>

                    <div>
                      <h2 className="text-base font-bold text-white">{fullName}</h2>
                      <p className="text-xs text-amber-400 font-medium mt-0.5">{role}</p>
                    </div>

                    <p className="text-xs text-slate-400">{company}</p>

                    <div className="pt-3 border-t border-white/[0.08]">
                      <input
                        ref={profilePhotoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) =>
                          void handlePhotoUpload(event, setAvatarUrl, () => setAvatarError(false))
                        }
                      />
                      <span className="text-[11px] text-slate-400 block mb-2.5">انتخاب تصویر پرسنلی:</span>
                      <div className="flex justify-center gap-2">
                        {SAMPLE_AVATARS.map((url, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setAvatarUrl(url);
                              setAvatarError(false);
                            }}
                            className={`rounded-full p-0.5 border-2 transition cursor-pointer ${
                              avatarUrl === url
                                ? 'border-amber-400 scale-105'
                                : 'border-transparent opacity-60 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={url}
                              alt={`تصویر ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                      <div className="mt-3 flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => profilePhotoInputRef.current?.click()}
                          className="rounded-lg border border-amber-500/30 px-3 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/10"
                        >
                          بارگذاری عکس
                        </button>
                        <button
                          type="button"
                          onClick={() => { setAvatarUrl(''); setAvatarError(false); }}
                          className="rounded-lg border border-slate-600 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5"
                        >
                          حذف عکس
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl surface-card space-y-3 text-xs">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-amber-400" />
                      حساب ابری فعال
                    </span>
                    {cloudUser ? (
                      <>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-100">{cloudUser.fullName}</p>
                          <p className="truncate text-[11px] text-slate-400" dir="ltr">
                            {cloudUser.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void logout()}
                          className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/25 text-xs font-medium transition cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>خروج از حساب‌های محلی و ابری</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenAuthModal}
                        className="w-full px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                      >
                        ورود به حساب برای همگام‌سازی
                      </button>
                    )}
                  </div>
                </div>

                {/* Right Column: Editable Form Fields */}
                <div className="md:col-span-2 p-6 rounded-2xl surface-card space-y-4">
                  <h3 className="text-sm font-bold text-white pb-3 border-b border-white/[0.08] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-teal-400" />
                    مشخصات فردی و سازمانی کاربر فعال
                  </h3>

                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        نام و نام خانوادگی:
                      </label>
                      <div className="relative">
                        <UserIcon className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full pr-9 pl-3 py-2 form-input-persian"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          آدرس ایمیل سازمانی:
                        </label>
                        <div className="relative">
                          <Mail className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full pr-9 pl-3 py-2 form-input-persian font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          شماره تماس مستقیم کارگاه:
                        </label>
                        <div className="relative">
                          <Phone className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full pr-9 pl-3 py-2 form-input-persian font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        سمت و عنوان شغلی:
                      </label>
                      <div className="relative">
                        <Briefcase className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
                        <select
                          value={role}
                          disabled
                          className="w-full pr-9 pl-3 py-2 form-input-persian disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          {roleOptions.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          نام شرکت / واحد صنعتی:
                        </label>
                        <div className="relative">
                          <Building className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
                          <input
                            type="text"
                            value={company}
                            onChange={(e) => setCompany(e.target.value)}
                            className="w-full pr-9 pl-3 py-2 form-input-persian"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          دپارتمان / بخش مستقر:
                        </label>
                        <input
                          type="text"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="w-full px-3 py-2 form-input-persian"
                        />
                      </div>
                    </div>

                    <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        کد پرسنلی:{' '}
                        <strong className="text-amber-300 font-mono">
                          {currentUser.personnelCode || 'OMK-101'}
                        </strong>{' '}
                        · عضویت:{' '}
                        <strong className="text-slate-200 font-mono tabular-nums">
                          {currentUser.createdAt}
                        </strong>
                      </span>

                      <button
                        type="submit"
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>ذخیره تغییرات پروفایل</span>
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            )}
          </>
        )}
      </div>

      {/* ==================== MODAL: ADD / EDIT PERSONNEL ==================== */}
      {isPersonnelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in print:hidden">
          <div className="relative w-full max-w-2xl rounded-2xl bg-[#121824] border border-white/10 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.08]">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                {editingPerson ? (
                  <>
                    <Pencil className="w-4 h-4 text-amber-400" />
                    <span>ویرایش مشخصات پرسنل: {editingPerson.fullName}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 text-amber-400" />
                    <span>افزودن پرسنل جدید به ناوگان و واحد نت</span>
                  </>
                )}
              </h2>
              <button
                type="button"
                onClick={() => setIsPersonnelModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPersonnelModal} className="space-y-4">
              <div className="flex flex-col items-center gap-3 pb-2">
                <input
                  ref={personnelPhotoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) =>
                    void handlePhotoUpload(event, (dataUrl) =>
                      setPersonForm((person) => ({ ...person, avatarUrl: dataUrl }))
                    )
                  }
                />
                {personForm.avatarUrl ? (
                  <img
                    src={personForm.avatarUrl}
                    alt={personForm.fullName || 'تصویر پرسنل'}
                    className="h-14 w-14 rounded-full border border-amber-500/50 object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-slate-600 bg-slate-800 font-bold text-amber-300">
                    {getAvatarInitials(personForm.fullName)}
                  </div>
                )}
                <div className="flex items-center justify-center gap-2">
                  {SAMPLE_AVATARS.map((url, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPersonForm((person) => ({ ...person, avatarUrl: url }))}
                      className={`rounded-full p-0.5 border-2 transition cursor-pointer ${
                        personForm.avatarUrl === url
                          ? 'border-amber-400 scale-105'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={url}
                        alt={`تصویر ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => personnelPhotoInputRef.current?.click()}
                    className="rounded-lg border border-amber-500/30 px-3 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/10"
                  >
                    بارگذاری عکس
                  </button>
                  <button
                    type="button"
                    onClick={() => setPersonForm((person) => ({ ...person, avatarUrl: '' }))}
                    className="rounded-lg border border-slate-600 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5"
                  >
                    حذف عکس
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">نام و نام خانوادگی *</label>
                  <input
                    type="text"
                    required
                    value={personForm.fullName}
                    onChange={(e) => setPersonForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="مثلاً: علیرضا محمدی"
                    className="w-full form-input-persian"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">کد پرسنلی *</label>
                  <input
                    type="text"
                    required
                    value={personForm.personnelCode}
                    onChange={(e) =>
                      setPersonForm((p) => ({ ...p, personnelCode: e.target.value }))
                    }
                    placeholder="OMK-106"
                    className="w-full form-input-persian font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">سمت سازمانی *</label>
                  <select
                    value={personForm.role}
                    onChange={(e) =>
                      setPersonForm((p) => ({ ...p, role: e.target.value as UserRole }))
                    }
                    className="w-full form-input-persian"
                  >
                    {roleOptions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {isLocallyAuthenticated &&
                    currentUser?.role === 'مدیر ارشد نت و نگهداری' && (
                      <div className="mt-2 flex gap-2">
                        <input
                          type="text"
                          maxLength={100}
                          value={newJobTitle}
                          onChange={(event) => setNewJobTitle(event.target.value)}
                          placeholder="تعریف عنوان شغلی جدید"
                          className="min-w-0 flex-1 form-input-persian"
                        />
                        <button
                          type="button"
                          onClick={handleAddJobTitle}
                          className="shrink-0 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                        >
                          افزودن عنوان
                        </button>
                      </div>
                    )}
                </div>
                {isLocallyAuthenticated && currentUser?.role === 'مدیر ارشد نت و نگهداری' && (
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">PIN ورود آفلاین</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={12}
                      value={personPin}
                      onChange={(event) =>
                        setPersonPin(event.target.value.replace(/\D/g, '').slice(0, 12))
                      }
                      placeholder="۵ تا ۱۲ رقم؛ خالی = بدون تغییر"
                      className="form-input-persian w-full font-mono"
                    />
                    <p className="mt-1 text-[10px] text-slate-500">
                      PIN روی همین دستگاه ذخیره می‌شود و بین دستگاه‌ها همگام نمی‌شود.
                    </p>
                  </div>
                )}
                <div>
                  <label className="block text-xs text-slate-300 mb-1">کارگاه محل خدمت *</label>
                  <select
                    value={personForm.workshopLocation}
                    onChange={(e) =>
                      setPersonForm((p) => ({ ...p, workshopLocation: e.target.value }))
                    }
                    className="w-full form-input-persian"
                  >
                    {availableWorkshops.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">شماره تماس / موبایل *</label>
                  <input
                    type="tel"
                    required
                    value={personForm.phone}
                    onChange={(e) => setPersonForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="0912..."
                    className="w-full form-input-persian font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">ایمیل سازمانی</label>
                  <input
                    type="email"
                    value={personForm.email}
                    onChange={(e) => setPersonForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="staff@omk-cmms.ir"
                    className="w-full form-input-persian font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">واحد / دپارتمان</label>
                  <input
                    type="text"
                    value={personForm.department}
                    onChange={(e) => setPersonForm((p) => ({ ...p, department: e.target.value }))}
                    className="w-full form-input-persian"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">کد ملی (اختیاری)</label>
                  <input
                    type="text"
                    value={personForm.nationalId}
                    onChange={(e) => setPersonForm((p) => ({ ...p, nationalId: e.target.value }))}
                    className="w-full form-input-persian font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">شیفت کاری</label>
                  <select
                    value={personForm.shift}
                    onChange={(e) =>
                      setPersonForm((p) => ({ ...p, shift: e.target.value as WorkShift }))
                    }
                    className="w-full form-input-persian"
                  >
                    {(Object.keys(SHIFT_LABELS) as WorkShift[]).map((s) => (
                      <option key={s} value={s}>
                        {SHIFT_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">وضعیت همکاری</label>
                    <select
                      value={personForm.employmentStatus}
                      onChange={(e) =>
                        setPersonForm((p) => ({
                          ...p,
                          employmentStatus: e.target.value as EmploymentStatus
                        }))
                      }
                      className="w-full form-input-persian"
                    >
                      {(Object.keys(EMPLOYMENT_STATUS_LABELS) as EmploymentStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {EMPLOYMENT_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">مانده مرخصی (روز)</label>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={personForm.leaveBalanceDays}
                      onChange={(e) =>
                        setPersonForm((p) => ({
                          ...p,
                          leaveBalanceDays: Math.max(0, Number(e.target.value) || 0)
                        }))
                      }
                      className="w-full form-input-persian font-mono text-center"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-white/[0.08]">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                >
                  {editingPerson ? 'ذخیره تغییرات پرسنل' : 'ثبت قطعی پرسنل جدید'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsPersonnelModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: NEW LEAVE REQUEST ==================== */}
      {isLeaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in print:hidden">
          <div className="relative w-full max-w-lg rounded-2xl bg-[#121824] border border-white/10 p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.08]">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <CalendarOff className="w-4 h-4 text-teal-400" />
                <span>ثبت درخواست مرخصی / مأموریت پرسنل</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsLeaveModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLeave} className="space-y-3.5">
              <div>
                <label className="block text-xs text-slate-300 mb-1">پرسنل متقاضی *</label>
                <select
                  value={leaveForm.personnelId}
                  onChange={(e) =>
                    setLeaveForm((p) => ({ ...p, personnelId: e.target.value }))
                  }
                  className="w-full form-input-persian"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.personnelCode || '-'}) — مانده مرخصی: {u.leaveBalanceDays ?? 24} روز
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">نوع مرخصی / مأموریت *</label>
                <select
                  value={leaveForm.leaveType}
                  onChange={(e) =>
                    setLeaveForm((p) => ({ ...p, leaveType: e.target.value as LeaveType }))
                  }
                  className="w-full form-input-persian"
                >
                  {(Object.keys(LEAVE_TYPE_LABELS) as LeaveType[]).map((lt) => (
                    <option key={lt} value={lt}>
                      {LEAVE_TYPE_LABELS[lt]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">از تاریخ *</label>
                  <input
                    type="date"
                    required
                    value={leaveForm.startDate}
                    onChange={(e) =>
                      setLeaveForm((p) => ({
                        ...p,
                        startDate: e.target.value,
                        endDate: p.endDate < e.target.value ? e.target.value : p.endDate
                      }))
                    }
                    className="w-full form-input-persian font-mono"
                  />
                  <span className="text-[10px] text-teal-400 mt-1 block">
                    {formatPersianDate(leaveForm.startDate)}
                  </span>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">تا تاریخ *</label>
                  <input
                    type="date"
                    required
                    min={leaveForm.startDate}
                    value={leaveForm.endDate}
                    onChange={(e) =>
                      setLeaveForm((p) => ({ ...p, endDate: e.target.value }))
                    }
                    className="w-full form-input-persian font-mono"
                  />
                  <span className="text-[10px] text-teal-400 mt-1 block">
                    {formatPersianDate(leaveForm.endDate)} ·{' '}
                    {calculateDaysInclusive(leaveForm.startDate, leaveForm.endDate)} روز
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">علت و توضیحات *</label>
                <textarea
                  rows={3}
                  required
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))}
                  placeholder="توضیحات درخواست مرخصی یا مأموریت..."
                  className="w-full form-input-persian"
                />
              </div>

              <div className="flex gap-2 pt-2 border-t border-white/[0.08]">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                >
                  ثبت درخواست
                </button>
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: PRINT OFFICIAL LEAVE FORM (A4) ==================== */}
      {printableLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in print-modal-overlay">
          <div className="relative w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-5 max-h-[90vh] overflow-y-auto print-modal-card">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 print:hidden">
              <span className="text-sm font-bold text-white">
                پیش‌نمایش برگه مرخصی رسمی ({printableLeave.requestNumber})
              </span>
              <button
                type="button"
                onClick={() => setPrintableLeave(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-4 p-6 rounded-xl bg-white text-slate-900 border border-slate-300 space-y-5 font-sans text-xs print:my-0 print:border-none print:p-0">
              <div className="flex justify-between items-center border-b-2 border-slate-900 pb-3">
                <div>
                  <h1 className="text-sm font-black text-slate-900">صنایع ماشین‌آلات صنعتی OMK</h1>
                  <p className="text-[11px] text-slate-600">{activeWorkshop} · {activeProject}</p>
                </div>
                <div className="text-center">
                  <h2 className="text-sm font-black text-slate-900">برگ رسمی مرخصی / مأموریت پرسنل</h2>
                  <span className="font-mono text-[11px] text-slate-600">
                    شماره سند: {printableLeave.requestNumber}
                  </span>
                </div>
                <div className="text-left font-mono text-[11px]">
                  <div>تاریخ صدور: {printableLeave.createdAt}</div>
                  <div>
                    وضعیت:{' '}
                    <strong>
                      {printableLeave.status === 'approved'
                        ? 'تایید شده'
                        : printableLeave.status === 'rejected'
                        ? 'رد شده'
                        : 'در انتظار تایید'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-slate-100 border border-slate-300 rounded">
                <div>
                  <span className="text-slate-500 block text-[11px]">نام و نام خانوادگی:</span>
                  <span className="font-bold text-slate-900">{printableLeave.personnelName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">کد پرسنلی:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {printableLeave.personnelCode || '-'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">سمت سازمانی:</span>
                  <span className="font-bold text-slate-900">{printableLeave.role}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">نوع مرخصی / مأموریت:</span>
                  <span className="font-bold text-slate-900">
                    {LEAVE_TYPE_LABELS[printableLeave.leaveType]}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">بازه زمانی:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatPersianDate(printableLeave.startDate)} تا{' '}
                    {formatPersianDate(printableLeave.endDate)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">مدت کل:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {printableLeave.daysCount} روز کاری
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">شرح درخواست و توضیحات متقاضی:</h4>
                <div className="p-3 bg-slate-50 border border-slate-300 rounded leading-relaxed">
                  {printableLeave.reason}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-slate-900 text-center text-[11px]">
                <div>
                  <span className="font-bold block">امضاء متقاضی</span>
                  <div className="h-12 mt-1 border-b border-dashed border-slate-400" />
                </div>
                <div>
                  <span className="font-bold block">تایید سرپرست مستقیم</span>
                  <div className="h-12 mt-1 border-b border-dashed border-slate-400" />
                </div>
                <div>
                  <span className="font-bold block">تایید مدیریت و اداری</span>
                  <div className="h-12 mt-1 border-b border-dashed border-slate-400" />
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-800 print:hidden">
              <button
                type="button"
                onClick={() => handlePrintSingleLeave(printableLeave)}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>پیش‌نمایش و چاپ برگه مرخصی (A4)</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintableLeave(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CONFIRM DELETE (NO window.confirm) ==================== */}
      {deleteConfirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in print:hidden">
          <div className="w-full max-w-sm rounded-2xl bg-[#121824] border border-red-500/35 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-sm font-bold text-white">تایید حذف اطلاعات</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              آیا از حذف <strong className="text-amber-300">«{deleteConfirmTarget.label}»</strong> اطمینان دارید؟ این عملیات غیرقابل بازگشت است.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition cursor-pointer"
              >
                بله، حذف شود
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmTarget(null)}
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
