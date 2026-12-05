import { MachineryAsset, WorkOrder, PreventiveTask, SparePart, IncidentReport, User } from '../types';
import { earthmovingCatalog } from './earthmovingDatabase';
import { siteFleetMachines } from './siteFleetData';
import { DEFAULT_WORKSHOP } from '../constants/site';
import workbookFleetRegistry from './workbookFleetRegistry.json';
import workbookServiceTemplates from './workbookServiceTemplates.json';
import avatarFleetDirector from '../assets/images/avatar_fleet_director_1795008761098.jpg';
import avatarMechSupervisor from '../assets/images/avatar_mech_supervisor_1795008762521.jpg';
import avatarElecSupervisor from '../assets/images/avatar_elec_supervisor_1795008762856.jpg';
import avatarEngineerLead from '../assets/images/avatar_engineer_lead_1795008758294.jpg';
import avatarTechMech from '../assets/images/avatar_tech_mech_1795008758693.jpg';

const initialStaff: User[] = [
  {
    id: 'u-1',
    personnelCode: 'OMK-101',
    fullName: 'مهندس مهدی کمالی',
    email: 'omk.machinary@gmail.com',
    phone: '09123456789',
    role: 'مدیر ارشد نت و نگهداری',
    company: 'صنایع ماشین‌آلات صنعتی OMK',
    department: 'اداره نگهداری و تعمیرات (CMMS)',
    workshopLocation: DEFAULT_WORKSHOP,
    shift: 'morning',
    employmentStatus: 'active',
    leaveBalanceDays: 24,
    avatarUrl: avatarFleetDirector,
    provider: 'google',
    createdAt: '1403/01/15'
  },
  {
    id: 'u-2',
    personnelCode: 'OMK-102',
    fullName: 'رضا سلیمانی',
    email: 'reza.soleimani@omk-cmms.ir',
    phone: '09139876543',
    role: 'سرپرست فنی مکانیک',
    company: 'صنایع ماشین‌آلات صنعتی OMK',
    department: 'کارگاه مکانیک سنگین',
    workshopLocation: DEFAULT_WORKSHOP,
    shift: 'morning',
    employmentStatus: 'active',
    leaveBalanceDays: 21,
    avatarUrl: avatarMechSupervisor,
    provider: 'email',
    createdAt: '1403/02/10'
  },
  {
    id: 'u-3',
    personnelCode: 'OMK-103',
    fullName: 'سعید مرادی',
    email: 'saeed.m@omk-cmms.ir',
    phone: '09351234567',
    role: 'سرپرست برق و کنترل',
    company: 'صنایع ماشین‌آلات صنعتی OMK',
    department: 'الکترونیک و اتوماسیون صنعتی',
    workshopLocation: DEFAULT_WORKSHOP,
    shift: 'morning',
    employmentStatus: 'active',
    leaveBalanceDays: 26,
    avatarUrl: avatarElecSupervisor,
    provider: 'email',
    createdAt: '1403/02/20'
  },
  {
    id: 'u-4',
    personnelCode: 'OMK-104',
    fullName: 'حسن کریمی',
    email: 'h.karimi@omk-cmms.ir',
    phone: '09154428190',
    role: 'تکنسین فنی نت',
    company: 'صنایع ماشین‌آلات صنعتی OMK',
    department: 'سرویس و روانکاری سیار',
    workshopLocation: DEFAULT_WORKSHOP,
    shift: 'rotation',
    employmentStatus: 'active',
    leaveBalanceDays: 19,
    avatarUrl: avatarTechMech,
    provider: 'email',
    createdAt: '1403/04/05'
  },
  {
    id: 'u-5',
    personnelCode: 'OMK-105',
    fullName: 'امیرحسین یادگاری',
    email: 'a.yadegari@omk-cmms.ir',
    phone: '09173190452',
    role: 'راننده ماشین‌آلات سنگین',
    company: 'صنایع ماشین‌آلات صنعتی OMK',
    department: 'بهره‌برداری ناوگان راهسازی',
    workshopLocation: DEFAULT_WORKSHOP,
    shift: 'morning',
    employmentStatus: 'active',
    leaveBalanceDays: 22,
    avatarUrl: avatarEngineerLead,
    provider: 'email',
    createdAt: '1403/05/18'
  }
];

