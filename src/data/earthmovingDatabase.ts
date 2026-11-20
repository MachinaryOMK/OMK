import { MachineType, TechnicalServiceSpecs } from '../types';

export interface MachineCatalogItem {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  category: string;
  machineType: MachineType;
  defaultEngineModel: string;
  aliases?: string[];
  notes: string;
  isCustom?: boolean;
  specs: TechnicalServiceSpecs;
}

const CUSTOM_CATALOG_KEY = 'omk_custom_specs_catalog_v1';

export const earthmovingCatalog: MachineCatalogItem[] = [
  {
    id: 'cat-doosan-dx340',
    name: 'بیل مکانیکی دوسان Doosan DX340LC / Solar 340',
    manufacturer: 'Doosan',
    model: 'DOOSAN 340',
    category: 'ماشین‌آلات راهسازی و خاکی',
    machineType: 'excavator',
    defaultEngineModel: 'Doosan DL08 (8.0L 6-Cyl Common Rail) / DE12TIS',
    aliases: ['doosan 340', 'dx340', 'dx340lc', 'solar 340', 'دوسان 340', 'دوسان', '11307'],
    notes: 'بیل ۳۴ تنی سنگین معدن و خاکبرداری با سیستم هیدرولیک دو پمپ و موتور DL08.',
    specs: {
      engineModel: 'Doosan DL08 / Daewoo DE12TIS',
      engineOilType: '15W-40 CI-4 / DH-1 دیزلی سنگین',
      engineOilCapacity: 36,
      engineOilFilterPart: 'Doosan 65.05510-5026 / Fleetguard LF670 (Solar: 65.05510-5027)',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'Doosan 65.12503-5016 / Fleetguard FS19532 (آبگیر سوخت)',
      fuelFilterSecondary: 'HIFI SN 25153 / SN 70207 (فیلتر سوخت اصلی)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'Doosan 2474-9051 / 1421340 (هواکش بیرونی)',
      airFilterSecondary: 'Doosan 2474-9057 (هواکش ایمنی داخلی)',
      cabinAirFilterPart: 'Doosan 400401-00088 (فیلتر تهویه کابین)',

      hydraulicOilType: 'ISO VG 46 / VG 68 ضدسایش هیدرولیک',
      hydraulicOilCapacity: 330,
      hydraulicFilterPart: 'Doosan 2471-9051B / HIFI SH 60719 (برگشت تانک هیدرولیک)',
      hydraulicSuctionFilter: 'مکش: 2471-9401A · پیلوت: 2471-1154',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'SAE 80W-90 / SAE 30 TO-4 گیربکس سوئینگ و راهپیمایی',
      transmissionCapacity: 18,
      transmissionFilterPart: 'فیلتر پیلوت 2471-1154',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 GL-5 واسکازین گیربکس گردان و چرخ‌زنجیر',
      differentialCapacity: 16,

      fanBelt: 'Doosan 65.96801-0130 / 8PK1540 (تسمه پروانه و دینام)',
      alternatorBelt: 'Doosan 65.96801-0130 جفتی',
      acBelt: 'Doosan 2106-1019D2 / A-39 (تسمه کمپرسور کولر)',

      greaseType: 'گریس لیتیوم کمپلکس مولیبدن EP-2',
      dailyGreasePointsCount: 24,
      coolantCapacity: 34,
      coolantType: 'ضدیخ اتیلن گلیکول ۵۰/۵۰ (DCC Coolant)',
      fuelTankCapacity: 550,
      specsSource: 'کاتالوگ اینترنتی Doosan DX340LC / Solar 340 OMM & Fleetguard Cross'
    }
  },
  {
    id: 'cat-xcmg-zl50g',
    name: 'لودر XCMG ZL50G / Liugong ZL50',
    manufacturer: 'XCMG / Liugong',
    model: 'ZL50G',
    category: 'ماشین‌آلات بارگیری و راهسازی',
    machineType: 'loader',
    defaultEngineModel: 'Cummins 6CTA8.3 / Weichai WD10G220E21',
    aliases: ['zl50', 'zl50g', 'xcmg', 'لودر zl50', '11103'],
    notes: 'لودر ۵ تنی باکت ۳ مترمکعب پرکاربرد در بارگیری دپو و بچینگ کارگاه.',
    specs: {
      engineModel: 'Cummins 6CTA8.3 / Weichai WD10G220E21',
      engineOilType: '15W-40 CI-4 دیزلی سنگین',
      engineOilCapacity: 24,
      engineOilFilterPart: 'Fleetguard LF3000 / LF9009 (Weichai: 61000070005)',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'Fleetguard FS1280 / XCMG 860111637 (آبگیر)',
      fuelFilterSecondary: 'Fleetguard FF5052 / Weichai CX0710B4',
      fuelFilterInterval: 500,

      airFilterPrimary: 'Donaldson P772580 / XCMG 800101247 (هواکش بیرونی)',
      airFilterSecondary: 'Donaldson P772581 / KW2139 (هواکش ایمنی)',
      cabinAirFilterPart: 'فیلتر کابین ZL50G-CAB-01',

      hydraulicOilType: 'ISO VG 46 / L-HM46 ضدسایش هیدرولیک',
      hydraulicOilCapacity: 190,
      hydraulicFilterPart: 'XCMG 803164216 / HIFI SH 60472 (فیلتر برگشت هیدرولیک)',
      hydraulicSuctionFilter: 'مکش: XCMG 803164329 / 803164228',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'ATF Dexron III / SAE 10W-30 یا 8# روغن گیربکس پاورشیفت',
      transmissionCapacity: 45,
      transmissionFilterPart: 'صافی و المنت گیربکس ZL50-TRN-803164591',
      transmissionInterval: 1000,

      differentialOilType: '85W-90 GL-5 واسکازین اکسل و پلانتری چرخ‌ها',
      differentialCapacity: 68,

      fanBelt: 'Cummins 3289235 / 8PK1680 (تسمه پروانه)',
      alternatorBelt: 'Cummins 3288812 / 13X1150 (تسمه دینام)',
      acBelt: '13X1025 / A-40 (تسمه کولر کابین)',

      greaseType: 'گریس نسوز لیتیوم کمپلکس EP-2',
      dailyGreasePointsCount: 24,
      coolantCapacity: 48,
      coolantType: 'ضدیخ سنگین دیزلی ۵۰/۵۰',
      fuelTankCapacity: 290,
      specsSource: 'کاتالوگ اینترنتی XCMG ZL50G & Cummins 6CTA8.3 Fleetguard'
    }
  },
  {
    id: 'cat-sdlg-lg958',
    name: 'لودر ال جی SDLG LG956 / LG958L',
    manufacturer: 'SDLG / XCMG',
    model: 'LG956 / LG958L',
    category: 'ماشین‌آلات بارگیری و راهسازی',
    machineType: 'loader',
    defaultEngineModel: 'Weichai WD10G220E23 / Shangchai C6121',
    aliases: ['لودر lg', 'sdlg', 'lg956', 'lg958', 'wheel loader', '11101'],
    notes: 'لودر چرخ لاستیکی SDLG ویژه عملیات بارگیری مستمر کارگاهی.',
    specs: {
      engineModel: 'Weichai WD10G220E23 (9.7L Turbo)',
      engineOilType: '15W-40 CH-4 / CI-4 دیزلی',
      engineOilCapacity: 22,
      engineOilFilterPart: 'SDLG 4110003316001 / Weichai 612600070109 / LF16015',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'SDLG 4110001164002 / Parker R90P (آبگیر سوخت)',
      fuelFilterSecondary: 'Weichai 612600081334 / Fleetguard FF5488',
      fuelFilterInterval: 500,

      airFilterPrimary: 'SDLG 4110000556001 / Donaldson P781039',
      airFilterSecondary: 'SDLG 4110000556002 / Donaldson P781098',
      cabinAirFilterPart: 'فیلتر هوای کابین 4190001850',

      hydraulicOilType: 'L-HM46 / ISO VG 46 یا VG 68 در هوای گرم جنوب',
      hydraulicOilCapacity: 175,
      hydraulicFilterPart: 'SDLG 4120001715 / برگشت هیدرولیک 29010001241',
      hydraulicSuctionFilter: 'مکش تانک: SDLG 4120001716',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'SAE 10W-30 / TO-4 یا ATF گیربکس پاورشیفت',
      transmissionCapacity: 35,
      transmissionFilterPart: 'SDLG 4120001925 (فیلتر گیربکس)',
      transmissionInterval: 1000,

      differentialOilType: '85W-90 GL-5 واسکازین اکسل جلو و عقب',
      differentialCapacity: 56,

      fanBelt: 'Weichai 612600090425 / 8PK1625',
      alternatorBelt: '13X1175 / AV13-1175',
      acBelt: '13X980 / A-38.5',

      greaseType: 'گریس نسوز لیتیوم EP-2',
      dailyGreasePointsCount: 22,
      coolantCapacity: 42,
      coolantType: 'ضدیخ پایه آلی OAT مناسب اقلیم گرم',
      fuelTankCapacity: 280,
      specsSource: 'کاتالوگ اینترنتی SDLG LG958L ManualsLib & OEM Cross-Reference'
    }
  },
  {
    id: 'cat-hepco-hg180d',
    name: 'گریدر هپکو HEPCO HG180D',
    manufacturer: 'HEPCO Iran',
    model: 'HG180D',
    category: 'ماشین‌آلات تسطیح و شیب‌بندی',
    machineType: 'grader',
    defaultEngineModel: 'Cummins 6CTA8.3 (215 HP) / Deutz BF6M1013',
    aliases: ['hg180', 'hg180d', 'گریدر هپکو', '11202'],
    notes: 'گریدر سنگین هپکو (طراحی پایه کوماتسو/ولوو) با تیغه ۱۴ فوت و موتور کامینز.',
    specs: {
      engineModel: 'Cummins 6CTA8.3-C215',
      engineOilType: '15W-40 CI-4 دیزلی سنگین',
      engineOilCapacity: 23,
      engineOilFilterPart: 'Fleetguard LF3000 / LF9009',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'Fleetguard FS1280 (فیلتر آبگیر سوخت اولیه)',
      fuelFilterSecondary: 'Fleetguard FF5052 (فیلتر سوخت ثانویه)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'Donaldson P181046 / P772580 (هواکش بیرونی)',
      airFilterSecondary: 'Donaldson P119374 / P772581 (هواکش ایمنی)',

      hydraulicOilType: 'ISO VG 68 روغن هیدرولیک سیستم فرمان و تیغه',
      hydraulicOilCapacity: 110,
      hydraulicFilterPart: 'HEPCO 07063-01100 / HF6553 (المنت هیدرولیک)',
      hydraulicSuctionFilter: 'توری مکش تانک هیدرولیک HG180-SUC',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'SAE 30 TO-4 یا 10W-30 گیربکس ZF / هپکو',
      transmissionCapacity: 32,
      transmissionFilterPart: 'ZF 0750131053 / Fleetguard HF35150',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 GL-5 واسکازین دیفرانسیل و تاندم چپ و راست',
      differentialCapacity: 58,

      fanBelt: 'Cummins 3289235 / 8PK1480',
      alternatorBelt: '3288812 / 13X1150',
      acBelt: '13X950 (تسمه کولر)',

      greaseType: 'گریس EP-2 چرخ گردان سینی و مفاصل تیغه',
      dailyGreasePointsCount: 28,
      coolantCapacity: 40,
      coolantType: 'ضدیخ سنگین Fleetguard Compleat',
      fuelTankCapacity: 340,
      specsSource: 'کاتالوگ فنی هپکو HG180D و موتور کامینز 6CTA8.3'
    }
  },
  {
    id: 'cat-hamm-3410',
    name: 'غلطک ویبره تک‌درام هام HAMM 3410',
    manufacturer: 'Wirtgen / HAMM Germany',
    model: 'HAMM 3410',
    category: 'ماشین‌آلات تراکم خاک و آسفالت',
    machineType: 'roller',
    defaultEngineModel: 'Deutz TCD 2012 L04 2V / BF4M2012C (98 kW)',
    aliases: ['hamm 3410', 'hamm3410', 'هام 3410', 'غلطک هام', '11401', '11403', '11404'],
    notes: 'غلطک ویبره ۱۰.۵ تنی آلمانی با موتور دویتس ۴ سیلندر توربو و سیستم ویبره هیدرواستاتیک.',
    specs: {
      engineModel: 'Deutz TCD 2012 L04 2V / BF4M 2012C',
      engineOilType: '15W-40 CI-4 (Deutz DQC III-10)',
      engineOilCapacity: 11.5,
      engineOilFilterPart: 'Deutz 01182672 / MANN W 950/26 / Fleetguard LF16011',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'Deutz 01182671 / MANN WK 940/20 (آبگیر)',
      fuelFilterSecondary: 'Deutz 01181917 / MANN WK 731 (ثانویه)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'HAMM 1266748 / Donaldson P781039 / MANN C 21 632',
      airFilterSecondary: 'HAMM 1266749 / Donaldson P777639 / MANN CF 1140',

      hydraulicOilType: 'ISO VG 46 / VG 68 هیدرواستاتیک حرکت و ویبره',
      hydraulicOilCapacity: 50,
      hydraulicFilterPart: 'HAMM 2031492 / Donaldson P959716 / HIFI SH 52282',
      hydraulicSuctionFilter: 'فیلتر فشار مدار شارژ P165877',
      hydraulicOilInterval: 1500,

      transmissionOilType: '85W-90 / 75W-90 GL-5 محفظه درام ویبره و گیربکس درام',
      transmissionCapacity: 18,
      transmissionFilterPart: 'درپوش مگنتی درام ویبره و اکسل',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 GL-5 واسکازین اکسل عقب و هاب چرخ‌ها',
      differentialCapacity: 14,

      fanBelt: 'Deutz 01182032 / AVX13X1375 (تسمه پروانه دویتس)',
      alternatorBelt: '01180541 / 6PK1180 (تسمه دینام شیاردار دویتس)',
      acBelt: '13X950 (در مدل کابین‌دار)',

      greaseType: 'گریس نسوز کمپلکس EP-2 مفصل کمرشکن و درام',
      dailyGreasePointsCount: 12,
      coolantCapacity: 18,
      coolantType: 'ضدیخ بدون نیتریت Deutz DQC CA-14',
      fuelTankCapacity: 290,
      specsSource: 'کاتالوگ اینترنتی Wirtgen / HAMM 3410 & Donaldson P959716'
    }
  },
  {
    id: 'cat-ir-xp750',
    name: 'کمپرسور باد دیزلی اینگرسولرند XP750WCU',
    manufacturer: 'Ingersoll Rand',
    model: 'XP750WCU',
    category: 'تاسیسات مولد برق و هوای فشرده',
    machineType: 'industrial',
    defaultEngineModel: 'Cummins 6CTA8.3 / QSB6.7',
    aliases: ['xp750', 'اینگر سورلند', 'اینگرسولرند', 'کمپرسور 750', '11601'],
    notes: 'کمپرسور اسکرو ۷۵۰ CFM فشار ۱۲۵ PSI جهت سندبلاست، شاتکریت و کارهای سنگین سایت.',
    specs: {
      engineModel: 'Cummins 6CTAA8.3 / QSB6.7',
      engineOilType: '15W-40 CI-4 دیزلی موتور + Pro-Tec یا SAE 10W-30 برای واحد هواساز',
      engineOilCapacity: 24,
      engineOilFilterPart: 'موتور: LF9009 · واحد کمپرسور: IR 36897346 / 54672654',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'Fleetguard FS1280 / FS1000 (آبگیر گازوئیل)',
      fuelFilterSecondary: 'Fleetguard FF5052 / FF5488 (ثانویه)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'IR 35393685 / Donaldson P777638 (هواکش دوبل موتور و ایراند)',
      airFilterSecondary: 'IR 35393651 / Donaldson P777639 (ایمنی)',
      cabinAirFilterPart: 'سپراتور روغن-هوا: IR 54749247 / 39894597 (Fleetguard AS2454 / Donaldson P782909)',

      hydraulicOilType: 'روغن مخصوص کمپرسور اسکرو IR Pro-Tec (یا ISO VG 46 کمپرسوری)',
      hydraulicOilCapacity: 64,
      hydraulicFilterPart: 'فیلتر روغن کمپرسور IR 36897346 / 39911631',
      hydraulicSuctionFilter: 'سپراتور تانک فشار: AS2454 / LB13145',
      hydraulicOilInterval: 1000,

      transmissionOilType: 'ندارد (کوپلینگ مستقیم موتور و ایراند)',
      transmissionCapacity: 0,
      transmissionFilterPart: 'کوپلینگ لاستیکی درایو',
      transmissionInterval: 2000,

      differentialOilType: 'گریس بلبرینگ چرخ‌های یدک‌کش',
      differentialCapacity: 2,

      fanBelt: 'Cummins 3289235 / 8PK1600 (تسمه پروانه و دینام)',
      alternatorBelt: 'Cummins 3288812 / 8PK1480',
      acBelt: 'ندارد',

      greaseType: 'گریس نسوز توپی چرخ و جک یدک‌کش EP-2',
      dailyGreasePointsCount: 8,
      coolantCapacity: 32,
      coolantType: 'ضدیخ سنگین دیزلی ۵۰/۵۰',
      fuelTankCapacity: 380,
      specsSource: 'کاتالوگ اینترنتی Ingersoll Rand / Doosan Portable Power XP750WCU'
    }
  },
  {
    id: 'cat-volvo-250kva',
    name: 'دیزل ژنراتور ولوو پنتا 250kVA (TAD734GE)',
    manufacturer: 'Volvo Penta',
    model: 'VOLVO PENTA 250kVA',
    category: 'تاسیسات مولد برق و هوای فشرده',
    machineType: 'industrial',
    defaultEngineModel: 'Volvo Penta TAD734GE / TAD740GE (7.15L)',
    aliases: ['250kva', 'volvo penta', 'tad734', 'tad740', 'ژنراتور ولوو', '12508'],
    notes: 'ژنراتور صنعتی ۲۵۰ کاوا ۱۵۰۰ دور پیوسته برای تامین برق مرکزی کارگاه چابهار.',
    specs: {
      engineModel: 'Volvo Penta TAD734GE (6-Cyl 7.15L)',
      engineOilType: 'Volvo VDS-3 / VDS-4 SAE 15W-40 CI-4',
      engineOilCapacity: 29,
      engineOilFilterPart: 'Volvo Penta 20998807 / 21040164 (MANN HU 932/6 n)',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'Volvo Penta 11110709 / Racor R60P (آبگیر)',
      fuelFilterSecondary: 'Volvo Penta 20998805 / 22116209 (فیلتر سوخت اصلی)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'Volvo 21377917 / Donaldson P781039 (هواکش ژنراتور)',
      airFilterSecondary: 'Donaldson P781098 (ایمنی)',

      hydraulicOilType: 'ندارد (سیستم روغن موتور مستقل)',
      hydraulicOilCapacity: 0,
      hydraulicFilterPart: 'ندارد',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'گریس یاتاقان آلترناتور استامفورد/مک‌الته',
      transmissionCapacity: 0,
      transmissionFilterPart: 'فیلتر هوای تابلو و سنسور دور MPU',
      transmissionInterval: 1000,

      differentialOilType: 'ندارد',
      differentialCapacity: 0,

      fanBelt: 'Volvo Penta 20592177 (تسمه درایو پروانه و دینام)',
      alternatorBelt: 'Volvo 978271 (جفتی)',
      acBelt: 'ندارد',

      greaseType: 'گریس نسوز بلبرینگ آلترناتور (SKF LGHP 2)',
      dailyGreasePointsCount: 4,
      coolantCapacity: 25,
      coolantType: 'Volvo Penta Coolant VCS (زرد) یا سبز — مخلوط نشوند',
      fuelTankCapacity: 450,
      specsSource: 'کاتالوگ رسمی اینترنتی Volvo Penta TAD734GE Operator Manual'
    }
  },
  {
    id: 'cat-cat-400kva',
    name: 'دیزل ژنراتور کاترپیلار 400kVA (CAT C13 / C15)',
    manufacturer: 'Caterpillar',
    model: 'CAT 400kVA',
    category: 'تاسیسات مولد برق و هوای فشرده',
    machineType: 'industrial',
    defaultEngineModel: 'Caterpillar C13 ACERT / C15 Genset',
    aliases: ['400kva', 'cat 400', 'c13', 'c15', 'ژنراتورکاترپیلار', '12512'],
    notes: 'ژنراتور ۴۰۰ کاوا کاترپیلار جهت برق سنگین کارگاه و تجهیزات بچینگ.',
    specs: {
      engineModel: 'Caterpillar C13 / C15 ACERT Genset',
      engineOilType: 'CAT DEO-ULS 15W-40 CI-4 / CJ-4',
      engineOilCapacity: 40,
      engineOilFilterPart: 'CAT 1R-1808 / Donaldson P551808',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'CAT 256-8753 / 326-1644 (آبگیر سوخت)',
      fuelFilterSecondary: 'CAT 1R-0749 (فیلتر سوخت ۲ میکرون)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'CAT 131-8822 / 245-6375 (هواکش اصلی)',
      airFilterSecondary: 'CAT 131-8821 / 245-6376 (هواکش ایمنی)',

      hydraulicOilType: 'ندارد (روغن حاکم گاورنر الکترونیکی ADEM)',
      hydraulicOilCapacity: 0,
      hydraulicFilterPart: 'فیلتر کارتر و بخار روغن 380-5840',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'گریس یاتاقان ژنراتور CAT SR4B',
      transmissionCapacity: 0,
      transmissionFilterPart: 'کوپلینگ دیسکی فلایویل',
      transmissionInterval: 1000,

      differentialOilType: 'ندارد',
      differentialCapacity: 0,

      fanBelt: 'CAT 8PK1815 / 190-6449 (تسمه پروانه سنگین)',
      alternatorBelt: 'CAT 8PK1460 / 189-0757 (تسمه دینام)',
      acBelt: 'ندارد',

      greaseType: 'گریس کاترپیلار بلبرینگ آلترناتور (Polyurea High-Temp)',
      dailyGreasePointsCount: 4,
      coolantCapacity: 52,
      coolantType: 'CAT ELC (Extended Life Coolant - قرمز)',
      fuelTankCapacity: 700,
      specsSource: 'کاتالوگ اینترنتی Caterpillar C13/C15 400kVA Generator OMM'
    }
  },
  {
    id: 'cat-volvo-fh-fm',
    name: 'کشنده و کامیون سنگین ولوو (FH12 420 / FH440 / FM)',
    manufacturer: 'Volvo Trucks',
    model: 'VOLVO FH 440 / FH 420 / FM',
    category: 'ناوگان کشنده و پمپ بتن سنگین',
    machineType: 'dumptruck',
    defaultEngineModel: 'Volvo D12D (420 HP) / D13A (440 HP)',
    aliases: ['volvo 420', 'fh 440', 'fh440', 'تریلی ولوو', 'پمپ انتقال بتن fm', '12102', '13002', '13004', '13007', '13008'],
    notes: 'کشنده‌های ۴۲۰/۴۴۰ ولوو و شاسی پمپ بتن FM کارگاه چابهار.',
    specs: {
      engineModel: 'Volvo D12D 420 / D13A 440 (6-Cyl Inline)',
      engineOilType: 'Volvo VDS-3 / VDS-4 SAE 15W-40 یا 10W-40',
      engineOilCapacity: 35,
      engineOilFilterPart: 'اصلی (۲ عدد): Volvo 21707133 (LF667) · بای‌پس (۱ عدد): 21707132 (LF3654)',
      engineOilChangeInterval: 500,

      fuelFilterPrimary: 'Volvo 21380488 / 20976003 (فیلتر آبگیر و رطوبت‌گیر)',
      fuelFilterSecondary: 'Volvo 20972293 / کیت 24490633 (فیلتر گازوئیل اصلی)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'Volvo 21834199 / MANN C 30 1200 (هواکش اصلی)',
      airFilterSecondary: 'Volvo 21834205 / MANN CF 1900 (ایمنی)',
      cabinAirFilterPart: 'فیلتر کابین Volvo 20374516 · خشک‌کن باد Wabco 21412848',

      hydraulicOilType: 'ISO VG 46 / ATF برای فرمان و بوم پمپ بتن (شاسی FM)',
      hydraulicOilCapacity: 140,
      hydraulicFilterPart: 'فیلتر فرمان 349619 (برای پمپ بتن Schwing: 10060246)',
      hydraulicSuctionFilter: 'مکش پمپ بتن (در FM): Schwing 10187255',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'Volvo 97307 SAE 75W-80 / SAE 80W-90 (گیربکس VT2412 / I-Shift)',
      transmissionCapacity: 15.5,
      transmissionFilterPart: 'فیلتر خنک‌کن روغن گیربکس Volvo 20776259',
      transmissionInterval: 2000,

      differentialOilType: 'SAE 85W-140 GL-5 اکسل توپ‌دار و پینیون کرانویل',
      differentialCapacity: 26,

      fanBelt: 'Volvo 20712530 / 10PK1610 (تسمه پروانه ۱۰ شیار)',
      alternatorBelt: 'Volvo 22275091 / 8PK1289 (تسمه دینام و واترپمپ)',
      acBelt: '4PK985 / بخشی از 22275091',

      greaseType: 'گریس نسوز چرخ و ریش تریلی EP-2',
      dailyGreasePointsCount: 16,
      coolantCapacity: 40,
      coolantType: 'Volvo Coolant VCS زرد / سبز',
      fuelTankCapacity: 650,
      specsSource: 'کاتالوگ اینترنتی Volvo Trucks D12D / D13A Parts Manual'
    }
  },
  {
    id: 'cat-dongfeng-dfl4251',
    name: 'کشنده دانگ‌فنگ البرز / KX (Dongfeng DFL4251)',
    manufacturer: 'Dongfeng',
    model: 'DFL4251 / KX',
    category: 'ناوگان کشنده و ترابری سنگین',
    machineType: 'dumptruck',
    defaultEngineModel: 'Renault dCi11 (375 HP) / Cummins ISZ13',
    aliases: ['دانگ فنگ', 'تریلی دانگ فنگ', 'dongfeng', 'dfl4251', 'البرز', '13003'],
    notes: 'کشنده دانگ‌فنگ ۶×۴ با موتور dCi11 رنو یا ISZ کامینز و گیربکس ۱۲ دنده فست.',
    specs: {
      engineModel: 'Dongfeng dCi11-375 (Renault) / Cummins ISZ13',
      engineOilType: '15W-40 CI-4 دیزلی سنگین',
      engineOilCapacity: 33,
      engineOilFilterPart: 'dCi11 (۲ عدد): Fleetguard LF16015 / MANN W11102/35 (ISZ13: LF9009)',
      engineOilChangeInterval: 500,

      fuelFilterPrimary: 'Fleetguard FS19729 / D5010477855 (ISZ13: FS36260)',
      fuelFilterSecondary: 'Fleetguard FF5470 / D5010224543 (ISZ13: FF5687)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'Fleetguard AF25452 / Donaldson P781039 (هواکش بیرونی)',
      airFilterSecondary: 'Fleetguard AF25453 (هواکش ایمنی)',
      cabinAirFilterPart: 'فیلتر خشک‌کن باد 3511010-C0100 (Wabco 4324102227)',

      hydraulicOilType: 'ATF / ISO VG 46 جک بالابر اتاق و کمپرس',
      hydraulicOilCapacity: 15,
      hydraulicFilterPart: 'فیلتر هیدرولیک فرمان ZF 8096001',
      hydraulicOilInterval: 2000,

      transmissionOilType: '85W-90 GL-4 گیربکس Fast Gear 12JS',
      transmissionCapacity: 14,
      transmissionFilterPart: 'توری کارتر گیربکس Fast 12JS',
      transmissionInterval: 1500,

      differentialOilType: '85W-140 GL-5 دیفرانسیل جفت محور عقب',
      differentialCapacity: 42,

      fanBelt: '8PK1640 / D5010412784 (تسمه پروانه)',
      alternatorBelt: '8PK1320 (تسمه دینام)',
      acBelt: '4PK950 / 13X975 (تسمه کولر)',

      greaseType: 'گریس نسوز لیتیوم کمپلکس EP-2 چرخ‌ها و چهارشاخ گاردان',
      dailyGreasePointsCount: 18,
      coolantCapacity: 48,
      coolantType: 'ضدیخ سنگین ۵۰/۵۰',
      fuelTankCapacity: 500,
      specsSource: 'کاتالوگ اینترنتی Dongfeng DFL4251 (dCi11 / Cummins ISZ13)'
    }
  },
  {
    id: 'cat-mb-actros-pump',
    name: 'پمپ بتن زمینی/دکل بنز آکتروس (Actros OM501LA)',
    manufacturer: 'Mercedes-Benz Actros / Schwing',
    model: 'Actros / Schwing Concrete Pump',
    category: 'تجهیزات انتقال و بچینگ بتن',
    machineType: 'industrial',
    defaultEngineModel: 'Mercedes-Benz OM 501 LA (V6 11.9L)',
    aliases: ['actros', 'آکتروس', 'پمپ انتقال بتن actros', 'om501', '12103'],
    notes: 'پمپ بتن نصب شده روی شاسی مرسدس بنز آکتروس با موتور V6 خورجینی OM501LA.',
    specs: {
      engineModel: 'Mercedes-Benz OM 501 LA (V6 Turbo)',
      engineOilType: '15W-40 CI-4 یا 10W-40 MB 228.5',
      engineOilCapacity: 33,
      engineOilFilterPart: 'MANN HU 12 140 x / MB A541 184 02 25',
      engineOilChangeInterval: 500,

      fuelFilterPrimary: 'MANN WK 723/2 / PU 51 z (آبگیر سوخت)',
      fuelFilterSecondary: 'MANN PU 999/1 x / MB A541 090 01 51 (اصلی)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'MANN C 33 1305 / Donaldson P785542',
      airFilterSecondary: 'MANN CF 1650 (فیلتر ایمنی)',
      cabinAirFilterPart: 'خشک‌کن باد TB 1374 x · فیلتر پمپ ادبلو (در مدل یورو۴): U 620/3 y',

      hydraulicOilType: 'ISO VG 46 / VG 68 تانک هیدرولیک پمپ بتن Schwing',
      hydraulicOilCapacity: 360,
      hydraulicFilterPart: 'فیلتر برگشت پمپ بتن Schwing 10060246 / HIFI SH 51197',
      hydraulicSuctionFilter: 'فیلتر فشار بالای پمپ بتن: 10187255',
      hydraulicOilInterval: 1500,

      transmissionOilType: '75W-80 MB 235.11 گیربکس Telligeant و ترانسفر PTO پمپ',
      transmissionCapacity: 14,
      transmissionFilterPart: 'فیلتر روغن گیربکس و ترانسفر PTO 5411800009',
      transmissionInterval: 2000,

      differentialOilType: '85W-90 / 85W-140 MB 235.0 دیفرانسیل جفت محور',
      differentialCapacity: 28,

      fanBelt: 'Contitech 8PK1865 / MB A012 997 86 92 (تسمه اصلی پروانه و دینام)',
      alternatorBelt: '8PK1865 (تک تسمه مولتی‌ریب)',
      acBelt: 'Contitech 6PK1340 / 4PK980 (کمپرسور کولر)',

      greaseType: 'گریس پمپ مرکزی لیتیومی EP-0 / EP-2 شاسی و هاپر بتن',
      dailyGreasePointsCount: 24,
      coolantCapacity: 42,
      coolantType: 'ضدیخ MB 325.0 استاندارد مرسدس',
      fuelTankCapacity: 400,
      specsSource: 'کاتالوگ اینترنتی Mercedes Actros OM501LA (MANN-FILTER & Schwing)'
    }
  },
  {
    id: 'cat-mb-2624',
    name: 'کامیون جفت مرسدس بنز ۲۶۲۴ (کمپرسی / میکسر / تانکر / جرثقیل)',
    manufacturer: 'Mercedes-Benz / ایران‌خودرو دیزل',
    model: '2624',
    category: 'کامیون، میکسر و کمپرسی سنگین',
    machineType: 'dumptruck',
    defaultEngineModel: 'Mercedes-Benz OM 355 (11.58L 6-Cyl)',
    aliases: ['2624', 'بنز 2624', 'کمپرسی بنز', 'کامیون کمپرسی', 'تراک میکسر', 'تانکر آب بنز', 'جرثقیل 10 تن', '13102', '13113', '13116', '13117', '13201', '13202', '13207', '13209', '13304', '13507'],
    notes: 'شاسی استوار ۲۶۲۴ کارگاهی با موتور ۱۱.۶ لیتری OM355 و گیربکس ZF (۶ دنده + اُور).',
    specs: {
      engineModel: 'Mercedes-Benz OM 355 (6-Cyl 11.58L)',
      engineOilType: '15W-40 / SAE 40 API CF-4 دیزلی سنگین',
      engineOilCapacity: 21,
      engineOilFilterPart: 'فیلتر کاغذی/فلزی OM355: MANN H 1054/2 x (یا W11102 تبدیل‌شده)',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'MANN P 716 / Bosch 1457431353 (پیش‌فیلتر گازوئیل)',
      fuelFilterSecondary: 'MANN BF 707 / P 917 x (فیلتر دوبل سوخت OM355)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'MANN C 24 650/1 / فیلتر هواکش خشک ۲۶۲۴ (یا هواکش روغنی)',
      airFilterSecondary: 'MANN CF 1300 (ایمنی داخلی)',
      cabinAirFilterPart: 'فیلتر رطوبت‌گیر باد کنور (در مدل جدید)',

      hydraulicOilType: 'ISO VG 68 برای جک کمپرس، وینچ جرثقیل یا میکسر بتن',
      hydraulicOilCapacity: 65,
      hydraulicFilterPart: 'فیلتر هیدرولیک سیستم فرمان و میکسر 07063-01054 / HF6177',
      hydraulicOilInterval: 1500,

      transmissionOilType: 'SAE 80W-90 GL-4 گیربکس ZF S6-90 و گیربکس درام میکسر',
      transmissionCapacity: 13.5,
      transmissionFilterPart: 'گیربکس درام میکسر ZF P4300 (۱۰ لیتر واسکازین 80W-90)',
      transmissionInterval: 1000,

      differentialOilType: 'SAE 85W-140 GL-5 دیفرانسیل جفت محور عقب',
      differentialCapacity: 24,

      fanBelt: 'تسمه پروانه جفتی 13X1375 / AV13-1375',
      alternatorBelt: 'تسمه دینام جفتی 13X1225',
      acBelt: '13X950 (در صورت نصب کولر)',

      greaseType: 'گریس نسوز چرخ، شاسی و رولیک درام میکسر EP-2',
      dailyGreasePointsCount: 20,
      coolantCapacity: 28,
      coolantType: 'ضدیخ پایه مونو اتیلن گلیکول ۵۰/۵۰',
      fuelTankCapacity: 300,
      specsSource: 'دفترچه فنی مرسدس بنز OM355 (Benz 2624 Workshop Manual)'
    }
  },
  {
    id: 'cat-isuzu-npr',
    name: 'کامیونت ایسوزو (Isuzu NPR / NQR 75)',
    manufacturer: 'Isuzu / بهمن دیزل',
    model: 'NPR / NQR 4HK1',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial',
    defaultEngineModel: 'Isuzu 4HK1-TC (5.2L Turbo Diesel)',
    aliases: ['ایسوزو', 'کامیونت ایسوزو', 'isuzu', 'npr', 'nqr', '13403'],
    notes: 'کامیونت خدماتی و حمل قطعات و تجهیزات ۶ تا ۸ تن کارگاه چابهار.',
    specs: {
      engineModel: 'Isuzu 4HK1-TCN (5.2L Common Rail)',
      engineOilType: '15W-40 CI-4 / 10W-40 دیزلی',
      engineOilCapacity: 14,
      engineOilFilterPart: 'Isuzu 8-982984-04-0 / Fleetguard LF16166 / SAKURA C-1539',
      engineOilChangeInterval: 5000,

      fuelFilterPrimary: 'Isuzu 8-981628-97-0 (فیلتر آبگیر گازوئیل شاسی)',
      fuelFilterSecondary: 'Isuzu 8-980370-11-0 / Sakura EF-1505 (فیلتر سوخت موتور)',
      fuelFilterInterval: 10000,

      airFilterPrimary: 'Isuzu 8-970622-94-0 / Sakura A-1522',
      airFilterSecondary: 'فیلتر هواکش ایمنی داخلی (در سری معدن)',

      hydraulicOilType: 'ATF Dexron III برای جعبه فرمان هیدرولیک',
      hydraulicOilCapacity: 2.5,
      hydraulicFilterPart: 'صافی مخزن فرمان',
      hydraulicOilInterval: 40000,

      transmissionOilType: 'SAE 80W-90 یا 5W-30 / 15W-40 مطابق گیربکس MZZ6',
      transmissionCapacity: 5.5,
      transmissionFilterPart: 'درپوش مگنتی تخلیه گیربکس',
      transmissionInterval: 40000,

      differentialOilType: '85W-140 / 80W-90 GL-5 دیفرانسیل عقب',
      differentialCapacity: 7.5,

      fanBelt: 'تسمه جفتی تایپ 13X1350 / Isuzu 8-973629-26-0',
      alternatorBelt: '8-980614-14-0',
      acBelt: '13X925 (تسمه کولر)',

      greaseType: 'گریس نسوز پلوس و سیبک و چهارشاخ گاردان EP-2',
      dailyGreasePointsCount: 12,
      coolantCapacity: 17,
      coolantType: 'ضدیخ پایه آلی سبز/قرمز ۵۰/۵۰',
      fuelTankCapacity: 100,
      specsSource: 'کاتالوگ اینترنتی Isuzu NPR 4HK1 Service Specifications'
    }
  },
  {
    id: 'cat-mb-608-o309',
    name: 'بنز خاور ۶۰۸ و مینی‌بوس بنز (OM314)',
    manufacturer: 'Mercedes-Benz / خاور',
    model: '608 / O309 (OM314)',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial',
    defaultEngineModel: 'Mercedes-Benz OM314 (3.8L 4-Cyl Diesel)',
    aliases: ['608', 'خاور 608', 'بنز خاور', 'مینی باس بنز', 'o309', 'minibus', '13404', '13405'],
    notes: 'کامیونت خاور ۶۰۸ و مینی‌بوس ترابری پرسنل کارگاه چابهار با موتور چهار سیلندر OM314.',
    specs: {
      engineModel: 'Mercedes-Benz OM 314 (3.8L 4-Cyl)',
      engineOilType: '20W-50 یا 15W-40 API CF-4',
      engineOilCapacity: 7.5,
      engineOilFilterPart: 'MANN H 926/4 x / H 928/1 x (کارتریجی)',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'پیش‌فیلتر توری شیشه‌ای پمپ سه‌گوش Bosch',
      fuelFilterSecondary: 'MANN P 716 / Bosch 1457431353 (صافی گازوئیل)',
      fuelFilterInterval: 500,

      airFilterPrimary: 'فیلتر هواکش روغنی (شستشوی توری + تعویض روغن پایه فیلتر) / خشک C 16 140',
      airFilterSecondary: 'ندارد (در مدل هواکش روغنی)',

      hydraulicOilType: 'ATF برای فرمان هیدرولیک (در مدل‌های دارای پمپ فرمان)',
      hydraulicOilCapacity: 2,
      hydraulicFilterPart: 'فیلتر داخل مخزن فرمان 0004660504',
      hydraulicOilInterval: 1500,

      transmissionOilType: 'ATF یا 80W-90 GL-4 گیربکس ۵ دنده بنز G2/24',
      transmissionCapacity: 3.5,
      transmissionFilterPart: 'ندارد',
      transmissionInterval: 1000,

      differentialOilType: '85W-90 GL-5 واسکازین دیفرانسیل عقب',
      differentialCapacity: 4.5,

      fanBelt: '13X1250 / AVX13-1250 (تسمه پروانه و واترپمپ)',
      alternatorBelt: '13X1250 جفتی',
      acBelt: '13X975 (در مینی‌بوس کولردار)',

      greaseType: 'گریس نسوز اکسل جلو و پیم و بوش فنرها EP-2',
      dailyGreasePointsCount: 10,
      coolantCapacity: 10,
      coolantType: 'ضدیخ سبز استاندارد ۵۰/۵۰',
      fuelTankCapacity: 90,
      specsSource: 'کاتالوگ اینترنتی Mercedes-Benz OM314 (L608D / O309)'
    }
  },
  {
    id: 'cat-tadano-20t',
    name: 'جرثقیل ۲۰ تن تادانو (Tadano TR-200M / TL-200)',
    manufacturer: 'Tadano',
    model: 'TR-200M / TL-200E (20t Crane)',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial',
    defaultEngineModel: 'Mitsubishi 6D14 / 6D16 Diesel',
    aliases: ['تادانو', 'tadano', 'جرثقیل 20 تن', 'tr200', 'tl200', '13505'],
    notes: 'جرثقیل کارگاهی ۲۰ تنی تادانو جهت بارگیری و جابه‌جایی قطعات سنگین کارگاه.',
    specs: {
      engineModel: 'Mitsubishi 6D14 / 6D16-T (7.5L 6-Cyl)',
      engineOilType: '15W-40 CI-4 دیزلی',
      engineOilCapacity: 18,
      engineOilFilterPart: 'Mitsubishi ME034611 / Donaldson P550318 / Fleetguard LF3586',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'Mitsubishi ME035829 / Fleetguard FF5160',
      fuelFilterSecondary: 'Donaldson P550057 / ME035393',
      fuelFilterInterval: 500,

      airFilterPrimary: 'Donaldson P181040 / Mitsubishi ME033603',
      airFilterSecondary: 'Donaldson P119372 / ایمنی داخلی',

      hydraulicOilType: 'ISO VG 46 / VG 68 تانک هیدرولیک جک و بوم تلسکوپی',
      hydraulicOilCapacity: 350,
      hydraulicFilterPart: 'Tadano 99707-30290 / HIFI SH 60024 (فیلتر برگشت تانک)',
      hydraulicSuctionFilter: 'مکش تانک Tadano 99707-30040',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'ATF Dexron II/III (در TR کارگاهی) / 80W-90 (در TL جاده‌ای)',
      transmissionCapacity: 24,
      transmissionFilterPart: 'فیلتر گیربکس و توربین Tadano 363-601-12000',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 GL-5 اکسل جلو و عقب + کاهنده چرخ',
      differentialCapacity: 22,

      fanBelt: 'تسمه جفتی پروانه B-47 / Mitsubishi MH014056',
      alternatorBelt: '13X1175 جفتی',
      acBelt: '13X950',

      greaseType: 'گریس تفلون‌دار/موسلولز کشویی بوم تلسکوپی + گریس EP-2 جک و وینچ',
      dailyGreasePointsCount: 18,
      coolantCapacity: 28,
      coolantType: 'ضدیخ استاندارد ژاپنی سبز',
      fuelTankCapacity: 250,
      specsSource: 'کاتالوگ فنی جرثقیل Tadano TR-200M / TL-200 Specs'
    }
  },
  {
    id: 'cat-kato-35t',
    name: 'جرثقیل ۳۵ تن کاتو (KATO KR-35H / NK-350)',
    manufacturer: 'KATO',
    model: 'KATO 35t (KR-35H / NK-350)',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial',
    defaultEngineModel: 'Mitsubishi 6D22 / 6D24 Turbo Diesel (11.1L)',
    aliases: ['kato', 'kato 35t', 'جرثقیل 35 تن', 'kr35', 'nk350', '13506'],
    notes: 'جرثقیل سنگین ۳۵ تنی کاتو مناسب نصب تجهیزات کارگاه و اسکله چابهار.',
    specs: {
      engineModel: 'Mitsubishi 6D22 / 6D24-T (11.1L)',
      engineOilType: '15W-40 CI-4 دیزلی سنگین',
      engineOilCapacity: 28,
      engineOilFilterPart: 'Mitsubishi ME064356 / Donaldson P550391 / Fleetguard LF3712',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'Mitsubishi ME056670 / Donaldson P550057',
      fuelFilterSecondary: 'Mitsubishi ME056280 / آبگیر شیشه‌ای',
      fuelFilterInterval: 500,

      airFilterPrimary: 'Donaldson P181046 / P771508 (هواکش اصلی)',
      airFilterSecondary: 'Donaldson P119374 / P771509 (ایمنی)',

      hydraulicOilType: 'ISO VG 46 / VG 68 روغن هیدرولیک مخزن اصلی بوم و وینچ',
      hydraulicOilCapacity: 500,
      hydraulicFilterPart: 'KATO 689-32500001 / HIFI SH 60120 (برگشت خط فشار)',
      hydraulicSuctionFilter: 'مکش: KATO 689-32500002',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'ATF Dexron III / 80W-90 بسته به گیربکس پاورشیفت/مکانیکی',
      transmissionCapacity: 32,
      transmissionFilterPart: 'فیلتر گیربکس وینچ و گردش سوئینگ',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 GL-5 دیفرانسیل‌های جلو و عقب و وینچ‌های اصلی/فرعی',
      differentialCapacity: 34,

      fanBelt: 'تسمه جفتی پروانه Mitsubishi ME901053 (B-52)',
      alternatorBelt: 'تسمه دینام جفتی 13X1300',
      acBelt: '13X975',

      greaseType: 'گریس مخصوص ریل بوم تلسکوپی + گریس نسوز EP-2 گردان دکل',
      dailyGreasePointsCount: 22,
      coolantCapacity: 38,
      coolantType: 'ضدیخ سنگین دیزلی ۵۰/۵۰',
      fuelTankCapacity: 300,
      specsSource: 'کاتالوگ اینترنتی KATO Works KR-35H / NK-350 Series'
    }
  },
  {
    id: 'cat-nissan-pickup',
    name: 'نیسان پیکاپ دوکابین (Nissan Pickup D22 KA24DE)',
    manufacturer: 'Nissan / پارس‌خودرو',
    model: 'نیسان پیکاپ (D22 KA24DE)',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial',
    defaultEngineModel: 'Nissan KA24DE 2.4L 16V بنزینی',
    aliases: ['نیسان پیکاپ', 'پیکاب', 'پیکاپ', 'ka24de', '14208'],
    notes: 'خودرو دو دیفرانسیل کمک‌دار جهت تردد مهندسی در مسیرهای ناهموار کارگاه.',
    specs: {
      engineModel: 'Nissan KA24DE (2.4L 4-Cyl 16V)',
      engineOilType: '10W-40 API SN / SL نیمه‌سنتتیک',
      engineOilCapacity: 4.1,
      engineOilFilterPart: 'Nissan 15208-55Y0A / سرکان SF-204 / WIX 51356',
      engineOilChangeInterval: 5000,

      fuelFilterPrimary: 'صافی داخل باک پمپ بنزین',
      fuelFilterSecondary: 'Nissan 16400-41B05 (صافی بنزین خطی فلزی زیر اتاق)',
      fuelFilterInterval: 20000,

      airFilterPrimary: 'Nissan 16546-3J400 / سرکان SA-511',
      airFilterSecondary: 'ندارد (تک المان)',
      cabinAirFilterPart: 'فیلتر کابین سری D22 (در مدل‌های داشبورد جدید)',

      hydraulicOilType: 'ATF Dexron III (روغن هیدرولیک فرمان)',
      hydraulicOilCapacity: 1.2,
      hydraulicFilterPart: 'صافی داخل مخزن فرمان',
      hydraulicOilInterval: 50000,

      transmissionOilType: '75W-90 GL-4 (گیربکس ۵ دنده + کمک 4WD)',
      transmissionCapacity: 4.2,
      transmissionFilterPart: 'ندارد',
      transmissionInterval: 50000,

      differentialOilType: '85W-90 GL-5 دیفرانسیل عقب (LSD) و دیفرانسیل جلو',
      differentialCapacity: 3.8,

      fanBelt: 'تسمه واترپمپ و دینام Nissan 02117-90513 / 4PK885',
      alternatorBelt: '4PK885 (یا Bando 4PK890)',
      acBelt: '4PK925 (تسمه کولر) · فرمان: 4PK830',

      greaseType: 'گریس لیتیوم شاسی، سیبک‌ها و چهارشاخ گاردان',
      dailyGreasePointsCount: 6,
      coolantCapacity: 8.5,
      coolantType: 'ضدیخ سبز پایه سیلیکات ۵۰/۵۰',
      fuelTankCapacity: 75,
      specsSource: 'کاتالوگ اینترنتی Nissan Pickup D22 KA24DE Service Data'
    }
  },
  {
    id: 'cat-toyota-corolla',
    name: 'تویوتا کرولا 1800 (Toyota Corolla 2ZR-FE)',
    manufacturer: 'Toyota',
    model: 'Corolla 1.8L (2ZR-FE)',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial',
    defaultEngineModel: 'Toyota 2ZR-FE 1.8L Dual VVT-i',
    aliases: ['تویوتاکرولا', 'کرولا', 'corolla', '2zr', '14216'],
    notes: 'خودرو سواری اداری و مهندسی مدیران پروژه.',
    specs: {
      engineModel: 'Toyota 2ZR-FE (1.8L Dual VVT-i)',
      engineOilType: '5W-30 یا 0W-20 API SN/SP تمام سنتتیک',
      engineOilCapacity: 4.2,
      engineOilFilterPart: 'Toyota 04152-YZZA6 / 04152-37010 (کارتریجی)',
      engineOilChangeInterval: 5000,

      fuelFilterPrimary: 'توری پمپ بنزین داخل باک',
      fuelFilterSecondary: 'Toyota 77024-12050 (مجموعه فیلتر داخل باک)',
      fuelFilterInterval: 60000,

      airFilterPrimary: 'Toyota 17801-21050 / 17801-0T030',
      airFilterSecondary: 'ندارد (تک المان)',
      cabinAirFilterPart: 'فیلتر کابین Toyota 87139-07010 (کربن‌دار)',

      hydraulicOilType: 'ندارد (فرمان برقی EPS)',
      hydraulicOilCapacity: 0,
      hydraulicFilterPart: 'ندارد',
      hydraulicOilInterval: 100000,

      transmissionOilType: 'Toyota ATF WS (در اتوماتیک / CVT FE) یا 75W LV (دستی)',
      transmissionCapacity: 6.5,
      transmissionFilterPart: 'فیلتر گیربکس اتوماتیک 35330-0W050',
      transmissionInterval: 60000,

      differentialOilType: 'یکپارچه با ترانس‌اکسل جلو',
      differentialCapacity: 0,

      fanBelt: 'تسمه دینام و کمپرسور کولر: 6PK1230 (Toyota 90916-02664)',
      alternatorBelt: '6PK1230 (تک تسمه مولتی‌ریب)',
      acBelt: 'یکپارچه روی تسمه 6PK1230',

      greaseType: 'پلمپ شده کارخانه‌ای (بدون نیاز به گریس‌کاری روزانه)',
      dailyGreasePointsCount: 0,
      coolantCapacity: 6.2,
      coolantType: 'Toyota Super Long Life Coolant (صورتی/قرمز)',
      fuelTankCapacity: 55,
      specsSource: 'کاتالوگ اینترنتی Toyota Corolla 1.8 2ZR-FE Specs'
    }
  },
  {
    id: 'cat-mazda-pickup',
    name: 'وانت مزدا ۲۰۰۰ تک‌کابین و دوکابین (Mazda B2000i)',
    manufacturer: 'گروه بهمن / Mazda',
    model: 'مزدا تک/دو کابین (B2000i)',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial',
    defaultEngineModel: 'Mazda FE / F2 2.0L انژکتوری (12V)',
    aliases: ['وانت مزدا', 'مزدا تک کابین', 'مزدا دو کابین', 'mazda', 'b2000', '14220', '14229', '14231', '14232'],
    notes: 'وانت تدارکاتی کارگاه (تک‌کابین و دوکابین سفید) جهت ترابری سریع لوازم یدکی و تدارکات.',
    specs: {
      engineModel: 'Mazda FE 2.0L EFI (بهمن موتور)',
      engineOilType: '10W-40 API SL/SM (در هوای گرم چابهار 20W-50 در کارکرد بالا)',
      engineOilCapacity: 4.1,
      engineOilFilterPart: 'Mazda B6Y1-14-302A / سرکان SF-212 / بهران فلتر',
      engineOilChangeInterval: 5000,

      fuelFilterPrimary: 'توری پمپ بنزین داخل باک',
      fuelFilterSecondary: 'صافی بنزین انژکتوری فلزی سرکان 1005 / بهمن کارا',
      fuelFilterInterval: 10000,

      airFilterPrimary: 'فیلتر هواکش مزدا ۲۰۰۰ انژکتوری (سرکان SA-408)',
      airFilterSecondary: 'ندارد',

      hydraulicOilType: 'ATF Dexron II/III (در مدل فرمان هیدرولیک)',
      hydraulicOilCapacity: 1.0,
      hydraulicFilterPart: 'صافی مخزن فرمان',
      hydraulicOilInterval: 50000,

      transmissionOilType: '75W-90 GL-4 واسکازین گیربکس ۵ دنده مزدا',
      transmissionCapacity: 2.3,
      transmissionFilterPart: 'ندارد',
      transmissionInterval: 50000,

      differentialOilType: '85W-90 GL-5 واسکازین دیفرانسیل عقب',
      differentialCapacity: 1.8,

      fanBelt: 'تسمه دینام و پروانه 10X975 / 13X975 (بسته به پولی)',
      alternatorBelt: '13X975 (تسمه تایم: ۱۰۹ دندانه HNBR)',
      acBelt: '13X900 / 4PK865 (تسمه کولر)',

      greaseType: 'گریس لیتیوم چهارشاخ گاردان و طبق‌ها EP-2',
      dailyGreasePointsCount: 4,
      coolantCapacity: 7.5,
      coolantType: 'ضدیخ سبز استاندارد ۵۰/۵۰',
      fuelTankCapacity: 56,
      specsSource: 'کاتالوگ فنی وانت مزدا ۲۰۰۰ گروه بهمن و دفترچه Mazda B2000'
    }
  },
  {
    id: 'cat-samand-ef7',
    name: 'سواری سمند LX EF7 (موتور ملی ۱۷۰۰)',
    manufacturer: 'ایران‌خودرو',
    model: 'LX سمند EF7',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial',
    defaultEngineModel: 'IKCO EF7 1.7L 16V CVVT',
    aliases: ['سمند', 'lx سمند', 'ef7', '14228'],
    notes: 'سواری اداری و نظارتی پروژه چابهار با موتور ۱۶ سوپاپ EF7.',
    specs: {
      engineModel: 'IKCO EF7 1.7L (16V CVVT)',
      engineOilType: '10W-40 API SN/SM نیمه‌سنتتیک (یا 5W-40)',
      engineOilCapacity: 4.75,
      engineOilFilterPart: 'فیلتر روغن کاغذی EF7 (ایران‌خودرو 4100238500 / سرکان SF-525)',
      engineOilChangeInterval: 5000,

      fuelFilterPrimary: 'صافی پمپ داخل باک',
      fuelFilterSecondary: 'صافی بنزین انژکتوری کلیپسی EF7 (سرکان FP-05 / MANN WK612)',
      fuelFilterInterval: 10000,

      airFilterPrimary: 'فیلتر هوای سمند EF7 (سرکان SA-518)',
      airFilterSecondary: 'ندارد',
      cabinAirFilterPart: 'فیلتر کابین سمند (کربنی)',

      hydraulicOilType: 'ATF Dexron II/III (پمپ فرمان هیدرولیک)',
      hydraulicOilCapacity: 1.0,
      hydraulicFilterPart: 'صافی مخزن فرمان',
      hydraulicOilInterval: 50000,

      transmissionOilType: '75W-80 GL-4 (گیربکس BE4 - ۲ لیتر)',
      transmissionCapacity: 2.0,
      transmissionFilterPart: 'ندارد',
      transmissionInterval: 60000,

      differentialOilType: 'یکپارچه با گیربکس',
      differentialCapacity: 0,

      fanBelt: 'تسمه دینام و کولر EF7: 6PK1655 (تسمه تایم: ۱۵۴ دندانه)',
      alternatorBelt: '6PK1655 (کولردار) · بدون کولر: 6PK1180',
      acBelt: 'یکپارچه روی 6PK1655',

      greaseType: 'پلمپ کارخانه‌ای',
      dailyGreasePointsCount: 0,
      coolantCapacity: 7.2,
      coolantType: 'ضدیخ پایه آلی (OAT) سازگار با بلوک آلومینیومی/چدنی EF7',
      fuelTankCapacity: 66,
      specsSource: 'دفترچه سرویس ایران‌خودرو سمند LX EF7'
    }
  },
  // Existing 9 Heavy Earthmoving Catalog Entries (kept & enriched)
  {
    id: 'cat-kom-pc220-7',
    name: 'بیل مکانیکی زنجیری کوماتسو PC220-7',
    manufacturer: 'Komatsu',
    model: 'PC220-7',
    category: 'ماشین‌آلات راهسازی و خاکی',
    machineType: 'excavator',
    defaultEngineModel: 'Komatsu SAA6D102E-2 (Cummins 6BT 5.9)',
    aliases: ['pc220', 'pc220-7', 'کوماتسو pc220'],
    notes: 'پرکاربردترین بیل مکانیکی پروژه‌های راهسازی و معدنی ایران با هیدرولیک هیدرومیند.',
    specs: {
      engineModel: 'Komatsu SAA6D102E-2',
      engineOilType: '15W-40 CI-4 / CH-4 دیزلی',
      engineOilCapacity: 24,
      engineOilFilterPart: '6736-51-5142 / Fleetguard LF3349',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: '6732-71-6120 / Fleetguard FS1280 (آبگیر سنسوردار)',
      fuelFilterSecondary: '6732-71-6111 / Fleetguard FF5052',
      fuelFilterInterval: 500,

      airFilterPrimary: '600-181-6820 / Donaldson P181050 (هواکش بیرونی)',
      airFilterSecondary: '600-181-6830 / Donaldson P119374 (هواکش ایمنی درونی)',

      hydraulicOilType: 'ISO VG 68 هیدرولیک فشار قوی ضدسایش',
      hydraulicOilCapacity: 239,
      hydraulicFilterPart: '07063-01100 (المنت فیلتر تانک هیدرولیک برگشت)',
      hydraulicSuctionFilter: 'فیلتر سیستم پیلوت: 07063-51100',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'SAE 30 TO-4 برای گیربکس گردان و فاینال درایو',
      transmissionCapacity: 14,
      transmissionFilterPart: 'فیلتر هیدرولیک سیستم پیلوت 07063-51100',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 واسکازین دنده‌های حرکت نهایی (Final Drive)',
      differentialCapacity: 12,

      fanBelt: 'تسمه شیاردار 8PK1420 / 6735-81-8170',
      alternatorBelt: 'تسمه دینام 6732-82-3580',
      acBelt: 'تسمه کمپرسور کولر 13X950',

      greaseType: 'گریس نسوز پایه لیتیوم یا کلسیم کمپلکس EP-2',
      dailyGreasePointsCount: 22,
      coolantCapacity: 31,
      coolantType: 'Komatsu Super Coolant AF-NAC',
      fuelTankCapacity: 400,
      specsSource: 'پایگاه فنی اینترنتی کوماتسو (Komatsu Shop Manual PC220-7)'
    }
  },
  {
    id: 'cat-kom-pc200-8',
    name: 'بیل مکانیکی کوماتسو PC200-8 خط هشت',
    manufacturer: 'Komatsu',
    model: 'PC200-8',
    category: 'ماشین‌آلات راهسازی و خاکی',
    machineType: 'excavator',
    defaultEngineModel: 'Komatsu SAA6D107E-1 کامان ریل',
    aliases: ['pc200', 'pc200-8'],
    notes: 'مجهز به موتور پیشرفته Tier 3 با پاشش الکترونیکی و فیلترهای نانو.',
    specs: {
      engineModel: 'Komatsu SAA6D107E-1',
      engineOilType: '15W-40 CI-4 Plus دیزلی تمام سنتتیک',
      engineOilCapacity: 23,
      engineOilFilterPart: '6736-51-5142 / LF16015',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: '600-311-3550 (فیلتر اولیه با کاسه شفاف رطوبت‌گیر)',
      fuelFilterSecondary: '600-311-3520 (فیلتر نانو ثانویه سوخت کامان‌ریل)',
      fuelFilterInterval: 500,

      airFilterPrimary: '600-185-3100 فیلتر هواکش دوبل اصلی',
      airFilterSecondary: '600-185-3110 فیلتر هواکش ایمنی داخلی',

      hydraulicOilType: 'ISO VG 46 / 68 ضد سایش',
      hydraulicOilCapacity: 230,
      hydraulicFilterPart: '207-60-71182 فیلتر المنت برگشت هیدرولیک',
      hydraulicSuctionFilter: 'فیلتر پیلوت 07063-01054',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'SAE 30 TO-4 برای گیربکس سوئینگ',
      transmissionCapacity: 13.5,
      transmissionFilterPart: 'فیلتر پیلوت 07063-01054',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 EP واسکازین دنده‌های چرخ',
      differentialCapacity: 11,

      fanBelt: '8PK1560 تسمه فن و هرزگرد',
      alternatorBelt: 'تسمه دینام اتوماتیک 8PK1560',
      acBelt: '13X975 تسمه کولر',

      greaseType: 'گریس مولیبدن دی‌سولفید (Moly Grease) ۵ درصد',
      dailyGreasePointsCount: 20,
      coolantCapacity: 29,
      coolantType: 'Komatsu Super Coolant AF-NAC',
      fuelTankCapacity: 400,
      specsSource: 'پایگاه اینترنتی Komatsu Technical Specs DB PC200-8'
    }
  },
  {
    id: 'cat-cat-966g',
    name: 'لودر کاترپیلار Caterpillar 966G',
    manufacturer: 'Caterpillar',
    model: '966G',
    category: 'ماشین‌آلات بارگیری و راهسازی',
    machineType: 'loader',
    defaultEngineModel: 'CAT 3176C ATAAC دیزلی توربوشارژ',
    aliases: ['966g', 'cat 966', 'کاترپیلار 966'],
    notes: 'لودر سنگین کارگاهی و معدنی با گیربکس پاورشیفت ۴ دنده جلو و ۴ دنده عقب.',
    specs: {
      engineModel: 'CAT 3176C ATAAC',
      engineOilType: '15W-40 CI-4 / CH-4 کاترپیلار DEO',
      engineOilCapacity: 35,
      engineOilFilterPart: 'CAT 1R-1808 / Donaldson P551808',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'CAT 1R-0770 فیلتر آبگیر سوخت اولیه',
      fuelFilterSecondary: 'CAT 1R-0762 فیلتر سوخت ثانویه میکرونی',
      fuelFilterInterval: 500,

      airFilterPrimary: 'CAT 110-6326 فیلتر هواکش بیرونی',
      airFilterSecondary: 'CAT 110-6331 فیلتر هواکش درونی',

      hydraulicOilType: 'ISO VG 68 هیدرولیک / CAT HYDO Advanced 10',
      hydraulicOilCapacity: 175,
      hydraulicFilterPart: 'CAT 1G-8878 فیلتر تانک هیدرولیک',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'CAT TDTO SAE 30 روغن اختصاصی گیربکس پاورشیفت',
      transmissionCapacity: 60,
      transmissionFilterPart: 'CAT 1R-0773 فیلتر گیربکس',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 واسکازین اکسل‌های جلو و عقب و ترمزها',
      differentialCapacity: 128,

      fanBelt: 'CAT 8PK1650 تسمه فن رادیاتور',
      alternatorBelt: 'CAT 13X1175 تسمه دینام',
      acBelt: 'CAT 13X1200 تسمه کمپرسور کولر کابین',

      greaseType: 'گریس کاترپیلار Ultra 5Moly Grease EP2',
      dailyGreasePointsCount: 26,
      coolantCapacity: 75,
      coolantType: 'CAT ELC Extended Life Coolant',
      fuelTankCapacity: 380,
      specsSource: 'پایگاه فنی کاترپیلار Caterpillar SIS Online Database 966G'
    }
  },
  {
    id: 'cat-kom-wa470-3',
    name: 'لودر کوماتسو WA470-3',
    manufacturer: 'Komatsu',
    model: 'WA470-3',
    category: 'ماشین‌آلات بارگیری و راهسازی',
    machineType: 'loader',
    defaultEngineModel: 'Komatsu SA6D125E-2 دیزلی شش سیلندر خطی',
    aliases: ['wa470', 'wa470-3'],
    notes: 'لودر قدرتمند جهت معادن سنگ و شن و ماسه با سیستم تعویض دنده اتوماتیک.',
    specs: {
      engineModel: 'Komatsu SA6D125E-2',
      engineOilType: '15W-40 CI-4 دیزلی سنگین',
      engineOilCapacity: 38,
      engineOilFilterPart: '600-211-1231 / LF3345',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: '600-311-8293 فیلتر آبگیر سوخت',
      fuelFilterSecondary: '600-311-8221 فیلتر گازوئیل اصلی',
      fuelFilterInterval: 500,

      airFilterPrimary: '600-181-7300 هواکش استوانه‌ای اولیه',
      airFilterSecondary: '600-181-7400 هواکش ایمنی',

      hydraulicOilType: 'ISO VG 68 روغن هیدرولیک ضدسایش',
      hydraulicOilCapacity: 200,
      hydraulicFilterPart: '07063-01142 المنت فیلتر هیدرولیک',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'SAE 30 TO-4 برای گیربکس و ترانسفر کیس',
      transmissionCapacity: 52,
      transmissionFilterPart: '714-07-28713 فیلتر گیربکس کوماتسو',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 واسکازین اکسل‌ها و دیفرانسیل لیمیتد اسلیپ',
      differentialCapacity: 80,

      fanBelt: 'تسمه فن 8PK1620 / 6150-81-8170',
      alternatorBelt: 'تسمه دینام 6150-82-3580',
      acBelt: '13X1050 تسمه کولر',

      greaseType: 'گریس پایه کلسیم یا لیتیوم کمپلکس EP2',
      dailyGreasePointsCount: 24,
      coolantCapacity: 68,
      coolantType: 'Komatsu Super Coolant AF-NAC',
      fuelTankCapacity: 380,
      specsSource: 'پایگاه فنی Komatsu Heavy Machinery Data WA470-3'
    }
  },
  {
    id: 'cat-kom-d155a-1',
    name: 'بولدوزر کوماتسو D155A-1 و A-2',
    manufacturer: 'Komatsu',
    model: 'D155A-2',
    category: 'ماشین‌آلات خاکی و تسطیح',
    machineType: 'bulldozer',
    defaultEngineModel: 'Komatsu S6D140-1 دیزلی ۶ سیلندر ۱۵.۲ لیتری',
    aliases: ['d155', 'd155a'],
    notes: 'بولدوزر سنگین ۳۲ تنی ویژه خاکبرداری سخت، باز کردن مسیر و ریپر زدن در سنگ.',
    specs: {
      engineModel: 'Komatsu S6D140-1',
      engineOilType: '15W-40 CI-4 / CH-4 دیزلی',
      engineOilCapacity: 50,
      engineOilFilterPart: '600-211-1340 فیلتر روغن موتور دوبل',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: '600-311-8293 فیلتر گازوئیل با تله آبگیر',
      fuelFilterSecondary: '600-311-8321 فیلتر سوخت اصلی',
      fuelFilterInterval: 500,

      airFilterPrimary: '600-181-8400 فیلتر هواکش دونالدسون',
      airFilterSecondary: '600-181-8420 فیلتر ایمنی درونی',

      hydraulicOilType: 'ISO VG 68 هیدرولیک جک‌های تیغه و ریپر',
      hydraulicOilCapacity: 110,
      hydraulicFilterPart: '07063-01210 فیلتر تانک هیدرولیک',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'SAE 30 TO-4 برای گیربکس تورک کنورتور توربین',
      transmissionCapacity: 85,
      transmissionFilterPart: '175-49-11222 فیلتر گیربکس و فیلتر مگنتی',
      transmissionInterval: 1000,

      differentialOilType: 'SAE 50 یا 85W-140 برای هوزینگ فاینال درایو چرخ دنده‌ها',
      differentialCapacity: 62,

      fanBelt: 'تسمه فن دوبل B-56 / 6211-81-8150',
      alternatorBelt: 'تسمه دینام 17X1250',
      acBelt: '13X1120 تسمه کمپرسور کولر',

      greaseType: 'گریس نسوز فشار قوی برای مفصل بازوی تیغه و سیلندر ریپر',
      dailyGreasePointsCount: 16,
      coolantCapacity: 85,
      coolantType: 'Komatsu Super Coolant AF-NAC',
      fuelTankCapacity: 600,
      specsSource: 'پایگاه اینترنتی دفترچه فنی و نگهداری Komatsu D155A'
    }
  },
  {
    id: 'cat-cat-d8r',
    name: 'بولدوزر کاترپیلار D8R',
    manufacturer: 'Caterpillar',
    model: 'D8R',
    category: 'ماشین‌آلات خاکی و تسطیح',
    machineType: 'bulldozer',
    defaultEngineModel: 'CAT 3406C DITA دیزلی توربوشارژ',
    aliases: ['d8r', 'cat d8'],
    notes: 'بولدوزر چرخ زنجیری مرتفع ۳۸ تنی با تیغه نیمه U.',
    specs: {
      engineModel: 'CAT 3406C DITA',
      engineOilType: '15W-40 CI-4 کاترپیلار DEO',
      engineOilCapacity: 45,
      engineOilFilterPart: 'CAT 1R-1808 / LF9009',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'CAT 1R-0770 فیلتر آبگیر سوخت',
      fuelFilterSecondary: 'CAT 1R-0762 فیلتر سوخت ۲ میکرون',
      fuelFilterInterval: 500,

      airFilterPrimary: 'CAT 6I-2505 فیلتر اولیه هواکش',
      airFilterSecondary: 'CAT 6I-2506 فیلتر ثانویه ایمنی',

      hydraulicOilType: 'CAT HYDO Advanced 10 یا ISO VG 68',
      hydraulicOilCapacity: 120,
      hydraulicFilterPart: 'CAT 1R-0777 فیلتر هیدرولیک باکت و تیلت',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'CAT TDTO SAE 30 روغن هوزینگ گیربکس و دیوایدر',
      transmissionCapacity: 92,
      transmissionFilterPart: 'CAT 1R-0773 فیلتر گیربکس',
      transmissionInterval: 1000,

      differentialOilType: 'CAT FDAO یا واسکازین 85W-140 برای فاینال چرخ‌ها',
      differentialCapacity: 58,

      fanBelt: 'CAT 4L-9844 تسمه پروانه',
      alternatorBelt: 'CAT 9L-6644 تسمه دینام',
      acBelt: 'CAT 13X1250 تسمه کولر',

      greaseType: 'گریس کاترپیلار با ۵٪ مولیبدن دی سولفید',
      dailyGreasePointsCount: 18,
      coolantCapacity: 82,
      coolantType: 'CAT ELC Coolant',
      fuelTankCapacity: 625,
      specsSource: 'پایگاه فنی کاترپیلار Caterpillar OMM D8R'
    }
  },
  {
    id: 'cat-kom-gd661',
    name: 'گریدر کوماتسو GD661A-1',
    manufacturer: 'Komatsu',
    model: 'GD661A-1',
    category: 'ماشین‌آلات تسطیح و شیب‌بندی',
    machineType: 'grader',
    defaultEngineModel: 'Komatsu S6D108-1 دیزلی توربوشارژ',
    aliases: ['gd661', 'gd661a'],
    notes: 'گریدر محبوب جهت تسطیح جاده‌های خاکی و پخش آسفالت با سیستم قفل دیفرانسیل.',
    specs: {
      engineModel: 'Komatsu S6D108-1',
      engineOilType: '15W-40 CI-4 دیزلی سنگین',
      engineOilCapacity: 26,
      engineOilFilterPart: '600-211-1231 / LF3345',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: '600-311-8293 فیلتر آبگیر سوخت اولیه',
      fuelFilterSecondary: '600-311-8221 فیلتر گازوئیل ثانویه',
      fuelFilterInterval: 500,

      airFilterPrimary: '600-181-6740 فیلتر هواکش بیرونی',
      airFilterSecondary: '600-181-6830 فیلتر هواکش ایمنی',

      hydraulicOilType: 'ISO VG 68 روغن هیدرولیک شیرهای کنترل تیغه',
      hydraulicOilCapacity: 95,
      hydraulicFilterPart: '07063-01100 فیلتر المنت هیدرولیک',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'SAE 30 TO-4 برای گیربکس فول پاورشیفت',
      transmissionCapacity: 38,
      transmissionFilterPart: '714-07-28712 فیلتر گیربکس',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 واسکازین تاندم چرخ‌ها و دیفرانسیل عقب',
      differentialCapacity: 64,

      fanBelt: '8PK1480 تسمه فن رادیاتور',
      alternatorBelt: 'تسمه دینام 17X1180',
      acBelt: '13X950 تسمه کولر',

      greaseType: 'گریس نسوز EP-2 چرخ گردان دایره تیغه و مفصل کمرشکن',
      dailyGreasePointsCount: 28,
      coolantCapacity: 42,
      coolantType: 'Komatsu AF-NAC',
      fuelTankCapacity: 340,
      specsSource: 'پایگاه فنی Komatsu Motor Grader Manual GD661A'
    }
  },
  {
    id: 'cat-hyu-r220-9',
    name: 'بیل مکانیکی هیوندای Hyundai R220LC-9',
    manufacturer: 'Hyundai',
    model: 'R220LC-9',
    category: 'ماشین‌آلات راهسازی و خاکی',
    machineType: 'excavator',
    defaultEngineModel: 'Cummins B5.9-C دیزلی ۶ سیلندر',
    aliases: ['r220', 'r220lc', 'هیوندای r220'],
    notes: 'بیل مکانیکی با شاسی بلند LC، هیدرولیک کاوازاکی ژاپن و کابین اپراتور مجهز.',
    specs: {
      engineModel: 'Cummins B5.9-C',
      engineOilType: '15W-40 CI-4 کامینز',
      engineOilCapacity: 24,
      engineOilFilterPart: 'Cummins LF3970 / LF3349 / 6736-51-5142',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'Fleetguard FS1280 فیلتر آبگیر سوخت',
      fuelFilterSecondary: 'Fleetguard FF5052 فیلتر گازوئیل',
      fuelFilterInterval: 500,

      airFilterPrimary: '11N6-26030 فیلتر هواکش بیرونی دونالدسون',
      airFilterSecondary: '11N6-26040 فیلتر هواکش داخلی ایمنی',

      hydraulicOilType: 'ISO VG 68 هیدرولیک فشار بالا',
      hydraulicOilCapacity: 250,
      hydraulicFilterPart: '31N8-01360 فیلتر روغن هیدرولیک تانک',
      hydraulicOilInterval: 2000,

      transmissionOilType: 'SAE 30 برای هوزینگ ریداکشن چرخ گردان',
      transmissionCapacity: 15,
      transmissionFilterPart: '31N4-01460 فیلتر پیلوت هیدرولیک',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 واسکازین موتورهای راهپیمایی چپ و راست',
      differentialCapacity: 14,

      fanBelt: 'تسمه شیاردار 8PK1435',
      alternatorBelt: 'تسمه دینام اتوماتیک',
      acBelt: 'تسمه کمپرسور کولر 13X980',

      greaseType: 'گریس صابون لیتیوم کمپلکس NLGI 2',
      dailyGreasePointsCount: 22,
      coolantCapacity: 35,
      coolantType: 'ضدیخ سنگین دیزلی ۵۰/۵۰',
      fuelTankCapacity: 400,
      specsSource: 'پایگاه فنی اینترنتی هیوندای Hyundai R220LC-9 Specs'
    }
  },
  {
    id: 'cat-hepco-ca25',
    name: 'غلطک ویبره خودکشش هپکو HEPCO CA25',
    manufacturer: 'HEPCO',
    model: 'CA25',
    category: 'ماشین‌آلات تراکم خاک و آسفالت',
    machineType: 'roller',
    defaultEngineModel: 'Deutz F6L912 یا Cummins 4BT',
    aliases: ['ca25', 'هپکو ca25'],
    notes: 'غلطک ویبراتور ۱۰ تنی جهت کوبش و متراکم‌سازی بستر خاکریز و زیرسازی راه.',
    specs: {
      engineModel: 'Deutz F6L912 / Cummins 4BT3.9',
      engineOilType: '15W-40 CI-4 یا 20W-50 دیزلی',
      engineOilCapacity: 18,
      engineOilFilterPart: 'MANN W 940 / 1174416 فیلتر دویتس یا LF3349 کامینز',
      engineOilChangeInterval: 250,

      fuelFilterPrimary: 'MANN WK 842/2 فیلتر گازوئیل با کاسه آبگیر',
      fuelFilterSecondary: 'MANN WK 723 فیلتر سوخت خطی',
      fuelFilterInterval: 500,

      airFilterPrimary: 'MANN C 17 225 فیلتر هوای اصلی',
      airFilterSecondary: 'MANN CF 170 فیلتر ثانویه ایمنی',

      hydraulicOilType: 'ISO VG 68 برای پمپ‌های حرکت و ویبره ساور دانفوس',
      hydraulicOilCapacity: 105,
      hydraulicFilterPart: 'فیلتر فشار قوی هیدرولیک هپکو HF6510',
      hydraulicOilInterval: 1500,

      transmissionOilType: '85W-140 واسکازین گیربکس و محفظه درام ویبره',
      transmissionCapacity: 22,
      transmissionFilterPart: 'صافی مگنتی درام ویبره',
      transmissionInterval: 1000,

      differentialOilType: '85W-140 واسکازین اکسل عقب',
      differentialCapacity: 16,

      fanBelt: 'تسمه پروانه 13X1200',
      alternatorBelt: 'تسمه دینام 10X1025',
      acBelt: '13X925 تسمه کولر کابین',

      greaseType: 'گریس نسوز یاتاقان‌های شفت ویبره و کمرشکن',
      dailyGreasePointsCount: 14,
      coolantCapacity: 22,
      coolantType: 'هواخنک (دویتس) / ۵۰-۵۰ (کامینز)',
      fuelTankCapacity: 260,
      specsSource: 'پایگاه مشخصات فنی ماشین‌آلات راهسازی هپکو (HEPCO CA25)'
    }
  }
];

