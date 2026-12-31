import type { ChargeSheetDraft, CrimeRecord, SeizedPropertyItem } from '../types/record';
import { SAMPLE_RECORDS } from '../data/sampleRecords';

const STORAGE_KEY = 'ap_excise_crime_records_v1';
const INIT_FLAG_KEY = 'ap_excise_crime_records_initialized_v1';
const CHARGE_SHEET_STORAGE_KEY = 'ap_excise_charge_sheets_v1';
const STATION_NAME_STORAGE_KEY = 'ap_excise_station_name_v1';

export const DEFAULT_STATION_NAME = 'Andhra Pradesh Prohibition & Excise Station';

function isValidRecordShape(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizePropertyItems(rawItems: unknown): SeizedPropertyItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .filter(isValidRecordShape)
    .map((item, idx) => {
      const countNum = Number(item.count);
      const mrpNum = Number(item.mrp);
      const safeCount = Number.isFinite(countNum) && countNum >= 0 ? countNum : 0;
      const safeMrp = Number.isFinite(mrpNum) && mrpNum >= 0 ? mrpNum : 0;
      const totalNum = Number(item.totalPrice);
      const safeTotal =
        Number.isFinite(totalNum) && totalNum >= 0 ? totalNum : Number((safeCount * safeMrp).toFixed(2));
      return {
        id:
          typeof item.id === 'string' && item.id.trim()
            ? item.id.trim()
            : `item-imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        itemName: typeof item.itemName === 'string' ? item.itemName.trim() : '',
        size: typeof item.size === 'string' ? item.size.trim() : '',
        count: safeCount,
        mrp: safeMrp,
        totalPrice: safeTotal,
      };
    })
    .filter((item) => item.itemName || item.size || item.count > 0 || item.mrp > 0 || item.totalPrice > 0);
}

export function normalizeRecord(raw: Record<string, unknown>, fallbackIndex = 0): CrimeRecord {
  const now = new Date().toISOString();
  const str = (key: string, fallback = '') =>
    typeof raw[key] === 'string' ? (raw[key] as string).trim() : fallback;
  const parsedQty = Number(raw.quantityLts);
  const safeQty = Number.isFinite(parsedQty) && parsedQty >= 0 ? parsedQty : 0;

  return {
    id: str('id') || `imported-${Date.now()}-${fallbackIndex}-${Math.random().toString(36).slice(2, 7)}`,
    crNo: str('crNo'),
    date: str('date'),
    time: str('time'),
    reportTime: str('reportTime'),
    sceneOfOffence: str('sceneOfOffence'),
    sectionOfLaw: str('sectionOfLaw'),

    surname: str('surname'),
    accusedName: str('accusedName'),
    swdo: str('swdo'),
    ro: str('ro'),
    dNo: str('dNo'),
    village: str('village'),
    mandal: str('mandal'),
    district: str('district'),
    state: str('state', 'Andhra Pradesh'),
    aadharNo: str('aadharNo') || '[Aadhaar Redacted]',
    phoneNumber: str('phoneNumber'),

    propertyType: str('propertyType'),
    propertyName: str('propertyName') || str('propertyType'),
    quantityLts: safeQty,
    ceSent: raw.ceSent === 'Yes' ? 'Yes' : 'No',
    ceReceived: raw.ceReceived === 'Yes' ? 'Yes' : 'No',
    seizedPropertyItems: normalizePropertyItems(raw.seizedPropertyItems),

    vehicleDetails: str('vehicleDetails'),

    ceNumber: str('ceNumber'),
    sNo: str('sNo'),
    ceDate: str('ceDate'),

    complainantName: str('complainantName'),
    complainantDesignation: str('complainantDesignation'),
    complainantTeam: str('complainantTeam'),
    complainantStation: str('complainantStation'),
    complainantPhone: str('complainantPhone'),

    registeringOfficerName: str('registeringOfficerName'),
    registeringOfficerRank: str('registeringOfficerRank'),
    registeringOfficerTeam: str('registeringOfficerTeam'),
    registeringOfficerBadgeNo: str('registeringOfficerBadgeNo'),
    registeringOfficerPhone: str('registeringOfficerPhone'),

    confiscationStatus: str('confiscationStatus', 'Pending'),
    confiscationOrderNo: str('confiscationOrderNo'),
    confiscationDate: str('confiscationDate'),
    confiscationAuthority: str('confiscationAuthority'),
    confiscationRemarks: str('confiscationRemarks'),

    vehicleConfiscationStatus: str('vehicleConfiscationStatus', 'Not Applicable'),
    vehicleConfiscationOrderNo: str('vehicleConfiscationOrderNo'),
    vehicleConfiscationDate: str('vehicleConfiscationDate'),
    vehicleConfiscationAuthority: str('vehicleConfiscationAuthority'),
    vehicleConfiscationRemarks: str('vehicleConfiscationRemarks'),

    createdAt: str('createdAt', now),
    updatedAt: str('updatedAt', now),
  };
}

export function loadRecordsFromStorage(): CrimeRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(isValidRecordShape).map((item, idx) => normalizeRecord(item, idx));
      }
    }

    const alreadyInitialized = localStorage.getItem(INIT_FLAG_KEY) === 'true';
    if (!alreadyInitialized) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_RECORDS));
      localStorage.setItem(INIT_FLAG_KEY, 'true');
      return [...SAMPLE_RECORDS];
    }

    return [];
  } catch {
    return [...SAMPLE_RECORDS];
  }
}

export function saveRecordsToStorage(records: CrimeRecord[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  localStorage.setItem(INIT_FLAG_KEY, 'true');
}

export function loadChargeSheetsFromStorage(): Record<string, ChargeSheetDraft> {
  try {
    const raw = localStorage.getItem(CHARGE_SHEET_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isValidRecordShape(parsed)) return {};
    return parsed as Record<string, ChargeSheetDraft>;
  } catch {
    return {};
  }
}

export function saveChargeSheetsToStorage(sheets: Record<string, ChargeSheetDraft>): void {
  localStorage.setItem(CHARGE_SHEET_STORAGE_KEY, JSON.stringify(sheets));
}

export function loadStationNameFromStorage(): string {
  try {
    const raw = localStorage.getItem(STATION_NAME_STORAGE_KEY);
    return raw && raw.trim() ? raw.trim() : DEFAULT_STATION_NAME;
  } catch {
    return DEFAULT_STATION_NAME;
  }
}

export function saveStationNameToStorage(name: string): void {
  localStorage.setItem(STATION_NAME_STORAGE_KEY, name.trim() || DEFAULT_STATION_NAME);
}

export function exportBackupJson(
  records: CrimeRecord[],
  chargeSheets?: Record<string, ChargeSheetDraft>,
  stationName?: string
): void {
  const payload = {
    system: 'AP Prohibition & Excise Station - Crime Records Management System',
    schemaVersion: 3,
    exportedAt: new Date().toISOString(),
    stationName: stationName?.trim() || DEFAULT_STATION_NAME,
    recordCount: records.length,
    chargeSheetCount: chargeSheets ? Object.keys(chargeSheets).length : 0,
    records,
    chargeSheets: chargeSheets ?? {},
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `AP_Excise_Backup_${stamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(jsonText: string): {
  records: CrimeRecord[];
  chargeSheets?: Record<string, ChargeSheetDraft>;
  stationName?: string;
  error?: string;
} {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    let candidateArray: unknown[] | null = null;
    let chargeSheets: Record<string, ChargeSheetDraft> | undefined;
    let stationName: string | undefined;

    if (Array.isArray(parsed)) {
      candidateArray = parsed;
    } else if (isValidRecordShape(parsed) && Array.isArray(parsed.records)) {
      candidateArray = parsed.records;
      if (isValidRecordShape(parsed.chargeSheets)) {
        chargeSheets = parsed.chargeSheets as Record<string, ChargeSheetDraft>;
      }
      if (typeof parsed.stationName === 'string' && parsed.stationName.trim()) {
        stationName = parsed.stationName.trim();
      }
    }

    if (!candidateArray) {
      return {
        records: [],
        error: 'Invalid backup format. Expected a JSON array of records or an exported backup object.',
      };
    }

    const normalized = candidateArray
      .filter(isValidRecordShape)
      .map((item, idx) => normalizeRecord(item, idx))
      .filter((rec) => rec.crNo.length > 0 || rec.accusedName.length > 0);

    if (normalized.length === 0) {
      return {
        records: [],
        error: 'No valid crime records were found in the selected JSON file.',
      };
    }

    return { records: normalized, chargeSheets, stationName };
  } catch {
    return {
      records: [],
      error: 'Could not read the JSON file. Please verify the file is valid JSON.',
    };
  }
}