const seededDriverNames = Array.from(
  new Set(siteFleetMachines.map((asset) => asset.driverName?.trim()).filter(Boolean))
).filter((name) => {
  const isPlaceholder = /^(راننده شیفت|اپراتور شیفت)(\s|$)/.test(name || '');
  const matchingSeededDriver = initialStaff.some(
    (person) =>
      person.role === 'راننده ماشین‌آلات سنگین' &&
      person.fullName.split(/\s+/).pop() === name
  );
  return Boolean(name) && !isPlaceholder && !matchingSeededDriver;
});

const seededDrivers: User[] = seededDriverNames.map((name, index) => {
  const personnelCode = `DRV-${String(index + 201).padStart(3, '0')}`;
  return {
    id: `driver-seed-${index + 1}`,
    personnelCode,
    fullName: name || '',
    email: `${personnelCode.toLowerCase()}@local.omk`,
    phone:
      siteFleetMachines.find((asset) => asset.driverName?.trim() === name)?.driverPhone || '',
    role: 'راننده ماشین‌آلات سنگین',
    company: 'صنایع ماشین‌آلات صنعتی OMK',
    department: 'واحد بهره‌برداری ماشین‌آلات',
    workshopLocation: DEFAULT_WORKSHOP,
    shift: 'rotation',
    employmentStatus: 'active',
    leaveBalanceDays: 26,
    avatarUrl: avatarTechMech,
    provider: 'email',
    createdAt: new Date().toLocaleDateString('fa-IR'),
  };
});

export const initialUsers: User[] = [...initialStaff, ...seededDrivers];

export const initialAssets: MachineryAsset[] = siteFleetMachines.map((asset) => {
  const directWorkbookRecord = workbookFleetRegistry.find((record) => record.code === asset.code);
  const modelMatches = workbookFleetRegistry.filter((record) =>
    asset.model && record.model.trim().toLocaleLowerCase() === asset.model.trim().toLocaleLowerCase()
  );
  const workbookRecord = directWorkbookRecord || (modelMatches.length === 1 ? modelMatches[0] : undefined);
  const serviceTemplate = workbookServiceTemplates.find((template) => template.equipmentCode === asset.code);
  return {
    ...asset,
    plateNumber: asset.plateNumber || workbookRecord?.plateNumber || serviceTemplate?.identifier || undefined
  };
});

