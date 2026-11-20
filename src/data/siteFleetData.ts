// OMK.CMMS - Data from Site Workbook & ClickUp CMMS (39 Machines, 96 PM Plans, 101 Fuel Records)
import { MachineryAsset, MachineType } from '../types';
import { earthmovingCatalog, queryOnlineMachineSpecs } from './earthmovingDatabase';

export interface SiteFuelRecord {
  equipmentId: string;
  date: string;
  liters: number;
  type: string;
  note?: string;
}

export interface SitePMPlan {
  id: string;
  equipmentId: string;
  interval: number;
  unit: string;
  tasks: { fa: string; en: string }[];
  lastMeter: number | null;
  lastDate: string | null;
}

export const rawSitePMPlans: SitePMPlan[] = [
  {
    "id": "14232-1000",
    "equipmentId": "14232",
    "interval": 1000,
    "unit": "km",
    "tasks": [
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      }
    ],
    "lastMeter": 21500,
    "lastDate": "2025-05-10"
  },
  {
    "id": "14232-5000",
    "equipmentId": "14232",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "تعویض فیلتر هواکش",
        "en": "Replace air filter"
      }
    ],
    "lastMeter": 21500,
    "lastDate": "2025-05-10"
  },
  {
    "id": "14231-1000",
    "equipmentId": "14231",
    "interval": 1000,
    "unit": "km",
    "tasks": [
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      }
    ],
    "lastMeter": 136400,
    "lastDate": "2025-10-12"
  },
  {
    "id": "14231-5000",
    "equipmentId": "14231",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      }
    ],
    "lastMeter": 136400,
    "lastDate": "2025-10-12"
  },
  {
    "id": "14231-10000",
    "equipmentId": "14231",
    "interval": 10000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض فیلتر هواکش",
        "en": "Replace air filter"
      },
      {
        "fa": "تعویض صافی بنزین",
        "en": "Replace petrol strainer"
      }
    ],
    "lastMeter": 136400,
    "lastDate": "2025-10-12"
  },
  {
    "id": "14231-60000",
    "equipmentId": "14231",
    "interval": 60000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن گیربکس",
        "en": "Change gearbox oil"
      },
      {
        "fa": "تعویض واسکازین دیفرانسیل",
        "en": "Change differential oil"
      }
    ],
    "lastMeter": 136400,
    "lastDate": "2025-10-12"
  },
  {
    "id": "14231-70000",
    "equipmentId": "14231",
    "interval": 70000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض تسمه تایم",
        "en": "Replace timing belt"
      }
    ],
    "lastMeter": 136400,
    "lastDate": "2025-10-12"
  },
  {
    "id": "14229-1000",
    "equipmentId": "14229",
    "interval": 1000,
    "unit": "km",
    "tasks": [
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-01-18"
  },
  {
    "id": "14229-5000",
    "equipmentId": "14229",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید واسکازین دیفرانسیل",
        "en": "Check differential oil"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-01-18"
  },
  {
    "id": "14229-10000",
    "equipmentId": "14229",
    "interval": 10000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض فیلتر هواکش",
        "en": "Replace air filter"
      },
      {
        "fa": "تعویض صافی بنزین",
        "en": "Replace petrol strainer"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-01-18"
  },
  {
    "id": "14229-60000",
    "equipmentId": "14229",
    "interval": 60000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن گیربکس",
        "en": "Change gearbox oil"
      },
      {
        "fa": "تعویض واسکازین دیفرانسیل عقب",
        "en": "Change rear differential oil"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-01-18"
  },
  {
    "id": "14228-1000",
    "equipmentId": "14228",
    "interval": 1000,
    "unit": "km",
    "tasks": [
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-10-26"
  },
  {
    "id": "14228-5000",
    "equipmentId": "14228",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-10-26"
  },
  {
    "id": "14228-10000",
    "equipmentId": "14228",
    "interval": 10000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض فیلتر هواکش",
        "en": "Replace air filter"
      },
      {
        "fa": "تعویض صافی بنزین",
        "en": "Replace petrol strainer"
      },
      {
        "fa": "تعویض فیلتر کابین",
        "en": "Replace cabin filter"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-10-26"
  },
  {
    "id": "14220-1000",
    "equipmentId": "14220",
    "interval": 1000,
    "unit": "km",
    "tasks": [
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-01-18"
  },
  {
    "id": "14220-5000",
    "equipmentId": "14220",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید واسکازین دیفرانسیل",
        "en": "Check differential oil"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-01-18"
  },
  {
    "id": "14220-10000",
    "equipmentId": "14220",
    "interval": 10000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض فیلتر هواکش",
        "en": "Replace air filter"
      },
      {
        "fa": "تعویض صافی بنزین",
        "en": "Replace petrol strainer"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-01-18"
  },
  {
    "id": "14220-60000",
    "equipmentId": "14220",
    "interval": 60000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن گیربکس",
        "en": "Change gearbox oil"
      },
      {
        "fa": "تعویض واسکازین دیفرانسیل عقب",
        "en": "Change rear differential oil"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-01-18"
  },
  {
    "id": "14208-5000",
    "equipmentId": "14208",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      }
    ],
    "lastMeter": 625000,
    "lastDate": "2026-08-28"
  },
  {
    "id": "13405-50",
    "equipmentId": "13405",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 169,
    "lastDate": "2025-07-26"
  },
  {
    "id": "13405-150",
    "equipmentId": "13405",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      }
    ],
    "lastMeter": 169,
    "lastDate": "2025-07-26"
  },
  {
    "id": "13404-50",
    "equipmentId": "13404",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": "2025-08-24"
  },
  {
    "id": "13404-150",
    "equipmentId": "13404",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      }
    ],
    "lastMeter": null,
    "lastDate": "2025-08-24"
  },
  {
    "id": "13404-300",
    "equipmentId": "13404",
    "interval": 300,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "تمیز کردن صافی ته باک سوخت",
        "en": "Clean fuel-tank strainer"
      }
    ],
    "lastMeter": null,
    "lastDate": "2025-08-24"
  },
  {
    "id": "12512-50",
    "equipmentId": "12512",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 5745,
    "lastDate": "2025-09-14"
  },
  {
    "id": "12512-120",
    "equipmentId": "12512",
    "interval": 120,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      }
    ],
    "lastMeter": 5745,
    "lastDate": "2025-09-14"
  },
  {
    "id": "13403-2000",
    "equipmentId": "13403",
    "interval": 2000,
    "unit": "km",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-01"
  },
  {
    "id": "13403-5000",
    "equipmentId": "13403",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-01"
  },
  {
    "id": "13403-15000",
    "equipmentId": "13403",
    "interval": 15000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "سرویس فیلتر آبگیرگازوئیل",
        "en": "Service diesel water-separator"
      },
      {
        "fa": "تمیز کردن صافی ته باک سوخت",
        "en": "Clean fuel-tank strainer"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-01"
  },
  {
    "id": "12508-50",
    "equipmentId": "12508",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدیدتسمه ها و درصورت نیاز تنظیم آنها",
        "en": "Inspect & adjust belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "بازدید ضربه گیر ها",
        "en": "Inspect shock absorbers"
      }
    ],
    "lastMeter": null,
    "lastDate": "2025-09-20"
  },
  {
    "id": "12508-120",
    "equipmentId": "12508",
    "interval": 120,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      }
    ],
    "lastMeter": null,
    "lastDate": "2025-09-20"
  },
  {
    "id": "12508-300",
    "equipmentId": "12508",
    "interval": 300,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      }
    ],
    "lastMeter": null,
    "lastDate": "2025-09-20"
  },
  {
    "id": "13008-1000",
    "equipmentId": "13008",
    "interval": 1000,
    "unit": "km",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن موتور",
        "en": "Check engine oil"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "13008-5000",
    "equipmentId": "13008",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور(3عدد)",
        "en": "Replace engine oil filters (×3)"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدیدتسمه پروانه",
        "en": "Inspect fan belt"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "13008-10000",
    "equipmentId": "13008",
    "interval": 10000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "تعویض فیلترآبگیر گازوئیل",
        "en": "Replace diesel water-separator"
      },
      {
        "fa": "بازدید واسکازین مندل ها",
        "en": "Check final-drive oil"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "13007-1000",
    "equipmentId": "13007",
    "interval": 1000,
    "unit": "km",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن موتور",
        "en": "Check engine oil"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 1334944,
    "lastDate": "2026-10-26"
  },
  {
    "id": "13007-5000",
    "equipmentId": "13007",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور(3عدد)",
        "en": "Replace engine oil filters (×3)"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدیدتسمه پروانه",
        "en": "Inspect fan belt"
      }
    ],
    "lastMeter": 1334944,
    "lastDate": "2026-10-26"
  },
  {
    "id": "13004-1000",
    "equipmentId": "13004",
    "interval": 1000,
    "unit": "km",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن موتور",
        "en": "Check engine oil"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "13004-5000",
    "equipmentId": "13004",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور(3عدد)",
        "en": "Replace engine oil filters (×3)"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدیدتسمه پروانه",
        "en": "Inspect fan belt"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "13004-10000",
    "equipmentId": "13004",
    "interval": 10000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "تعویض فیلترآبگیر گازوئیل",
        "en": "Replace diesel water-separator"
      },
      {
        "fa": "بازدید واسکازین مندل ها",
        "en": "Check final-drive oil"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "13002-1000",
    "equipmentId": "13002",
    "interval": 1000,
    "unit": "km",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن موتور",
        "en": "Check engine oil"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-10-08"
  },
  {
    "id": "13002-5000",
    "equipmentId": "13002",
    "interval": 5000,
    "unit": "km",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور(3عدد)",
        "en": "Replace engine oil filters (×3)"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدیدتسمه پروانه",
        "en": "Inspect fan belt"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-10-08"
  },
  {
    "id": "13003-50",
    "equipmentId": "13003",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن موتور",
        "en": "Check engine oil"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 441,
    "lastDate": "2026-02-11"
  },
  {
    "id": "13003-150",
    "equipmentId": "13003",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدیدتسمه پروانه",
        "en": "Inspect fan belt"
      }
    ],
    "lastMeter": 441,
    "lastDate": "2026-02-11"
  },
  {
    "id": "13003-300",
    "equipmentId": "13003",
    "interval": 300,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلترآبگیر گازوئیل",
        "en": "Replace diesel water-separator"
      },
      {
        "fa": "بازدید واسکازین مندل ها",
        "en": "Check final-drive oil"
      }
    ],
    "lastMeter": 441,
    "lastDate": "2026-02-11"
  },
  {
    "id": "12103-50",
    "equipmentId": "12103",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن موتور",
        "en": "Check engine oil"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدید تسمه ها و پروانه ها",
        "en": "Inspect belts & fan"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": "2025-10-14"
  },
  {
    "id": "12103-120",
    "equipmentId": "12103",
    "interval": 120,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید واسکازین گیربکس",
        "en": "Check gearbox gear oil"
      },
      {
        "fa": "بازدید واسکازین دیفرانسیل",
        "en": "Check differential oil"
      }
    ],
    "lastMeter": null,
    "lastDate": "2025-10-14"
  },
  {
    "id": "12102-50",
    "equipmentId": "12102",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن موتور",
        "en": "Check engine oil"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدید تسمه ها و پروانه ها",
        "en": "Inspect belts & fan"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-03"
  },
  {
    "id": "12102-120",
    "equipmentId": "12102",
    "interval": 120,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید واسکازین گیربکس",
        "en": "Check gearbox gear oil"
      },
      {
        "fa": "بازدید واسکازین دیفرانسیل",
        "en": "Check differential oil"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-03"
  },
  {
    "id": "12102-300",
    "equipmentId": "12102",
    "interval": 300,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "تعویض فیلترآبگیر گازوئیل",
        "en": "Replace diesel water-separator"
      },
      {
        "fa": "بازدید واسکازین مندل ها",
        "en": "Check final-drive oil"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-03"
  },
  {
    "id": "13209-50",
    "equipmentId": "13209",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید رولیک های دیگ میکسر",
        "en": "Inspect mixer drum rollers"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 510,
    "lastDate": "2026-10-26"
  },
  {
    "id": "13209-150",
    "equipmentId": "13209",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "تعویض روغن میکسر",
        "en": "Change mixer oil"
      },
      {
        "fa": "تعویض فیلتر روغن میکسر",
        "en": "Replace mixer oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدید واسکازین دیگ میکسر",
        "en": "Check mixer drum gear oil"
      },
      {
        "fa": "بازدید روغن هیدرولیک میکسر",
        "en": "Check mixer hydraulic oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      }
    ],
    "lastMeter": 510,
    "lastDate": "2026-10-26"
  },
  {
    "id": "13207-50",
    "equipmentId": "13207",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید رولیک های دیگ میکسر",
        "en": "Inspect mixer drum rollers"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 5657,
    "lastDate": "2026-02-05"
  },
  {
    "id": "13207-150",
    "equipmentId": "13207",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "تعویض روغن میکسر",
        "en": "Change mixer oil"
      },
      {
        "fa": "تعویض فیلتر روغن میکسر",
        "en": "Replace mixer oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدید واسکازین دیگ میکسر",
        "en": "Check mixer drum gear oil"
      },
      {
        "fa": "بازدید روغن هیدرولیک میکسر",
        "en": "Check mixer hydraulic oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      }
    ],
    "lastMeter": 5657,
    "lastDate": "2026-02-05"
  },
  {
    "id": "13202-50",
    "equipmentId": "13202",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 11885,
    "lastDate": "2026-10-26"
  },
  {
    "id": "13202-150",
    "equipmentId": "13202",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "تعویض روغن میکسر",
        "en": "Change mixer oil"
      },
      {
        "fa": "تعویض فیلتر روغن میکسر",
        "en": "Replace mixer oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدید روغن هیدرولیک میکسر",
        "en": "Check mixer hydraulic oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      }
    ],
    "lastMeter": 11885,
    "lastDate": "2026-10-26"
  },
  {
    "id": "13202-300",
    "equipmentId": "13202",
    "interval": 300,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "تعویض فیلتر گازوئیل میکسر",
        "en": "Replace mixer diesel filter"
      },
      {
        "fa": "تمیز کردن صافی ته باک سوخت",
        "en": "Clean fuel-tank strainer"
      },
      {
        "fa": "بازدید واسکازین مندل ها",
        "en": "Check final-drive oil"
      }
    ],
    "lastMeter": 11885,
    "lastDate": "2026-10-26"
  },
  {
    "id": "13201-50",
    "equipmentId": "13201",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 2283,
    "lastDate": "2026-10-26"
  },
  {
    "id": "13201-150",
    "equipmentId": "13201",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "تعویض روغن میکسر",
        "en": "Change mixer oil"
      },
      {
        "fa": "تعویض فیلتر روغن میکسر",
        "en": "Replace mixer oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدید روغن هیدرولیک میکسر",
        "en": "Check mixer hydraulic oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      }
    ],
    "lastMeter": 2283,
    "lastDate": "2026-10-26"
  },
  {
    "id": "13505-50",
    "equipmentId": "13505",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش کاغذی",
        "en": "Service paper air filter"
      },
      {
        "fa": "سرویس فیلتر هواکش روغنی",
        "en": "Service oil-bath air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-02"
  },
  {
    "id": "13505-100",
    "equipmentId": "13505",
    "interval": 100,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور اولیه",
        "en": "Replace primary oil filter"
      },
      {
        "fa": "تعویض فیلتر روغن موتور ثانویه",
        "en": "Replace secondary oil filter"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-02"
  },
  {
    "id": "13506-50",
    "equipmentId": "13506",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش کاغذی",
        "en": "Service paper air filter"
      },
      {
        "fa": "سرویس فیلتر هواکش روغنی",
        "en": "Service oil-bath air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-03"
  },
  {
    "id": "13506-100",
    "equipmentId": "13506",
    "interval": 100,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور اولیه",
        "en": "Replace primary oil filter"
      },
      {
        "fa": "تعویض فیلتر روغن موتور ثانویه",
        "en": "Replace secondary oil filter"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-03"
  },
  {
    "id": "13506-300",
    "equipmentId": "13506",
    "interval": 300,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "تمیز کردن صافی ته باک سوخت",
        "en": "Clean fuel-tank strainer"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-03"
  },
  {
    "id": "13507-50",
    "equipmentId": "13507",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "تخلیه آب و رسوبات تانک باد",
        "en": "Drain air-tank water & sludge"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 252,
    "lastDate": "2026-10-20"
  },
  {
    "id": "13507-120",
    "equipmentId": "13507",
    "interval": 120,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      }
    ],
    "lastMeter": 252,
    "lastDate": "2026-10-20"
  },
  {
    "id": "13507-240",
    "equipmentId": "13507",
    "interval": 240,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "تمیز کردن صافی ته باک سوخت",
        "en": "Clean fuel-tank strainer"
      },
      {
        "fa": "بازدید واسکازین مندل ها",
        "en": "Check final-drive oil"
      }
    ],
    "lastMeter": 252,
    "lastDate": "2026-10-20"
  },
  {
    "id": "13304-50",
    "equipmentId": "13304",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدیدتسمه ها و درصورت نیاز تنظیم آنها",
        "en": "Inspect & adjust belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "تخلیه آب و رسوبات تانک باد",
        "en": "Drain air-tank water & sludge"
      },
      {
        "fa": "بازدید کرپی ها و اتصالات تانکر",
        "en": "Inspect tanker couplings & fittings"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-02"
  },
  {
    "id": "13304-150",
    "equipmentId": "13304",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-02"
  },
  {
    "id": "13304-300",
    "equipmentId": "13304",
    "interval": 300,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "تمیز کردن صافی ته باک سوخت",
        "en": "Clean fuel-tank strainer"
      },
      {
        "fa": "بازدید واسکازین مندل ها",
        "en": "Check final-drive oil"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-02"
  },
  {
    "id": "13304-500",
    "equipmentId": "13304",
    "interval": 500,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر خشک کن",
        "en": "Replace air-dryer filter"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-11-02"
  },
  {
    "id": "13102-50",
    "equipmentId": "13102",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "بازدید روغن جک بالابر",
        "en": "Check lift-cylinder oil"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "13102-150",
    "equipmentId": "13102",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "13113-50",
    "equipmentId": "13113",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "بازدید روغن جک بالابر",
        "en": "Check lift-cylinder oil"
      }
    ],
    "lastMeter": 5680,
    "lastDate": "2025-07-21"
  },
  {
    "id": "13113-150",
    "equipmentId": "13113",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": 5680,
    "lastDate": "2025-07-21"
  },
  {
    "id": "13117-50",
    "equipmentId": "13117",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "بازدید روغن جک بالابر",
        "en": "Check lift-cylinder oil"
      }
    ],
    "lastMeter": 25,
    "lastDate": "2026-11-08"
  },
  {
    "id": "13117-150",
    "equipmentId": "13117",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": 25,
    "lastDate": "2026-11-08"
  },
  {
    "id": "13117-450",
    "equipmentId": "13117",
    "interval": 450,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "بازدید واسکازین مندل ها",
        "en": "Check final-drive oil"
      }
    ],
    "lastMeter": 25,
    "lastDate": "2026-11-08"
  },
  {
    "id": "13116-50",
    "equipmentId": "13116",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش",
        "en": "Service air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      },
      {
        "fa": "بازدید روغن جک بالابر",
        "en": "Check lift-cylinder oil"
      }
    ],
    "lastMeter": 9627,
    "lastDate": "2026-11-07"
  },
  {
    "id": "13116-150",
    "equipmentId": "13116",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "تنظیم باد لاستیکها",
        "en": "Set tyre pressure"
      },
      {
        "fa": "بازدید فنرها",
        "en": "Inspect springs"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": 9627,
    "lastDate": "2026-11-07"
  },
  {
    "id": "11601-50",
    "equipmentId": "11601",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری",
        "en": "Grease points"
      },
      {
        "fa": "سرویس فیلتر هواکش کاغذی",
        "en": "Service paper air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید تسمه ها",
        "en": "Inspect belts"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-10-08"
  },
  {
    "id": "11601-100",
    "equipmentId": "11601",
    "interval": 100,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-10-08"
  },
  {
    "id": "11601-200",
    "equipmentId": "11601",
    "interval": 200,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-10-08"
  },
  {
    "id": "11101-50",
    "equipmentId": "11101",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش کاغذی",
        "en": "Service paper air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 3725,
    "lastDate": "2026-02-16"
  },
  {
    "id": "11101-120",
    "equipmentId": "11101",
    "interval": 120,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید ناخن و پیچ های آن",
        "en": "Inspect bucket teeth & bolts"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": 3725,
    "lastDate": "2026-02-16"
  },
  {
    "id": "11101-300",
    "equipmentId": "11101",
    "interval": 300,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض فیلتر گازوئیل",
        "en": "Replace diesel filter"
      },
      {
        "fa": "تعویض فیلتر آبگیر گازوئیل",
        "en": "Replace diesel water-separator"
      },
      {
        "fa": "بازدید واسکازین توپی چرخها و دیفرانسیل",
        "en": "Check wheel-hub & differential grease"
      },
      {
        "fa": "تمیز کردن اطراف رادیاتور",
        "en": "Clean around radiator"
      }
    ],
    "lastMeter": 3725,
    "lastDate": "2026-02-16"
  },
  {
    "id": "11404-50",
    "equipmentId": "11404",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش کاغذی",
        "en": "Service paper air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-10-08"
  },
  {
    "id": "11404-150",
    "equipmentId": "11404",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید پره های خورشیدی سنگ",
        "en": "Inspect planetary gear set"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": null,
    "lastDate": "2026-10-08"
  },
  {
    "id": "11403-50",
    "equipmentId": "11403",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش کاغذی",
        "en": "Service paper air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "11403-150",
    "equipmentId": "11403",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید پره های خورشیدی سنگ",
        "en": "Inspect planetary gear set"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "11307-50",
    "equipmentId": "11307",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری چکش وبوم",
        "en": "Grease hammer & boom"
      },
      {
        "fa": "سرویس فیلتر هواکش کاغذی",
        "en": "Service paper air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن گیربکس گردان",
        "en": "Check swing gearbox oil"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "11307-150",
    "equipmentId": "11307",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید ناخن و پیم های آن",
        "en": "Inspect bucket teeth & pins"
      },
      {
        "fa": "بازدید واسکازین چرخها",
        "en": "Check wheel gear oil"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "11202-50",
    "equipmentId": "11202",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری کامل",
        "en": "Full greasing"
      },
      {
        "fa": "سرویس فیلتر هواکش کاغذی",
        "en": "Service paper air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "11202-150",
    "equipmentId": "11202",
    "interval": 150,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "سرویس هواکش روغنی",
        "en": "Service oil-bath air cleaner"
      },
      {
        "fa": "بازدید دم تیغ و گوشه تیغ",
        "en": "Inspect blade edge & corner bits"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": null,
    "lastDate": null
  },
  {
    "id": "11103-50",
    "equipmentId": "11103",
    "interval": 50,
    "unit": "h",
    "tasks": [
      {
        "fa": "گریسکاری باکت وبوم",
        "en": "Grease bucket & boom"
      },
      {
        "fa": "سرویس فیلتر هواکش کاغذی",
        "en": "Service paper air filter"
      },
      {
        "fa": "بازدید آب باطری و قفلهای آن",
        "en": "Check battery water & terminals"
      },
      {
        "fa": "بازدید روغن هیدرولیک",
        "en": "Check hydraulic oil"
      },
      {
        "fa": "بازدید روغن گیربکس",
        "en": "Check gearbox oil"
      },
      {
        "fa": "بازدید روغن ترمز",
        "en": "Check brake fluid"
      },
      {
        "fa": "بازدید آب رادیاتور",
        "en": "Check radiator coolant"
      }
    ],
    "lastMeter": 13100,
    "lastDate": "2026-11-07"
  },
  {
    "id": "11103-120",
    "equipmentId": "11103",
    "interval": 120,
    "unit": "h",
    "tasks": [
      {
        "fa": "تعویض روغن موتور",
        "en": "Change engine oil"
      },
      {
        "fa": "تعویض فیلتر روغن موتور",
        "en": "Replace engine oil filter"
      },
      {
        "fa": "بازدید ناخن و پیم های آن",
        "en": "Inspect bucket teeth & pins"
      },
      {
        "fa": "بازدید واسکازین چرخها",
        "en": "Check wheel gear oil"
      },
      {
        "fa": "بازدیدتسمه پروانه و درصورت نیاز تنظیم آن",
        "en": "Inspect & adjust fan belt"
      }
    ],
    "lastMeter": 13100,
    "lastDate": "2026-11-07"
  }
];

