import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Plus, RotateCcw, Save, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  COMMON_OFFICER_RANKS,
  COMMON_PROPERTY_SIZES,
  COMMON_PROPERTY_TYPES,
  COMMON_SECTIONS_OF_LAW,
  COMMON_TEAMS,
  CONFISCATION_STATUSES,
  CUSTOM_OPTION_VALUE,
  EMPTY_FORM_VALUES,
  INDIAN_STATES,
  VEHICLE_CONFISCATION_STATUSES,
  createEmptyPropertyItem,
  type CrimeRecord,
  type RecordFormValues,
  type SeizedPropertyItem,
  type SeizedPropertyItemForm,
  type ValidationErrors,
} from '../types/record';
import { formatCurrencyInr } from '../utils/export';

interface RecordFormProps {
  values: RecordFormValues;
  editingRecord: CrimeRecord | null;
  existingCrNumbers: string[];
  onChange: (next: RecordFormValues) => void;
  onSave: (record: Omit<CrimeRecord, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onCancelEdit: () => void;
  onReset: () => void;
}

const inputBaseClass =
  'w-full h-10 px-3 text-sm bg-white border rounded text-[#0F1E33] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545] transition-colors';

function getFieldClass(hasError?: boolean): string {
  return `${inputBaseClass} ${hasError ? 'border-red-600 focus:ring-red-200 focus:border-red-600' : 'border-slate-300'}`;
}

export function RecordForm({
  values,
  editingRecord,
  existingCrNumbers,
  onChange,
  onSave,
  onCancelEdit,
  onReset,
}: RecordFormProps) {
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [showAadhar, setShowAadhar] = useState(false);

  const isCustomSection = values.sectionOfLawSelect === CUSTOM_OPTION_VALUE;
  const isCustomProperty = values.propertyTypeSelect === CUSTOM_OPTION_VALUE;

  const updateField = <K extends keyof RecordFormValues>(key: K, val: RecordFormValues[K]) => {
    onChange({ ...values, [key]: val });
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleAddPropertyItem = () => {
    onChange({
      ...values,
      seizedPropertyItems: [...values.seizedPropertyItems, createEmptyPropertyItem()],
    });
  };

  const handleUpdatePropertyItem = (
    id: string,
    field: keyof Omit<SeizedPropertyItemForm, 'id'>,
    val: string
  ) => {
    const nextItems = values.seizedPropertyItems.map((item) => {
      if (item.id !== id) return item;
      const updated = { ...item, [field]: val };
      if (field === 'count' || field === 'mrp') {
        const c = parseFloat(updated.count);
        const m = parseFloat(updated.mrp);
        if (Number.isFinite(c) && c >= 0 && Number.isFinite(m) && m >= 0) {
          updated.totalPrice = (c * m).toFixed(2);
        } else if (updated.count.trim() === '' || updated.mrp.trim() === '') {
          updated.totalPrice = '';
        }
      }
      return updated;
    });
    onChange({ ...values, seizedPropertyItems: nextItems });
  };

  const handleRemovePropertyItem = (id: string) => {
    onChange({
      ...values,
      seizedPropertyItems: values.seizedPropertyItems.filter((item) => item.id !== id),
    });
  };

  const propertyItemsTotals = values.seizedPropertyItems.reduce(
    (acc, item) => {
      const c = parseFloat(item.count);
      const t = parseFloat(item.totalPrice);
      return {
        count: acc.count + (Number.isFinite(c) && c > 0 ? c : 0),
        total: acc.total + (Number.isFinite(t) && t > 0 ? t : 0),
      };
    },
    { count: 0, total: 0 }
  );

  const validate = (): ValidationErrors => {
    const nextErrors: ValidationErrors = {};

    if (!values.crNo.trim()) {
      nextErrors.crNo = 'Cr.No is required.';
    } else {
      const normalized = values.crNo.trim().toLowerCase();
      const duplicate = existingCrNumbers.some(
        (num) =>
          num.toLowerCase() === normalized &&
          (!editingRecord || editingRecord.crNo.toLowerCase() !== normalized)
      );
      if (duplicate) {
        nextErrors.crNo = 'A case with this Cr.No already exists in the register.';
      }
    }

    if (!values.date.trim()) {
      nextErrors.date = 'Case Date is required.';
    }

    if (!values.sceneOfOffence.trim()) {
      nextErrors.sceneOfOffence = 'Scene of Offence is required.';
    }

    const finalSection = isCustomSection ? values.sectionOfLawCustom.trim() : values.sectionOfLawSelect.trim();
    if (!finalSection) {
      nextErrors.sectionOfLawCustom = 'Please enter a valid Section of Law.';
    }

    if (!values.accusedName.trim()) {
      nextErrors.accusedName = 'Accused Name is required.';
    }

    if (!values.village.trim()) {
      nextErrors.village = 'Village is required.';
    }

    if (!values.mandal.trim()) {
      nextErrors.mandal = 'Mandal is required.';
    }

    if (values.phoneNumber.trim() && !/^[0-9+\-\s]{7,15}$/.test(values.phoneNumber.trim())) {
      nextErrors.phoneNumber = 'Enter a valid phone number (digits only, 7-15 chars).';
    }

    if (values.complainantPhone.trim() && !/^[0-9+\-\s]{7,15}$/.test(values.complainantPhone.trim())) {
      nextErrors.complainantPhone = 'Enter a valid phone number (digits only, 7-15 chars).';
    }

    if (values.registeringOfficerPhone.trim() && !/^[0-9+\-\s]{7,15}$/.test(values.registeringOfficerPhone.trim())) {
      nextErrors.registeringOfficerPhone = 'Enter a valid phone number (digits only, 7-15 chars).';
    }

    const finalProperty = isCustomProperty ? values.propertyTypeCustom.trim() : values.propertyTypeSelect.trim();
    if (!finalProperty) {
      nextErrors.propertyTypeCustom = 'Please specify the seized property type.';
    }

    if (values.quantityLts.trim() === '') {
      nextErrors.quantityLts = 'Quantity In Lts is required.';
    } else {
      const qtyNum = Number(values.quantityLts);
      if (!Number.isFinite(qtyNum) || qtyNum < 0) {
        nextErrors.quantityLts = 'Enter a valid non-negative numeric quantity.';
      }
    }

    return nextErrors;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErrorKey = Object.keys(validationErrors)[0];
      const targetEl = document.getElementById(`field-${firstErrorKey}`);
      targetEl?.focus();
      return;
    }

    const finalSection = isCustomSection ? values.sectionOfLawCustom.trim() : values.sectionOfLawSelect.trim();
    const finalProperty = isCustomProperty ? values.propertyTypeCustom.trim() : values.propertyTypeSelect.trim();
    const finalAadhar = values.aadharNo.trim() || '[Aadhaar Redacted]';

    onSave({
      crNo: values.crNo.trim(),
      date: values.date.trim(),
      time: values.time.trim(),
      reportTime: values.reportTime.trim(),
      sceneOfOffence: values.sceneOfOffence.trim(),
      sectionOfLaw: finalSection,

      surname: values.surname.trim(),
      accusedName: values.accusedName.trim(),
      swdo: values.swdo.trim(),
      ro: values.ro.trim(),
      dNo: values.dNo.trim(),
      village: values.village.trim(),
      mandal: values.mandal.trim(),
      district: values.district.trim(),
      state: values.state.trim() || 'Andhra Pradesh',
      aadharNo: finalAadhar,
      phoneNumber: values.phoneNumber.trim(),

      propertyType: finalProperty,
      propertyName: values.propertyName.trim() || finalProperty,
      quantityLts: Number(Number(values.quantityLts).toFixed(2)),
      ceSent: values.ceSent,
      ceReceived: values.ceReceived,
      seizedPropertyItems: values.seizedPropertyItems
        .map((it): SeizedPropertyItem => {
          const c = parseFloat(it.count);
          const m = parseFloat(it.mrp);
          const safeCount = Number.isFinite(c) && c >= 0 ? c : 0;
          const safeMrp = Number.isFinite(m) && m >= 0 ? m : 0;
          const t = parseFloat(it.totalPrice);
          const safeTotal =
            Number.isFinite(t) && t >= 0 ? Number(t.toFixed(2)) : Number((safeCount * safeMrp).toFixed(2));
          return {
            id: it.id,
            itemName: it.itemName.trim(),
            size: it.size.trim(),
            count: safeCount,
            mrp: safeMrp,
            totalPrice: safeTotal,
          };
        })
        .filter((it) => it.itemName || it.size || it.count > 0 || it.mrp > 0 || it.totalPrice > 0),

      vehicleDetails: values.vehicleDetails.trim(),

      ceNumber: values.ceNumber.trim(),
      sNo: values.sNo.trim(),
      ceDate: values.ceDate.trim(),

      complainantName: values.complainantName.trim(),
      complainantDesignation: values.complainantDesignation.trim(),
      complainantTeam: values.complainantTeam.trim(),
      complainantStation: values.complainantStation.trim(),
      complainantPhone: values.complainantPhone.trim(),

      registeringOfficerName: values.registeringOfficerName.trim(),
      registeringOfficerRank: values.registeringOfficerRank.trim(),
      registeringOfficerTeam: values.registeringOfficerTeam.trim(),
      registeringOfficerBadgeNo: values.registeringOfficerBadgeNo.trim(),
      registeringOfficerPhone: values.registeringOfficerPhone.trim(),

      confiscationStatus: values.confiscationStatus.trim() || 'Pending',
      confiscationOrderNo: values.confiscationOrderNo.trim(),
      confiscationDate: values.confiscationDate.trim(),
      confiscationAuthority: values.confiscationAuthority.trim(),
      confiscationRemarks: values.confiscationRemarks.trim(),

      vehicleConfiscationStatus: values.vehicleConfiscationStatus.trim() || 'Not Applicable',
      vehicleConfiscationOrderNo: values.vehicleConfiscationOrderNo.trim(),
      vehicleConfiscationDate: values.vehicleConfiscationDate.trim(),
      vehicleConfiscationAuthority: values.vehicleConfiscationAuthority.trim(),
      vehicleConfiscationRemarks: values.vehicleConfiscationRemarks.trim(),
    });

    setErrors({});
  };

  const handleClearOrReset = () => {
    setErrors({});
    if (editingRecord) {
      onCancelEdit();
    } else {
      onReset();
    }
  };

  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <section
      id="entry-form-section"
      aria-labelledby="entry-form-heading"
      className="no-print bg-white border border-slate-200 rounded-md overflow-hidden"
    >
      {/* Form Header */}
      <div className="px-5 sm:px-7 py-4 bg-[#0B2545] text-white flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#D4AF37]">
        <div>
          <h2
            id="entry-form-heading"
            className="text-lg sm:text-xl font-semibold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {editingRecord ? `Edit Case Record — Cr.No ${editingRecord.crNo}` : 'Case Data Entry Form'}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            {editingRecord
              ? 'Update any field below and click Update Record to save changes to local storage.'
              : 'Complete the eight sections below. Fields marked with * are required.'}
          </p>
        </div>

