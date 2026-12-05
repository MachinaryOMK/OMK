import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  Search,
  Cpu,
  QrCode,
  Clock,
  Printer,
  X,
  CheckCircle,
  AlertTriangle,
  Wrench,
  Globe,
  Sparkles,
  Phone,
  UserCheck,
  Shield,
  Layers,
  Droplet,
  Gauge,
  Activity,
  FileText,
  Truck,
  HardHat,
  Share2,
  ExternalLink,
  Info,
  LayoutGrid,
  Table as TableIcon,
  MapPin,
  ArrowLeftRight,
  CheckSquare,
  Square,
  CheckCircle2,
  FolderKanban,
  Pencil,
  Trash2,
  RefreshCw,
  Database,
  PlusCircle
} from 'lucide-react';
import { useOfflineSync } from '../../context/OfflineSyncContext';
import { usePrint } from '../../context/PrintContext';
import {
  MachineryAsset,
  AssetStatus,
  CriticalLevel,
  MachineType,
  TechnicalServiceSpecs,
  CustomTechnicalSpecItem
} from '../../types';
import {
  earthmovingCatalog,
  queryOnlineMachineSpecs,
  fetchLiveOnlineMachineSpecs,
  getFullMachineCatalog,
  saveCustomCatalogItem,
  deleteCustomCatalogItem,
  MachineCatalogItem
} from '../../data/earthmovingDatabase';
import { getAssetMeterUnit } from '../../utils/pmStatus';

interface AssetsViewProps {
  initialSearch?: string;
  initialSearchCode?: string | null;
  onClearInitialSearch?: () => void;
}