export const initialWorkOrders: WorkOrder[] = [
  {
    id: 'wo-1',
    orderNumber: 'WO-2401',
    assetId: 'ast-site-11307',
    assetCode: '11307',
    assetName: 'بیل مکانیکی (DOOSAN 340)',
    title: 'رفع نشتی شیلنگ فشار قوی بوم و تعویض اورینگ بلوک شیر',
    description: 'نشتی روغن هیدرولیک از اتصال شیلنگ بوم اصلی حین خاک‌برداری گزارش شد. شیلنگ‌پرس و شارژ روغن هیدرولیک ISO VG 68 انجام شود.',
    orderType: 'EM',
    priority: 'critical',
    status: 'in_progress',
    assignedToName: 'رضا سلیمانی',
    assignedToRole: 'سرپرست فنی مکانیک',
    reportedBy: 'شیخ اسدی (راننده دستگاه)',
    downtimeMinutes: 180,
    estimatedHours: 4,
    actualHours: 2.5,
    partsUsed: [
      { partId: 'p-ho', partCode: 'OIL-HYD-68', partName: 'روغن هیدرولیک ISO VG 68', quantity: 20, unitCost: 145000 }
    ],
    createdAt: '1405/08/16 08:30',
    technicianNotes: 'اورینگ سرشلنگی تعویض و خط برگشت هواگیری شد.'
  },
  {
    id: 'wo-2',
    orderNumber: 'WO-2402',
    assetId: 'ast-site-11103',
    assetCode: '11103',
    assetName: 'لودر zl50 (ZL50G)',
    title: 'سرویس دوره‌ای ۲۵۰ ساعته و تعویض روغن و فیلتر موتور',
    description: 'تعویض روغن موتور دیزلی ۱۵W-40، فیلتر روغن موتور و فیلتر آبگیر گازوئیل کارگاه میناب.',
    orderType: 'PM',
    priority: 'high',
    status: 'pending',
    assignedToName: 'رضا سلیمانی',
    assignedToRole: 'سرپرست فنی مکانیک',
    reportedBy: 'سامانه هوشمند نت (سرویس پیشگیرانه)',
    downtimeMinutes: 0,
    estimatedHours: 3,
    actualHours: 0,
    partsUsed: [
      { partId: 'p-eo', partCode: 'OIL-15W40-CI4', partName: 'روغن موتور دیزلی ۱۵W-40 CI-4 (بهران / توتال)', quantity: 22, unitCost: 185000 },
      { partId: 'p-of', partCode: 'FLT-OIL-STD', partName: 'فیلتر روغن موتور ماشین‌آلات سنگین (LF3349 / LF9009)', quantity: 1, unitCost: 950000 }
    ],
    createdAt: '1405/08/15 14:00'
  },
  {
    id: 'wo-3',
    orderNumber: 'WO-2403',
    assetId: 'ast-site-11202',
    assetCode: '11202',
    assetName: 'گریدر هپکو (HG180D)',
    title: 'تنظیم تیغه میانی و تعویض فیلترهای گازوئیل و هواکش',
    description: 'کاهش توان موتور زیر بار تسطیح گزارش شده است. بازدید و تعویض فیلترهای گازوئیل اولیه و ثانویه و بادگیری هواکش.',
    orderType: 'CM',
    priority: 'high',
    status: 'in_progress',
    assignedToName: 'رضا سلیمانی',
    assignedToRole: 'سرپرست فنی مکانیک',
    reportedBy: 'یادگاری (راننده گریدر)',
    downtimeMinutes: 120,
    estimatedHours: 4,
    actualHours: 2,
    partsUsed: [
      { partId: 'p-ws', partCode: 'FLT-WTR-SEP', partName: 'فیلتر آبگیر گازوئیل اولیه (FS1280 / R90P)', quantity: 1, unitCost: 1350000 },
      { partId: 'p-df', partCode: 'FLT-DSL-SEC', partName: 'فیلتر گازوئیل ثانویه میکرونی (FF5052 / 1R-0749)', quantity: 1, unitCost: 820000 }
    ],
    createdAt: '1405/08/14 10:15',
    technicianNotes: 'فیلتر آبگیر تخلیه و فیلتر ثانویه جایگزین شد. در حال تست روی خط.'
  },
  {
    id: 'wo-4',
    orderNumber: 'WO-2398',
    assetId: 'ast-site-12512',
    assetCode: '12512',
    assetName: 'ژنراتورکاترپیلار400 (CAT 400kVA)',
    title: 'بازبینی ولتاژ خروجی AVR و سرویس فیلتر هواکش ژنراتور اصلی',
    description: 'تست ثبات فرکانس ۵۰ هرتز، آچارکشی ترمینال‌های قدرت و سرویس فیلتر هواکش اصلی.',
    orderType: 'CAL',
    priority: 'medium',
    status: 'completed',
    assignedToName: 'سعید مرادی',
    assignedToRole: 'سرپرست برق و کنترل',
    reportedBy: 'واحد برق کارگاه میناب',
    downtimeMinutes: 60,
    estimatedHours: 2,
    actualHours: 2,
    partsUsed: [
      { partId: 'p-af', partCode: 'FLT-AIR-PRI', partName: 'فیلتر هواکش اصلی و ایمنی (P181050 / P772580)', quantity: 1, unitCost: 2450000 }
    ],
    createdAt: '1405/08/10 09:00',
    completedAt: '1405/08/10 11:00',
    technicianNotes: 'ولتاژ روی ۴۰۰ ولت تثبیت شد و فیلتر هوا تعویض گردید.'
  }
];

