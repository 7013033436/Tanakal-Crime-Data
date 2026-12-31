export interface SeizedPropertyItem {
  id: string;
  itemName: string;
  size: string;
  count: number;
  mrp: number;
  totalPrice: number;
}

export interface SeizedPropertyItemForm {
  id: string;
  itemName: string;
  size: string;
  count: string;
  mrp: string;
  totalPrice: string;
}

export interface CrimeRecord {
  id: string;
  // Section 1: Case Information
  crNo: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  reportTime: string; // HH:MM
  sceneOfOffence: string;
  sectionOfLaw: string;

  // Section 2: Accused Details
  surname: string;
  accusedName: string;
  swdo: string; // S/W/D/o
  ro: string; // R/o
  dNo: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  aadharNo: string;
  phoneNumber: string;

  // Section 3: Seized Property Details
  propertyType: string;
  propertyName: string;
  quantityLts: number;
  ceSent: 'Yes' | 'No';
  ceReceived: 'Yes' | 'No';
  seizedPropertyItems: SeizedPropertyItem[];

  // Section 4: Seized Vehicle Details
  vehicleDetails: string;

  // Section 5: CE (Confiscation / Case) Details
  ceNumber: string;
  sNo: string;
  ceDate: string; // YYYY-MM-DD

  // Section 6: Complainant Details
  complainantName: string;
  complainantDesignation: string;
  complainantTeam: string;
  complainantStation: string;
  complainantPhone: string;

  // Section 7: Case Registering Officer Details
  registeringOfficerName: string;
  registeringOfficerRank: string;
  registeringOfficerTeam: string;
  registeringOfficerBadgeNo: string;
  registeringOfficerPhone: string;

  // Section 8: Property Confiscation Details
  confiscationStatus: string;
  confiscationOrderNo: string;
  confiscationDate: string; // YYYY-MM-DD
  confiscationAuthority: string;
  confiscationRemarks: string;
  // Seized Vehicle Confiscation Details
  vehicleConfiscationStatus: string;
  vehicleConfiscationOrderNo: string;
  vehicleConfiscationDate: string; // YYYY-MM-DD
  vehicleConfiscationAuthority: string;
  vehicleConfiscationRemarks: string;

  // Metadata
  createdAt: string;
  updatedAt: string;
}

export interface RecordFormValues {
  crNo: string;
  date: string;
  time: string;
  reportTime: string;
  sceneOfOffence: string;
  sectionOfLawSelect: string;
  sectionOfLawCustom: string;

  surname: string;
  accusedName: string;
  swdo: string;
  ro: string;
  dNo: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  aadharNo: string;
  phoneNumber: string;

  propertyTypeSelect: string;
  propertyTypeCustom: string;
  propertyName: string;
  quantityLts: string;
  ceSent: 'Yes' | 'No';
  ceReceived: 'Yes' | 'No';
  seizedPropertyItems: SeizedPropertyItemForm[];

  vehicleDetails: string;

  ceNumber: string;
  sNo: string;
  ceDate: string;

  complainantName: string;
  complainantDesignation: string;
  complainantTeam: string;
  complainantStation: string;
  complainantPhone: string;

  registeringOfficerName: string;
  registeringOfficerRank: string;
  registeringOfficerTeam: string;
  registeringOfficerBadgeNo: string;
  registeringOfficerPhone: string;

  confiscationStatus: string;
  confiscationOrderNo: string;
  confiscationDate: string;
  confiscationAuthority: string;
  confiscationRemarks: string;
  vehicleConfiscationStatus: string;
  vehicleConfiscationOrderNo: string;
  vehicleConfiscationDate: string;
  vehicleConfiscationAuthority: string;
  vehicleConfiscationRemarks: string;
}

export interface RecordFilters {
  search: string;
  year: string;
  mandal: string;
  sectionOfLaw: string;
  propertyFilter: string;
  surnameFilter: string;
  stateFilter: string;
}

export type ValidationErrors = Partial<Record<keyof RecordFormValues, string>>;

export const CUSTOM_OPTION_VALUE = '__CUSTOM__';

export const COMMON_SECTIONS_OF_LAW = [
  '34(a) of AP Excise Act',
  '7(A) r/w 8(e) of AP Prohibition Act',
  '34(1)(a) of AP Excise Act',
  '34(e) of AP Excise Act',
  '34(f) of AP Excise Act',
  '36(1)(b) of AP Excise Act',
  '37 of AP Excise Act',
  '37-A of AP Excise Act',
  '8(c) r/w 20(b)(ii)(A) of NDPS Act',
  '8(c) r/w 20(b)(ii)(B) of NDPS Act',
  '8(c) r/w 20(b)(ii)(C) of NDPS Act',
] as const;

export const COMMON_PROPERTY_TYPES = [
  'ID Liquor',
  'NDPL (Non-Duty Paid Liquor)',
  'FJ Wash / Wash',
  'Ganja',
  'IMFL (Duty Paid)',
  'Beer',
  'Toddy / Adulterated Toddy',
  'Black Jaggery',
  'Alum',
  'Rectified Spirit',
] as const;

export const COMMON_PROPERTY_SIZES = [
  '90 ml',
  '180 ml',
  '375 ml',
  '500 ml',
  '650 ml',
  '750 ml',
  '1 Lt',
  '2 Lt',
  '5 Lt',
  '10 Lt',
  '20 Lt',
  '25 Lt',
  '500 g',
  '1 Kg',
] as const;

export function createEmptyPropertyItem(): SeizedPropertyItemForm {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    itemName: '',
    size: '',
    count: '',
    mrp: '',
    totalPrice: '',
  };
}