        {editingRecord && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel Edit</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-7 space-y-8">
        {errorCount > 0 && (
          <div
            role="alert"
            className="px-4 py-3 bg-red-50 border border-red-200 rounded text-sm text-red-800"
          >
            Please correct {errorCount} highlighted {errorCount === 1 ? 'field' : 'fields'} before saving the record.
          </div>
        )}

        {/* Section 1: Case Information */}
        <div>
          <div className="pb-2.5 mb-4 border-b border-slate-200 flex items-baseline justify-between gap-4">
            <h3 className="text-base font-semibold text-[#0B2545]">
              Section 1: Case Information
            </h3>
            <span className="text-xs text-slate-500">FIR &amp; offence particulars</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="field-crNo" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Cr.No <span className="text-red-600">*</span>
              </label>
              <input
                id="field-crNo"
                type="text"
                placeholder="e.g., 15/2026"
                value={values.crNo}
                onChange={(e) => updateField('crNo', e.target.value)}
                className={`${getFieldClass(Boolean(errors.crNo))} font-mono`}
              />
              {errors.crNo && <p className="mt-1 text-xs text-red-600">{errors.crNo}</p>}
            </div>

            <div>
              <label htmlFor="field-date" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Date <span className="text-red-600">*</span>
              </label>
              <input
                id="field-date"
                type="date"
                value={values.date}
                onChange={(e) => updateField('date', e.target.value)}
                className={`${getFieldClass(Boolean(errors.date))} font-mono`}
              />
              {errors.date && <p className="mt-1 text-xs text-red-600">{errors.date}</p>}
            </div>

            <div>
              <label htmlFor="field-time" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Time
              </label>
              <input
                id="field-time"
                type="time"
                value={values.time}
                onChange={(e) => updateField('time', e.target.value)}
                className={`${getFieldClass()} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="field-reportTime" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Report Time
              </label>
              <input
                id="field-reportTime"
                type="time"
                value={values.reportTime}
                onChange={(e) => updateField('reportTime', e.target.value)}
                className={`${getFieldClass()} font-mono`}
              />
            </div>

            <div className="md:col-span-2 lg:col-span-2">
              <label htmlFor="field-sectionOfLawSelect" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Section of Law <span className="text-red-600">*</span>
              </label>
              <select
                id="field-sectionOfLawSelect"
                value={values.sectionOfLawSelect}
                onChange={(e) => updateField('sectionOfLawSelect', e.target.value)}
                className={getFieldClass()}
              >
                {COMMON_SECTIONS_OF_LAW.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
                <option value={CUSTOM_OPTION_VALUE}>Other (Custom Section)</option>
              </select>
            </div>

            {isCustomSection && (
              <div className="md:col-span-2">
                <label htmlFor="field-sectionOfLawCustom" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Custom Section of Law <span className="text-red-600">*</span>
                </label>
                <input
                  id="field-sectionOfLawCustom"
                  type="text"
                  placeholder="Enter exact Act & Section"
                  value={values.sectionOfLawCustom}
                  onChange={(e) => updateField('sectionOfLawCustom', e.target.value)}
                  className={getFieldClass(Boolean(errors.sectionOfLawCustom))}
                />
                {errors.sectionOfLawCustom && (
                  <p className="mt-1 text-xs text-red-600">{errors.sectionOfLawCustom}</p>
                )}
              </div>
            )}

            <div className="md:col-span-2 lg:col-span-2">
              <label htmlFor="field-sceneOfOffence" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Scene of Offence <span className="text-red-600">*</span>
              </label>
              <input
                id="field-sceneOfOffence"
                type="text"
                placeholder="Landmark, road, or exact location of detection"
                value={values.sceneOfOffence}
                onChange={(e) => updateField('sceneOfOffence', e.target.value)}
                className={getFieldClass(Boolean(errors.sceneOfOffence))}
              />
              {errors.sceneOfOffence && <p className="mt-1 text-xs text-red-600">{errors.sceneOfOffence}</p>}
            </div>
          </div>
        </div>

        {/* Section 2: Accused Details */}
        <div>
          <div className="pb-2.5 mb-4 border-b border-slate-200 flex items-baseline justify-between gap-4">
            <h3 className="text-base font-semibold text-[#0B2545]">
              Section 2: Accused Details
            </h3>
            <span className="text-xs text-slate-500">Identity, residence &amp; contact</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="field-surname" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Surname
              </label>
              <input
                id="field-surname"
                type="text"
                placeholder="Family / Surname"
                value={values.surname}
                onChange={(e) => updateField('surname', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div>
              <label htmlFor="field-accusedName" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Name <span className="text-red-600">*</span>
              </label>
              <input
                id="field-accusedName"
                type="text"
                placeholder="Full name of accused"
                value={values.accusedName}
                onChange={(e) => updateField('accusedName', e.target.value)}
                className={getFieldClass(Boolean(errors.accusedName))}
              />
              {errors.accusedName && <p className="mt-1 text-xs text-red-600">{errors.accusedName}</p>}
            </div>

            <div>
              <label htmlFor="field-swdo" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                S/W/D/o
              </label>
              <input
                id="field-swdo"
                type="text"
                placeholder="e.g., S/o Narayana Rao"
                value={values.swdo}
                onChange={(e) => updateField('swdo', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div>
              <label htmlFor="field-ro" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                R/o
              </label>
              <input
                id="field-ro"
                type="text"
                placeholder="Street, colony, or locality"
                value={values.ro}
                onChange={(e) => updateField('ro', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div>
              <label htmlFor="field-dNo" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                D.No
              </label>
              <input
                id="field-dNo"
                type="text"
                placeholder="Door / House number"
                value={values.dNo}
                onChange={(e) => updateField('dNo', e.target.value)}
                className={`${getFieldClass()} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="field-village" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Village <span className="text-red-600">*</span>
              </label>
              <input
                id="field-village"
                type="text"
                placeholder="Village / Town"
                value={values.village}
                onChange={(e) => updateField('village', e.target.value)}
                className={getFieldClass(Boolean(errors.village))}
              />
              {errors.village && <p className="mt-1 text-xs text-red-600">{errors.village}</p>}
            </div>

            <div>
              <label htmlFor="field-mandal" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Mandal <span className="text-red-600">*</span>
              </label>
              <input
                id="field-mandal"
                type="text"
                placeholder="Mandal name"
                value={values.mandal}
                onChange={(e) => updateField('mandal', e.target.value)}
                className={getFieldClass(Boolean(errors.mandal))}
              />
              {errors.mandal && <p className="mt-1 text-xs text-red-600">{errors.mandal}</p>}
            </div>

            <div>
              <label htmlFor="field-district" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                District
              </label>
              <input
                id="field-district"
                type="text"
                placeholder="e.g., Tirupati, Chittoor, Guntur"
                value={values.district}
                onChange={(e) => updateField('district', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div>
              <label htmlFor="field-state" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                State
              </label>
              <input
                id="field-state"
                type="text"
                list="indian-states-list"
                placeholder="e.g., Andhra Pradesh"
                value={values.state}
                onChange={(e) => updateField('state', e.target.value)}
                className={getFieldClass()}
              />
              <datalist id="indian-states-list">
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="field-aadharNo" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Aadhar No.
              </label>
              <div className="relative">
                <input
                  id="field-aadharNo"
                  type={showAadhar ? 'text' : 'password'}
                  autoComplete="off"
                  placeholder="[Aadhaar Redacted] (optional)"
                  value={values.aadharNo}
                  onChange={(e) => updateField('aadharNo', e.target.value)}
                  className={`${getFieldClass()} pr-10 font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setShowAadhar((prev) => !prev)}
                  aria-label={showAadhar ? 'Mask Aadhar number' : 'Show Aadhar number'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#0B2545] cursor-pointer"
                >
                  {showAadhar ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 shrink-0" />
                <span>Leave blank to store as [Aadhaar Redacted].</span>
              </p>
            </div>

            <div>
              <label htmlFor="field-phoneNumber" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Phone Number
              </label>
              <input
                id="field-phoneNumber"
                type="tel"
                placeholder="10-digit mobile number"
                value={values.phoneNumber}
                onChange={(e) => updateField('phoneNumber', e.target.value)}
                className={`${getFieldClass(Boolean(errors.phoneNumber))} font-mono`}
              />
              {errors.phoneNumber && <p className="mt-1 text-xs text-red-600">{errors.phoneNumber}</p>}
            </div>
          </div>
        </div>

        {/* Section 3: Seized Property Details (full width with individual items table) */}
        <div>
          <div className="pb-2.5 mb-4 border-b border-slate-200 flex items-baseline justify-between gap-4">
            <h3 className="text-base font-semibold text-[#0B2545]">
              Section 3: Seized Property Details
            </h3>
            <span className="text-xs text-slate-500">AP Excise contraband &amp; individual item breakdown</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="field-propertyTypeSelect" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Property Type <span className="text-red-600">*</span>
              </label>
              <select
                id="field-propertyTypeSelect"
                value={values.propertyTypeSelect}
                onChange={(e) => updateField('propertyTypeSelect', e.target.value)}
                className={getFieldClass()}
              >
                {COMMON_PROPERTY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
                <option value={CUSTOM_OPTION_VALUE}>Other (Custom Type)</option>
              </select>
            </div>

            <div>
              <label htmlFor="field-quantityLts" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Quantity In Lts <span className="text-red-600">*</span>
              </label>
              <input
                id="field-quantityLts"
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g., 12.50"
                value={values.quantityLts}
                onChange={(e) => updateField('quantityLts', e.target.value)}
                className={`${getFieldClass(Boolean(errors.quantityLts))} font-mono tabular-nums`}
              />
              {errors.quantityLts && <p className="mt-1 text-xs text-red-600">{errors.quantityLts}</p>}
            </div>

            <div>
              <span className="block text-[13px] font-medium text-slate-700 mb-1.5">
                CE Sent
              </span>
              <div role="radiogroup" aria-label="CE Sent" className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded border border-slate-200">
                {(['Yes', 'No'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={values.ceSent === opt}
                    onClick={() => updateField('ceSent', opt)}
                    className={`h-8 text-xs font-semibold rounded transition-colors cursor-pointer ${
                      values.ceSent === opt
                        ? 'bg-[#0B2545] text-white shadow-sm'
                        : 'text-slate-600 hover:text-[#0B2545]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[13px] font-medium text-slate-700 mb-1.5">
                CE Received
              </span>
              <div role="radiogroup" aria-label="CE Received" className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded border border-slate-200">
                {(['Yes', 'No'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={values.ceReceived === opt}
                    onClick={() => updateField('ceReceived', opt)}
                    className={`h-8 text-xs font-semibold rounded transition-colors cursor-pointer ${
                      values.ceReceived === opt
                        ? 'bg-[#0B2545] text-white shadow-sm'
                        : 'text-slate-600 hover:text-[#0B2545]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {isCustomProperty && (
              <div className="md:col-span-2">
                <label htmlFor="field-propertyTypeCustom" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Custom Property Type <span className="text-red-600">*</span>
                </label>
                <input
                  id="field-propertyTypeCustom"
                  type="text"
                  placeholder="Enter property description"
                  value={values.propertyTypeCustom}
                  onChange={(e) => updateField('propertyTypeCustom', e.target.value)}
                  className={getFieldClass(Boolean(errors.propertyTypeCustom))}
                />
                {errors.propertyTypeCustom && (
                  <p className="mt-1 text-xs text-red-600">{errors.propertyTypeCustom}</p>
                )}
              </div>
            )}

            <div className={isCustomProperty ? 'md:col-span-2' : 'md:col-span-2 lg:col-span-4'}>
              <label htmlFor="field-propertyName" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Property Name
              </label>
              <input
                id="field-propertyName"
                type="text"
                placeholder="e.g., ID Liquor in 5L plastic cans / NDPL Whisky bottles"
                value={values.propertyName}
                onChange={(e) => updateField('propertyName', e.target.value)}
                className={getFieldClass()}
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Leave empty to use the selected Property Type as the property name.
              </p>
            </div>
          </div>

          {/* Individual Seized Property Items (Size, Count, MRP, Total Price) */}
          <div className="mt-5 border border-slate-200 rounded-md overflow-hidden bg-[#F8FAFC]">
            <div className="px-4 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-[#0B2545]">
                  Individual Seized Property Items (Size, Count, MRP &amp; Total Price)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Add each bottle size, pouch, can, or brand separately. Total Price auto-calculates as Count × MRP.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddPropertyItem}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F8F1DA] border border-[#D4AF37] rounded hover:bg-[#F2E5BC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            <datalist id="excise-sizes-list">
              {COMMON_PROPERTY_SIZES.map((sz) => (
                <option key={sz} value={sz} />
              ))}
            </datalist>

            {values.seizedPropertyItems.length === 0 ? (
              <div className="px-4 py-5 text-center text-xs text-slate-500">
                No individual items added yet. Click <span className="font-semibold text-[#0B2545]">Add Item</span> to record each item&apos;s size, count, MRP, and total price.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                      <th className="py-2 px-3 w-[4%] text-center">#</th>
                      <th className="py-2 px-3 w-[32%]">Item / Brand Name</th>
                      <th className="py-2 px-3 w-[16%]">Size</th>
                      <th className="py-2 px-3 w-[13%] text-right">Count</th>
                      <th className="py-2 px-3 w-[14%] text-right">MRP (₹)</th>
                      <th className="py-2 px-3 w-[15%] text-right">Total Price (₹)</th>
                      <th className="py-2 px-3 w-[6%]" aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {values.seizedPropertyItems.map((item, idx) => (
                      <tr key={item.id} className="align-middle">
                        <td className="py-2 px-3 text-center text-xs font-mono text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            aria-label={`Item ${idx + 1} name`}
                            placeholder="e.g., NDPL Whisky / ID Liquor Can"
                            value={item.itemName}
                            onChange={(e) => handleUpdatePropertyItem(item.id, 'itemName', e.target.value)}
                            className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded text-[#0F1E33] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            list="excise-sizes-list"
                            aria-label={`Item ${idx + 1} size`}
                            placeholder="e.g., 180 ml"
                            value={item.size}
                            onChange={(e) => handleUpdatePropertyItem(item.id, 'size', e.target.value)}
                            className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded text-[#0F1E33] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            aria-label={`Item ${idx + 1} count`}
                            placeholder="0"
                            value={item.count}
                            onChange={(e) => handleUpdatePropertyItem(item.id, 'count', e.target.value)}
                            className="w-full h-9 px-2.5 text-xs font-mono tabular-nums text-right bg-white border border-slate-300 rounded text-[#0F1E33] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            aria-label={`Item ${idx + 1} MRP`}
                            placeholder="0.00"
                            value={item.mrp}
                            onChange={(e) => handleUpdatePropertyItem(item.id, 'mrp', e.target.value)}
                            className="w-full h-9 px-2.5 text-xs font-mono tabular-nums text-right bg-white border border-slate-300 rounded text-[#0F1E33] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            aria-label={`Item ${idx + 1} total price`}
                            placeholder="0.00"
                            value={item.totalPrice}
                            onChange={(e) => handleUpdatePropertyItem(item.id, 'totalPrice', e.target.value)}
                            className="w-full h-9 px-2.5 text-xs font-mono font-semibold tabular-nums text-right bg-[#F8FAFC] border border-slate-300 rounded text-[#0B2545] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemovePropertyItem(item.id)}
                            aria-label={`Remove item ${idx + 1}`}
                            title="Remove item"
                            className="p-1.5 text-red-700 hover:bg-red-50 border border-red-200 bg-white rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#F4F6F9] border-t border-slate-300 text-xs font-semibold text-[#0B2545]">
                      <td colSpan={3} className="py-2.5 px-3 text-right">
                        Totals ({values.seizedPropertyItems.length}{' '}
                        {values.seizedPropertyItems.length === 1 ? 'entry' : 'entries'}):
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {propertyItemsTotals.count.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-500 font-normal">—</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatCurrencyInr(propertyItemsTotals.total)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Section 4: Seized Vehicle Details */}
        <div>
          <div className="pb-2.5 mb-4 border-b border-slate-200 flex items-baseline justify-between gap-4">
            <h3 className="text-base font-semibold text-[#0B2545]">
              Section 4: Seized Vehicle Details
            </h3>
            <span className="text-xs text-slate-500">Optional</span>
          </div>

          <div className="max-w-xl">
            <label htmlFor="field-vehicleDetails" className="block text-[13px] font-medium text-slate-700 mb-1.5">
              Vehicle Details (Make / Model / Reg No)
            </label>
            <input
              id="field-vehicleDetails"
              type="text"
              placeholder="e.g., Honda Activa / AP-03-XX-1234"
              value={values.vehicleDetails}
              onChange={(e) => updateField('vehicleDetails', e.target.value)}
              className={getFieldClass()}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Leave empty if no vehicle was seized in this case.
            </p>
          </div>
        </div>

        {/* Section 5: CE (Confiscation / Case) Details */}
        <div>
          <div className="pb-2.5 mb-4 border-b border-slate-200 flex items-baseline justify-between gap-4">
            <h3 className="text-base font-semibold text-[#0B2545]">
              Section 5: CE (Confiscation / Case) Details
            </h3>
            <span className="text-xs text-slate-500">Confiscation proceedings &amp; serial log</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="field-ceNumber" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                CE Number
              </label>
              <input
                id="field-ceNumber"
                type="text"
                placeholder="e.g., CE/09/2026"
                value={values.ceNumber}
                onChange={(e) => updateField('ceNumber', e.target.value)}
                className={`${getFieldClass()} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="field-sNo" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                S.No
              </label>
              <input
                id="field-sNo"
                type="text"
                placeholder="e.g., 15"
                value={values.sNo}
                onChange={(e) => updateField('sNo', e.target.value)}
                className={`${getFieldClass()} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="field-ceDate" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                CE Date
              </label>
              <input
                id="field-ceDate"
                type="date"
                value={values.ceDate}
                onChange={(e) => updateField('ceDate', e.target.value)}
                className={`${getFieldClass()} font-mono`}
              />
            </div>
          </div>
        </div>

        {/* Section 6: Complainant Details */}
        <div>
          <div className="pb-2.5 mb-4 border-b border-slate-200 flex items-baseline justify-between gap-4">
            <h3 className="text-base font-semibold text-[#0B2545]">
              Section 6: Complainant Details
            </h3>
            <span className="text-xs text-slate-500">Reporting officer or informant</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label htmlFor="field-complainantName" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Complainant Name
              </label>
              <input
                id="field-complainantName"
                type="text"
                placeholder="Full name of complainant"
                value={values.complainantName}
                onChange={(e) => updateField('complainantName', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div>
              <label htmlFor="field-complainantDesignation" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Designation / Relation
              </label>
              <input
                id="field-complainantDesignation"
                type="text"
                placeholder="e.g., SI, HC, Informant"
                value={values.complainantDesignation}
                onChange={(e) => updateField('complainantDesignation', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div>
              <label htmlFor="field-complainantTeam" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Team
              </label>
              <input
                id="field-complainantTeam"
                type="text"
                list="excise-teams-list"
                placeholder="e.g., Enforcement Team"
                value={values.complainantTeam}
                onChange={(e) => updateField('complainantTeam', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div>
              <label htmlFor="field-complainantStation" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Station / Unit / Address
              </label>
              <input
                id="field-complainantStation"
                type="text"
                placeholder="e.g., P&E Station, Chandragiri"
                value={values.complainantStation}
                onChange={(e) => updateField('complainantStation', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div>
              <label htmlFor="field-complainantPhone" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Phone Number
              </label>
              <input
                id="field-complainantPhone"
                type="tel"
                placeholder="10-digit mobile number"
                value={values.complainantPhone}
                onChange={(e) => updateField('complainantPhone', e.target.value)}
                className={`${getFieldClass(Boolean(errors.complainantPhone))} font-mono`}
              />
              {errors.complainantPhone && (
                <p className="mt-1 text-xs text-red-600">{errors.complainantPhone}</p>
              )}
            </div>
          </div>
          <datalist id="excise-teams-list">
            {COMMON_TEAMS.map((team) => (
              <option key={team} value={team} />
            ))}
          </datalist>
        </div>

        {/* Section 7: Case Registering Officer Details */}
        <div>
          <div className="pb-2.5 mb-4 border-b border-slate-200 flex items-baseline justify-between gap-4">
            <h3 className="text-base font-semibold text-[#0B2545]">
              Section 7: Case Registering Officer Details
            </h3>
            <span className="text-xs text-slate-500">SHO / Investigating &amp; registering officer</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label htmlFor="field-registeringOfficerName" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Officer Name
              </label>
              <input
                id="field-registeringOfficerName"
                type="text"
                placeholder="Full name of officer"
                value={values.registeringOfficerName}
                onChange={(e) => updateField('registeringOfficerName', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div>
              <label htmlFor="field-registeringOfficerRank" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Rank / Designation
              </label>
              <input
                id="field-registeringOfficerRank"
                type="text"
                list="officer-ranks-list"
                placeholder="e.g., Excise Inspector (CI)"
                value={values.registeringOfficerRank}
                onChange={(e) => updateField('registeringOfficerRank', e.target.value)}
                className={getFieldClass()}
              />
              <datalist id="officer-ranks-list">
                {COMMON_OFFICER_RANKS.map((rank) => (
                  <option key={rank} value={rank} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="field-registeringOfficerTeam" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Team
              </label>
              <input
                id="field-registeringOfficerTeam"
                type="text"
                list="excise-teams-list"
                placeholder="e.g., Station Team"
                value={values.registeringOfficerTeam}
                onChange={(e) => updateField('registeringOfficerTeam', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div>
              <label htmlFor="field-registeringOfficerBadgeNo" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Badge / General No. / ID
              </label>
              <input
                id="field-registeringOfficerBadgeNo"
                type="text"
                placeholder="e.g., AP-PE-1042"
                value={values.registeringOfficerBadgeNo}
                onChange={(e) => updateField('registeringOfficerBadgeNo', e.target.value)}
                className={`${getFieldClass()} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="field-registeringOfficerPhone" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Phone Number
              </label>
              <input
                id="field-registeringOfficerPhone"
                type="tel"
                placeholder="10-digit mobile number"
                value={values.registeringOfficerPhone}
                onChange={(e) => updateField('registeringOfficerPhone', e.target.value)}
                className={`${getFieldClass(Boolean(errors.registeringOfficerPhone))} font-mono`}
              />
              {errors.registeringOfficerPhone && (
                <p className="mt-1 text-xs text-red-600">{errors.registeringOfficerPhone}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 8: Property Confiscation Details */}
        <div>
          <div className="pb-2.5 mb-4 border-b border-slate-200 flex items-baseline justify-between gap-4">
            <h3 className="text-base font-semibold text-[#0B2545]">
              Section 8: Property Confiscation Details
            </h3>
            <span className="text-xs text-slate-500">Order status, issuing authority &amp; remarks</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="field-confiscationStatus" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Confiscation Status
              </label>
              <select
                id="field-confiscationStatus"
                value={values.confiscationStatus}
                onChange={(e) => updateField('confiscationStatus', e.target.value)}
                className={getFieldClass()}
              >
                {CONFISCATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="field-confiscationOrderNo" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Order / Proceedings No.
              </label>
              <input
                id="field-confiscationOrderNo"
                type="text"
                placeholder="e.g., CONF/08/2026"
                value={values.confiscationOrderNo}
                onChange={(e) => updateField('confiscationOrderNo', e.target.value)}
                className={`${getFieldClass()} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="field-confiscationDate" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Order / Confiscation Date
              </label>
              <input
                id="field-confiscationDate"
                type="date"
                value={values.confiscationDate}
                onChange={(e) => updateField('confiscationDate', e.target.value)}
                className={`${getFieldClass()} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="field-confiscationAuthority" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Issuing Authority
              </label>
              <input
                id="field-confiscationAuthority"
                type="text"
                placeholder="e.g., Deputy Commissioner of P&E"
                value={values.confiscationAuthority}
                onChange={(e) => updateField('confiscationAuthority', e.target.value)}
                className={getFieldClass()}
              />
            </div>

            <div className="md:col-span-2 lg:col-span-4">
              <label htmlFor="field-confiscationRemarks" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                Disposal / Storage Remarks
              </label>
              <input
                id="field-confiscationRemarks"
                type="text"
                placeholder="Storage yard, sample dispatch, destruction order, or court release notes"
                value={values.confiscationRemarks}
                onChange={(e) => updateField('confiscationRemarks', e.target.value)}
                className={getFieldClass()}
              />
            </div>
          </div>

          {/* Sub-section: Seized Vehicle Confiscation Details */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="mb-3 flex items-baseline justify-between gap-4">
              <h4 className="text-sm font-semibold text-[#0B2545]">
                Seized Vehicle Confiscation Details
              </h4>
              <span className="text-xs text-slate-500">Proceedings for seized conveyance</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="field-vehicleConfiscationStatus" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Vehicle Confiscation Status
                </label>
                <select
                  id="field-vehicleConfiscationStatus"
                  value={values.vehicleConfiscationStatus}
                  onChange={(e) => updateField('vehicleConfiscationStatus', e.target.value)}
                  className={getFieldClass()}
                >
                  {VEHICLE_CONFISCATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="field-vehicleConfiscationOrderNo" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Vehicle Order / Proceedings No.
                </label>
                <input
                  id="field-vehicleConfiscationOrderNo"
                  type="text"
                  placeholder="e.g., VCONF/08/2026"
                  value={values.vehicleConfiscationOrderNo}
                  onChange={(e) => updateField('vehicleConfiscationOrderNo', e.target.value)}
                  className={`${getFieldClass()} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="field-vehicleConfiscationDate" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Vehicle Confiscation Date
                </label>
                <input
                  id="field-vehicleConfiscationDate"
                  type="date"
                  value={values.vehicleConfiscationDate}
                  onChange={(e) => updateField('vehicleConfiscationDate', e.target.value)}
                  className={`${getFieldClass()} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="field-vehicleConfiscationAuthority" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Issuing Authority
                </label>
                <input
                  id="field-vehicleConfiscationAuthority"
                  type="text"
                  placeholder="e.g., Deputy Commissioner of P&E"
                  value={values.vehicleConfiscationAuthority}
                  onChange={(e) => updateField('vehicleConfiscationAuthority', e.target.value)}
                  className={getFieldClass()}
                />
              </div>

              <div className="md:col-span-2 lg:col-span-4">
                <label htmlFor="field-vehicleConfiscationRemarks" className="block text-[13px] font-medium text-slate-700 mb-1.5">
                  Vehicle Confiscation Remarks
                </label>
                <input
                  id="field-vehicleConfiscationRemarks"
                  type="text"
                  placeholder="Show-cause notice, owner release order, yard location, or auction details"
                  value={values.vehicleConfiscationRemarks}
                  onChange={(e) => updateField('vehicleConfiscationRemarks', e.target.value)}
                  className={getFieldClass()}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Records are stored securely in this browser&apos;s local storage. Use Backup (JSON) periodically.
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleClearOrReset}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {editingRecord ? <X className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
              <span>{editingRecord ? 'Cancel Edit' : 'Reset Form'}</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#13315C] active:bg-[#071930] border border-[#0B2545] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              <Save className="w-4 h-4 text-[#D4AF37]" />
              <span>{editingRecord ? 'Update Record' : 'Save Record'}</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}

export function recordToFormValues(record: CrimeRecord): RecordFormValues {
  const isKnownSection = (COMMON_SECTIONS_OF_LAW as readonly string[]).includes(record.sectionOfLaw);
  const isKnownProperty = (COMMON_PROPERTY_TYPES as readonly string[]).includes(record.propertyType);

  return {
    ...EMPTY_FORM_VALUES,
    crNo: record.crNo,
    date: record.date,
    time: record.time,
    reportTime: record.reportTime || '',
    sceneOfOffence: record.sceneOfOffence,
    sectionOfLawSelect: isKnownSection ? record.sectionOfLaw : CUSTOM_OPTION_VALUE,
    sectionOfLawCustom: isKnownSection ? '' : record.sectionOfLaw,

    surname: record.surname || '',
    accusedName: record.accusedName,
    swdo: record.swdo,
    ro: record.ro,
    dNo: record.dNo,
    village: record.village,
    mandal: record.mandal,
    district: record.district,
    state: record.state || 'Andhra Pradesh',
    aadharNo: record.aadharNo === '[Aadhaar Redacted]' ? '' : record.aadharNo,
    phoneNumber: record.phoneNumber,

    propertyTypeSelect: isKnownProperty ? record.propertyType : CUSTOM_OPTION_VALUE,
    propertyTypeCustom: isKnownProperty ? '' : record.propertyType,
    propertyName: record.propertyName || record.propertyType,
    quantityLts: record.quantityLts.toString(),
    ceSent: record.ceSent === 'Yes' ? 'Yes' : 'No',
    ceReceived: record.ceReceived === 'Yes' ? 'Yes' : 'No',
    seizedPropertyItems: Array.isArray(record.seizedPropertyItems)
      ? record.seizedPropertyItems.map((it) => ({
          id: it.id,
          itemName: it.itemName,
          size: it.size,
          count: it.count ? it.count.toString() : '',
          mrp: it.mrp ? it.mrp.toString() : '',
          totalPrice: it.totalPrice ? it.totalPrice.toFixed(2) : '',
        }))
      : [],

    vehicleDetails: record.vehicleDetails,

    ceNumber: record.ceNumber,
    sNo: record.sNo,
    ceDate: record.ceDate,

    complainantName: record.complainantName || '',
    complainantDesignation: record.complainantDesignation || '',
    complainantTeam: record.complainantTeam || '',
    complainantStation: record.complainantStation || '',
    complainantPhone: record.complainantPhone || '',

    registeringOfficerName: record.registeringOfficerName || '',
    registeringOfficerRank: record.registeringOfficerRank || '',
    registeringOfficerTeam: record.registeringOfficerTeam || '',
    registeringOfficerBadgeNo: record.registeringOfficerBadgeNo || '',
    registeringOfficerPhone: record.registeringOfficerPhone || '',

    confiscationStatus: record.confiscationStatus || 'Pending',
    confiscationOrderNo: record.confiscationOrderNo || '',
    confiscationDate: record.confiscationDate || '',
    confiscationAuthority: record.confiscationAuthority || '',
    confiscationRemarks: record.confiscationRemarks || '',

    vehicleConfiscationStatus: record.vehicleConfiscationStatus || 'Not Applicable',
    vehicleConfiscationOrderNo: record.vehicleConfiscationOrderNo || '',
    vehicleConfiscationDate: record.vehicleConfiscationDate || '',
    vehicleConfiscationAuthority: record.vehicleConfiscationAuthority || '',
    vehicleConfiscationRemarks: record.vehicleConfiscationRemarks || '',
  };
}