export const initialPreventiveTasks: PreventiveTask[] = [
  {
    id: 'pm-1',
    taskCode: 'PM-EX-250',
    title: 'بازرسی هفتگی پین و بوش‌های باکت، سطح روغن هیدرولیک و گریس‌کاری بیل DOOSAN 340',
    assetId: 'ast-site-11307',
    assetCode: '11307',
    assetName: 'بیل مکانیکی (DOOSAN 340)',
    frequencyType: 'calendar',
    intervalDays: 7,
    lastDoneDate: '1405/08/09',
    nextDueDate: '1405/08/16',
    status: 'scheduled',
    technician: 'رضا سلیمانی',
    checklist: [
      { id: 'c1', text: 'بررسی سطح روغن موتور و آب رادیاتور پیش از استارت سرد', status: 'pass' },
      { id: 'c2', text: 'گریس‌کاری کامل پین‌های بوم، استیک و باکت با گریس EP-2', status: 'pass' },
      { id: 'c3', text: 'بازرسی چشمی نشت روغن از جک‌ها و شیلنگ‌های فشار قوی', status: 'warn', note: 'اورینگ جک استیک بازبینی شود' },
      { id: 'c4', text: 'سرویس فیلتر هواکش و تخلیه رطوبت فیلتر آبگیر گازوئیل', status: 'pass' }
    ]
  },
  {
    id: 'pm-2',
    taskCode: 'PM-GEN-250',
    title: 'سرویس ۲۵۰ ساعته دیزل ژنراتور کاترپیلار 400kVA کارگاه میناب',
    assetId: 'ast-site-12512',
    assetCode: '12512',
    assetName: 'ژنراتورکاترپیلار400 (CAT 400kVA)',
    frequencyType: 'hours',
    intervalHours: 250,
    lastDoneHours: 5595,
    nextDueHours: 5845,
    status: 'scheduled',
    technician: 'سعید مرادی',
    checklist: [
      { id: 'c5', text: 'کنترل سطح روغن موتور دیزلی ۱۵W-40 و فشار اویل پمپ', status: 'pass' },
      { id: 'c6', text: 'تمیزکاری و بادگیری فیلتر هواکش اصلی', status: 'pass' },
      { id: 'c7', text: 'کنترل دمای آب رادیاتور و سلامت تسمه پروانه و دینام', status: 'pass' },
      { id: 'c8', text: 'بررسی سلامت باتری‌ها و اتصال کابل‌های ارت تابلو برق', status: 'pass' }
    ]
  },
  {
    id: 'pm-3',
    taskCode: 'PM-ROL-M01',
    title: 'چک‌لیست ماهیانه سیستم ویبره و درام غلطک هام HAMM 3410',
    assetId: 'ast-site-11401',
    assetCode: '11401',
    assetName: 'غلطک هام (HAMM 3410)',
    frequencyType: 'calendar',
    intervalDays: 30,
    lastDoneDate: '1405/07/15',
    nextDueDate: '1405/08/15',
    status: 'overdue',
    technician: 'رضا سلیمانی',
    checklist: [
      { id: 'c9', text: 'بازدید سطح روغن ویبراتور درام جلو و سلامت ضربه‌گیرهای لاستیکی', status: 'pending' },
      { id: 'c10', text: 'کنترل فشار باد لاستیک‌های عقب و سفتی پیچ‌های چرخ', status: 'pending' },
      { id: 'c11', text: 'بررسی عملکرد تیغه‌های پاک‌کننده درام (Scraper)', status: 'pending' },
      { id: 'c12', text: 'گریس‌کاری مفصل کمرشکن وسط دستگاه', status: 'pending' }
    ]
  }
];