export const rawSiteFuelRecords: SiteFuelRecord[] = [
  {
    "equipmentId": "11103",
    "date": "2026-10-01",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-02",
    "liters": 150,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-04",
    "liters": 180,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-05",
    "liters": 130,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-06",
    "liters": 160,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-08",
    "liters": 140,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-09",
    "liters": 150,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-12",
    "liters": 140,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-14",
    "liters": 190,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-15",
    "liters": 140,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-16",
    "liters": 120,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-19",
    "liters": 160,
    "type": "issue"
  },
  {
    "equipmentId": "11103",
    "date": "2026-10-22",
    "liters": 100,
    "type": "issue"
  },
  {
    "equipmentId": "11307",
    "date": "2026-10-01",
    "liters": 400,
    "type": "issue"
  },
  {
    "equipmentId": "11307",
    "date": "2026-10-03",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "11307",
    "date": "2026-10-05",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "11307",
    "date": "2026-10-07",
    "liters": 350,
    "type": "issue"
  },
  {
    "equipmentId": "11307",
    "date": "2026-10-11",
    "liters": 400,
    "type": "issue"
  },
  {
    "equipmentId": "11307",
    "date": "2026-10-13",
    "liters": 100,
    "type": "issue"
  },
  {
    "equipmentId": "11307",
    "date": "2026-10-17",
    "liters": 430,
    "type": "issue"
  },
  {
    "equipmentId": "11307",
    "date": "2026-10-20",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-01",
    "liters": 300,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-02",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-04",
    "liters": 180,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-06",
    "liters": 140,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-08",
    "liters": 180,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-09",
    "liters": 210,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-11",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-14",
    "liters": 170,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-15",
    "liters": 160,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-16",
    "liters": 140,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-18",
    "liters": 230,
    "type": "issue"
  },
  {
    "equipmentId": "11202",
    "date": "2026-10-22",
    "liters": 150,
    "type": "issue"
  },
  {
    "equipmentId": "11401",
    "date": "2026-10-01",
    "liters": 150,
    "type": "issue"
  },
  {
    "equipmentId": "11401",
    "date": "2026-10-03",
    "liters": 50,
    "type": "issue"
  },
  {
    "equipmentId": "11401",
    "date": "2026-10-05",
    "liters": 100,
    "type": "issue"
  },
  {
    "equipmentId": "11401",
    "date": "2026-10-09",
    "liters": 50,
    "type": "issue"
  },
  {
    "equipmentId": "11401",
    "date": "2026-10-11",
    "liters": 60,
    "type": "issue"
  },
  {
    "equipmentId": "11401",
    "date": "2026-10-13",
    "liters": 90,
    "type": "issue"
  },
  {
    "equipmentId": "11401",
    "date": "2026-10-15",
    "liters": 60,
    "type": "issue"
  },
  {
    "equipmentId": "11401",
    "date": "2026-10-17",
    "liters": 70,
    "type": "issue"
  },
  {
    "equipmentId": "11401",
    "date": "2026-10-21",
    "liters": 50,
    "type": "issue"
  },
  {
    "equipmentId": "11403",
    "date": "2026-10-01",
    "liters": 150,
    "type": "issue"
  },
  {
    "equipmentId": "11403",
    "date": "2026-10-04",
    "liters": 100,
    "type": "issue"
  },
  {
    "equipmentId": "11403",
    "date": "2026-10-06",
    "liters": 60,
    "type": "issue"
  },
  {
    "equipmentId": "11403",
    "date": "2026-10-08",
    "liters": 50,
    "type": "issue"
  },
  {
    "equipmentId": "11403",
    "date": "2026-10-10",
    "liters": 40,
    "type": "issue"
  },
  {
    "equipmentId": "11403",
    "date": "2026-10-12",
    "liters": 60,
    "type": "issue"
  },
  {
    "equipmentId": "11403",
    "date": "2026-10-14",
    "liters": 80,
    "type": "issue"
  },
  {
    "equipmentId": "11403",
    "date": "2026-10-17",
    "liters": 80,
    "type": "issue"
  },
  {
    "equipmentId": "12512",
    "date": "2026-10-01",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "12512",
    "date": "2026-10-08",
    "liters": 400,
    "type": "issue"
  },
  {
    "equipmentId": "12512",
    "date": "2026-10-15",
    "liters": 250,
    "type": "issue"
  },
  {
    "equipmentId": "12512",
    "date": "2026-10-20",
    "liters": 250,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-01",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-02",
    "liters": 150,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-03",
    "liters": 150,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-05",
    "liters": 150,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-07",
    "liters": 100,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-08",
    "liters": 140,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-10",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-13",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-16",
    "liters": 170,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-17",
    "liters": 190,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-18",
    "liters": 100,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-19",
    "liters": 160,
    "type": "issue"
  },
  {
    "equipmentId": "13506",
    "date": "2026-10-21",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-01",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-02",
    "liters": 100,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-03",
    "liters": 180,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-04",
    "liters": 160,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-06",
    "liters": 100,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-07",
    "liters": 180,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-09",
    "liters": 170,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-13",
    "liters": 140,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-15",
    "liters": 230,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-17",
    "liters": 180,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-18",
    "liters": 190,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-19",
    "liters": 180,
    "type": "issue"
  },
  {
    "equipmentId": "13201",
    "date": "2026-10-22",
    "liters": 140,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-01",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-02",
    "liters": 120,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-03",
    "liters": 160,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-05",
    "liters": 210,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-08",
    "liters": 180,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-10",
    "liters": 140,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-11",
    "liters": 120,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-12",
    "liters": 190,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-14",
    "liters": 280,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-15",
    "liters": 190,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-17",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "13209",
    "date": "2026-10-20",
    "liters": 220,
    "type": "issue"
  },
  {
    "equipmentId": "12102",
    "date": "2026-10-01",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "12102",
    "date": "2026-10-02",
    "liters": 190,
    "type": "issue"
  },
  {
    "equipmentId": "12102",
    "date": "2026-10-03",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "12102",
    "date": "2026-10-05",
    "liters": 200,
    "type": "issue"
  },
  {
    "equipmentId": "12102",
    "date": "2026-10-09",
    "liters": 250,
    "type": "issue"
  },
  {
    "equipmentId": "12102",
    "date": "2026-10-13",
    "liters": 300,
    "type": "issue"
  },
  {
    "equipmentId": "12102",
    "date": "2026-10-16",
    "liters": 340,
    "type": "issue"
  },
  {
    "equipmentId": "12102",
    "date": "2026-10-19",
    "liters": 280,
    "type": "issue"
  },
  {
    "equipmentId": "",
    "date": "2026-10-01",
    "liters": 18000,
    "type": "receipt",
    "note": "NIOC delivery"
  }
];

