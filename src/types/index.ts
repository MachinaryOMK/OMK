export type UserRole = 
  | 'مدیر ارشد نت و نگهداری'
  | 'سرپرست فنی مکانیک'
  | 'سرپرست برق و کنترل'
  | 'تکنسین فنی نت'
  | 'اپراتور خط تولید'
  | 'راننده ماشین‌آلات سنگین'
  | 'انباردار و تدارکات'
  | 'مکانیک'
  | 'سرویسکار'
  | (string & {});

export type WorkShift = 'morning' | 'afternoon' | 'night' | 'rotation';
export type EmploymentStatus = 'active' | 'on_leave' | 'inactive';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  company: string;
  department: string;
  avatarUrl: string;
  provider: 'email' | 'google' | 'facebook';
  createdAt: string;
  personnelCode?: string;
  nationalId?: string;
  workshopLocation?: string;
  shift?: WorkShift;
  employmentStatus?: EmploymentStatus;
  leaveBalanceDays?: number;
}

export type AssetStatus = 'operational' | 'maintenance' | 'breakdown' | 'standby';
export type CriticalLevel = 'critical' | 'high' | 'medium' | 'low';

export interface CustomTechnicalSpecItem {
  id: string;
  category: 'filter' | 'belt' | 'oil' | 'other';
  label: string;
  partOrSpec: string;
  quantityOrInterval?: string;
}

export interface TechnicalServiceSpecs {
  engineModel?: string;               // مدل دقیق موتور (e.g. Doosan DL08, Volvo D13A)
  engineOilType: string;              // نوع روغن موتور e.g. "15W-40 CI-4"
  engineOilCapacity: number;          // حجم روغن موتور (لیتر)
  engineOilFilterPart: string;        // شماره فنی فیلتر روغن موتور
  engineOilChangeInterval: number;    // دوره تعویض روغن موتور (ساعت)

  fuelFilterPrimary: string;          // شماره فنی فیلتر گازوئیل اولیه / آبگیر
  fuelFilterSecondary: string;        // شماره فنی فیلتر گازوئیل ثانویه
  fuelFilterInterval: number;         // دوره تعویض فیلتر گازوئیل (ساعت)

  airFilterPrimary: string;           // شماره فنی فیلتر هواکش اصلی
  airFilterSecondary: string;         // شماره فنی فیلتر هواکش ایمنی (درونی)
  cabinAirFilterPart?: string;        // فیلتر کابین / سپراتور روغن-هوا کمپرسور

  hydraulicOilType: string;           // نوع روغن هیدرولیک e.g. "ISO VG 68"
  hydraulicOilCapacity: number;       // حجم روغن هیدرولیک تانک (لیتر)
  hydraulicFilterPart: string;        // شماره فنی فیلتر هیدرولیک برگشت و مکش
  hydraulicSuctionFilter?: string;    // شماره فنی فیلتر مکش یا پیلوت هیدرولیک
  hydraulicOilInterval: number;       // دوره تعویض روغن هیدرولیک (ساعت)

  transmissionOilType: string;        // نوع روغن گیربکس و توربین e.g. "SAE 30 TO-4"
  transmissionCapacity: number;       // حجم روغن گیربکس (لیتر)
  transmissionFilterPart: string;     // فیلتر گیربکس
  transmissionInterval: number;       // دوره تعویض روغن گیربکس (ساعت)

  differentialOilType: string;        // نوع روغن دیفرانسیل e.g. "85W-140 واسکازین"
  differentialCapacity: number;       // حجم روغن دیفرانسیل و چرخ‌ها (لیتر)

  fanBelt: string;                    // سایز و کد تسمه پروانه / فن
  alternatorBelt: string;             // سایز و کد تسمه دینام
  acBelt: string;                     // سایز و کد تسمه کولر کابین