export const initialSpareParts: SparePart[] = [
  {
    id: 'sp-1',
    code: 'SP-BRG-7014',
    name: 'بلبرینگ تماس زاویه‌ای اسپیندل سرامیکی 7014 CD/P4A',
    category: 'بلبرینگ و یاتاقان دقیق',
    locationRack: 'قفسه A-02 طبقه ۳',
    stockQuantity: 4,
    minReorderPoint: 2,
    unitPrice: 28500000,
    unit: 'عدد',
    supplier: 'SKF نمایندگی مرکزی',
    lastRestockedDate: '1403/07/10'
  },
  {
    id: 'sp-2',
    code: 'SP-OIL-ROTO',
    name: 'روغن کمپرسور اطلس کوپکو Roto-Inject (گالن ۲۰ لیتری)',
    category: 'روانکارها و روغن‌های صنعتی',
    locationRack: 'انبار مواد شیمیایی - پالت ۴',
    stockQuantity: 6,
    minReorderPoint: 3,
    unitPrice: 14500000,
    unit: 'گالن',
    supplier: 'بازرگانی روانکار پارس',
    lastRestockedDate: '1403/08/01'
  },
  {
    id: 'sp-3',
    code: 'SP-FLT-SEP',
    name: 'فیلتر سپراتور هوا/روغن کمپرسور GA 75',
    category: 'فیلتراسیون',
    locationRack: 'قفسه B-01 طبقه ۲',
    stockQuantity: 3,
    minReorderPoint: 2,
    unitPrice: 8200000,
    unit: 'عدد',
    supplier: 'مان فیلتر ایران',
    lastRestockedDate: '1403/06/18'
  },
  {
    id: 'sp-4',
    code: 'SP-CBL-ENC',
    name: 'کابل انکودر شیلددار صنعتی میتسوبیشی ۵ متری',
    category: 'الکترونیک و اتوماسیون',
    locationRack: 'قفسه E-04 کشو ۱۲',
    stockQuantity: 2,
    minReorderPoint: 2,
    unitPrice: 3800000,
    unit: 'حلقه',
    supplier: 'اتوماسیون کاسپین',
    lastRestockedDate: '1403/07/25'
  },
  {
    id: 'sp-5',
    code: 'SP-SEAL-250',
    name: 'کیت پکینگ پیستون جک ۲۵۰ میلیمتر Merkel',
    category: 'آب‌بند و سیل‌های هیدرولیک',
    locationRack: 'قفسه C-03 طبقه ۱',
    stockQuantity: 1, // Under reorder point warning!
    minReorderPoint: 3,
    unitPrice: 12000000,
    unit: 'دست',
    supplier: 'فرودنبرگ سیلینگ',
    lastRestockedDate: '1403/05/20'
  },
  {
    id: 'sp-6',
    code: 'SP-OIL-HLP68',
    name: 'روغن هیدرولیک بهران HLP 68 بشکه ۲۰۸ لیتری',
    category: 'روانکارها و روغن‌های صنعتی',
    locationRack: 'انبار روغن - پالت ۱',
    stockQuantity: 2,
    minReorderPoint: 2,
    unitPrice: 19500000,
    unit: 'بشکه',
    supplier: 'نفت بهران',
    lastRestockedDate: '1403/08/02'
  },
  {
    id: 'sp-7',
    code: 'SP-SEN-IND-M18',
    name: 'سنسور مجاورتی القایی Balluff M18 برد بلند',
    category: 'الکترونیک و سنسورها',
    locationRack: 'قفسه E-01 کشو ۵',
    stockQuantity: 8,
    minReorderPoint: 4,
    unitPrice: 2400000,
    unit: 'عدد',
    supplier: 'بالوف ایران',
    lastRestockedDate: '1403/07/30'
  },
  {
    id: 'p-eo',
    code: 'OIL-15W40-CI4',
    name: 'روغن موتور دیزلی ۱۵W-40 CI-4 (بهران / توتال)',
    category: 'روانکارها و روغن‌های صنعتی',
    locationRack: 'انبار روغن کارگاه میناب - بشکه ۱',
    stockQuantity: 420,
    minReorderPoint: 100,
    unitPrice: 185000,
    unit: 'لیتر',
    supplier: 'نفت بهران / پارس',
    lastRestockedDate: '1403/08/10'
  },
  {
    id: 'p-ho',
    code: 'OIL-HYD-68',
    name: 'روغن هیدرولیک ISO VG 68',
    category: 'روانکارها و روغن‌های صنعتی',
    locationRack: 'انبار روغن کارگاه میناب - بشکه ۲',
    stockQuantity: 360,
    minReorderPoint: 80,
    unitPrice: 145000,
    unit: 'لیتر',
    supplier: 'نفت بهران',
    lastRestockedDate: '1403/08/10'
  },
  {
    id: 'p-go',
    code: 'OIL-GEAR-90',
    name: 'واسکازین و روغن دنده ۸۵W-90 / ۱۴۰',
    category: 'روانکارها و روغن‌های صنعتی',
    locationRack: 'انبار روغن کارگاه میناب - قفسه ۳',
    stockQuantity: 120,
    minReorderPoint: 40,
    unitPrice: 210000,
    unit: 'لیتر',
    supplier: 'نفت بهران',
    lastRestockedDate: '1403/08/05'
  },
  {
    id: 'p-gr',
    code: 'GRS-EP2-HT',
    name: 'گریس نسوز لیتیوم کمپلکس EP-2',
    category: 'روانکارها و روغن‌های صنعتی',
    locationRack: 'انبار روغن کارگاه میناب - سطل ۱',
    stockQuantity: 65,
    minReorderPoint: 20,
    unitPrice: 320000,
    unit: 'کیلوگرم',
    supplier: 'روانکار پارس',
    lastRestockedDate: '1403/08/08'
  },
  {
    id: 'p-of',
    code: 'FLT-OIL-STD',
    name: 'فیلتر روغن موتور ماشین‌آلات سنگین (LF3349 / LF9009)',
    category: 'فیلتراسیون',
    locationRack: 'قفسه فیلتر A-1',
    stockQuantity: 18,
    minReorderPoint: 6,
    unitPrice: 950000,
    unit: 'عدد',
    supplier: 'مان فیلتر / دونالدسون',
    lastRestockedDate: '1403/08/11'
  },
  {
    id: 'p-df',
    code: 'FLT-DSL-SEC',
    name: 'فیلتر گازوئیل ثانویه میکرونی (FF5052 / 1R-0749)',
    category: 'فیلتراسیون',
    locationRack: 'قفسه فیلتر A-2',
    stockQuantity: 22,
    minReorderPoint: 8,
    unitPrice: 820000,
    unit: 'عدد',
    supplier: 'مان فیلتر / فلیتگارد',
    lastRestockedDate: '1403/08/11'
  },
  {
    id: 'p-ws',
    code: 'FLT-WTR-SEP',
    name: 'فیلتر آبگیر گازوئیل اولیه (FS1280 / R90P)',
    category: 'فیلتراسیون',
    locationRack: 'قفسه فیلتر A-3',
    stockQuantity: 14,
    minReorderPoint: 5,
    unitPrice: 1350000,
    unit: 'عدد',
    supplier: 'فلیتگارد / پارکر راکور',
    lastRestockedDate: '1403/08/09'
  },
  {
    id: 'p-af',
    code: 'FLT-AIR-PRI',
    name: 'فیلتر هواکش اصلی و ایمنی (P181050 / P772580)',
    category: 'فیلتراسیون',
    locationRack: 'قفسه فیلتر B-1',
    stockQuantity: 10,
    minReorderPoint: 4,
    unitPrice: 2450000,
    unit: 'عدد',
    supplier: 'دونالدسون ایران',
    lastRestockedDate: '1403/08/04'
  },
  {
    id: 'p-cf',
    code: 'FLT-CAB-AC',
    name: 'فیلتر کابین و کولر اپراتور',
    category: 'فیلتراسیون',
    locationRack: 'قفسه فیلتر B-2',
    stockQuantity: 9,
    minReorderPoint: 3,
    unitPrice: 680000,
    unit: 'عدد',
    supplier: 'مان فیلتر ایران',
    lastRestockedDate: '1403/08/01'
  },
  {
    id: 'p-ad',
    code: 'FLT-AIR-DRY',
    name: 'فیلتر خشک‌کن باد سیستم ترمز (Air-Dryer)',
    category: 'فیلتراسیون',
    locationRack: 'قفسه فیلتر B-3',
    stockQuantity: 7,
    minReorderPoint: 3,
    unitPrice: 1650000,
    unit: 'عدد',
    supplier: 'وابکو / کنور برمزه',
    lastRestockedDate: '1403/08/03'
  }
];