export const CONFISCATION_STATUSES = [
  'Pending',
  'Proceedings Initiated',
  'Confiscated',
  'Destroyed / Disposed',
  'Released on Court Order',
  'Other',
] as const;

export const COMMON_OFFICER_RANKS = [
  'Prohibition & Excise Inspector (CI)',
  'Prohibition & Excise Sub-Inspector (SI)',
  'Assistant Excise Superintendent (AES)',
  'Station House Officer (SHO)',
  'Head Constable (HC)',
  'Prohibition & Excise Constable',
] as const;

export const VEHICLE_CONFISCATION_STATUSES = [
  'Not Applicable',
  'Pending',
  'Proceedings Initiated',
  'Confiscated',
  'Released on Court Order',
  'Auctioned / Disposed',
] as const;

export const COMMON_TEAMS = [
  'Station Team',
  'Enforcement Team',
  'Special Task Force (STF)',
  'District Task Force (DTF)',
  'Mobile Party / Flying Squad',
  'Checkpost Team',
] as const;

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Telangana',
  'Tamil Nadu',
  'Karnataka',
  'Kerala',
  'Odisha',
  'Maharashtra',
  'Chhattisgarh',
  'West Bengal',
  'Uttar Pradesh',
  'Madhya Pradesh',
  'Gujarat',
  'Rajasthan',
  'Bihar',
  'Other',
] as const;

export const EMPTY_FORM_VALUES: RecordFormValues = {
  crNo: '',
  date: '',
  time: '',
  reportTime: '',
  sceneOfOffence: '',
  sectionOfLawSelect: '34(a) of AP Excise Act',
  sectionOfLawCustom: '',

  surname: '',
  accusedName: '',
  swdo: '',
  ro: '',
  dNo: '',
  village: '',
  mandal: '',
  district: '',
  state: 'Andhra Pradesh',
  aadharNo: '',
  phoneNumber: '',

  propertyTypeSelect: 'ID Liquor',
  propertyTypeCustom: '',
  propertyName: '',
  quantityLts: '',
  ceSent: 'No',
  ceReceived: 'No',
  seizedPropertyItems: [],

  vehicleDetails: '',

  ceNumber: '',
  sNo: '',
  ceDate: '',

  complainantName: '',
  complainantDesignation: '',
  complainantTeam: '',
  complainantStation: '',
  complainantPhone: '',

  registeringOfficerName: '',
  registeringOfficerRank: '',
  registeringOfficerTeam: '',
  registeringOfficerBadgeNo: '',
  registeringOfficerPhone: '',

  confiscationStatus: 'Pending',
  confiscationOrderNo: '',
  confiscationDate: '',
  confiscationAuthority: '',
  confiscationRemarks: '',
  vehicleConfiscationStatus: 'Not Applicable',
  vehicleConfiscationOrderNo: '',
  vehicleConfiscationDate: '',
  vehicleConfiscationAuthority: '',
  vehicleConfiscationRemarks: '',
};

export const CSV_HEADERS = [
  'Cr.No',
  'Date',
  'Time',
  'Report Time',
  'Scene of Offence',
  'Section of Law',
  'Surname',
  'Accused Name',
  'S/W/D/o',
  'R/o',
  'D.No',
  'Village',
  'Mandal',
  'District',
  'State',
  'Aadhar No.',
  'Phone Number',
  'Property Type',
  'Property Name',
  'Quantity In Lts',
  'CE Sent',
  'CE Received',
  'Seized Items (Name / Size / Count / MRP / Total)',
  'Total Seized Count',
  'Total Seized Value (INR)',
  'Vehicle Details',
  'CE Number',
  'S.No',
  'CE Date',
  'Complainant Name',
  'Complainant Designation / Relation',
  'Complainant Team',
  'Complainant Station / Address',
  'Complainant Phone',
  'Registering Officer Name',
  'Registering Officer Rank',
  'Registering Officer Team',
  'Officer Badge / ID No.',
  'Officer Phone',
  'Confiscation Status',
  'Confiscation Order No.',
  'Confiscation Date',
  'Issuing Authority',
  'Confiscation Remarks',
  'Vehicle Confiscation Status',
  'Vehicle Confiscation Order No.',
  'Vehicle Confiscation Date',
  'Vehicle Issuing Authority',
  'Vehicle Confiscation Remarks',
] as const;

export type ChargeSheetStatus = 'Draft' | 'Ready for Filing' | 'Filed in Court';

export interface WitnessEntry {
  id: string;
  lwNo: string; // e.g. LW-1
  name: string;
  designationOrAddress: string;
  factsToProve: string;
}

export interface ChargeSheetDraft {
  recordId: string;
  crNo: string;
  status: ChargeSheetStatus;
  chargeSheetNo: string;
  filingDate: string; // YYYY-MM-DD
  courtName: string;
  magistrateTitle?: string;
  stationName: string;
  investigatingOfficer: string;
  investigatingOfficerRank: string;
  ccNumber: string;
  accusedAge?: string;
  bailStatus?: string;
  accusedSentForTrial?: string;
  numberOfAccused?: string;
  remandWarrants?: string;
  firCdNote?: string;
  documentsCopiesNote?: string;
  ceLabDetails?: string;
  jurisdictionLine?: string;
  witnessRoleSummary?: string;
  briefFacts: string;
  evidenceDetails: string;
  ceResultSummary: string;
  confiscationSummary?: string;
  prayerText: string;
  checklistForms?: string[];
  witnesses: WitnessEntry[];
  updatedAt: string;
}

export const CHARGE_SHEET_STATUSES: readonly ChargeSheetStatus[] = [
  'Draft',
  'Ready for Filing',
  'Filed in Court',
] as const;