  greaseType: string;                 // نوع گریس مصرفی پین‌ها و بوش‌ها
  dailyGreasePointsCount: number;     // تعداد نقاط گریس‌کاری روزانه
  coolantCapacity: number;            // حجم مایع خنک‌کننده رادیاتور (لیتر)
  coolantType?: string;               // نوع ضدیخ / مایع خنک‌کننده
  fuelTankCapacity?: number;          // ظرفیت باک سوخت (لیتر)
  specsSource?: string;               // منبع اطلاعات فنی (اینترنت / کاتالوگ سازنده)
  lastSpecsUpdatedAt?: string;        // تاریخ آخرین به‌روزرسانی مشخصات
  customSpecs?: CustomTechnicalSpecItem[]; // اقلام فنی سفارشی قابل افزودن و ویرایش
}

export type MachineType = 'excavator' | 'loader' | 'bulldozer' | 'grader' | 'dumptruck' | 'roller' | 'industrial';

export interface MachineryAsset {
  id: string;
  code: string;               // e.g. "EXC-PC220-01", "LDR-CAT966-02"
  name: string;               // e.g. "بیل مکانیکی کوماتسو PC220-7"
  category: string;           // e.g. "ماشین‌آلات راهسازی و خاکی", "ماشین‌آلات بارگیری"
  machineType?: MachineType;
  workshopLocation: string;   // e.g. "پروژه قطعه ۳ آزادراه تهران-شمال", "معدن چادرملو"
  manufacturer: string;       // e.g. "Komatsu", "Caterpillar", "Volvo"
  model: string;              // e.g. "PC220-7", "966G", "D155A"
  serialNumber: string;
  chassisNumber?: string;     // شماره شاسی
  plateNumber?: string;       // شماره پلاک
  engineNumber?: string;      // شماره موتور
  yearOfBuild: string;
  status: AssetStatus;
  criticalLevel: CriticalLevel;
  runningHours: number;       // ساعت کارکرد کل کنتور
  lastServiceHours: number;
  nextServiceHours: number;
  lastServiceDate: string;
  operatorInCharge: string;   // نام سرپرست ماشین‌آلات
  driverName?: string;        // نام راننده / اپراتور
  driverPhone?: string;       // شماره تماس راننده
  driverLicenseNumber?: string; // شماره گواهینامه ویژه راننده
  projectName?: string;       // نام کارگاه یا پروژه
  serviceSpecs?: TechnicalServiceSpecs; // مشخصات کامل فیلترها، روغن‌ها و تسمه‌ها
  notes: string;
}

export type OrderType = 'EM' | 'PM' | 'CM' | 'CAL'; // Emergency, Preventive, Corrective, Calibration
export type OrderPriority = 'critical' | 'high' | 'medium' | 'low';
export type OrderStatus = 'pending' | 'in_progress' | 'waiting_parts' | 'completed' | 'cancelled';

export interface UsedPart {
  partId: string;
  partCode: string;
  partName: string;
  quantity: number;
  unitCost: number;
}

export interface WorkOrder {
  id: string;
  orderNumber: string;         // e.g. "WO-2401"
  assetId: string;
  assetCode: string;
  assetName: string;
  title: string;
  description: string;
  orderType: OrderType;
  priority: OrderPriority;
  status: OrderStatus;
  assignedToName: string;
  assignedToRole: string;
  reportedBy: string;
  downtimeMinutes: number;     // زمان توقف خط
  estimatedHours: number;
  actualHours: number;
  partsUsed: UsedPart[];
  createdAt: string;
  completedAt?: string;
  technicianNotes?: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  status: 'pass' | 'fail' | 'warn' | 'pending';
  note?: string;
}

export interface PreventiveTask {
  id: string;
  taskCode: string;
  title: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  frequencyType: 'hours' | 'calendar';
  intervalHours?: number;
  intervalDays?: number;
  lastDoneHours?: number;
  lastDoneDate?: string;
  nextDueHours?: number;
  nextDueDate?: string;
  status: 'scheduled' | 'overdue' | 'completed';
  checklist: ChecklistItem[];
  technician: string;
}