export const AssetsView: React.FC<AssetsViewProps> = ({
  initialSearch = '',
  initialSearchCode = '',
  onClearInitialSearch
}) => {
  const {
    assets,
    addAsset,
    updateAsset,
    deleteAsset,
    logAssetHours,
    transferAssetsSite,
    syncAllFleetSpecsFromCatalog,
    activeWorkshop,
    activeProject,
    availableWorkshops,
    availableProjects
  } = useOfflineSync();
  const { openPrintPreview } = usePrint();

  const resolvedInitialSearch = initialSearch || initialSearchCode || '';
  const [searchTerm, setSearchTerm] = useState(resolvedInitialSearch);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMachineType, setSelectedMachineType] = useState<string>('all');
  const [selectedWorkshop, setSelectedWorkshop] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [transferToast, setTransferToast] = useState<string | null>(null);

  React.useEffect(() => {
    const query = initialSearch || initialSearchCode || '';
    if (query) {
      setSearchTerm(query);
      setSelectedStatus('all');
      setSelectedCategory('all');
      setSelectedMachineType('all');
      setSelectedWorkshop('all');
    }
  }, [initialSearch, initialSearchCode]);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<MachineryAsset | null>(null);
  const [deleteConfirmAsset, setDeleteConfirmAsset] = useState<MachineryAsset | null>(null);
  const [qrAsset, setQrAsset] = useState<MachineryAsset | null>(null);
  const [logHoursAsset, setLogHoursAsset] = useState<MachineryAsset | null>(null);
  const [specsModalAsset, setSpecsModalAsset] = useState<MachineryAsset | null>(null);
  const [transferModalAssets, setTransferModalAssets] = useState<MachineryAsset[] | null>(null);
  const [transferWorkshop, setTransferWorkshop] = useState<string>(activeWorkshop);
  const [transferProject, setTransferProject] = useState<string>(activeProject);
  const [newHoursInput, setNewHoursInput] = useState<number>(0);

  // Catalog & Bulk Internet Sync Modal state
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
  const [catalogList, setCatalogList] = useState<MachineCatalogItem[]>(() => getFullMachineCatalog());
  const [catalogSearch, setCatalogSearch] = useState('');
  const [overwriteManualOnSync, setOverwriteManualOnSync] = useState(false);
  const [isLiveFetching, setIsLiveFetching] = useState(false);
  const [liveSpecToast, setLiveSpecToast] = useState<string | null>(null);
  const [editingCatalogItem, setEditingCatalogItem] = useState<MachineCatalogItem | null>(null);
  const [quickCustomCat, setQuickCustomCat] = useState<'filter' | 'belt' | 'oil' | 'other'>('filter');
  const [quickCustomLabel, setQuickCustomLabel] = useState('');
  const [quickCustomPart, setQuickCustomPart] = useState('');
  const [quickCustomQty, setQuickCustomQty] = useState('');

  // Active tab in Add/Edit Modal
  const [activeTab, setActiveTab] = useState<'general' | 'filters' | 'oils'>('general');

  // Online auto-fill feedback
  const [onlineLookupMessage, setOnlineLookupMessage] = useState<string | null>(null);

  // New Asset Form state: General & Driver
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('ماشین‌آلات راهسازی و خاکی');
  const [newMachineType, setNewMachineType] = useState<MachineType>('excavator');
  const [newLocation, setNewLocation] = useState(activeWorkshop);
  const [newProject, setNewProject] = useState(activeProject);
  const [newManufacturer, setNewManufacturer] = useState('Komatsu');
  const [newModel, setNewModel] = useState('PC220-7');
  const [newSerial, setNewSerial] = useState('');
  const [newChassis, setNewChassis] = useState('');
  const [newPlate, setNewPlate] = useState('');
  const [newEngineNo, setNewEngineNo] = useState('');
  const [newYear, setNewYear] = useState('2020');
  const [newCritical, setNewCritical] = useState<CriticalLevel>('high');
  const [newHours, setNewHours] = useState<number>(4500);
  const [newOperator, setNewOperator] = useState('مهندس محمودی (سرپرست ماشین‌آلات)');
  const [newDriverName, setNewDriverName] = useState('حاج قاسم رضایی');
  const [newDriverPhone, setNewDriverPhone] = useState('09121234567');
  const [newDriverLicense, setNewDriverLicense] = useState('ویژه-بیل-۴۸۸۹');
  const [newNotes, setNewNotes] = useState('');
  const [assetFormError, setAssetFormError] = useState('');

  // Service Specs Form state (Oils, Filters, Belts)
  const [specsEngineOilType, setSpecsEngineOilType] = useState('15W-40 CI-4 دیزلی');
  const [specsEngineOilCap, setSpecsEngineOilCap] = useState<number>(24);
  const [specsEngineFilter, setSpecsEngineFilter] = useState('Fleetguard LF3349 / 6736-51-5142');
  const [specsEngineInterval, setSpecsEngineInterval] = useState<number>(250);

  const [specsFuelPrim, setSpecsFuelPrim] = useState('Fleetguard FS1280 (آبگیر سنسوردار)');
  const [specsFuelSec, setSpecsFuelSec] = useState('Fleetguard FF5052');
  const [specsFuelInterval, setSpecsFuelInterval] = useState<number>(500);

  const [specsAirPrim, setSpecsAirPrim] = useState('Donaldson P181050 (هواکش بیرونی)');
  const [specsAirSec, setSpecsAirSec] = useState('Donaldson P119374 (هواکش ایمنی داخلی)');

  const [specsHydOilType, setSpecsHydOilType] = useState('ISO VG 68 هیدرولیک ضدسایش');
  const [specsHydOilCap, setSpecsHydOilCap] = useState<number>(239);
  const [specsHydFilter, setSpecsHydFilter] = useState('07063-01100 (المنت برگشت تانک هیدرولیک)');
  const [specsHydInterval, setSpecsHydInterval] = useState<number>(2000);

  const [specsTransOilType, setSpecsTransOilType] = useState('SAE 30 TO-4 برای گیربکس و سوئینگ');
  const [specsTransCap, setSpecsTransCap] = useState<number>(14);
  const [specsTransFilter, setSpecsTransFilter] = useState('07063-51100 فیلتر پیلوت');

  const [specsDiffOilType, setSpecsDiffOilType] = useState('85W-140 واسکازین دنده‌های حرکت نهایی');
  const [specsDiffCap, setSpecsDiffCap] = useState<number>(12);

  const [specsFanBelt, setSpecsFanBelt] = useState('تسمه شیاردار 8PK1420');
  const [specsAltBelt, setSpecsAltBelt] = useState('تسمه دینام 6732-82-3580');
  const [specsAcBelt, setSpecsAcBelt] = useState('تسمه کولر کابین 13X950');

  const [specsGreaseType, setSpecsGreaseType] = useState('گریس نسوز صابون لیتیوم کمپلکس EP-2');
  const [specsGreasePoints, setSpecsGreasePoints] = useState<number>(22);
  const [specsCoolantCap, setSpecsCoolantCap] = useState<number>(31);
  const [specsCoolantType, setSpecsCoolantType] = useState('ضدیخ سنگین دیزلی OAT ۵۰/۵۰');
  const [specsFuelTankCap, setSpecsFuelTankCap] = useState<number>(400);
  const [specsEngineModel, setSpecsEngineModel] = useState('Komatsu SAA6D102E-2');
  const [specsHydSuctionFilter, setSpecsHydSuctionFilter] = useState('');
  const [specsCabinAirFilter, setSpecsCabinAirFilter] = useState('');
  const [specsCustomList, setSpecsCustomList] = useState<CustomTechnicalSpecItem[]>([]);
  const [specsSource, setSpecsSource] = useState('پایگاه اینترنتی کاتالوگ فنی ماشین‌آلات OMK.CMMS');

  // Handle Online Auto-Fill (Catalog + Live Internet Summary)
  const handleAutoFillFromInternet = async (modelQuery?: string) => {
    const q = (modelQuery || newModel || newName).trim();
    if (!q) {
      setOnlineLookupMessage('لطفاً نام یا مدل دستگاه را وارد کنید.');
      return;
    }

    setIsLiveFetching(true);
    const { item: matched, fetchedFromInternet, liveWebSummary } = await fetchLiveOnlineMachineSpecs(
      q,
      `${newName} ${newManufacturer}`
    );
    setIsLiveFetching(false);

    if (matched) {
      setNewName((prev) => (prev ? prev : matched.name));
      setNewManufacturer(matched.manufacturer);
      setNewModel(matched.model);
      setNewCategory(matched.category);
      setNewMachineType(matched.machineType);

      const s = matched.specs;
      setSpecsEngineModel(s.engineModel || matched.defaultEngineModel || '');
      setSpecsEngineOilType(s.engineOilType);
      setSpecsEngineOilCap(s.engineOilCapacity);
      setSpecsEngineFilter(s.engineOilFilterPart);
      setSpecsEngineInterval(s.engineOilChangeInterval);

      setSpecsFuelPrim(s.fuelFilterPrimary);
      setSpecsFuelSec(s.fuelFilterSecondary);
      setSpecsFuelInterval(s.fuelFilterInterval);

      setSpecsAirPrim(s.airFilterPrimary);
      setSpecsAirSec(s.airFilterSecondary);
      setSpecsCabinAirFilter(s.cabinAirFilterPart || '');

      setSpecsHydOilType(s.hydraulicOilType);
      setSpecsHydOilCap(s.hydraulicOilCapacity);
      setSpecsHydFilter(s.hydraulicFilterPart);
      setSpecsHydSuctionFilter(s.hydraulicSuctionFilter || '');
      setSpecsHydInterval(s.hydraulicOilInterval);

      setSpecsTransOilType(s.transmissionOilType);
      setSpecsTransCap(s.transmissionCapacity);
      setSpecsTransFilter(s.transmissionFilterPart);

      setSpecsDiffOilType(s.differentialOilType);
      setSpecsDiffCap(s.differentialCapacity);

      setSpecsFanBelt(s.fanBelt);
      setSpecsAltBelt(s.alternatorBelt);
      setSpecsAcBelt(s.acBelt);

      setSpecsGreaseType(s.greaseType);
      setSpecsGreasePoints(s.dailyGreasePointsCount);
      setSpecsCoolantCap(s.coolantCapacity);
      setSpecsCoolantType(s.coolantType || 'ضدیخ سنگین دیزلی ۵۰/۵۰');
      setSpecsFuelTankCap(s.fuelTankCapacity || 0);
      setSpecsCustomList(s.customSpecs || []);
      setSpecsSource(s.specsSource || 'پایگاه فنی ماشین‌آلات OMK');

      setOnlineLookupMessage(
        `✓ مشخصات فنی «${matched.name}» بارگذاری شد${fetchedFromInternet && liveWebSummary ? ' (به‌همراه استعلام آنلاین اینترنت)' : ''}.`
      );
      setTimeout(() => setOnlineLookupMessage(null), 5000);
    } else {
      setOnlineLookupMessage(
        `مشخصات دقیقی برای «${q}» در کاتالوگ یافت نشد. می‌توانید فیلدها را دستی تکمیل فرمایید.`
      );
      setTimeout(() => setOnlineLookupMessage(null), 4000);
    }
  };

  const openNewAssetModal = () => {
    setEditingAsset(null);
    setNewCode('');
    setNewName('');
    setNewCategory('ماشین‌آلات راهسازی و خاکی');
    setNewMachineType('excavator');
    setNewLocation(activeWorkshop);
    setNewProject(activeProject);
    setNewManufacturer('Komatsu');
    setNewModel('PC220-7');
    setNewSerial('');
    setNewChassis('');
    setNewPlate('');
    setNewEngineNo('');
    setNewYear('2020');
    setNewCritical('high');
    setNewHours(4500);
    setNewOperator('مهندس محمودی (سرپرست ماشین‌آلات)');
    setNewDriverName('حاج قاسم رضایی');
    setNewDriverPhone('09121234567');
    setNewDriverLicense('ویژه-بیل-۴۸۸۹');
    setNewNotes('');
    setAssetFormError('');
    setSpecsCustomList([]);
    setSpecsHydSuctionFilter('');
    setSpecsCabinAirFilter('');
    setSpecsCoolantType('ضدیخ سنگین دیزلی ۵۰/۵۰');
    setSpecsFuelTankCap(300);
    setSpecsEngineModel('');
    setActiveTab('general');
    setIsAddModalOpen(true);
  };

  const openEditAssetModal = (
    asset: MachineryAsset,
    initialTab: 'general' | 'filters' | 'oils' = 'general'
  ) => {
    setEditingAsset(asset);
    setNewCode(asset.code);
    setNewName(asset.name);
    setNewCategory(asset.category || 'ماشین‌آلات راهسازی و خاکی');
    setNewMachineType(asset.machineType || 'excavator');
    setNewLocation(asset.workshopLocation || activeWorkshop);
    setNewProject(asset.projectName || activeProject);
    setNewManufacturer(asset.manufacturer || '');
    setNewModel(asset.model || '');
    setNewSerial(asset.serialNumber || '');
    setNewChassis(asset.chassisNumber || '');
    setNewPlate(asset.plateNumber || '');
    setNewEngineNo(asset.engineNumber || '');
    setNewYear(asset.yearOfBuild || '2020');
    setNewCritical(asset.criticalLevel || 'high');
    setNewHours(asset.runningHours || 0);
    setNewOperator(asset.operatorInCharge || '');
    setNewDriverName(asset.driverName || '');
    setNewDriverPhone(asset.driverPhone || '');
    setNewDriverLicense(asset.driverLicenseNumber || '');
    setNewNotes(asset.notes || '');
    setAssetFormError('');

    const s = asset.serviceSpecs;
    if (s) {
      setSpecsEngineModel(s.engineModel || '');
      setSpecsEngineOilType(s.engineOilType || '15W-40 CI-4 دیزلی');
      setSpecsEngineOilCap(s.engineOilCapacity ?? 24);
      setSpecsEngineFilter(s.engineOilFilterPart || '');
      setSpecsEngineInterval(s.engineOilChangeInterval ?? 250);
      setSpecsFuelPrim(s.fuelFilterPrimary || '');
      setSpecsFuelSec(s.fuelFilterSecondary || '');
      setSpecsFuelInterval(s.fuelFilterInterval ?? 500);
      setSpecsAirPrim(s.airFilterPrimary || '');
      setSpecsAirSec(s.airFilterSecondary || '');
      setSpecsCabinAirFilter(s.cabinAirFilterPart || '');
      setSpecsHydOilType(s.hydraulicOilType || '');
      setSpecsHydOilCap(s.hydraulicOilCapacity ?? 239);
      setSpecsHydFilter(s.hydraulicFilterPart || '');
      setSpecsHydSuctionFilter(s.hydraulicSuctionFilter || '');
      setSpecsHydInterval(s.hydraulicOilInterval ?? 2000);
      setSpecsTransOilType(s.transmissionOilType || '');
      setSpecsTransCap(s.transmissionCapacity ?? 14);
      setSpecsTransFilter(s.transmissionFilterPart || '');
      setSpecsDiffOilType(s.differentialOilType || '');
      setSpecsDiffCap(s.differentialCapacity ?? 12);
      setSpecsFanBelt(s.fanBelt || '');
      setSpecsAltBelt(s.alternatorBelt || '');
      setSpecsAcBelt(s.acBelt || '');
      setSpecsGreaseType(s.greaseType || '');
      setSpecsGreasePoints(s.dailyGreasePointsCount ?? 22);
      setSpecsCoolantCap(s.coolantCapacity ?? 31);
      setSpecsCoolantType(s.coolantType || 'ضدیخ سنگین دیزلی ۵۰/۵۰');
      setSpecsFuelTankCap(s.fuelTankCapacity ?? 0);
      setSpecsCustomList(s.customSpecs || []);
      setSpecsSource(s.specsSource || 'کاتالوگ فنی ماشین‌آلات OMK.CMMS');
    } else {
      setSpecsCustomList([]);
    }

    setActiveTab(initialTab);
    setIsAddModalOpen(true);
  };

  // Submit New or Edited Asset
  const handleSaveAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode || !newName) return;
    const trimmedCode = newCode.trim();
    if (assets.some((asset) => asset.code.toLowerCase() === trimmedCode.toLowerCase() && asset.id !== editingAsset?.id)) {
      setAssetFormError('این کد قبلاً برای دستگاه دیگری ثبت شده است.');
      return;
    }

    const serviceSpecs: TechnicalServiceSpecs = {
      engineModel: specsEngineModel || undefined,
      engineOilType: specsEngineOilType,
      engineOilCapacity: Number(specsEngineOilCap) || 0,
      engineOilFilterPart: specsEngineFilter,
      engineOilChangeInterval: Number(specsEngineInterval) || 250,

      fuelFilterPrimary: specsFuelPrim,
      fuelFilterSecondary: specsFuelSec,
      fuelFilterInterval: Number(specsFuelInterval) || 500,

      airFilterPrimary: specsAirPrim,
      airFilterSecondary: specsAirSec,
      cabinAirFilterPart: specsCabinAirFilter || undefined,

      hydraulicOilType: specsHydOilType,
      hydraulicOilCapacity: Number(specsHydOilCap) || 0,
      hydraulicFilterPart: specsHydFilter,
      hydraulicSuctionFilter: specsHydSuctionFilter || undefined,
      hydraulicOilInterval: Number(specsHydInterval) || 2000,

      transmissionOilType: specsTransOilType,
      transmissionCapacity: Number(specsTransCap) || 0,
      transmissionFilterPart: specsTransFilter,
      transmissionInterval: 1000,

      differentialOilType: specsDiffOilType,
      differentialCapacity: Number(specsDiffCap) || 0,

      fanBelt: specsFanBelt,
      alternatorBelt: specsAltBelt,
      acBelt: specsAcBelt,

      greaseType: specsGreaseType,
      dailyGreasePointsCount: Number(specsGreasePoints) || 0,
      coolantCapacity: Number(specsCoolantCap) || 0,
      coolantType: specsCoolantType || undefined,
      fuelTankCapacity: Number(specsFuelTankCap) || undefined,
      customSpecs: specsCustomList.filter((item) => item.label.trim() && item.partOrSpec.trim()),
      lastSpecsUpdatedAt: new Date().toLocaleDateString('fa-IR'),
      specsSource: editingAsset
        ? specsSource.includes('ویرایش دستی')
          ? specsSource
          : `${specsSource} (ویرایش دستی)`
        : specsSource
    };

    if (editingAsset) {
      updateAsset(editingAsset.id, {
        code: trimmedCode,
        name: newName,
        category: newCategory,
        machineType: newMachineType,
        workshopLocation: newLocation,
        projectName: newProject,
        manufacturer: newManufacturer || 'صنعتی',
        model: newModel || '-',
        serialNumber: newSerial || editingAsset.serialNumber,
        chassisNumber: newChassis || editingAsset.chassisNumber,
        plateNumber: newPlate.trim() || undefined,
        engineNumber: newEngineNo || editingAsset.engineNumber,
        yearOfBuild: newYear,
        criticalLevel: newCritical,
        runningHours: Number(newHours) || 0,
        operatorInCharge: newOperator || 'سرپرست ماشین‌آلات',
        driverName: newDriverName || 'راننده شیفت',
        driverPhone: newDriverPhone || '',
        driverLicenseNumber: newDriverLicense || '',
        serviceSpecs,
        notes: newNotes
      });
    } else {
      addAsset({
        code: trimmedCode,
        name: newName,
        category: newCategory,
        machineType: newMachineType,
        workshopLocation: newLocation,
        projectName: newProject,
        manufacturer: newManufacturer || 'صنعتی',
        model: newModel || '-',
        serialNumber: newSerial || `SN-${Date.now()}`,
        chassisNumber: newChassis || `CHAS-${Date.now()}`,
        plateNumber: newPlate.trim() || undefined,
        engineNumber: newEngineNo || `ENG-${Date.now()}`,
        yearOfBuild: newYear,
        status: 'operational',
        criticalLevel: newCritical,
        runningHours: Number(newHours) || 0,
        lastServiceHours: Math.max(0, (Number(newHours) || 0) - 150),
        nextServiceHours: (Number(newHours) || 0) + (newCategory.includes('سبک') ? 5000 : 250),
        lastServiceDate: new Date().toLocaleDateString('fa-IR'),
        operatorInCharge: newOperator || 'سرپرست ماشین‌آلات',
        driverName: newDriverName || 'راننده شیفت',
        driverPhone: newDriverPhone || '09123456789',
        driverLicenseNumber: newDriverLicense || `ویژه-${newCode}`,
        serviceSpecs: serviceSpecs,
        notes: newNotes
      });
    }

    setEditingAsset(null);
    setIsAddModalOpen(false);
    setNewCode('');
    setNewName('');
    setNewLocation(activeWorkshop);
    setNewProject(activeProject);
    setNewNotes('');
  };

  const handlePrintSpecSheet = (asset: MachineryAsset) => {
    const unitLabel = getAssetMeterUnit(asset) === 'km' ? 'کیلومتر' : 'ساعت';
    openPrintPreview({
      title: `شناسنامه فنی، فیلترها و روانکارهای ${asset.name}`,
      subtitle: `${asset.workshopLocation} · ${asset.projectName || activeProject}`,
      documentCode: `OMK-SPEC-${asset.code}`,
      renderContent: (printSettings) => (
        <div className="space-y-4 text-slate-900">
          <div className="grid grid-cols-3 gap-3 p-3 bg-slate-100 border border-slate-300 rounded">
            <div>
              <span className="text-slate-500 block text-[10px]">نام و کد دستگاه:</span>
              <strong>{asset.name} ({asset.code})</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">شماره پلاک:</span>
              <strong className="font-mono">{asset.plateNumber || '-'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">راننده و شماره تماس:</span>
              <strong>{asset.driverName || '-'} · {asset.driverPhone || '-'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">کارکرد کنتور / شاسی:</span>
              <strong className="font-mono">{asset.runningHours.toLocaleString()} {unitLabel} · {asset.chassisNumber || asset.serialNumber}</strong>
            </div>
          </div>

          <div>
            <h3 className="font-bold mb-1.5">جدول مشخصات فیلترهای مصرفی</h3>
            <table className="w-full border border-slate-400 text-right">
              <thead className="bg-slate-200">
                <tr>
                  <th className="p-2 border border-slate-400">عنوان فیلتر</th>
                  <th className="p-2 border border-slate-400">شماره فنی (Part Number)</th>
                  <th className="p-2 border border-slate-400">دوره تعویض</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-2 border border-slate-400">فیلتر روغن موتور</td>
                  <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs?.engineOilFilterPart || 'LF3349'}</td>
                  <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs?.engineOilChangeInterval || 250} ساعت</td>
                </tr>
                <tr>
                  <td className="p-2 border border-slate-400">فیلتر گازوئیل اولیه (آبگیر)</td>
                  <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs?.fuelFilterPrimary || 'FS1280'}</td>
                  <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs?.fuelFilterInterval || 500} ساعت</td>
                </tr>
                <tr>
                  <td className="p-2 border border-slate-400">فیلتر گازوئیل ثانویه</td>
                  <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs?.fuelFilterSecondary || 'FF5052'}</td>
                  <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs?.fuelFilterInterval || 500} ساعت</td>
                </tr>
                <tr>
                  <td className="p-2 border border-slate-400">فیلتر هواکش بیرونی / ایمنی</td>
                  <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs?.airFilterPrimary || 'P181050'} / {asset.serviceSpecs?.airFilterSecondary || 'P119374'}</td>
                  <td className="p-2 border border-slate-400 font-mono">۱۰۰۰ / ۲۰۰۰ ساعت</td>
                </tr>
                <tr>
                  <td className="p-2 border border-slate-400">فیلتر هیدرولیک تانک</td>
                  <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs?.hydraulicFilterPart || '07063-01100'}</td>
                  <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs?.hydraulicOilInterval || 2000} ساعت</td>
                </tr>
                <tr>
                  <td className="p-2 border border-slate-400">فیلتر گیربکس / پیلوت</td>
                  <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs?.transmissionFilterPart || '—'}</td>
                  <td className="p-2 border border-slate-400 font-mono">۱۰۰۰ ساعت</td>
                </tr>
                {asset.serviceSpecs?.hydraulicSuctionFilter && (
                  <tr>
                    <td className="p-2 border border-slate-400">فیلتر مکش / مدار فرعی هیدرولیک</td>
                    <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs.hydraulicSuctionFilter}</td>
                    <td className="p-2 border border-slate-400 font-mono">۲۰۰۰ ساعت</td>
                  </tr>
                )}
                {asset.serviceSpecs?.cabinAirFilterPart && (
                  <tr>
                    <td className="p-2 border border-slate-400">فیلتر هوای کابین اپراتور</td>
                    <td className="p-2 border border-slate-400 font-mono">{asset.serviceSpecs.cabinAirFilterPart}</td>
                    <td className="p-2 border border-slate-400 font-mono">۵۰۰ / ۱۰۰۰ ساعت</td>
                  </tr>
                )}
                {(asset.serviceSpecs?.customSpecs || []).map((cs) => (
                  <tr key={cs.id}>
                    <td className="p-2 border border-slate-400">{cs.label}</td>
                    <td className="p-2 border border-slate-400 font-mono">{cs.partOrSpec}</td>
                    <td className="p-2 border border-slate-400 font-mono">{cs.quantityOrInterval || 'طبق دستورالعمل'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 border border-slate-400 rounded">
              <h4 className="font-bold mb-1">ظرفیت روغن‌ها و مایعات</h4>
              {asset.serviceSpecs?.engineModel && (
                <p>مدل موتور: <strong className="font-mono">{asset.serviceSpecs.engineModel}</strong></p>
              )}
              <p>روغن موتور: <strong className="font-mono">{asset.serviceSpecs?.engineOilCapacity ?? 24} لیتر</strong> ({asset.serviceSpecs?.engineOilType || '15W-40 CI-4'})</p>
              <p>روغن هیدرولیک: <strong className="font-mono">{asset.serviceSpecs?.hydraulicOilCapacity ?? 0} لیتر</strong> ({asset.serviceSpecs?.hydraulicOilType || '—'})</p>
              <p>روغن گیربکس: <strong className="font-mono">{asset.serviceSpecs?.transmissionCapacity ?? 0} لیتر</strong> ({asset.serviceSpecs?.transmissionOilType || '—'})</p>
              <p>واسکازین دیفرانسیل: <strong className="font-mono">{asset.serviceSpecs?.differentialCapacity ?? 0} لیتر</strong> ({asset.serviceSpecs?.differentialOilType || '—'})</p>
              <p>ضدیخ رادیاتور: <strong className="font-mono">{asset.serviceSpecs?.coolantCapacity ?? 0} لیتر</strong> {asset.serviceSpecs?.coolantType ? `(${asset.serviceSpecs.coolantType})` : ''}</p>
              {asset.serviceSpecs?.fuelTankCapacity ? (
                <p>ظرفیت باک سوخت: <strong className="font-mono">{asset.serviceSpecs.fuelTankCapacity} لیتر</strong></p>
              ) : null}
            </div>
            <div className="p-3 border border-slate-400 rounded">
              <h4 className="font-bold mb-1">تسمه‌ها و گریس‌کاری</h4>
              <p>تسمه پروانه: <strong className="font-mono">{asset.serviceSpecs?.fanBelt || '—'}</strong></p>
              <p>تسمه دینام: <strong className="font-mono">{asset.serviceSpecs?.alternatorBelt || '—'}</strong></p>
              <p>تسمه کولر: <strong className="font-mono">{asset.serviceSpecs?.acBelt || '—'}</strong></p>
              <p>نقاط گریس‌کاری روزانه: <strong>{asset.serviceSpecs?.dailyGreasePointsCount ?? 0} نقطه</strong> ({asset.serviceSpecs?.greaseType || 'EP-2'})</p>
              {asset.serviceSpecs?.specsSource && (
                <p className="text-[10px] text-slate-600 mt-2">منبع: {asset.serviceSpecs.specsSource}</p>
              )}
            </div>
          </div>

          {printSettings.showSignatures && (
            <div className="grid grid-cols-3 gap-4 pt-6 border-t-2 border-slate-900 text-center">
              <div><p className="font-bold">تکنسین سرویس و روانکاری</p><div className="h-10 mt-2 border-b border-dashed border-slate-400" /></div>
              <div><p className="font-bold">راننده / اپراتور دستگاه</p><div className="h-10 mt-2 border-b border-dashed border-slate-400" /></div>
              <div><p className="font-bold">سرپرست نت و ماشین‌آلات</p><div className="h-10 mt-2 border-b border-dashed border-slate-400" /></div>
            </div>
          )}
        </div>
      )
    });
  };

  const handlePrintQrBadge = (asset: MachineryAsset) => {
    openPrintPreview({
      title: `برچسب شناسایی و پلاک فنی ${asset.code}`,
      subtitle: `${asset.name} · ${asset.workshopLocation}`,
      documentCode: `QR-${asset.code}`,
      renderContent: () => (
        <div className="max-w-sm mx-auto p-5 border-2 border-slate-900 rounded-xl text-right space-y-3 text-slate-900">
          <div className="flex justify-between items-center border-b border-slate-400 pb-2">
            <span className="font-black text-base">OMK.CMMS</span>
            <span className="font-mono font-bold px-2 py-0.5 bg-slate-200 rounded">{asset.code}</span>
          </div>
          <div className="flex justify-center py-3">
            <div className="w-36 h-36 border-4 border-slate-900 p-2 flex flex-col justify-between items-center">
              <div className="w-full flex justify-between"><div className="w-7 h-7 bg-slate-900" /><div className="w-7 h-7 bg-slate-900" /></div>
              <div className="px-2 py-1 bg-slate-900 text-white font-mono text-xs font-bold">{asset.code}</div>
              <div className="w-full flex justify-between"><div className="w-7 h-7 bg-slate-900" /><div className="w-4 h-4 bg-slate-900" /></div>
            </div>
          </div>
          <div className="space-y-1 border-t border-slate-300 pt-2">
            <div className="flex justify-between"><span>نام دستگاه:</span><strong>{asset.name}</strong></div>
            <div className="flex justify-between"><span>مدل / سازنده:</span><strong>{asset.manufacturer} {asset.model}</strong></div>
            <div className="flex justify-between"><span>راننده مسئول:</span><strong>{asset.driverName || asset.operatorInCharge}</strong></div>
            <div className="flex justify-between"><span>شماره پلاک:</span><strong className="font-mono">{asset.plateNumber || '-'}</strong></div>
            <div className="flex justify-between"><span>شماره پلاک:</span><strong className="font-mono">{asset.plateNumber || '-'}</strong></div>
            <div className="flex justify-between"><span>شماره شاسی:</span><strong className="font-mono">{asset.chassisNumber || asset.serialNumber}</strong></div>
            <div className="flex justify-between"><span>محل استقرار:</span><strong>{asset.workshopLocation}</strong></div>
          </div>
        </div>
      )
    });
  };

  const handleSaveHours = () => {
    if (logHoursAsset && newHoursInput >= 0) {
      logAssetHours(logHoursAsset.id, newHoursInput);
      setLogHoursAsset(null);
    }
  };

  // Multi-select & Transfer handlers
  const toggleSelectAsset = (id: string) => {
    setSelectedAssetIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openTransferModal = (targets: MachineryAsset[]) => {
    if (targets.length === 0) return;
    setTransferModalAssets(targets);
    setTransferWorkshop(targets.length === 1 ? targets[0].workshopLocation : activeWorkshop);
    setTransferProject(
      targets.length === 1 ? targets[0].projectName || activeProject : activeProject
    );
  };

  const handleConfirmTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferModalAssets || transferModalAssets.length === 0) return;
    const targetWorkshop = transferWorkshop.trim() || activeWorkshop;
    const targetProject = transferProject.trim() || activeProject;
    const ids = transferModalAssets.map((a) => a.id);

    transferAssetsSite(ids, targetWorkshop, targetProject);
    setTransferToast(
      `${ids.length} دستگاه به کارگاه «${targetWorkshop}» (${targetProject}) منتقل شد.`
    );
    setTimeout(() => setTransferToast(null), 4500);
    setTransferModalAssets(null);
    setSelectedAssetIds((prev) => prev.filter((id) => !ids.includes(id)));
  };

  // Filtering
  const filteredAssets = assets.filter((asset) => {
    const s = searchTerm.toLowerCase();
    const matchesSearch =
      asset.name.toLowerCase().includes(s) ||
      asset.code.toLowerCase().includes(s) ||
      (asset.plateNumber && asset.plateNumber.toLowerCase().includes(s)) ||
      asset.workshopLocation.toLowerCase().includes(s) ||
      (asset.projectName && asset.projectName.toLowerCase().includes(s)) ||
      (asset.driverName && asset.driverName.toLowerCase().includes(s)) ||
      (asset.model && asset.model.toLowerCase().includes(s)) ||
      (asset.chassisNumber && asset.chassisNumber.toLowerCase().includes(s));

    const matchesStatus = selectedStatus === 'all' || asset.status === selectedStatus;
    const matchesCategory = selectedCategory === 'all' || asset.category === selectedCategory;
    const matchesMachineType = selectedMachineType === 'all' || asset.machineType === selectedMachineType;
    const matchesWorkshop = selectedWorkshop === 'all' || asset.workshopLocation === selectedWorkshop;

    return matchesSearch && matchesStatus && matchesCategory && matchesMachineType && matchesWorkshop;
  });

  const categories = Array.from(new Set(assets.map((a) => a.category)));
  const workshopFilterOptions = Array.from(
    new Set([...availableWorkshops, ...assets.map((a) => a.workshopLocation).filter(Boolean)])
  );
  const filteredIds = filteredAssets.map((a) => a.id);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedAssetIds.includes(id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedAssetIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedAssetIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const getStatusBadge = (status: AssetStatus) => {
    switch (status) {
      case 'operational':
        return (
          <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            عملیاتی
          </span>
        );
      case 'maintenance':
        return (
          <span className="text-[11px] font-semibold text-amber-400 flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            تحت سرویس
          </span>
        );
      case 'breakdown':
        return (
          <span className="text-[11px] font-semibold text-red-400 flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
            توقف خرابی
          </span>
        );
      case 'standby':
        return (
          <span className="text-[11px] font-semibold text-sky-400 flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
            آماده‌باش
          </span>
        );
    }
  };

  const getMachineTypeIcon = (type?: MachineType) => {
    switch (type) {
      case 'excavator':
        return <span title="بیل مکانیکی"><Truck className="w-4 h-4 text-amber-400" /></span>;
      case 'loader':
        return <span title="لودر"><Truck className="w-4 h-4 text-yellow-400" /></span>;
      case 'bulldozer':
        return <span title="بولدوزر"><HardHat className="w-4 h-4 text-orange-400" /></span>;
      case 'grader':
        return <span title="گریدر"><Gauge className="w-4 h-4 text-cyan-400" /></span>;
      case 'dumptruck':
        return <span title="دامپتراک / کمپرسی"><Truck className="w-4 h-4 text-emerald-400" /></span>;
      case 'roller':
        return <span title="غلطک"><Activity className="w-4 h-4 text-purple-400" /></span>;
      default:
        return <span title="دستگاه صنعتی"><Cpu className="w-4 h-4 text-cyan-400" /></span>;
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className={specsModalAsset || qrAsset ? 'print:hidden space-y-5' : 'space-y-5'}>
      {/* Top Header & Fast Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl surface-card">
        <div>
          <p className="text-[11px] font-semibold text-amber-400 mb-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            <span>{activeWorkshop} · {activeProject}</span>
          </p>
          <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
            <Truck className="w-5 h-5 text-amber-400" />
            شناسنامه ماشین‌آلات و ثبت رانندگان
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed mt-1 tabular-nums">
            مدیریت ناوگان {assets.length} دستگاهی، ثبت نام و تلفن رانندگان، تغییر کارگاه/پروژه و مشخصات فنی سرویس
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCatalogList(getFullMachineCatalog());
              setIsCatalogModalOpen(true);
            }}
            className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-teal-300 border border-teal-500/35 text-xs font-bold transition whitespace-nowrap cursor-pointer"
          >
            <Database className="w-4 h-4" />
            <span>بروزرسانی و مدیریت کاتالوگ فنی ناوگان</span>
          </button>

          <button
            onClick={openNewAssetModal}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition whitespace-nowrap cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن دستگاه و راننده جدید</span>
          </button>
        </div>
      </div>

      {/* Transfer Confirmation Toast */}
      {transferToast && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{transferToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setTransferToast(null)}
            className="text-emerald-300 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 p-3.5 rounded-2xl surface-card">
        <div className="sm:col-span-2 relative">
          <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="جستجوی کد، نام دستگاه، راننده، کارگاه، پلاک یا مدل..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-9 pl-3 py-2 form-input-persian"
          />
        </div>

        <div>
          <select
            value={selectedWorkshop}
            onChange={(e) => setSelectedWorkshop(e.target.value)}
            className="w-full px-3 py-2 form-input-persian"
          >
            <option value="all">همه کارگاه‌ها</option>
            {workshopFilterOptions.map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={selectedMachineType}
            onChange={(e) => setSelectedMachineType(e.target.value)}
            className="w-full px-3 py-2 form-input-persian"
          >
            <option value="all">همه انواع ماشین‌آلات</option>
            <option value="excavator">بیل مکانیکی (Excavator)</option>
            <option value="loader">لودر (Wheel Loader)</option>
            <option value="bulldozer">بولدوزر (Bulldozer)</option>
            <option value="grader">گریدر (Motor Grader)</option>
            <option value="roller">غلطک (Roller)</option>
            <option value="dumptruck">کمپرسی / دامپتراک</option>
            <option value="industrial">سایر تجهیزات / صنعتی</option>
          </select>
        </div>

        <div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3 py-2 form-input-persian"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="operational">عملیاتی (در حال کار)</option>
            <option value="maintenance">تحت تعمیر و نگهداری</option>
            <option value="breakdown">توقف اضطراری خرابی</option>
            <option value="standby">آماده‌باش</option>
          </select>
        </div>

        <div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 form-input-persian"
          >
            <option value="all">همه دسته‌بندی‌ها</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Fleet Count, Multi-Select Trigger & View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-3 tabular-nums">
          <span>
            نمایش <strong className="text-slate-100">{filteredAssets.length}</strong> دستگاه از مجموع{' '}
            <strong className="text-slate-100">{assets.length}</strong> ماشین‌آلات
          </span>

          {filteredAssets.length > 0 && (
            <button
              type="button"
              onClick={toggleSelectAllFiltered}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                allFilteredSelected
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-[#121824] border-white/[0.08] text-slate-300 hover:border-white/20'
              }`}
            >
              {allFilteredSelected ? (
                <CheckSquare className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>{allFilteredSelected ? 'لغو انتخاب همه' : 'انتخاب همه موارد نمایش‌یافته'}</span>
            </button>
          )}

          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                onClearInitialSearch?.();
              }}
              className="text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
            >
              پاک کردن جستجو ({searchTerm})
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#121824] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              viewMode === 'cards'
                ? 'bg-amber-500/15 text-amber-300 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>نمای کارتی</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              viewMode === 'table'
                ? 'bg-amber-500/15 text-amber-300 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>جدول مهندسی فشرده</span>
          </button>
        </div>
      </div>

      {/* Multi-select Bulk Site Transfer Toolbar */}
      {selectedAssetIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 animate-fade-in">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold font-mono tabular-nums">
              {selectedAssetIds.length}
            </span>
            <span className="font-bold text-white">دستگاه برای انتقال کارگاه/پروژه انتخاب شده است</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openTransferModal(assets.filter((a) => selectedAssetIds.includes(a.id)))}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>تغییر کارگاه و پروژه انتخابی‌ها</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedAssetIds([])}
              className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 text-xs font-medium transition cursor-pointer"
            >
              لغو انتخاب
            </button>
          </div>
        </div>
      )}

      {/* Assets View: Compact Table OR Clean Cards */}
      {viewMode === 'table' ? (
        <div className="rounded-2xl surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#0e131d] border-b border-white/[0.08] text-[11px] text-slate-400">
                <tr>
                  <th className="py-3 px-3 w-10 text-center">
                    <button
                      type="button"
                      onClick={toggleSelectAllFiltered}
                      className="text-slate-400 hover:text-amber-400 cursor-pointer"
                      title="انتخاب همه"
                    >
                      {allFilteredSelected ? (
                        <CheckSquare className="w-4 h-4 text-amber-400" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-3 font-semibold">کد</th>
                  <th className="py-3 px-3 font-semibold">نام، کارگاه و پروژه</th>
                  <th className="py-3 px-3 font-semibold">راننده / تماس</th>
                  <th className="py-3 px-3 font-semibold">کارکرد کل</th>
                  <th className="py-3 px-3 font-semibold">مانده تا سرویس</th>
                  <th className="py-3 px-3 font-semibold">وضعیت</th>
                  <th className="py-3 px-3 font-semibold text-left">اقدامات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] tabular-nums">
                {filteredAssets.map((asset) => {
                  const unitLabel = getAssetMeterUnit(asset) === 'km' ? 'کیلومتر' : 'ساعت';
                  const remaining = asset.nextServiceHours - asset.runningHours;
                  const isSelected = selectedAssetIds.includes(asset.id);

                  return (
                    <tr
                      key={asset.id}
                      className={`transition ${isSelected ? 'bg-amber-500/[0.06]' : 'hover:bg-white/[0.03]'}`}
                    >
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => toggleSelectAsset(asset.id)}
                          className="text-slate-400 hover:text-amber-400 cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-amber-400" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                          {asset.code}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-100">{asset.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          پلاک: {asset.plateNumber || 'ثبت نشده'}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                          <span>
                            {asset.workshopLocation}
                            {asset.projectName ? ` · ${asset.projectName}` : ''}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-slate-200 font-medium">
                          {asset.driverName || asset.operatorInCharge || 'نامشخص'}
                        </div>
                        {asset.driverPhone && (
                          <a
                            href={`tel:${asset.driverPhone}`}
                            className="text-[11px] font-mono text-teal-400 hover:underline"
                          >
                            {asset.driverPhone}
                          </a>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-200">
                        {asset.runningHours.toLocaleString()} {unitLabel}
                      </td>
                      <td
                        className={`py-2.5 px-3 font-mono font-semibold ${
                          remaining < 50 ? 'text-red-400' : 'text-teal-400'
                        }`}
                      >
                        {remaining.toLocaleString()} {unitLabel}
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={asset.status}
                          onChange={(e) =>
                            updateAsset(asset.id, { status: e.target.value as AssetStatus })
                          }
                          className="px-2 py-1 rounded-lg bg-[#0b0f17] border border-white/[0.1] text-slate-200 text-[11px] focus:outline-none focus:border-amber-500"
                        >
                          <option value="operational">عملیاتی</option>
                          <option value="maintenance">تحت سرویس</option>
                          <option value="breakdown">توقف خرابی</option>
                          <option value="standby">آماده‌باش</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditAssetModal(asset)}
                            className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-cyan-500/20 text-cyan-300 transition cursor-pointer"
                            title="ویرایش مشخصات دستگاه"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmAsset(asset)}
                            className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-red-500/20 text-red-400 transition cursor-pointer"
                            title="حذف دستگاه"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openTransferModal([asset])}
                            className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-amber-500/20 text-amber-300 transition cursor-pointer"
                            title="تغییر کارگاه و پروژه"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setSpecsModalAsset(asset)}
                            className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 text-[11px] font-medium transition cursor-pointer"
                            title="مشخصات فیلتر و روغن"
                          >
                            مشخصات فنی
                          </button>
                          <button
                            onClick={() => {
                              setLogHoursAsset(asset);
                              setNewHoursInput(asset.runningHours);
                            }}
                            className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-amber-400 transition cursor-pointer"
                            title="ثبت کارکرد کنتور"
                          >
                            <Clock className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setQrAsset(asset)}
                            className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-teal-400 transition cursor-pointer"
                            title="برچسب QR"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssets.map((asset) => {
            const unitLabel = getAssetMeterUnit(asset) === 'km' ? 'کیلومتر' : 'ساعت';
            const remaining = asset.nextServiceHours - asset.runningHours;
            const isSelected = selectedAssetIds.includes(asset.id);

            return (
              <div
                key={asset.id}
                className={`flex flex-col justify-between p-5 rounded-2xl surface-card transition ${
                  isSelected ? 'border-amber-500/50 bg-amber-500/[0.03]' : 'hover:border-white/15'
                }`}
              >
                <div>
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleSelectAsset(asset.id)}
                        className="p-1 text-slate-400 hover:text-amber-400 transition cursor-pointer shrink-0"
                        title="انتخاب برای انتقال کارگاه/پروژه"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-amber-400" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                      <div className="p-2 rounded-xl bg-[#0b0f17] border border-white/[0.06] shrink-0">
                        {getMachineTypeIcon(asset.machineType)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 truncate">
                          <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                            {asset.code}
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="text-[11px] text-slate-400 font-medium truncate">
                            {asset.category}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white mt-0.5 line-clamp-1">
                          {asset.name}
                        </h3>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          پلاک: {asset.plateNumber || 'ثبت نشده'}
                        </div>
                      </div>
                    </div>
                    {getStatusBadge(asset.status)}
                  </div>

                  {/* Workshop & Project Metadata */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300 mb-3 bg-[#0b0f17]/60 px-2.5 py-2 rounded-xl border border-white/[0.05]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">
                        {asset.workshopLocation}
                        {asset.projectName ? ` · ${asset.projectName}` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openTransferModal([asset])}
                      className="text-amber-400 hover:text-amber-300 font-semibold shrink-0 cursor-pointer flex items-center gap-1"
                      title="انتقال دستگاه به کارگاه یا پروژه دیگر"
                    >
                      <ArrowLeftRight className="w-3 h-3" />
                      <span>انتقال</span>
                    </button>
                  </div>

                  {/* Driver Info */}
                  <div className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-[#0b0f17]/80 border border-white/[0.06] text-xs mb-3 gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <UserCheck className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                      <span className="font-semibold text-slate-200 truncate">
                        {asset.driverName || asset.operatorInCharge || 'نامشخص'}
                      </span>
                    </div>
                    {asset.driverPhone && (
                      <a
                        href={`tel:${asset.driverPhone}`}
                        className="flex items-center gap-1 text-teal-400 text-[11px] font-mono tabular-nums hover:text-teal-300 transition shrink-0"
                        title="تماس مستقیم با راننده"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{asset.driverPhone}</span>
                      </a>
                    )}
                  </div>

                  {/* Clean 2x2 Telemetry Grid */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 py-2 text-[11px] tabular-nums">
                    <div>
                      <span className="text-slate-400 block">سازنده / مدل</span>
                      <span className="font-semibold text-slate-200 truncate block mt-0.5">
                        {asset.manufacturer} {asset.model}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">کارکرد کنتور</span>
                      <span className="font-mono font-bold text-slate-100 block mt-0.5">
                        {asset.runningHours.toLocaleString()} {unitLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">سرویس بعدی</span>
                      <span className="font-mono font-semibold text-amber-300 block mt-0.5">
                        {asset.nextServiceHours.toLocaleString()} {unitLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">مانده تا سرویس</span>
                      <span
                        className={`font-mono font-bold block mt-0.5 ${
                          remaining < 50 ? 'text-red-400' : 'text-teal-400'
                        }`}
                      >
                        {remaining.toLocaleString()} {unitLabel}
                      </span>
                    </div>
                  </div>

                  {asset.notes && (
                    <p className="text-[11px] text-slate-400 line-clamp-2 mt-2 pt-2 border-t border-white/[0.06]">
                      {asset.notes}
                    </p>
                  )}
                </div>

                {/* Action Bar */}
                <div className="pt-3 mt-3 border-t border-white/[0.07] space-y-2.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      onClick={() => setSpecsModalAsset(asset)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-100 border border-white/[0.08] text-xs font-medium transition cursor-pointer"
                      title="مشاهده شناسنامه مشخصات فنی فیلترها، روغن‌ها و تسمه‌ها"
                    >
                      <FileText className="w-3.5 h-3.5 text-teal-400" />
                      <span>فیلتر و روغن</span>
                    </button>

                    <button
                      onClick={() => {
                        setLogHoursAsset(asset);
                        setNewHoursInput(asset.runningHours);
                      }}
                      className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-amber-500/12 hover:bg-amber-500/20 text-amber-300 border border-amber-500/25 text-xs font-medium transition cursor-pointer"
                      title="ثبت کارکرد کنتور"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{getAssetMeterUnit(asset) === 'km' ? 'کیلومتر' : 'ساعت'}</span>
                    </button>

                    <button
                      onClick={() => openEditAssetModal(asset)}
                      className="p-2 rounded-xl bg-white/[0.04] hover:bg-cyan-500/20 text-cyan-300 border border-white/[0.08] transition cursor-pointer"
                      title="ویرایش دستگاه"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setQrAsset(asset)}
                      className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] transition cursor-pointer"
                      title="برچسب فنی و QR کد"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setDeleteConfirmAsset(asset)}
                      className="p-2 rounded-xl bg-white/[0.04] hover:bg-red-500/20 text-red-400 border border-white/[0.08] transition cursor-pointer"
                      title="حذف دستگاه"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Status Switcher quick menu */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>تغییر وضعیت:</span>
                    <select
                      value={asset.status}
                      onChange={(e) => updateAsset(asset.id, { status: e.target.value as AssetStatus })}
                      className="px-2.5 py-1 rounded-lg bg-[#0b0f17] border border-white/[0.08] text-slate-200 text-[11px] focus:outline-none focus:border-amber-500"
                    >
                      <option value="operational">عملیاتی</option>
                      <option value="maintenance">تحت تعمیر و سرویس</option>
                      <option value="breakdown">توقف اضطراری</option>
                      <option value="standby">آماده‌باش</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>

      {/* Technical Specifications & Filters Modal */}
      {(() => {
        const activeSpecsAsset = specsModalAsset
          ? assets.find((a) => a.id === specsModalAsset.id) || specsModalAsset
          : null;
        if (!activeSpecsAsset) return null;

        const handleUpdateSingleAssetSpecsFromInternet = async () => {
          setIsLiveFetching(true);
          const { item, fetchedFromInternet, liveWebSummary } = await fetchLiveOnlineMachineSpecs(
            `${activeSpecsAsset.code} ${activeSpecsAsset.model || ''}`,
            `${activeSpecsAsset.name} ${activeSpecsAsset.manufacturer || ''}`
          );
          setIsLiveFetching(false);

          if (!item) {
            setLiveSpecToast('مدل متناظر در کاتالوگ آنلاین یافت نشد. می‌توانید به‌صورت دستی مشخصات را ویرایش کنید.');
            setTimeout(() => setLiveSpecToast(null), 4000);
            return;
          }

          const todayFa = new Date().toLocaleDateString('fa-IR');
          const nextSpecs: TechnicalServiceSpecs = {
            ...item.specs,
            customSpecs: activeSpecsAsset.serviceSpecs?.customSpecs || item.specs.customSpecs || [],
            lastSpecsUpdatedAt: todayFa,
            specsSource: fetchedFromInternet && liveWebSummary
              ? `${item.specs.specsSource} + استعلام زنده وب`
              : item.specs.specsSource
          };
          updateAsset(activeSpecsAsset.id, { serviceSpecs: nextSpecs });
          setLiveSpecToast(
            `✓ مشخصات فنی، فیلترها و روغن‌های ${activeSpecsAsset.name} با موفقیت از ${fetchedFromInternet ? 'اینترنت و کاتالوگ' : 'کاتالوگ آفلاین'} بروزرسانی شد.`
          );
          setTimeout(() => setLiveSpecToast(null), 5000);
        };

        const handleAddQuickCustomSpec = (e: React.FormEvent) => {
          e.preventDefault();
          if (!quickCustomLabel.trim() || !quickCustomPart.trim()) return;
          const existing = activeSpecsAsset.serviceSpecs;
          const baseSpecs: TechnicalServiceSpecs = existing || earthmovingCatalog[0].specs;
          const newItem: CustomTechnicalSpecItem = {
            id: `cs-${Date.now()}`,
            category: quickCustomCat,
            label: quickCustomLabel.trim(),
            partOrSpec: quickCustomPart.trim(),
            quantityOrInterval: quickCustomQty.trim() || undefined
          };
          updateAsset(activeSpecsAsset.id, {
            serviceSpecs: {
              ...baseSpecs,
              customSpecs: [...(baseSpecs.customSpecs || []), newItem],
              lastSpecsUpdatedAt: new Date().toLocaleDateString('fa-IR')
            }
          });
          setQuickCustomLabel('');
          setQuickCustomPart('');
          setQuickCustomQty('');
        };

        const handleRemoveQuickCustomSpec = (itemId: string) => {
          if (!activeSpecsAsset.serviceSpecs) return;
          updateAsset(activeSpecsAsset.id, {
            serviceSpecs: {
              ...activeSpecsAsset.serviceSpecs,
              customSpecs: (activeSpecsAsset.serviceSpecs.customSpecs || []).filter((x) => x.id !== itemId)
            }
          });
        };

        const s = activeSpecsAsset.serviceSpecs;

        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in print-modal-overlay">
          <div className="relative w-full max-w-3xl rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-5 max-h-[92vh] overflow-y-auto print-modal-card">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-4 pb-3 border-b border-slate-800 print:hidden">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-cyan-950 text-cyan-300 font-mono text-xs font-bold border border-cyan-800">
                    {activeSpecsAsset.code}
                  </span>
                  <h2 className="text-base font-bold text-white">
                    شناسنامه مشخصات فنی، فیلترها، تسمه‌ها و روغن‌های مصرفی
                  </h2>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {activeSpecsAsset.name} | سازنده: {activeSpecsAsset.manufacturer} ({activeSpecsAsset.model})
                  {s?.engineModel && <span className="text-cyan-300 font-mono mr-2">· موتور: {s.engineModel}</span>}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={isLiveFetching}
                  onClick={handleUpdateSingleAssetSpecsFromInternet}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/35 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLiveFetching ? 'animate-spin' : ''}`} />
                  <span>{isLiveFetching ? 'در حال دریافت...' : 'بروزرسانی از اینترنت'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = activeSpecsAsset;
                    setSpecsModalAsset(null);
                    openEditAssetModal(target, 'filters');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 text-[11px] font-bold transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>ویرایش دستی کامل</span>
                </button>
                <button
                  onClick={() => setSpecsModalAsset(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {liveSpecToast && (
              <div className="mb-3 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-medium flex items-center gap-2 print:hidden">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{liveSpecToast}</span>
              </div>
            )}

            {/* Driver & Machine Banner */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs mb-4">
              <div>
                <span className="text-slate-400 block text-[11px]">راننده مسئول:</span>
                <span className="font-bold text-white">{activeSpecsAsset.driverName || 'ثبت نشده'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">شماره تماس:</span>
                <span className="font-mono text-cyan-300 font-bold">{activeSpecsAsset.driverPhone || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">شماره شاسی / پلاک:</span>
                <span className="font-mono text-amber-300 font-bold">{activeSpecsAsset.chassisNumber || activeSpecsAsset.serialNumber}</span>
              </div>
            </div>

            {/* Filter Parts Table */}
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-bold text-cyan-300 flex items-center gap-1.5 mb-2">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  شماره فنی فیلترهای مصرفی (Filters Part Numbers)
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-950 text-slate-400 text-[11px]">
                      <tr>
                        <th className="p-2.5">عنوان فیلتر</th>
                        <th className="p-2.5">شماره فنی سازنده / فلیت‌گارد / دونالدسون / MANN</th>
                        <th className="p-2.5">دوره تعویض</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 bg-slate-900/60 text-slate-200">
                      <tr>
                        <td className="p-2.5 font-medium">فیلتر روغن موتور</td>
                        <td className="p-2.5 font-mono text-cyan-300">{s?.engineOilFilterPart || '—'}</td>
                        <td className="p-2.5 text-amber-300 font-mono">{s?.engineOilChangeInterval || 250}</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium">فیلتر سوخت اولیه (آبگیر)</td>
                        <td className="p-2.5 font-mono text-cyan-300">{s?.fuelFilterPrimary || '—'}</td>
                        <td className="p-2.5 text-amber-300 font-mono">{s?.fuelFilterInterval || 500}</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium">فیلتر سوخت ثانویه</td>
                        <td className="p-2.5 font-mono text-cyan-300">{s?.fuelFilterSecondary || '—'}</td>
                        <td className="p-2.5 text-amber-300 font-mono">{s?.fuelFilterInterval || 500}</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium">فیلتر هواکش اصلی (بیرونی)</td>
                        <td className="p-2.5 font-mono text-cyan-300">{s?.airFilterPrimary || '—'}</td>
                        <td className="p-2.5 text-slate-400 font-mono">بازدید / ۱۰۰۰</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-medium">فیلتر هواکش ایمنی (درونی)</td>
                        <td className="p-2.5 font-mono text-cyan-300">{s?.airFilterSecondary || '—'}</td>
                        <td className="p-2.5 text-slate-400 font-mono">تعویض ۲۰۰۰</td>
                      </tr>
                      {s?.cabinAirFilterPart && (
                        <tr>
                          <td className="p-2.5 font-medium">فیلتر هوای کابین</td>
                          <td className="p-2.5 font-mono text-cyan-300">{s.cabinAirFilterPart}</td>
                          <td className="p-2.5 text-slate-400 font-mono">۵۰۰ / ۱۰۰۰</td>
                        </tr>
                      )}
                      <tr>
                        <td className="p-2.5 font-medium">فیلتر هیدرولیک تانک / مدار</td>
                        <td className="p-2.5 font-mono text-cyan-300">{s?.hydraulicFilterPart || '—'}</td>
                        <td className="p-2.5 text-amber-300 font-mono">{s?.hydraulicOilInterval || 2000}</td>
                      </tr>
                      {s?.hydraulicSuctionFilter && (
                        <tr>
                          <td className="p-2.5 font-medium">فیلتر مکش / مدار فرعی هیدرولیک</td>
                          <td className="p-2.5 font-mono text-cyan-300">{s.hydraulicSuctionFilter}</td>
                          <td className="p-2.5 text-slate-400 font-mono">۲۰۰۰</td>
                        </tr>
                      )}
                      <tr>
                        <td className="p-2.5 font-medium">فیلتر گیربکس / توربین / پیلوت</td>
                        <td className="p-2.5 font-mono text-cyan-300">{s?.transmissionFilterPart || '—'}</td>
                        <td className="p-2.5 text-amber-300 font-mono">{s?.transmissionInterval || 1000}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Capacities & Oils */}
              <div>
                <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5 mb-2">
                  <Droplet className="w-4 h-4 text-amber-400" />
                  نوع و مقادیر روغن‌ها و مایعات مصرفی (Lubricants & Capacities)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">روغن موتور:</span>
                    <span className="font-mono font-bold text-sm text-cyan-300 block">
                      {s?.engineOilCapacity ?? 0} لیتر
                    </span>
                    <span className="text-[10px] text-slate-300 font-mono">
                      {s?.engineOilType || '—'}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">روغن هیدرولیک:</span>
                    <span className="font-mono font-bold text-sm text-cyan-300 block">
                      {s?.hydraulicOilCapacity ?? 0} لیتر
                    </span>
                    <span className="text-[10px] text-slate-300 font-mono">
                      {s?.hydraulicOilType || '—'}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">روغن گیربکس / گردان:</span>
                    <span className="font-mono font-bold text-sm text-cyan-300 block">
                      {s?.transmissionCapacity ?? 0} لیتر
                    </span>
                    <span className="text-[10px] text-slate-300 font-mono">
                      {s?.transmissionOilType || '—'}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">واسکازین دیفرانسیل/چرخ:</span>
                    <span className="font-mono font-bold text-sm text-cyan-300 block">
                      {s?.differentialCapacity ?? 0} لیتر
                    </span>
                    <span className="text-[10px] text-slate-300 font-mono">
                      {s?.differentialOilType || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Belts & Greasing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
                <div>
                  <h4 className="font-bold text-slate-200 mb-1.5 flex items-center gap-1">
                    <Wrench className="w-3.5 h-3.5 text-cyan-400" />
                    تسمه‌های موتور و تجهیزات:
                  </h4>
                  <ul className="space-y-1 text-slate-300 text-[11px]">
                    <li>تسمه پروانه (فن): <span className="font-mono text-cyan-300">{s?.fanBelt || '—'}</span></li>
                    <li>تسمه دینام: <span className="font-mono text-cyan-300">{s?.alternatorBelt || '—'}</span></li>
                    <li>تسمه کولر: <span className="font-mono text-cyan-300">{s?.acBelt || '—'}</span></li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold text-slate-200 mb-1.5 flex items-center gap-1">
                    <Droplet className="w-3.5 h-3.5 text-amber-400" />
                    گریس‌کاری، خنک‌کننده و سوخت:
                  </h4>
                  <ul className="space-y-1 text-slate-300 text-[11px]">
                    <li>نقاط گریس روزانه: <span className="font-bold text-amber-300">{s?.dailyGreasePointsCount ?? 0} نقطه</span></li>
                    <li>نوع گریس: <span className="text-slate-200">{s?.greaseType || 'EP-2'}</span></li>
                    <li>مایع خنک‌کننده: <span className="font-mono text-cyan-300">{s?.coolantCapacity ?? 0} لیتر</span> {s?.coolantType ? `(${s.coolantType})` : ''}</li>
                    {s?.fuelTankCapacity ? (
                      <li>ظرفیت باک سوخت: <span className="font-mono text-amber-300">{s.fuelTankCapacity} لیتر</span></li>
                    ) : null}
                  </ul>
                </div>
              </div>

              {/* Custom Technical Rows + Quick Add */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5 print:hidden">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
                    <PlusCircle className="w-4 h-4" />
                    اقلام فنی تکمیلی و سفارشی این دستگاه (فیلتر، تسمه، روغن، گریس و...)
                  </h4>
                  <span className="text-[10px] text-slate-400">
                    {(s?.customSpecs || []).length} مورد ثبت‌شده
                  </span>
                </div>

                {(s?.customSpecs || []).length > 0 && (
                  <div className="space-y-1.5">
                    {(s?.customSpecs || []).map((cs) => (
                      <div
                        key={cs.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-300 text-[10px]">
                            {cs.category === 'filter'
                              ? 'فیلتر'
                              : cs.category === 'belt'
                              ? 'تسمه'
                              : cs.category === 'oil'
                              ? 'روغن'
                              : 'سایر'}
                          </span>
                          <span className="font-bold text-slate-100">{cs.label}:</span>
                          <span className="font-mono text-cyan-300">{cs.partOrSpec}</span>
                          {cs.quantityOrInterval && (
                            <span className="text-amber-300 font-mono text-[11px]">
                              ({cs.quantityOrInterval})
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveQuickCustomSpec(cs.id)}
                          className="p-1 text-red-400 hover:bg-red-500/15 rounded cursor-pointer"
                          title="حذف ردیف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleAddQuickCustomSpec} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                  <select
                    value={quickCustomCat}
                    onChange={(e) => setQuickCustomCat(e.target.value as 'filter' | 'belt' | 'oil' | 'other')}
                    className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-xs"
                  >
                    <option value="filter">فیلتر</option>
                    <option value="belt">تسمه</option>
                    <option value="oil">روغن</option>
                    <option value="other">سایر</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="عنوان (مثلاً فیلتر رطوبت‌گیر باد)"
                    value={quickCustomLabel}
                    onChange={(e) => setQuickCustomLabel(e.target.value)}
                    className="sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-xs form-input-persian"
                  />
                  <input
                    type="text"
                    required
                    placeholder="شماره فنی یا نوع (مثلاً TB1374x)"
                    value={quickCustomPart}
                    onChange={(e) => setQuickCustomPart(e.target.value)}
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 font-mono text-xs"
                  />
                  <input
                    type="text"
                    placeholder="دوره/حجم (مثلاً ۱۰۰۰h)"
                    value={quickCustomQty}
                    onChange={(e) => setQuickCustomQty(e.target.value)}
                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-xs form-input-persian"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-1 py-1.5 px-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer"
                    title="افزودن مورد جدید"
                  >
                    +
                  </button>
                </form>
              </div>

              {s?.specsSource && (
                <div className="text-[11px] text-slate-400 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/50 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>منبع کاتالوگ: {s.specsSource}</span>
                  </div>
                  {s.lastSpecsUpdatedAt && (
                    <span className="font-mono text-[10px] text-slate-500">
                      آخرین بروزرسانی: {s.lastSpecsUpdatedAt}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 flex gap-2 print:hidden">
              <button
                onClick={() => handlePrintSpecSheet(activeSpecsAsset)}
                className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-cyan-950"
              >
                <Printer className="w-4 h-4" />
                <span>چاپ و تنظیمات شناسنامه فنی دستگاه</span>
              </button>
              <button
                onClick={() => setSpecsModalAsset(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* QR Code & Printable Badge Modal */}
      {qrAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in print-modal-overlay">
          <div className="relative w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-5 text-center print-modal-card">
            <button
              onClick={() => setQrAsset(null)}
              className="absolute left-4 top-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 print:hidden"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-xl bg-cyan-950 border border-cyan-500/40 text-cyan-400 flex items-center justify-center mx-auto mb-3 print:hidden">
              <QrCode className="w-6 h-6" />
            </div>

            <h3 className="text-base font-bold text-white mb-0.5 print:hidden">
              برچسب شناسنامه فنی ماشین‌آلات
            </h3>
            <p className="text-xs text-slate-400 mb-4 print:hidden">
              سامانه هوشمند OMK.CMMS Enterprise
            </p>

            {/* Printable Machine Badge */}
            <div className="p-4 rounded-xl bg-white text-slate-900 text-right space-y-3 shadow-inner font-sans print:border-2 print:border-slate-900 print:max-w-xs print:mx-auto print:shadow-none">
              <div className="flex justify-between items-center border-b pb-2 border-slate-200">
                <span className="font-extrabold text-sm text-cyan-800">OMK.CMMS</span>
                <span className="font-mono font-bold text-xs bg-slate-100 px-2 py-0.5 rounded border border-slate-300">
                  {qrAsset.code}
                </span>
              </div>

              {/* Simulated QR Code Graphic */}
              <div className="flex justify-center py-2 print-qr-box">
                <div className="w-36 h-36 border-4 border-slate-900 p-2 bg-white flex flex-col justify-between items-center relative">
                  <div className="w-full flex justify-between">
                    <div className="w-7 h-7 bg-slate-900"></div>
                    <div className="w-7 h-7 bg-slate-900"></div>
                  </div>
                  <div className="w-12 h-12 bg-slate-900/80 flex items-center justify-center text-white text-[9px] font-mono font-bold">
                    OMK
                  </div>
                  <div className="w-full flex justify-between">
                    <div className="w-7 h-7 bg-slate-900"></div>
                    <div className="w-4 h-4 bg-slate-900"></div>
                  </div>
                </div>
              </div>

              <div className="text-xs space-y-1 border-t pt-2 border-slate-200">
                <div className="flex justify-between">
                  <span className="text-slate-500">نام دستگاه:</span>
                  <span className="font-bold text-slate-800">{qrAsset.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">راننده مسئول:</span>
                  <span className="font-bold text-slate-800">{qrAsset.driverName || qrAsset.operatorInCharge}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">شماره شاسی/پلاک:</span>
                  <span className="font-mono text-slate-700">{qrAsset.chassisNumber || qrAsset.serialNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">محل استقرار:</span>
                  <span className="text-slate-700">{qrAsset.workshopLocation}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-2 print:hidden">
              <button
                onClick={() => handlePrintQrBadge(qrAsset)}
                className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>چاپ برچسب فیزیکی (با تنظیمات)</span>
              </button>
              <button
                onClick={() => setQrAsset(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Running Hours Modal */}
      {logHoursAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-5">
            <h3 className="text-sm font-bold text-white mb-1">
              ثبت کارکرد کنتور دستگاه
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              {logHoursAsset.name} ({logHoursAsset.code})
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  کارکرد فعلی ({getAssetMeterUnit(logHoursAsset) === 'km' ? 'کیلومتر' : 'ساعت'}):
                </label>
                <input
                  type="number"
                  value={newHoursInput}
                  onChange={(e) => setNewHoursInput(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-base focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400">
                سرویس بعدی در: <strong className="text-amber-300 font-mono">{logHoursAsset.nextServiceHours.toLocaleString()} {getAssetMeterUnit(logHoursAsset) === 'km' ? 'کیلومتر' : 'ساعت'}</strong>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleSaveHours}
                  className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  ذخیره کارکرد کنتور
                </button>
                <button
                  onClick={() => setLogHoursAsset(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Comprehensive Add Machine & Driver Modal with Online Auto-Fill */}
      {isAddModalOpen && (
        createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-3xl rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-5 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-cyan-950 border border-cyan-800 text-cyan-400">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    {editingAsset
                      ? `ویرایش مشخصات دستگاه (${editingAsset.code})`
                      : 'ثبت ماشین‌آلات راهسازی، مشخصات راننده و اطلاعات سرویس فنی'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    کاتالوگ داخلی آفلاین/آنلاین OMK.CMMS برای استخراج خودکار مشخصات فنی فیلترها و روغن‌ها
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingAsset(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Catalog Extraction Banner */}
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-cyan-950/80 via-blue-950/50 to-slate-950 border border-cyan-500/40 mb-4 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                  <Globe className="w-4 h-4 text-cyan-400" />
                  <span>بارگذاری خودکار مشخصات فنی از کاتالوگ آفلاین / آنلاین (Auto-Fill)</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleAutoFillFromInternet()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>استعلام مشخصات مدل از کاتالوگ</span>
                </button>
              </div>

              {/* Popular Model Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                <span className="text-slate-400">مدل‌های پرکاربرد آماده:</span>
                {[
                  { label: 'بیل کوماتسو PC220-7', query: 'PC220-7' },
                  { label: 'لودر کاترپیلار 966G', query: '966G' },
                  { label: 'بولدوزر کوماتسو D155A', query: 'D155A' },
                  { label: 'لودر کوماتسو WA470', query: 'WA470' },
                  { label: 'گریدر کوماتسو GD661', query: 'GD661' },
                  { label: 'بیل هیوندای R220', query: 'R220' },
                  { label: 'غلطک هپکو CA25', query: 'CA25' },
                  { label: 'بیل کوماتسو PC200-8', query: 'PC200-8' },
                  { label: 'بولدوزر کاترپیلار D8R', query: 'D8R' }
                ].map((item) => (
                  <button
                    key={item.query}
                    type="button"
                    onClick={() => handleAutoFillFromInternet(item.query)}
                    className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-cyan-900 text-slate-300 hover:text-cyan-200 border border-slate-700 transition cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {onlineLookupMessage && (
                <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-300 text-xs font-medium border border-cyan-500/30 flex items-center gap-1.5 animate-fade-in">
                  <CheckCircle className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{onlineLookupMessage}</span>
                </div>
              )}
            </div>

            {assetFormError && (
              <p role="alert" className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg p-2">
                {assetFormError}
              </p>
            )}

            {/* Modal Tabs Navigation */}
            <div className="flex border-b border-slate-800 mb-4 text-xs font-medium">
              <button
                type="button"
                onClick={() => setActiveTab('general')}
                className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 transition ${activeTab === 'general' ? 'border-cyan-500 text-cyan-400 font-bold bg-cyan-500/10' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>۱. مشخصات دستگاه، راننده و پروژه</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('filters')}
                className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 transition ${activeTab === 'filters' ? 'border-cyan-500 text-cyan-400 font-bold bg-cyan-500/10' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>۲. فیلترها و سرویس دوره‌ای</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('oils')}
                className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 transition ${activeTab === 'oils' ? 'border-cyan-500 text-cyan-400 font-bold bg-cyan-500/10' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
              >
                <Droplet className="w-3.5 h-3.5" />
                <span>۳. مقادیر روغن‌ها، تسمه‌ها و روانکارها</span>
              </button>
            </div>

            <form onSubmit={handleSaveAsset} className="space-y-4">
              {/* TAB 1: General & Driver Info */}
              {activeTab === 'general' && (
                <div className="space-y-3 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">کدینگ فنی ناوگان *</label>
                      <input
                        type="text"
                        required
                        placeholder="مثال: EXC-220-05"
                        value={newCode}
                        onChange={(e) => setNewCode(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs text-slate-300 mb-1">نام کامل ماشین‌آلات *</label>
                      <input
                        type="text"
                        required
                        placeholder="بیل مکانیکی زنجیری کوماتسو PC220-7"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">نوع ماشین راهسازی</label>
                      <select
                        value={newMachineType}
                        onChange={(e) => setNewMachineType(e.target.value as MachineType)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                      >
                        <option value="excavator">بیل مکانیکی (Excavator)</option>
                        <option value="loader">لودر (Wheel Loader)</option>
                        <option value="bulldozer">بولدوزر (Bulldozer)</option>
                        <option value="grader">گریدر (Motor Grader)</option>
                        <option value="roller">غلطک (Roller)</option>
                        <option value="dumptruck">کمپرسی / دامپتراک</option>
                        <option value="industrial">سایر تجهیزات / صنعتی</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">برند / سازنده</label>
                      <input
                        type="text"
                        placeholder="Komatsu / Caterpillar"
                        value={newManufacturer}
                        onChange={(e) => setNewManufacturer(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">مدل دستگاه</label>
                      <input
                        type="text"
                        placeholder="PC220-7"
                        value={newModel}
                        onChange={(e) => setNewModel(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>
                  </div>

                  {/* Driver Section */}
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-cyan-400" />
                      مشخصات راننده / اپراتور اصلی دستگاه
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs text-slate-300 mb-1">نام و نام خانوادگی راننده</label>
                        <input
                          type="text"
                          placeholder="مثلاً حاج قاسم رضایی"
                          value={newDriverName}
                          onChange={(e) => setNewDriverName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-slate-300 mb-1">شماره تماس راننده</label>
                        <input
                          type="tel"
                          placeholder="09123456789"
                          value={newDriverPhone}
                          onChange={(e) => setNewDriverPhone(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-slate-300 mb-1">شماره گواهینامه ویژه راننده</label>
                        <input
                          type="text"
                          placeholder="ویژه بیل مکانیکی - پایه ۱"
                          value={newDriverLicense}
                          onChange={(e) => setNewDriverLicense(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Fleet identifiers, meter & workshop */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">شماره پلاک ثبتی</label>
                      <input
                        type="text"
                        placeholder="مثال: ۳۶ع۲۷۵-۶۵"
                        value={newPlate}
                        onChange={(e) => setNewPlate(e.target.value)}
                        className="w-full px-3 py-2 form-input-persian font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">شماره شاسی</label>
                      <input
                        type="text"
                        placeholder="KM-CHAS-987211"
                        value={newChassis}
                        onChange={(e) => setNewChassis(e.target.value)}
                        className="w-full px-3 py-2 form-input-persian font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">شماره موتور</label>
                      <input
                        type="text"
                        placeholder="SAA6D102-26359"
                        value={newEngineNo}
                        onChange={(e) => setNewEngineNo(e.target.value)}
                        className="w-full px-3 py-2 form-input-persian font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">ساعت کارکرد فعلی کنتور</label>
                      <input
                        type="number"
                        value={newHours}
                        onChange={(e) => setNewHours(Number(e.target.value))}
                        className="w-full px-3 py-2 form-input-persian font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">کارگاه مستقر</label>
                      <input
                        type="text"
                        list="assets-workshop-options"
                        value={newLocation}
                        onChange={(e) => setNewLocation(e.target.value)}
                        className="w-full px-3 py-2 form-input-persian"
                      />
                      <datalist id="assets-workshop-options">
                        {availableWorkshops.map((w) => (
                          <option key={w} value={w} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">نام پروژه</label>
                      <input
                        type="text"
                        list="assets-project-options"
                        value={newProject}
                        onChange={(e) => setNewProject(e.target.value)}
                        className="w-full px-3 py-2 form-input-persian"
                      />
                      <datalist id="assets-project-options">
                        {availableProjects.map((p) => (
                          <option key={p} value={p} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">توضیحات و نکات فنی وضعیت دستگاه</label>
                    <textarea
                      rows={2}
                      value={newNotes}
                      onChange={(e) => setNewNotes(e.target.value)}
                      placeholder="وضعیت پمپ‌ها، وضعیت زنجیر/لاستیک، سوابق اورهال..."
                      className="w-full px-3 py-2 form-input-persian"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: Filters & Part Numbers */}
              {activeTab === 'filters' && (
                <div className="space-y-3 animate-fade-in">
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300 flex items-center justify-between gap-2">
                    <span>شماره فنی فیلترها (قابل استعلام خودکار از اینترنت یا ثبت و ویرایش دستی):</span>
                    <button
                      type="button"
                      disabled={isLiveFetching}
                      onClick={() => handleAutoFillFromInternet()}
                      className="text-cyan-400 hover:text-cyan-300 text-xs flex items-center gap-1 font-bold cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isLiveFetching ? 'در حال استعلام...' : `بارگذاری برای ${newModel || 'مدل'}`}
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">مدل دقیق موتور (Engine Model)</label>
                    <input
                      type="text"
                      value={specsEngineModel}
                      onChange={(e) => setSpecsEngineModel(e.target.value)}
                      placeholder="مثال: Doosan DL08 / Cummins 6CTA8.3 / Mercedes OM355"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">پارت نامبر فیلتر روغن موتور</label>
                      <input
                        type="text"
                        value={specsEngineFilter}
                        onChange={(e) => setSpecsEngineFilter(e.target.value)}
                        placeholder="Fleetguard LF3349 / 6736-51-5142"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">دوره تعویض روغن و فیلتر موتور (ساعت/km)</label>
                      <input
                        type="number"
                        value={specsEngineInterval}
                        onChange={(e) => setSpecsEngineInterval(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">فیلتر سوخت / گازوئیل اولیه (آبگیر)</label>
                      <input
                        type="text"
                        value={specsFuelPrim}
                        onChange={(e) => setSpecsFuelPrim(e.target.value)}
                        placeholder="Fleetguard FS1280"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">فیلتر سوخت ثانویه (میکرونی)</label>
                      <input
                        type="text"
                        value={specsFuelSec}
                        onChange={(e) => setSpecsFuelSec(e.target.value)}
                        placeholder="Fleetguard FF5052"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">فیلتر هواکش اصلی (بیرونی)</label>
                      <input
                        type="text"
                        value={specsAirPrim}
                        onChange={(e) => setSpecsAirPrim(e.target.value)}
                        placeholder="Donaldson P181050"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">فیلتر هواکش ایمنی (درونی)</label>
                      <input
                        type="text"
                        value={specsAirSec}
                        onChange={(e) => setSpecsAirSec(e.target.value)}
                        placeholder="Donaldson P119374"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">فیلتر هوای کابین (در صورت وجود)</label>
                      <input
                        type="text"
                        value={specsCabinAirFilter}
                        onChange={(e) => setSpecsCabinAirFilter(e.target.value)}
                        placeholder="CU 3054 / 87139-07010"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">المنت فیلتر هیدرولیک برگشت</label>
                      <input
                        type="text"
                        value={specsHydFilter}
                        onChange={(e) => setSpecsHydFilter(e.target.value)}
                        placeholder="07063-01100"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">فیلتر مکش / مدار فرعی هیدرولیک</label>
                      <input
                        type="text"
                        value={specsHydSuctionFilter}
                        onChange={(e) => setSpecsHydSuctionFilter(e.target.value)}
                        placeholder="پیلوت یا صافی مکش"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">فیلتر گیربکس / تورک / پیلوت</label>
                      <input
                        type="text"
                        value={specsTransFilter}
                        onChange={(e) => setSpecsTransFilter(e.target.value)}
                        placeholder="07063-51100"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Oils, Belts, Capacities & Custom Spec Rows */}
              {activeTab === 'oils' && (
                <div className="space-y-3 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">حجم کارتر روغن موتور (لیتر)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={specsEngineOilCap}
                        onChange={(e) => setSpecsEngineOilCap(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs text-slate-300 mb-1">نوع و گرید روغن موتور</label>
                      <input
                        type="text"
                        value={specsEngineOilType}
                        onChange={(e) => setSpecsEngineOilType(e.target.value)}
                        placeholder="15W-40 CI-4 / CH-4 دیزلی"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">حجم تانک هیدرولیک (لیتر)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={specsHydOilCap}
                        onChange={(e) => setSpecsHydOilCap(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs text-slate-300 mb-1">نوع روغن هیدرولیک</label>
                      <input
                        type="text"
                        value={specsHydOilType}
                        onChange={(e) => setSpecsHydOilType(e.target.value)}
                        placeholder="ISO VG 68 هیدرولیک فشار قوی ضدسایش"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">حجم روغن گیربکس (لیتر)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={specsTransCap}
                        onChange={(e) => setSpecsTransCap(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-slate-300 mb-1">نوع روغن گیربکس / توربین / فرمان</label>
                      <input
                        type="text"
                        value={specsTransOilType}
                        onChange={(e) => setSpecsTransOilType(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">حجم واسکازین دیفرانسیل (لیتر)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={specsDiffCap}
                        onChange={(e) => setSpecsDiffCap(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-slate-300 mb-1">نوع واسکازین دیفرانسیل و چرخ‌ها</label>
                      <input
                        type="text"
                        value={specsDiffOilType}
                        onChange={(e) => setSpecsDiffOilType(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>
                  </div>

                  {/* Belts */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">سایز تسمه پروانه (فن)</label>
                      <input
                        type="text"
                        value={specsFanBelt}
                        onChange={(e) => setSpecsFanBelt(e.target.value)}
                        placeholder="8PK1420"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">سایز تسمه دینام</label>
                      <input
                        type="text"
                        value={specsAltBelt}
                        onChange={(e) => setSpecsAltBelt(e.target.value)}
                        placeholder="6732-82-3580"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">سایز تسمه کولر کابین</label>
                      <input
                        type="text"
                        value={specsAcBelt}
                        onChange={(e) => setSpecsAcBelt(e.target.value)}
                        placeholder="13X950"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">نقاط گریس روزانه</label>
                      <input
                        type="number"
                        value={specsGreasePoints}
                        onChange={(e) => setSpecsGreasePoints(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">نوع گریس مصرفی</label>
                      <input
                        type="text"
                        value={specsGreaseType}
                        onChange={(e) => setSpecsGreaseType(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">حجم ضدیخ رادیاتور (L)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={specsCoolantCap}
                        onChange={(e) => setSpecsCoolantCap(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">ظرفیت باک سوخت (L)</label>
                      <input
                        type="number"
                        value={specsFuelTankCap}
                        onChange={(e) => setSpecsFuelTankCap(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">نوع ضدیخ و مایع خنک‌کننده</label>
                      <input
                        type="text"
                        value={specsCoolantType}
                        onChange={(e) => setSpecsCoolantType(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">منبع / مرجع کاتالوگ فنی</label>
                      <input
                        type="text"
                        value={specsSource}
                        onChange={(e) => setSpecsSource(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs focus:outline-none focus:border-cyan-500 form-input-persian"
                      />
                    </div>
                  </div>

                  {/* Dynamic Custom Specs List Editor */}
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-teal-300">
                        ردیف‌های اضافه فیلتر، تسمه، روغن یا سایر اقلام فنی
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSpecsCustomList((prev) => [
                            ...prev,
                            {
                              id: `cs-${Date.now()}-${prev.length}`,
                              category: 'filter',
                              label: '',
                              partOrSpec: '',
                              quantityOrInterval: ''
                            }
                          ])
                        }
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 border border-teal-500/35 text-[11px] font-bold cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>افزودن ردیف جدید</span>
                      </button>
                    </div>

                    {specsCustomList.length === 0 ? (
                      <p className="text-[11px] text-slate-500">
                        برای افزودن فیلتر اضافه (مثل فیلتر درایر، جداکننده آب، تسمه کولر دوم یا روغن جک ویژه) روی «افزودن ردیف جدید» کلیک کنید.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {specsCustomList.map((row, idx) => (
                          <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <select
                              value={row.category}
                              onChange={(e) =>
                                setSpecsCustomList((prev) =>
                                  prev.map((r, i) =>
                                    i === idx ? { ...r, category: e.target.value as CustomTechnicalSpecItem['category'] } : r
                                  )
                                )
                              }
                              className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-[11px]"
                            >
                              <option value="filter">فیلتر</option>
                              <option value="belt">تسمه</option>
                              <option value="oil">روغن</option>
                              <option value="other">سایر</option>
                            </select>
                            <input
                              type="text"
                              placeholder="عنوان قلم"
                              value={row.label}
                              onChange={(e) =>
                                setSpecsCustomList((prev) =>
                                  prev.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r))
                                )
                              }
                              className="sm:col-span-4 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-[11px] form-input-persian"
                            />
                            <input
                              type="text"
                              placeholder="شماره فنی / مشخصه"
                              value={row.partOrSpec}
                              onChange={(e) =>
                                setSpecsCustomList((prev) =>
                                  prev.map((r, i) => (i === idx ? { ...r, partOrSpec: e.target.value } : r))
                                )
                              }
                              className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 font-mono text-[11px]"
                            />
                            <input
                              type="text"
                              placeholder="مقدار / دوره"
                              value={row.quantityOrInterval || ''}
                              onChange={(e) =>
                                setSpecsCustomList((prev) =>
                                  prev.map((r, i) => (i === idx ? { ...r, quantityOrInterval: e.target.value } : r))
                                )
                              }
                              className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-[11px] form-input-persian"
                            />
                            <button
                              type="button"
                              onClick={() => setSpecsCustomList((prev) => prev.filter((_, i) => i !== idx))}
                              className="sm:col-span-1 p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 cursor-pointer flex justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Form Action Buttons */}
              <div className="pt-3 flex gap-2 border-t border-white/[0.08]">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow cursor-pointer"
                >
                  {editingAsset
                    ? 'ذخیره تغییرات مشخصات دستگاه'
                    : 'ثبت قطعی دستگاه، راننده و اطلاعات فنی در ناوگان'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingAsset(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs font-medium cursor-pointer"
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

      {/* Machine Workshop & Project Transfer Modal */}
      {transferModalAssets && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-lg rounded-2xl surface-elevated p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                  <ArrowLeftRight className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    انتقال و تغییر کارگاه و پروژه
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                    {transferModalAssets.length === 1
                      ? `${transferModalAssets[0].name} (${transferModalAssets[0].code})`
                      : `${transferModalAssets.length} دستگاه انتخاب شده برای جابه‌جایی کارگاهی`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTransferModalAssets(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmTransfer} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>کارگاه جدید</span>
                </label>
                <input
                  type="text"
                  required
                  value={transferWorkshop}
                  onChange={(e) => setTransferWorkshop(e.target.value)}
                  placeholder="مثال: کارگاه عملیاتی بندرعباس"
                  className="w-full px-3 py-2 form-input-persian"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {availableWorkshops.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setTransferWorkshop(w)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] border transition cursor-pointer ${
                        transferWorkshop === w
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 font-semibold'
                          : 'bg-[#0b0f17] border-white/[0.08] text-slate-300 hover:border-white/20'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <FolderKanban className="w-3.5 h-3.5 text-teal-400" />
                  <span>پروژه جدید</span>
                </label>
                <input
                  type="text"
                  required
                  value={transferProject}
                  onChange={(e) => setTransferProject(e.target.value)}
                  placeholder="مثال: پروژه توسعه بندر شهید رجایی"
                  className="w-full px-3 py-2 form-input-persian"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {availableProjects.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setTransferProject(p)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] border transition cursor-pointer ${
                        transferProject === p
                          ? 'bg-teal-500/15 border-teal-500/40 text-teal-300 font-semibold'
                          : 'bg-[#0b0f17] border-white/[0.08] text-slate-300 hover:border-white/20'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-white/[0.08]">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                >
                  ثبت تغییر کارگاه و پروژه
                </button>
                <button
                  type="button"
                  onClick={() => setTransferModalAssets(null)}
                  className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs font-medium cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Custom Delete Asset Confirmation Modal */}
      {deleteConfirmAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-[#121824] border border-red-500/35 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-sm font-bold text-white">تایید حذف ماشین‌آلات</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              آیا از حذف دستگاه <strong className="text-amber-300">«{deleteConfirmAsset.name} ({deleteConfirmAsset.code})»</strong> از فهرست ناوگان اطمینان دارید؟
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  deleteAsset(deleteConfirmAsset.id);
                  setDeleteConfirmAsset(null);
                }}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
              >
                بله، حذف شود
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmAsset(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fleet Technical Catalog & Bulk Update Modal */}
      {isCatalogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-4xl rounded-2xl surface-elevated p-5 shadow-2xl max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-300">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    پایگاه مرکزی مشخصات فنی، فیلترها، تسمه‌ها و روانکارهای ناوگان
                  </h2>
                  <p className="text-xs text-slate-400">
                    شامل {catalogList.length} مدل مرجع استخراج‌شده از اینترنت · قابلیت همگام‌سازی گروهی ناوگان، ویرایش و افزودن دستی
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCatalogModalOpen(false);
                  setEditingCatalogItem(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer self-end sm:self-auto"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Bulk Fleet Update Strip */}
            <div className="p-4 rounded-2xl bg-gradient-to-l from-teal-950/60 via-[#0e1522] to-[#0e1522] border border-teal-500/35 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
                  <Globe className="w-4 h-4" />
                  بروزرسانی و اعمال کاتالوگ فنی روی کل دستگاه‌های ناوگان ({assets.length} دستگاه)
                </h3>
                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overwriteManualOnSync}
                    onChange={(e) => setOverwriteManualOnSync(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-900 text-teal-500"
                  />
                  <span>جایگزینی حتی در دستگاه‌هایی که قبلاً دستی ویرایش شده‌اند</span>
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const count = syncAllFleetSpecsFromCatalog(overwriteManualOnSync);
                    setLiveSpecToast(
                      `✓ مشخصات فنی، شماره فیلترها، تسمه‌ها و روغن‌های ${count} دستگاه ناوگان با موفقیت بروزرسانی شد.`
                    );
                    setTimeout(() => setLiveSpecToast(null), 5000);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>بروزرسانی همه دستگاه‌های ناوگان</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditingCatalogItem({
                      id: `cat-custom-${Date.now()}`,
                      name: '',
                      manufacturer: '',
                      model: '',
                      category: 'ماشین‌آلات راهسازی و خاکی',
                      machineType: 'excavator',
                      defaultEngineModel: '',
                      aliases: [],
                      notes: '',
                      isCustom: true,
                      specs: { ...earthmovingCatalog[0].specs, specsSource: 'ثبت دستی در کاتالوگ OMK.CMMS' }
                    })
                  }
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>افزودن مدل جدید به کاتالوگ</span>
                </button>
              </div>
            </div>

            {liveSpecToast && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{liveSpecToast}</span>
              </div>
            )}

            {/* Catalog Model Add/Edit Subform */}
            {editingCatalogItem && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!editingCatalogItem.name.trim() || !editingCatalogItem.model.trim()) return;
                  const next = saveCustomCatalogItem({
                    ...editingCatalogItem,
                    specs: {
                      ...editingCatalogItem.specs,
                      lastSpecsUpdatedAt: new Date().toLocaleDateString('fa-IR')
                    }
                  });
                  setCatalogList(next);
                  setEditingCatalogItem(null);
                  setLiveSpecToast(`✓ مدل «${editingCatalogItem.name}» در کاتالوگ فنی ذخیره شد.`);
                  setTimeout(() => setLiveSpecToast(null), 4000);
                }}
                className="p-4 rounded-2xl bg-[#0b0f17] border border-amber-500/40 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
                  <h4 className="text-xs font-bold text-amber-300">
                    {catalogList.some((c) => c.id === editingCatalogItem.id)
                      ? `ویرایش مدل کاتالوگ: ${editingCatalogItem.name}`
                      : 'افزودن مدل و مشخصات فنی جدید به کاتالوگ مرجع'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setEditingCatalogItem(null)}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    بستن فرم
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder="نام دستگاه (مثلاً بیل زنجیری PC300)"
                    value={editingCatalogItem.name}
                    onChange={(e) => setEditingCatalogItem({ ...editingCatalogItem, name: e.target.value })}
                    className="px-3 py-2 form-input-persian"
                  />
                  <input
                    type="text"
                    required
                    placeholder="سازنده (مثلاً Komatsu)"
                    value={editingCatalogItem.manufacturer}
                    onChange={(e) => setEditingCatalogItem({ ...editingCatalogItem, manufacturer: e.target.value })}
                    className="px-3 py-2 form-input-persian"
                  />
                  <input
                    type="text"
                    required
                    placeholder="مدل (مثلاً PC300-7)"
                    value={editingCatalogItem.model}
                    onChange={(e) => setEditingCatalogItem({ ...editingCatalogItem, model: e.target.value })}
                    className="px-3 py-2 form-input-persian font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="مدل موتور"
                    value={editingCatalogItem.specs.engineModel || ''}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        specs: { ...editingCatalogItem.specs, engineModel: e.target.value }
                      })
                    }
                    className="px-3 py-2 form-input-persian font-mono"
                  />
                  <input
                    type="text"
                    placeholder="پارت فیلتر روغن موتور"
                    value={editingCatalogItem.specs.engineOilFilterPart}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        specs: { ...editingCatalogItem.specs, engineOilFilterPart: e.target.value }
                      })
                    }
                    className="px-3 py-2 form-input-persian font-mono"
                  />
                  <input
                    type="text"
                    placeholder="نوع روغن موتور"
                    value={editingCatalogItem.specs.engineOilType}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        specs: { ...editingCatalogItem.specs, engineOilType: e.target.value }
                      })
                    }
                    className="px-3 py-2 form-input-persian"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="number"
                    step="0.5"
                    placeholder="روغن موتور (L)"
                    value={editingCatalogItem.specs.engineOilCapacity}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        specs: { ...editingCatalogItem.specs, engineOilCapacity: Number(e.target.value) }
                      })
                    }
                    className="px-3 py-2 form-input-persian font-mono"
                  />
                  <input
                    type="text"
                    placeholder="فیلتر سوخت اولیه"
                    value={editingCatalogItem.specs.fuelFilterPrimary}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        specs: { ...editingCatalogItem.specs, fuelFilterPrimary: e.target.value }
                      })
                    }
                    className="px-3 py-2 form-input-persian font-mono"
                  />
                  <input
                    type="text"
                    placeholder="فیلتر هواکش اصلی"
                    value={editingCatalogItem.specs.airFilterPrimary}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        specs: { ...editingCatalogItem.specs, airFilterPrimary: e.target.value }
                      })
                    }
                    className="px-3 py-2 form-input-persian font-mono"
                  />
                  <input
                    type="text"
                    placeholder="فیلتر هیدرولیک"
                    value={editingCatalogItem.specs.hydraulicFilterPart}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        specs: { ...editingCatalogItem.specs, hydraulicFilterPart: e.target.value }
                      })
                    }
                    className="px-3 py-2 form-input-persian font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="number"
                    step="0.5"
                    placeholder="تانک هیدرولیک (L)"
                    value={editingCatalogItem.specs.hydraulicOilCapacity}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        specs: { ...editingCatalogItem.specs, hydraulicOilCapacity: Number(e.target.value) }
                      })
                    }
                    className="px-3 py-2 form-input-persian font-mono"
                  />
                  <input
                    type="text"
                    placeholder="تسمه پروانه / فن"
                    value={editingCatalogItem.specs.fanBelt}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        specs: { ...editingCatalogItem.specs, fanBelt: e.target.value }
                      })
                    }
                    className="px-3 py-2 form-input-persian font-mono"
                  />
                  <input
                    type="text"
                    placeholder="تسمه دینام"
                    value={editingCatalogItem.specs.alternatorBelt}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        specs: { ...editingCatalogItem.specs, alternatorBelt: e.target.value }
                      })
                    }
                    className="px-3 py-2 form-input-persian font-mono"
                  />
                  <input
                    type="text"
                    placeholder="کلمات کلیدی جستجو (با کاما)"
                    value={(editingCatalogItem.aliases || []).join(', ')}
                    onChange={(e) =>
                      setEditingCatalogItem({
                        ...editingCatalogItem,
                        aliases: e.target.value.split(',').map((t) => t.trim()).filter(Boolean)
                      })
                    }
                    className="px-3 py-2 form-input-persian"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    ذخیره در کاتالوگ مرجع
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCatalogItem(null)}
                    className="px-4 py-2 rounded-xl bg-white/[0.06] text-slate-300 text-xs cursor-pointer"
                  >
                    انصراف
                  </button>
                </div>
              </form>
            )}

            {/* Catalog Search & List */}
            <div className="relative">
              <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="جستجو در مدل‌های کاتالوگ (مثال: 2624، Doosan، Volvo، HAMM، Nissan...)"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                className="w-full pr-9 pl-3 py-2 form-input-persian"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {catalogList
                .filter((item) => {
                  const q = catalogSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    item.name.toLowerCase().includes(q) ||
                    item.model.toLowerCase().includes(q) ||
                    item.manufacturer.toLowerCase().includes(q) ||
                    (item.aliases || []).some((a) => a.toLowerCase().includes(q))
                  );
                })
                .map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-[#0b0f17] border border-white/[0.08] space-y-2 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-xs font-bold text-white">{item.name}</h4>
                            {item.isCustom && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[9px] font-bold">
                                سفارشی/ویرایش‌شده
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                            {item.manufacturer} · {item.model}
                            {item.specs.engineModel ? ` · ${item.specs.engineModel}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingCatalogItem({ ...item, specs: { ...item.specs } })}
                            className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-cyan-500/20 text-cyan-300 cursor-pointer"
                            title="ویرایش مشخصات این مدل در کاتالوگ"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {item.isCustom && (
                            <button
                              type="button"
                              onClick={() => setCatalogList(deleteCustomCatalogItem(item.id))}
                              className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-red-500/20 text-red-400 cursor-pointer"
                              title="بازگردانی یا حذف مدل سفارشی"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 pt-2 border-t border-white/[0.06] grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] text-slate-300">
                        <div className="truncate">
                          فیلتر روغن: <span className="font-mono text-cyan-300">{item.specs.engineOilFilterPart}</span>
                        </div>
                        <div className="truncate">
                          روغن موتور: <span className="font-mono text-amber-300">{item.specs.engineOilCapacity}L</span>
                        </div>
                        <div className="truncate">
                          فیلتر سوخت: <span className="font-mono text-cyan-300">{item.specs.fuelFilterPrimary}</span>
                        </div>
                        <div className="truncate">
                          تسمه فن: <span className="font-mono text-slate-200">{item.specs.fanBelt}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
