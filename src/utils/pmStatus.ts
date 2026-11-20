import { MachineryAsset, SitePMStatus, SiteServicePlan } from '../types';

export interface PMAlertPreferences {
  defaultMeterThresholdHours: number;
  defaultMeterThresholdKm: number;
  defaultDaysBeforeAlert: number;
  browserNotificationsEnabled: boolean;
  soundAlertEnabled: boolean;
}

export const DEFAULT_PM_ALERT_PREFS: PMAlertPreferences = {
  defaultMeterThresholdHours: 35,
  defaultMeterThresholdKm: 500,
  defaultDaysBeforeAlert: 3,
  browserNotificationsEnabled: false,
  soundAlertEnabled: true,
};

export const PM_ALERT_PREFS_KEY = 'omk_pm_alert_prefs_v1';

export function loadPMAlertPrefs(): PMAlertPreferences {
  try {
    const raw = localStorage.getItem(PM_ALERT_PREFS_KEY);
    if (!raw) return DEFAULT_PM_ALERT_PREFS;
    return { ...DEFAULT_PM_ALERT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PM_ALERT_PREFS;
  }
}

export function savePMAlertPrefs(prefs: PMAlertPreferences): void {
  try {
    localStorage.setItem(PM_ALERT_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export interface EvaluatedPMPlan {
  plan: SiteServicePlan;
  asset?: MachineryAsset;
  state: SitePMStatus;
  used: number | null;
  remaining: number | null;
  ratio: number;
  nextDue: number | null;
  daysRemaining: number | null;
  dueTrigger: 'meter' | 'date' | 'both' | null;
}

export const PM_STATE_RANK: Record<SitePMStatus, number> = {
  overdue: 0,
  due: 1,
  ok: 2,
  unknown: 3,
};

function computeDaysDiffFromToday(isoDate?: string): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [y, m, d] = isoDate.split('-').map(Number);
  const targetMidnight = new Date(y, m - 1, d).getTime();
  return Math.round((targetMidnight - todayMidnight) / (1000 * 60 * 60 * 24));
}

export function evaluateSitePMPlan(
  plan: SiteServicePlan,
  asset?: MachineryAsset,
  prefs: PMAlertPreferences = DEFAULT_PM_ALERT_PREFS
): EvaluatedPMPlan {
  const daysRemaining = computeDaysDiffFromToday(plan.scheduledDate);
  const daysThreshold = plan.alertBeforeDays ?? prefs.defaultDaysBeforeAlert;

  let dateState: SitePMStatus | null = null;
  if (daysRemaining !== null) {
    if (daysRemaining <= 0) dateState = 'overdue';
    else if (daysRemaining <= daysThreshold) dateState = 'due';
    else dateState = 'ok';
  }

  const currentMeter = asset?.runningHours;
  const targetMeter =
    plan.scheduledMeter != null
      ? plan.scheduledMeter
      : plan.lastMeter != null && plan.interval > 0
      ? plan.lastMeter + plan.interval
      : null;

  let meterState: SitePMStatus = 'unknown';
  let used: number | null = null;
  let remaining: number | null = null;
  let ratio = 0;

  if (currentMeter != null && targetMeter != null && plan.interval > 0) {
    const baseMeter = plan.lastMeter ?? Math.max(0, targetMeter - plan.interval);
    used = Math.max(0, currentMeter - baseMeter);
    remaining = targetMeter - currentMeter;
    ratio = used / plan.interval;

    const unit = getAssetMeterUnit(asset, plan.unit);
    const defaultThreshold =
      unit === 'km' ? prefs.defaultMeterThresholdKm : prefs.defaultMeterThresholdHours;
    const meterThreshold = plan.alertBeforeMeter ?? Math.max(Math.round(plan.interval * 0.15), defaultThreshold);

    if (remaining <= 0) {
      meterState = 'overdue';
    } else if (remaining <= meterThreshold || ratio >= 0.85) {
      meterState = 'due';
    } else {
      meterState = 'ok';
    }
  }

  let finalState: SitePMStatus = meterState;
  let dueTrigger: EvaluatedPMPlan['dueTrigger'] = null;

  if (dateState) {
    if (dateState === 'overdue' && meterState === 'overdue') {
      finalState = 'overdue';
      dueTrigger = 'both';
    } else if (dateState === 'overdue') {
      finalState = 'overdue';
      dueTrigger = 'date';
    } else if (meterState === 'overdue') {
      finalState = 'overdue';
      dueTrigger = 'meter';
    } else if (dateState === 'due' && meterState === 'due') {
      finalState = 'due';
      dueTrigger = 'both';
    } else if (dateState === 'due') {
      finalState = 'due';
      dueTrigger = 'date';
    } else if (meterState === 'due') {
      finalState = 'due';
      dueTrigger = 'meter';
    } else if (meterState === 'unknown') {
      finalState = dateState;
    }
  } else if (meterState === 'overdue' || meterState === 'due') {
    dueTrigger = 'meter';
  }

  return {
    plan,
    asset,
    state: finalState,
    used,
    remaining,
    ratio,
    nextDue: targetMeter,
    daysRemaining,
    dueTrigger,
  };
}

export function getAssetMeterUnit(asset?: MachineryAsset, planUnit?: string): 'h' | 'km' {
  if (planUnit === 'km' || planUnit === 'کیلومتر') return 'km';
  if (asset?.notes && asset.notes.includes('کنتور بر اساس km')) return 'km';
  if (asset?.category && asset.category.includes('ناوگان سبک')) return 'km';
  return 'h';
}

export function formatPersianDateDisplay(dateStr?: string | null): string {
  if (!dateStr) return '-';
  if (/^1[34]\d{2}\//.test(dateStr)) return dateStr;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(parsed);
  } catch {
    return dateStr;
  }
}

export function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}