export interface SparePart {
  id: string;
  code: string;               // e.g. "SP-BRG-6205"
  name: string;               // e.g. "بلبرینگ شیار عمیق 6205 2RS"
  category: string;           // e.g. "بلبرینگ و یاتاقان", "آب‌بند و کاسه‌نمد", "تجهیزات برقی"
  locationRack: string;       // e.g. "قفسه B3 - طبقه ۲"
  stockQuantity: number;
  minReorderPoint: number;    // حداقل موجودی هشدار
  unitPrice: number;          // قیمت واحد (تومان)
  unit: string;               // e.g. "عدد", "لیتر", "متر"
  supplier: string;
  lastRestockedDate: string;
}

export interface IncidentReport {
  id: string;
  reportNumber: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  workshop: string;
  operatorName: string;
  priority: 'critical' | 'high' | 'normal';
  description: string;
  isLineStopped: boolean;
  reportedAt: string;
  status: 'pending' | 'converted_to_wo' | 'resolved';
  linkedWorkOrderId?: string;
}

export interface SyncAction {
  id: string;
  timestamp: string;
  actionType: 'create' | 'update' | 'delete';
  entity:
    | 'asset'
    | 'workOrder'
    | 'preventiveTask'
    | 'sitePMPlan'
    | 'sparePart'
    | 'incident'
    | 'fuelRecord'
    | 'dailyLog'
    | 'attendance'
    | 'leaveRequest'
    | 'user'
    | 'fleetDocument'
    | 'handover'
    | 'settings';
  description: string;
  data: unknown;
}

export type SitePMStatus = 'overdue' | 'due' | 'ok' | 'unknown';

export interface SiteServicePlan {
  id: string;
  equipmentId: string;
  title?: string;
  interval: number;
  unit: string;
  tasks: { fa: string; en: string }[];
  lastMeter: number | null;
  lastDate: string | null;
  scheduledDate?: string;
  scheduledMeter?: number | null;
  assignedTechnician?: string;
  alertBeforeMeter?: number;
  alertBeforeDays?: number;
  priority?: 'critical' | 'high' | 'normal';
  lastNotes?: string;
  lastServicedBy?: string;
  lastPartsUsed?: string[];
}

export interface FuelRecord {
  id: string;
  equipmentId: string;
  equipmentName?: string;
  date: string;
  liters: number;
  type: 'issue' | 'receipt';
  note?: string;
}

export interface DailyMeterLog {
  id: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  date: string;
  meterReading: number | null;
  unit: 'h' | 'km';
  workHours: number;
  loadCount?: number;
  operator: string;
  location: string;
  idleReason?: string;
}

export type AttendanceStatus =
  | 'present'
  | 'half_day'
  | 'absent'
  | 'leave'
  | 'sick_leave'
  | 'mission';

export type LeaveType = 'annual' | 'sick' | 'emergency' | 'unpaid' | 'mission';
export type LeaveRequestStatus = 'pending' | 'approved' | 'rejected';

export interface AttendanceRecord {
  id: string;
  personnelId: string;
  personnelName: string;
  personnelCode?: string;
  role: string;
  workshopLocation: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  overtimeHours?: number;
  leaveType?: LeaveType;
  note?: string;
  recordedAt: string;
}

export interface LeaveRequest {
  id: string;
  requestNumber: string;
  personnelId: string;
  personnelName: string;
  personnelCode?: string;
  role: string;
  workshopLocation: string;
  leaveType: LeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  daysCount: number;
  status: LeaveRequestStatus;
  reason: string;
  approvedBy?: string;
  createdAt: string;
}

export interface FleetDocumentRecord {
  id: string;
  assetId: string;
  title: string;
  category: 'insurance' | 'document';
  issuer: string;
  reference: string;
  expiresAt: string;
  notes: string;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  attachmentPath?: string;
}

export interface DriverHandoverRecord {
  id: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  plateNumber: string;
  fromDriver: string;
  toDriver: string;
  workshop: string;
  meter: number;
  fuelPercent: number;
  condition: string;
  accessories: string;
  notes: string;
  createdAt: string;
}