export const initialIncidents: IncidentReport[] = [
  {
    id: 'inc-1',
    reportNumber: 'INC-1092',
    assetId: 'ast-site-11307',
    assetCode: '11307',
    assetName: 'بیل مکانیکی (DOOSAN 340)',
    workshop: DEFAULT_WORKSHOP,
    operatorName: 'شیخ اسدی',
    priority: 'critical',
    description: 'نشتی ناگهانی روغن هیدرولیک از اتصال شیلنگ بوم اصلی حین بارگیری در جبهه خاکی کارگاه میناب.',
    isLineStopped: true,
    reportedAt: '1405/08/16 08:15',
    status: 'converted_to_wo',
    linkedWorkOrderId: 'wo-1'
  },
  {
    id: 'inc-2',
    reportNumber: 'INC-1093',
    assetId: 'ast-site-11202',
    assetCode: '11202',
    assetName: 'گریدر هپکو (HG180D)',
    workshop: DEFAULT_WORKSHOP,
    operatorName: 'یادگاری',
    priority: 'high',
    description: 'افت کشش موتور زیر بار سنگین تسطیح و نیاز به بررسی فوری فیلترهای گازوئیل و هواکش.',
    isLineStopped: false,
    reportedAt: '1405/08/16 11:40',
    status: 'pending'
  }
];