export const siteFleetMachines: MachineryAsset[] = [
  {
    id: 'ast-site-11101',
    code: '11101',
    name: 'لودر LG',
    category: 'ماشین‌آلات بارگیری و راهسازی',
    machineType: 'loader' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'SDLG / XCMG',
    model: 'Wheel loader',
    serialNumber: 'SN-11101',
    chassisNumber: 'CHS-11101',
    engineNumber: 'ENG-11101-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'critical',
    runningHours: 3725,
    lastServiceHours: 3575,
    nextServiceHours: 3975,
    lastServiceDate: '1404/11/27',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'قاسم زهی',
    driverPhone: '09121344131',
    driverLicenseNumber: 'گواهینامه-ویژه-11101',
    serviceSpecs: queryOnlineMachineSpecs('لودر LG')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: موجود در پرونده. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-11103',
    code: '11103',
    name: 'لودر zl50 (ZL50G)',
    category: 'ماشین‌آلات بارگیری و راهسازی',
    machineType: 'loader' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'XCMG / Liugong',
    model: 'ZL50G',
    serialNumber: '5072244',
    chassisNumber: '5072244',
    engineNumber: 'ENG-11103-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'critical',
    runningHours: 13100,
    lastServiceHours: 12950,
    nextServiceHours: 13350,
    lastServiceDate: '1405/08/16',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'قاسم زهی',
    driverPhone: '09121344193',
    driverLicenseNumber: 'گواهینامه-ویژه-11103',
    serviceSpecs: queryOnlineMachineSpecs('ZL50G')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 5072244. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-11202',
    code: '11202',
    name: 'گریدر هپکو (HG180D)',
    category: 'ماشین‌آلات تسطیح و شیب‌بندی',
    machineType: 'grader' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'HEPCO Iran',
    model: 'HG180D',
    serialNumber: '29056996085-725',
    chassisNumber: '29056996085-725',
    engineNumber: 'ENG-11202-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'critical',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '-',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'یادگاری',
    driverPhone: '09121347262',
    driverLicenseNumber: 'گواهینامه-ویژه-11202',
    serviceSpecs: queryOnlineMachineSpecs('HG180D')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 29056996085-725. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-11307',
    code: '11307',
    name: 'بیل مکانیکی (DOOSAN 340)',
    category: 'ماشین‌آلات راهسازی و خاکی',
    machineType: 'excavator' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Doosan',
    model: 'DOOSAN 340',
    serialNumber: 'DHKCECAPJE0005755',
    chassisNumber: 'DHKCECAPJE0005755',
    engineNumber: 'ENG-11307-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'critical',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '-',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'شیخ اسدی',
    driverPhone: '09121350517',
    driverLicenseNumber: 'گواهینامه-ویژه-11307',
    serviceSpecs: queryOnlineMachineSpecs('DOOSAN 340')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: DHKCECAPJE0005755. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-11401',
    code: '11401',
    name: 'غلطک هام (HAMM 3410)',
    category: 'ماشین‌آلات تراکم خاک و آسفالت',
    machineType: 'roller' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Wirtgen / HAMM Germany',
    model: 'HAMM 3410',
    serialNumber: 'H1690428',
    chassisNumber: 'H1690428',
    engineNumber: 'ENG-11401-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '-',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121353431',
    driverLicenseNumber: 'گواهینامه-ویژه-11401',
    serviceSpecs: queryOnlineMachineSpecs('HAMM 3410')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: H1690428. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-11403',
    code: '11403',
    name: 'غلطک HAMM (HAMM 3410)',
    category: 'ماشین‌آلات تراکم خاک و آسفالت',
    machineType: 'roller' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Wirtgen / HAMM Germany',
    model: 'HAMM 3410',
    serialNumber: 'H1690440',
    chassisNumber: 'H1690440',
    engineNumber: 'ENG-11403-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '-',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'حزباوی',
    driverPhone: '09121353493',
    driverLicenseNumber: 'گواهینامه-ویژه-11403',
    serviceSpecs: queryOnlineMachineSpecs('HAMM 3410')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: H1690440. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-11404',
    code: '11404',
    name: 'غلطک HAMM (HAMM3410)',
    category: 'ماشین‌آلات تراکم خاک و آسفالت',
    machineType: 'roller' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Wirtgen / HAMM Germany',
    model: 'HAMM3410',
    serialNumber: 'SN-11404',
    chassisNumber: 'CHS-11404',
    engineNumber: 'ENG-11404-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '1405/07/16',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'حزباوی',
    driverPhone: '09121353524',
    driverLicenseNumber: 'گواهینامه-ویژه-11404',
    serviceSpecs: queryOnlineMachineSpecs('HAMM3410')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: موجود در پرونده. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-11601',
    code: '11601',
    name: 'کمپرسور 750 زرد (اینگر سورلندxp750)',
    category: 'تاسیسات مولد برق و هوای فشرده',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Ingersoll Rand',
    model: 'اینگر سورلندxp750',
    serialNumber: 'SN-11601',
    chassisNumber: 'CHS-11601',
    engineNumber: 'ENG-11601-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '1405/07/16',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121359631',
    driverLicenseNumber: 'گواهینامه-ویژه-11601',
    serviceSpecs: queryOnlineMachineSpecs('اینگر سورلندxp750')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: موجود در پرونده. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-12102',
    code: '12102',
    name: 'پمپ انتقال بتن FM',
    category: 'تراک میکسر و بتن‌ریزی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Volvo FM / Schwing',
    model: 'Concrete pump',
    serialNumber: '179-44ع57',
    chassisNumber: '179-44ع57',
    engineNumber: 'ENG-12102-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '1405/08/12',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'چگینی',
    driverPhone: '09121375162',
    driverLicenseNumber: 'گواهینامه-ویژه-12102',
    serviceSpecs: queryOnlineMachineSpecs('پمپ انتقال بتن FM')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 179-44ع57. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-12103',
    code: '12103',
    name: 'پمپ انتقال بتن Actros',
    category: 'تراک میکسر و بتن‌ریزی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz Actros / Schwing',
    model: 'Concrete pump',
    serialNumber: '647-44ع98',
    chassisNumber: '647-44ع98',
    engineNumber: 'ENG-12103-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '1404/07/22',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'امیری',
    driverPhone: '09121375193',
    driverLicenseNumber: 'گواهینامه-ویژه-12103',
    serviceSpecs: queryOnlineMachineSpecs('پمپ انتقال بتن Actros')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 647-44ع98. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-12508',
    code: '12508',
    name: 'ژنراتور ولوو 250kva (VOLVO PENTA 250kVA)',
    category: 'تاسیسات مولد برق و هوای فشرده',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Volvo Penta',
    model: 'VOLVO PENTA 250kVA',
    serialNumber: 'SN-12508',
    chassisNumber: 'CHS-12508',
    engineNumber: 'ENG-12508-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '1404/06/29',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121387748',
    driverLicenseNumber: 'گواهینامه-ویژه-12508',
    serviceSpecs: queryOnlineMachineSpecs('VOLVO PENTA 250kVA')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: موجود در پرونده. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-12512',
    code: '12512',
    name: 'ژنراتورکاترپیلار400 (CAT 400kVA)',
    category: 'تاسیسات مولد برق و هوای فشرده',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Caterpillar',
    model: 'CAT 400kVA',
    serialNumber: '5311816448',
    chassisNumber: '5311816448',
    engineNumber: 'ENG-12512-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 5745,
    lastServiceHours: 5595,
    nextServiceHours: 5995,
    lastServiceDate: '1404/06/23',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121387872',
    driverLicenseNumber: 'گواهینامه-ویژه-12512',
    serviceSpecs: queryOnlineMachineSpecs('CAT 400kVA')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 5311816448. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13002',
    code: '13002',
    name: 'تریلی VOLVO 420',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Volvo Trucks',
    model: 'Tractor-trailer',
    serialNumber: '842-44ع89',
    chassisNumber: '842-44ع89',
    engineNumber: 'ENG-13002-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 5000,
    lastServiceDate: '1405/07/16',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121403062',
    driverLicenseNumber: 'گواهینامه-ویژه-13002',
    serviceSpecs: queryOnlineMachineSpecs('تریلی VOLVO 420')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 842-44ع89. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-13003',
    code: '13003',
    name: 'تریلی دانگ فنگ',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Dongfeng',
    model: 'Tractor-trailer',
    serialNumber: 'SN-13003',
    chassisNumber: 'CHS-13003',
    engineNumber: 'ENG-13003-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 441,
    lastServiceHours: 291,
    nextServiceHours: 691,
    lastServiceDate: '1404/11/22',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'محمدی',
    driverPhone: '09121403093',
    driverLicenseNumber: 'گواهینامه-ویژه-13003',
    serviceSpecs: queryOnlineMachineSpecs('تریلی دانگ فنگ')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: موجود در پرونده. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13004',
    code: '13004',
    name: 'تریلی VOLVO 420',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Volvo Trucks',
    model: 'Tractor-trailer',
    serialNumber: '431-55ع42',
    chassisNumber: '431-55ع42',
    engineNumber: 'ENG-13004-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 5000,
    lastServiceDate: '-',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121403124',
    driverLicenseNumber: 'گواهینامه-ویژه-13004',
    serviceSpecs: queryOnlineMachineSpecs('تریلی VOLVO 420')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 431-55ع42. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-13007',
    code: '13007',
    name: 'تریلی ولوو (VOLVO FH 440)',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Volvo Trucks',
    model: 'VOLVO FH 440',
    serialNumber: '275-65ع36',
    chassisNumber: '275-65ع36',
    engineNumber: 'ENG-13007-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 1334944,
    lastServiceHours: 1334794,
    nextServiceHours: 1339944,
    lastServiceDate: '1405/08/04',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'پوربهزاد',
    driverPhone: '09121403217',
    driverLicenseNumber: 'گواهینامه-ویژه-13007',
    serviceSpecs: queryOnlineMachineSpecs('VOLVO FH 440')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 275-65ع36. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-13008',
    code: '13008',
    name: 'تریلی ولوو',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Volvo Trucks',
    model: 'Tractor-trailer',
    serialNumber: 'SN-13008',
    chassisNumber: 'CHS-13008',
    engineNumber: 'ENG-13008-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 5000,
    lastServiceDate: '-',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121403248',
    driverLicenseNumber: 'گواهینامه-ویژه-13008',
    serviceSpecs: queryOnlineMachineSpecs('تریلی ولوو')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: موجود در پرونده. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-13102',
    code: '13102',
    name: 'کمپرسی بنز (2624)',
    category: 'کامیون و کمپرسی سنگین',
    machineType: 'dumptruck' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz / خاور',
    model: '2624',
    serialNumber: '423-22ع99',
    chassisNumber: '423-22ع99',
    engineNumber: 'ENG-13102-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '-',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121406162',
    driverLicenseNumber: 'گواهینامه-ویژه-13102',
    serviceSpecs: queryOnlineMachineSpecs('2624')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 423-22ع99. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13113',
    code: '13113',
    name: 'کمپرسی بنز',
    category: 'کامیون و کمپرسی سنگین',
    machineType: 'dumptruck' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz / خاور',
    model: 'Dump truck',
    serialNumber: '361ع99',
    chassisNumber: '361ع99',
    engineNumber: 'ENG-13113-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 5680,
    lastServiceHours: 5530,
    nextServiceHours: 5930,
    lastServiceDate: '1404/04/30',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'دانا',
    driverPhone: '09121406503',
    driverLicenseNumber: 'گواهینامه-ویژه-13113',
    serviceSpecs: queryOnlineMachineSpecs('کمپرسی بنز')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 361ع99. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13116',
    code: '13116',
    name: 'کمپرسی بنز (2624)',
    category: 'کامیون و کمپرسی سنگین',
    machineType: 'dumptruck' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz / خاور',
    model: '2624',
    serialNumber: '916-55ع47',
    chassisNumber: '916-55ع47',
    engineNumber: 'ENG-13116-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 9627,
    lastServiceHours: 9477,
    nextServiceHours: 9877,
    lastServiceDate: '1405/08/16',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'اسماعیل زاده',
    driverPhone: '09121406596',
    driverLicenseNumber: 'گواهینامه-ویژه-13116',
    serviceSpecs: queryOnlineMachineSpecs('2624')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 916-55ع47. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13117',
    code: '13117',
    name: 'کامیون کمپرسی',
    category: 'کامیون و کمپرسی سنگین',
    machineType: 'dumptruck' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz / خاور',
    model: 'Dump truck',
    serialNumber: '251-55ع49',
    chassisNumber: '251-55ع49',
    engineNumber: 'ENG-13117-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 25,
    lastServiceHours: 0,
    nextServiceHours: 275,
    lastServiceDate: '1405/08/17',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'پارماندی',
    driverPhone: '09121406627',
    driverLicenseNumber: 'گواهینامه-ویژه-13117',
    serviceSpecs: queryOnlineMachineSpecs('13117 کامیون کمپرسی', 'Mercedes-Benz 2624')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 251-55ع49. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13201',
    code: '13201',
    name: 'تراک میکسر',
    category: 'تراک میکسر و بتن‌ریزی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz / Schwing',
    model: 'Truck mixer',
    serialNumber: '614-84ع34',
    chassisNumber: '614-84ع34',
    engineNumber: 'ENG-13201-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 2283,
    lastServiceHours: 2133,
    nextServiceHours: 2533,
    lastServiceDate: '1405/08/04',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'یادگاری',
    driverPhone: '09121409231',
    driverLicenseNumber: 'گواهینامه-ویژه-13201',
    serviceSpecs: queryOnlineMachineSpecs('تراک میکسر')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 614-84ع34. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13202',
    code: '13202',
    name: 'تراک میکسر بنز',
    category: 'تراک میکسر و بتن‌ریزی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz / Schwing',
    model: 'Truck mixer',
    serialNumber: '484-44ع33',
    chassisNumber: '484-44ع33',
    engineNumber: 'ENG-13202-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 11885,
    lastServiceHours: 11735,
    nextServiceHours: 12135,
    lastServiceDate: '1405/08/04',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121409262',
    driverLicenseNumber: 'گواهینامه-ویژه-13202',
    serviceSpecs: queryOnlineMachineSpecs('تراک میکسر بنز')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 484-44ع33. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13207',
    code: '13207',
    name: 'تراک میکسر بنز',
    category: 'تراک میکسر و بتن‌ریزی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz / Schwing',
    model: 'Truck mixer',
    serialNumber: '433ع99',
    chassisNumber: '433ع99',
    engineNumber: 'ENG-13207-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 5657,
    lastServiceHours: 5507,
    nextServiceHours: 5907,
    lastServiceDate: '1404/11/16',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121409417',
    driverLicenseNumber: 'گواهینامه-ویژه-13207',
    serviceSpecs: queryOnlineMachineSpecs('تراک میکسر بنز')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 433ع99. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13209',
    code: '13209',
    name: 'تراک میکسر بنز',
    category: 'تراک میکسر و بتن‌ریزی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz / Schwing',
    model: 'Truck mixer',
    serialNumber: '493-55ع11',
    chassisNumber: '493-55ع11',
    engineNumber: 'ENG-13209-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 510,
    lastServiceHours: 360,
    nextServiceHours: 760,
    lastServiceDate: '1405/08/04',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'دانا',
    driverPhone: '09121409479',
    driverLicenseNumber: 'گواهینامه-ویژه-13209',
    serviceSpecs: queryOnlineMachineSpecs('تراک میکسر بنز')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 493-55ع11. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13304',
    code: '13304',
    name: 'تانکر آب بنز (2624)',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz',
    model: '2624',
    serialNumber: '149-84ع59',
    chassisNumber: '149-84ع59',
    engineNumber: 'ENG-13304-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '1405/08/11',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'آرندی',
    driverPhone: '09121412424',
    driverLicenseNumber: 'گواهینامه-ویژه-13304',
    serviceSpecs: queryOnlineMachineSpecs('2624')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 149-84ع59. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13403',
    code: '13403',
    name: 'کامیونت ایسوزو',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Isuzu',
    model: 'Light truck',
    serialNumber: '263-65ع53',
    chassisNumber: '263-65ع53',
    engineNumber: 'ENG-13403-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 5000,
    lastServiceDate: '1405/08/10',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121415493',
    driverLicenseNumber: 'گواهینامه-ویژه-13403',
    serviceSpecs: queryOnlineMachineSpecs('کامیونت ایسوزو')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 263-65ع53. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-13404',
    code: '13404',
    name: 'بنز خاور 608',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz / خاور',
    model: 'Light truck',
    serialNumber: '314ع91',
    chassisNumber: '314ع91',
    engineNumber: 'ENG-13404-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '1404/06/02',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121415524',
    driverLicenseNumber: 'گواهینامه-ویژه-13404',
    serviceSpecs: queryOnlineMachineSpecs('بنز خاور 608')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 314ع91. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13405',
    code: '13405',
    name: 'مینی باس بنز',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz',
    model: 'Minibus',
    serialNumber: '733ع88',
    chassisNumber: '733ع88',
    engineNumber: 'ENG-13405-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 169,
    lastServiceHours: 19,
    nextServiceHours: 419,
    lastServiceDate: '1404/05/04',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'محمدی',
    driverPhone: '09121415555',
    driverLicenseNumber: 'گواهینامه-ویژه-13405',
    serviceSpecs: queryOnlineMachineSpecs('مینی باس بنز')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 733ع88. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13505',
    code: '13505',
    name: 'جرثقیل 20 تن تادانو',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Tadano',
    model: 'Crane',
    serialNumber: '845-44ع49',
    chassisNumber: '845-44ع49',
    engineNumber: 'ENG-13505-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '1405/08/11',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121418655',
    driverLicenseNumber: 'گواهینامه-ویژه-13505',
    serviceSpecs: queryOnlineMachineSpecs('جرثقیل 20 تن تادانو')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 845-44ع49. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13506',
    code: '13506',
    name: 'جرثقیل 35 تن KATO (KATO 35t)',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'KATO',
    model: 'KATO 35t',
    serialNumber: 'SN-13506',
    chassisNumber: 'CHS-13506',
    engineNumber: 'ENG-13506-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 250,
    lastServiceDate: '1405/08/12',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'خجسته',
    driverPhone: '09121418686',
    driverLicenseNumber: 'گواهینامه-ویژه-13506',
    serviceSpecs: queryOnlineMachineSpecs('KATO 35t')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: موجود در پرونده. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-13507',
    code: '13507',
    name: 'جرثقیل 10 تن (2624)',
    category: 'ماشین‌آلات صنعتی و کارگاهی',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Mercedes-Benz',
    model: '2624',
    serialNumber: '335-55ع36',
    chassisNumber: '335-55ع36',
    engineNumber: 'ENG-13507-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 252,
    lastServiceHours: 102,
    nextServiceHours: 502,
    lastServiceDate: '1405/07/28',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'غظنفری',
    driverPhone: '09121418717',
    driverLicenseNumber: 'گواهینامه-ویژه-13507',
    serviceSpecs: queryOnlineMachineSpecs('2624')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 335-55ع36. کنتور بر اساس h.'
  },
  {
    id: 'ast-site-14208',
    code: '14208',
    name: 'نیسان پیکاب14208 (نیسان پیکاپ)',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Nissan / پارس‌خودرو',
    model: 'نیسان پیکاپ',
    serialNumber: '889-84ع86',
    chassisNumber: '889-84ع86',
    engineNumber: 'ENG-14208-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 625000,
    lastServiceHours: 624850,
    nextServiceHours: 630000,
    lastServiceDate: '1405/06/06',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'نجفی',
    driverPhone: '09121440448',
    driverLicenseNumber: 'گواهینامه-ویژه-14208',
    serviceSpecs: queryOnlineMachineSpecs('نیسان پیکاپ')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 889-84ع86. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-14216',
    code: '14216',
    name: 'تویوتاکرولا 1800',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'Toyota',
    model: 'Sedan',
    serialNumber: '366-99ب86',
    chassisNumber: '366-99ب86',
    engineNumber: 'ENG-14216-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 5000,
    lastServiceDate: '-',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'مهندس صفا',
    driverPhone: '09121440696',
    driverLicenseNumber: 'گواهینامه-ویژه-14216',
    serviceSpecs: queryOnlineMachineSpecs('تویوتاکرولا 1800')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 366-99ب86. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-14220',
    code: '14220',
    name: 'وانت مزدا تک کابین',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'گروه بهمن / Mazda',
    model: 'Pickup',
    serialNumber: '621و59',
    chassisNumber: '621و59',
    engineNumber: 'ENG-14220-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 5000,
    lastServiceDate: '1404/10/28',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121440820',
    driverLicenseNumber: 'گواهینامه-ویژه-14220',
    serviceSpecs: queryOnlineMachineSpecs('وانت مزدا تک کابین')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 621و59. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-14228',
    code: '14228',
    name: 'سمند EF7 (LX سمند)',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'ایران‌خودرو',
    model: 'LX سمند',
    serialNumber: '244-45ق85',
    chassisNumber: '244-45ق85',
    engineNumber: 'ENG-14228-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 5000,
    lastServiceDate: '1405/08/04',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'مهندس عسکری',
    driverPhone: '09121441068',
    driverLicenseNumber: 'گواهینامه-ویژه-14228',
    serviceSpecs: queryOnlineMachineSpecs('LX سمند')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 244-45ق85. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-14229',
    code: '14229',
    name: 'وانت مزدا دو کابین سفید',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'گروه بهمن / Mazda',
    model: 'Pickup',
    serialNumber: '696-45و33',
    chassisNumber: '696-45و33',
    engineNumber: 'ENG-14229-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 0,
    lastServiceHours: 0,
    nextServiceHours: 5000,
    lastServiceDate: '1404/10/28',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'راننده شیفت کارگاه',
    driverPhone: '09121441099',
    driverLicenseNumber: 'گواهینامه-ویژه-14229',
    serviceSpecs: queryOnlineMachineSpecs('وانت مزدا دو کابین سفید')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 696-45و33. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-14231',
    code: '14231',
    name: 'وانت مزدا تک کابین سفید (مزدا تک کابین سفید)',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'گروه بهمن / Mazda',
    model: 'مزدا تک کابین سفید',
    serialNumber: '311-45ن51',
    chassisNumber: '311-45ن51',
    engineNumber: 'ENG-14231-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 136400,
    lastServiceHours: 136250,
    nextServiceHours: 141400,
    lastServiceDate: '1404/07/20',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'حسین زائی',
    driverPhone: '09121441161',
    driverLicenseNumber: 'گواهینامه-ویژه-14231',
    serviceSpecs: queryOnlineMachineSpecs('مزدا تک کابین سفید')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 311-45ن51. کنتور بر اساس km.'
  },
  {
    id: 'ast-site-14232',
    code: '14232',
    name: 'وانت مزدا تک کابین سفید',
    category: 'ناوگان سبک و ترابری کارگاه',
    machineType: 'industrial' as MachineType,
    workshopLocation: 'کارگاه و سایت عملیاتی چابهار',
    projectName: 'پروژه راهسازی و زیرساخت چابهار',
    manufacturer: 'گروه بهمن / Mazda',
    model: 'Pickup',
    serialNumber: '482-45ه16',
    chassisNumber: '482-45ه16',
    engineNumber: 'ENG-14232-99',
    yearOfBuild: '2020',
    status: 'operational',
    criticalLevel: 'high',
    runningHours: 21500,
    lastServiceHours: 21350,
    nextServiceHours: 26500,
    lastServiceDate: '1404/02/20',
    operatorInCharge: 'مهندس محمودی (سرپرست ماشین‌آلات)',
    driverName: 'کمایی',
    driverPhone: '09121441192',
    driverLicenseNumber: 'گواهینامه-ویژه-14232',
    serviceSpecs: queryOnlineMachineSpecs('وانت مزدا تک کابین سفید')?.specs || earthmovingCatalog[0].specs,
    notes: 'ماشین فعال کارگاه چابهار. پلاک/شاسی: 482-45ه16. کنتور بر اساس km.'
  },
];