export function loadCustomCatalogItems(): MachineCatalogItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_CATALOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getFullMachineCatalog(): MachineCatalogItem[] {
  const customItems = loadCustomCatalogItems();
  const byId = new Map<string, MachineCatalogItem>();
  earthmovingCatalog.forEach((item) => byId.set(item.id, item));
  customItems.forEach((item) => byId.set(item.id, { ...item, isCustom: true }));
  return Array.from(byId.values());
}

export function saveCustomCatalogItem(item: MachineCatalogItem): MachineCatalogItem[] {
  const existing = loadCustomCatalogItems();
  const tagged = { ...item, isCustom: true };
  const idx = existing.findIndex((c) => c.id === item.id);
  const next = idx >= 0 ? existing.map((c, i) => (i === idx ? tagged : c)) : [tagged, ...existing];
  try {
    localStorage.setItem(CUSTOM_CATALOG_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return getFullMachineCatalog();
}

export function deleteCustomCatalogItem(id: string): MachineCatalogItem[] {
  const next = loadCustomCatalogItems().filter((c) => c.id !== id);
  try {
    localStorage.setItem(CUSTOM_CATALOG_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return getFullMachineCatalog();
}

function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\(\)\/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Searches the verified internet/offline catalog (including user-added/edited custom templates)
 * for matching machine specs across Earthmoving, Cranes, Trucks, Generators, and Light Fleet.
 */
export function queryOnlineMachineSpecs(
  query: string,
  extraContext?: string
): MachineCatalogItem | null {
  const combined = normalizeQuery(`${query || ''} ${extraContext || ''}`);
  if (!combined) return null;

  const catalog = getFullMachineCatalog();

  // 1. Exact model or alias inclusion (longest alias match wins for specificity)
  let bestMatch: { item: MachineCatalogItem; score: number } | null = null;

  for (const item of catalog) {
    let score = 0;
    const modelNorm = normalizeQuery(item.model);
    const nameNorm = normalizeQuery(item.name);
    const mfgNorm = normalizeQuery(item.manufacturer);

    if (modelNorm && combined === modelNorm) score += 200;
    if (modelNorm && combined.includes(modelNorm)) score += 120 + modelNorm.length;
    if (nameNorm && nameNorm.includes(normalizeQuery(query || '')) && (query || '').trim().length >= 3) {
      score += 100;
    }

    if (item.aliases) {
      for (const alias of item.aliases) {
        const aNorm = normalizeQuery(alias);
        if (aNorm && combined.includes(aNorm)) {
          score += 90 + aNorm.length * 2;
        }
      }
    }

    const tokens = combined.split(/[\s\-_]+/).filter((t) => t.length >= 2);
    for (const token of tokens) {
      if (modelNorm.includes(token)) score += 20 + token.length;
      if (nameNorm.includes(token)) score += 14 + token.length;
      if (mfgNorm.includes(token)) score += 8;
    }

    if (score > 0 && (!bestMatch || score > bestMatch.score)) {
      bestMatch = { item, score };
    }
  }

  return bestMatch ? bestMatch.item : null;
}

/**
 * Fetches live online technical summary from Wikipedia API when internet is available,
 * and merges it with our verified Fleetguard/Donaldson/OEM catalog.
 */
export async function fetchLiveOnlineMachineSpecs(
  query: string,
  extraContext?: string
): Promise<{
  item: MachineCatalogItem | null;
  liveWebSummary?: string;
  fetchedFromInternet: boolean;
}> {
  const catalogMatch = queryOnlineMachineSpecs(query, extraContext);
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { item: catalogMatch, fetchedFromInternet: false };
  }

  const searchTitle = (catalogMatch?.manufacturer && catalogMatch?.model
    ? `${catalogMatch.manufacturer} ${catalogMatch.model}`
    : query
  )
    .replace(/[\(\)]/g, ' ')
    .trim();

  if (!searchTitle) {
    return { item: catalogMatch, fetchedFromInternet: false };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      searchTitle
    )}&srlimit=1&format=json&origin=*`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return { item: catalogMatch, fetchedFromInternet: false };
    }
    const data = await res.json();
    const hit = data?.query?.search?.[0];
    if (hit?.snippet) {
      const cleanSnippet = String(hit.snippet).replace(/<[^>]+>/g, '').trim();
      return {
        item: catalogMatch,
        liveWebSummary: `${hit.title}: ${cleanSnippet}`,
        fetchedFromInternet: true
      };
    }
  } catch {
    // Offline or timeout — gracefully fall back to verified catalog
  }

  return { item: catalogMatch, fetchedFromInternet: false };
}
