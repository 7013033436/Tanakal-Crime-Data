import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CHARGE_SHEET_STATUSES,
  type ChargeSheetDraft,
  type ChargeSheetStatus,
  type CrimeRecord,
  type WitnessEntry,
} from '../types/record';
import {
  DEFAULT_CHECKLIST_FORMS,
  buildAccusedAddress,
  buildAccusedFullName,
  buildBriefFacts,
  buildConfiscationSummary,
  buildEvidenceSummary,
  buildJurisdictionLine,
  buildWitnessRoleSummary,
  generateChargeSheetDraft,
} from '../utils/chargeSheet';
import { exportChargeSheetDocx } from '../utils/chargeSheetDocx';
import {
  formatCurrencyInr,
  formatDateDisplay,
  formatQuantity,
  getPropertyTotals,
  maskAadhaarDisplay,
} from '../utils/export';

interface ChargeSheetDashboardProps {
  records: CrimeRecord[];
  chargeSheets: Record<string, ChargeSheetDraft>;
  selectedRecordId: string | null;
  stationName?: string;
  onSelectRecordId: (id: string | null) => void;
  onSaveDraft: (draft: ChargeSheetDraft) => void;
  onPrintDraft: (draft: ChargeSheetDraft, record: CrimeRecord) => void;
  onBackToRegister: () => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

type QueueFilter = 'ALL' | 'NOT_STARTED' | ChargeSheetStatus;

const inputClass =
  'w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded text-[#0F1E33] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545] transition-colors';

const textareaClass =
  'w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded text-[#0F1E33] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545] transition-colors leading-relaxed';

export function ChargeSheetDashboard({
  records,
  chargeSheets,
  selectedRecordId,
  stationName,
  onSelectRecordId,
  onSaveDraft,
  onPrintDraft,
  onBackToRegister,
  onNotify,
}: ChargeSheetDashboardProps) {
  const [queueSearch, setQueueSearch] = useState('');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('ALL');
  const [activeDraft, setActiveDraft] = useState<ChargeSheetDraft | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);

  const sortedRecords = useMemo(
    () =>
      [...records].sort(
        (a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || '')
      ),
    [records]
  );

  // Auto-select first record when entering dashboard if none selected
  useEffect(() => {
    if (!selectedRecordId && sortedRecords.length > 0) {
      onSelectRecordId(sortedRecords[0].id);
    } else if (selectedRecordId && !sortedRecords.some((r) => r.id === selectedRecordId)) {
      onSelectRecordId(sortedRecords[0]?.id ?? null);
    }
  }, [selectedRecordId, sortedRecords, onSelectRecordId]);

  const selectedRecord = useMemo(
    () => sortedRecords.find((r) => r.id === selectedRecordId) ?? null,
    [sortedRecords, selectedRecordId]
  );

  // Load saved draft or auto-generate fresh draft whenever selected record changes
  useEffect(() => {
    if (!selectedRecord) {
      setActiveDraft(null);
      setHasUnsavedChanges(false);
      return;
    }
    const existing = chargeSheets[selectedRecord.id];
    setActiveDraft(
      existing
        ? { ...existing, witnesses: existing.witnesses.map((w) => ({ ...w })) }
        : generateChargeSheetDraft(selectedRecord, stationName)
    );
    setHasUnsavedChanges(false);
  }, [selectedRecord, chargeSheets, stationName]);

  // Dashboard Summary KPIs
  const metrics = useMemo(() => {
    let draftsCount = 0;
    let readyCount = 0;
    let filedCount = 0;
    let notStartedCount = 0;

    for (const r of records) {
      const sheet = chargeSheets[r.id];
      if (!sheet) {
        notStartedCount += 1;
      } else if (sheet.status === 'Filed in Court') {
        filedCount += 1;
      } else if (sheet.status === 'Ready for Filing') {
        readyCount += 1;
      } else {
        draftsCount += 1;
      }
    }

    return {
      notStartedCount,
      inProgressCount: draftsCount + readyCount,
      filedCount,
      readyCount,
    };
  }, [records, chargeSheets]);

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return sortedRecords.filter((rec) => {
      const sheet = chargeSheets[rec.id];
      if (queueFilter === 'NOT_STARTED' && sheet) return false;
      if (
        queueFilter !== 'ALL' &&
        queueFilter !== 'NOT_STARTED' &&
        (!sheet || sheet.status !== queueFilter)
      ) {
        return false;
      }
      if (q) {
        const name = buildAccusedFullName(rec).toLowerCase();
        const hay = [rec.crNo, name, rec.sectionOfLaw, rec.village, sheet?.chargeSheetNo || ''];
        return hay.some((v) => v.toLowerCase().includes(q));
      }
      return true;
    });
  }, [sortedRecords, chargeSheets, queueSearch, queueFilter]);

  const updateDraftField = <K extends keyof ChargeSheetDraft>(key: K, value: ChargeSheetDraft[K]) => {
    setActiveDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
    setHasUnsavedChanges(true);
  };

  const handleSyncFromCrimeRecord = () => {
    if (!selectedRecord || !activeDraft) return;
    setActiveDraft({
      ...activeDraft,
      crNo: selectedRecord.crNo,
      investigatingOfficer: selectedRecord.registeringOfficerName || activeDraft.investigatingOfficer,
      investigatingOfficerRank: selectedRecord.registeringOfficerRank || activeDraft.investigatingOfficerRank,
      jurisdictionLine: buildJurisdictionLine(selectedRecord),
      witnessRoleSummary: buildWitnessRoleSummary(selectedRecord, activeDraft.witnesses),
      briefFacts: buildBriefFacts(selectedRecord),
      evidenceDetails: buildEvidenceSummary(selectedRecord),
      confiscationSummary: buildConfiscationSummary(selectedRecord),
    });
    setHasUnsavedChanges(true);
    onNotify(`Synced latest crime details for Cr.No ${selectedRecord.crNo}.`);
  };

  const handleAddWitness = () => {
    if (!activeDraft) return;
    const nextIndex = activeDraft.witnesses.length + 1;
    const newWitness: WitnessEntry = {
      id: `w-${Date.now()}-${nextIndex}`,
      lwNo: `LW-${nextIndex}`,
      name: '',
      designationOrAddress: '',
      factsToProve: '',
    };
    updateDraftField('witnesses', [...activeDraft.witnesses, newWitness]);
  };

  const handleUpdateWitness = (id: string, field: keyof WitnessEntry, value: string) => {
    if (!activeDraft) return;
    updateDraftField(
      'witnesses',
      activeDraft.witnesses.map((w) => (w.id === id ? { ...w, [field]: value } : w))
    );
  };

  const handleRemoveWitness = (id: string) => {
    if (!activeDraft) return;
    const remaining = activeDraft.witnesses
      .filter((w) => w.id !== id)
      .map((w, idx) => ({ ...w, lwNo: `LW-${idx + 1}` }));
    updateDraftField('witnesses', remaining);
  };

  const handleSave = () => {
    if (!activeDraft || !selectedRecord) return;
    const saved: ChargeSheetDraft = {
      ...activeDraft,
      crNo: selectedRecord.crNo,
      updatedAt: new Date().toISOString(),
    };
    onSaveDraft(saved);
    setActiveDraft(saved);
    setHasUnsavedChanges(false);
  };

  const handleExportDocx = async () => {
    if (!activeDraft || !selectedRecord || isExportingDocx) return;
    setIsExportingDocx(true);
    try {
      await exportChargeSheetDocx(activeDraft, selectedRecord);
      onNotify(`Downloaded 5-page Charge Sheet (.docx) for Cr.No ${selectedRecord.crNo}.`);
    } catch {
      onNotify('Failed to generate Charge Sheet .docx file.', 'error');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handlePrint = () => {
    if (!activeDraft || !selectedRecord) return;
    onPrintDraft(activeDraft, selectedRecord);
  };

  if (records.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-slate-600">
              Government of Andhra Pradesh · Prohibition &amp; Excise Department
            </p>
            <h1
              className="mt-1 text-2xl sm:text-3xl font-bold text-[#0B2545] tracking-tight"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Charge Sheet Preparation Dashboard
            </h1>
          </div>
          <button
            type="button"
            onClick={onBackToRegister}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Register</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-md py-16 px-6 text-center">
          <div className="w-11 h-11 rounded-md bg-slate-100 text-[#0B2545] mx-auto flex items-center justify-center mb-3">
            <FilePlus2 className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-[#0B2545]">No crime records available yet</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            Add a case in the Crime Records Register first, then return here to auto-generate and finalize its Charge Sheet.
          </p>
          <button
            type="button"
            onClick={onBackToRegister}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#13315C] rounded cursor-pointer"
          >
            <span>Go to Records Register</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-600">
            Government of Andhra Pradesh · Prohibition &amp; Excise Department
          </p>
          <h1
            className="mt-1 text-2xl sm:text-3xl font-bold text-[#0B2545] tracking-tight"
            style={{ fontFamily: 'var(--font-serif)', textWrap: 'balance' }}
          >
            Charge Sheet Preparation Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Prepare, review, and export court-ready Charge Sheets auto-populated directly from registered Crime Details, seized property, CE proceedings, complainant, and officer records.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToRegister}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Records Register</span>
        </button>
      </section>

      {/* Charge Sheet KPI Summary */}
      <section aria-label="Charge sheet status metrics" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <div className="bg-white border border-slate-200 rounded-md p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-slate-600">Pending Preparation</p>
            <p className="mt-2 text-3xl font-semibold text-[#0B2545] font-mono tabular-nums tracking-tight">
              {metrics.notStartedCount}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">Registered cases without a saved draft</p>
          </div>
          <div className="w-10 h-10 rounded-md bg-slate-100 text-[#0B2545] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-slate-600">Drafts / Ready for Filing</p>
            <p className="mt-2 text-3xl font-semibold text-[#0B2545] font-mono tabular-nums tracking-tight">
              {metrics.inProgressCount}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              {metrics.readyCount} marked Ready for Filing
            </p>
          </div>
          <div className="w-10 h-10 rounded-md bg-[#D4AF37]/15 text-[#7A5E0B] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-slate-600">Filed in Court</p>
            <p className="mt-2 text-3xl font-semibold text-[#0B2545] font-mono tabular-nums tracking-tight">
              {metrics.filedCount}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">Completed final reports submitted</p>
          </div>
          <div className="w-10 h-10 rounded-md bg-[#0B2545]/6 text-[#0B2545] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Case Queue */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="px-4 py-3.5 bg-[#0B2545] text-white border-b-2 border-[#D4AF37]">
            <h2 className="text-sm font-semibold">Select Crime Case</h2>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {sortedRecords.length} total cases available for drafting
            </p>
          </div>

          <div className="p-3 border-b border-slate-200 space-y-2.5 bg-[#F8FAFC]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="Search Cr.No, accused, section..."
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                className="w-full h-9 pl-8 pr-2.5 text-xs bg-white border border-slate-300 rounded text-[#0F1E33] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ['ALL', 'All'],
                  ['NOT_STARTED', 'Pending'],
                  ['Draft', 'Draft'],
                  ['Ready for Filing', 'Ready'],
                  ['Filed in Court', 'Filed'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setQueueFilter(key)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    queueFilter === key
                      ? 'bg-[#0B2545] text-white border-[#0B2545]'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200 max-h-[620px] overflow-y-auto">
            {filteredQueue.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No cases match this queue filter.
              </div>
            ) : (
              filteredQueue.map((rec) => {
                const isSelected = rec.id === selectedRecordId;
                const sheet = chargeSheets[rec.id];
                const statusLabel = sheet ? sheet.status : 'Not Started';

                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onSelectRecordId(rec.id)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0B2545]/6 ring-1 ring-inset ring-[#0B2545]/25'
                        : 'hover:bg-[#F4F6F9]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-sm font-semibold text-[#0B2545] tabular-nums">
                        Cr.No {rec.crNo}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {formatDateDisplay(rec.date)}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-[#0F1E33] mt-0.5 truncate">
                      {buildAccusedFullName(rec)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                      <span>{statusLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{rec.sectionOfLaw}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right: Charge Sheet Preparation Editor */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-md overflow-hidden">
          {!selectedRecord || !activeDraft ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Select a case from the left list to prepare its Charge Sheet.
            </div>
          ) : (
            <>
              {/* Editor Header */}
              <div className="px-5 sm:px-6 py-4 bg-[#0B2545] text-white border-b-2 border-[#D4AF37] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    className="text-lg font-semibold text-white"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    Charge Sheet — Cr.No {selectedRecord.crNo}
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {chargeSheets[selectedRecord.id]
                      ? `Last saved draft · ${formatDateDisplay(chargeSheets[selectedRecord.id].updatedAt.slice(0, 10))}`
                      : 'Auto-generated template from Crime Record (not saved yet)'}
                    {hasUnsavedChanges ? ' · Unsaved edits' : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSyncFromCrimeRecord}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B2545] bg-[#D4AF37] hover:bg-[#E2BF4E] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync from Crime Record</span>
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-6">
                {/* Auto-linked Crime Record Summary */}
                <div className="bg-[#F4F6F9] border border-slate-200 rounded p-4">
                  <div className="text-xs font-semibold text-[#0B2545] mb-2">
                    Linked Crime Record Summary (read-only snapshot)
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2 text-xs">
                    <div>
                      <dt className="text-slate-500">Accused</dt>
                      <dd className="font-medium text-[#0F1E33]">
                        {buildAccusedFullName(selectedRecord)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Aadhaar / Phone</dt>
                      <dd className="font-mono text-[#0F1E33]">
                        {maskAadhaarDisplay(selectedRecord.aadharNo)} · {selectedRecord.phoneNumber || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Section of Law</dt>
                      <dd className="font-medium text-[#0F1E33]">{selectedRecord.sectionOfLaw}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Seized Property</dt>
                      <dd className="font-medium text-[#0F1E33]">
                        {selectedRecord.propertyName || selectedRecord.propertyType} ({formatQuantity(selectedRecord.quantityLts)} Lts)
                        {(() => {
                          const pt = getPropertyTotals(selectedRecord.seizedPropertyItems);
                          return pt.totalCount > 0 || pt.totalValue > 0 ? (
                            <span className="block font-mono text-[11px] text-[#0B2545]">
                              {pt.totalCount} pcs · {formatCurrencyInr(pt.totalValue)}
                            </span>
                          ) : null;
                        })()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">CE &amp; Confiscation</dt>
                      <dd className="font-medium text-[#0F1E33]">
                        {selectedRecord.ceNumber || 'CE Pending'} · {selectedRecord.confiscationStatus || 'Pending'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Complainant / Reg. Officer</dt>
                      <dd className="font-medium text-[#0F1E33]">
                        {selectedRecord.complainantName || '—'} / {selectedRecord.registeringOfficerName || '—'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <dt className="text-slate-500">Address &amp; Scene of Offence</dt>
                      <dd className="text-[#0F1E33]">
                        {buildAccusedAddress(selectedRecord) || '—'} — Scene: {selectedRecord.sceneOfOffence || '—'}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Filing & Court Details */}
                <div>
                  <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
                    Court &amp; Charge Sheet Particulars
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="cs-status" className="block text-xs font-medium text-slate-700 mb-1">
                        Status
                      </label>
                      <select
                        id="cs-status"
                        value={activeDraft.status}
                        onChange={(e) => updateDraftField('status', e.target.value as ChargeSheetStatus)}
                        className={inputClass}
                      >
                        {CHARGE_SHEET_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="cs-no" className="block text-xs font-medium text-slate-700 mb-1">
                        Charge Sheet No.
                      </label>
                      <input
                        id="cs-no"
                        type="text"
                        value={activeDraft.chargeSheetNo}
                        onChange={(e) => updateDraftField('chargeSheetNo', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label htmlFor="cs-date" className="block text-xs font-medium text-slate-700 mb-1">
                        Filing / Prepared Date
                      </label>
                      <input
                        id="cs-date"
                        type="date"
                        value={activeDraft.filingDate}
                        onChange={(e) => updateDraftField('filingDate', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="cs-court" className="block text-xs font-medium text-slate-700 mb-1">
                        Court Name
                      </label>
                      <input
                        id="cs-court"
                        type="text"
                        value={activeDraft.courtName}
                        onChange={(e) => updateDraftField('courtName', e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="cs-cc" className="block text-xs font-medium text-slate-700 mb-1">
                        CC / Case No. (Court)
                      </label>
                      <input
                        id="cs-cc"
                        type="text"
                        value={activeDraft.ccNumber}
                        onChange={(e) => updateDraftField('ccNumber', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label htmlFor="cs-station" className="block text-xs font-medium text-slate-700 mb-1">
                        Station Name
                      </label>
                      <input
                        id="cs-station"
                        type="text"
                        value={activeDraft.stationName}
                        onChange={(e) => updateDraftField('stationName', e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="cs-io" className="block text-xs font-medium text-slate-700 mb-1">
                        Investigating Officer
                      </label>
                      <input
                        id="cs-io"
                        type="text"
                        value={activeDraft.investigatingOfficer}
                        onChange={(e) => updateDraftField('investigatingOfficer', e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="cs-io-rank" className="block text-xs font-medium text-slate-700 mb-1">
                        IO Rank / Designation
                      </label>
                      <input
                        id="cs-io-rank"
                        type="text"
                        value={activeDraft.investigatingOfficerRank}
                        onChange={(e) => updateDraftField('investigatingOfficerRank', e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="cs-accused-age" className="block text-xs font-medium text-slate-700 mb-1">
                        Accused Age
                      </label>
                      <input
                        id="cs-accused-age"
                        type="text"
                        placeholder="e.g., 47 yrs"
                        value={activeDraft.accusedAge || ''}
                        onChange={(e) => updateDraftField('accusedAge', e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="cs-bail-status" className="block text-xs font-medium text-slate-700 mb-1">
                        Bail / Custody Status
                      </label>
                      <input
                        id="cs-bail-status"
                        type="text"
                        placeholder="e.g., On Bail. / Judicial Custody"
                        value={activeDraft.bailStatus ?? 'On Bail.'}
                        onChange={(e) => updateDraftField('bailStatus', e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="cs-num-accused" className="block text-xs font-medium text-slate-700 mb-1">
                        Number of Accused
                      </label>
                      <input
                        id="cs-num-accused"
                        type="text"
                        placeholder="e.g., 01"
                        value={activeDraft.numberOfAccused ?? '01'}
                        onChange={(e) => updateDraftField('numberOfAccused', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <label htmlFor="cs-magistrate-title" className="block text-xs font-medium text-slate-700 mb-1">
                        Magistrate Signature Title (Page 5)
                      </label>
                      <textarea
                        id="cs-magistrate-title"
                        rows={2}
                        placeholder="Addl. Judicial Magistrate of First Class,&#10;KADIRI."
                        value={activeDraft.magistrateTitle || ''}
                        onChange={(e) => updateDraftField('magistrateTitle', e.target.value)}
                        className={textareaClass}
                      />
                    </div>
                  </div>
                </div>

                {/* Brief Facts */}
                <div>
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 mb-3">
                    <h3 className="text-sm font-semibold text-[#0B2545]">Brief Facts of the Case</h3>
                    <button
                      type="button"
                      onClick={() => {
                        updateDraftField('briefFacts', buildBriefFacts(selectedRecord));
                        onNotify('Regenerated Brief Facts from Crime Record.');
                      }}
                      className="text-xs font-medium text-[#0B2545] hover:underline cursor-pointer"
                    >
                      Regenerate from case details
                    </button>
                  </div>
                  <textarea
                    rows={7}
                    value={activeDraft.briefFacts}
                    onChange={(e) => updateDraftField('briefFacts', e.target.value)}
                    className={textareaClass}
                  />
                </div>

                {/* Jurisdiction & Witness Role Summary (Page 1) */}
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label htmlFor="cs-jurisdiction" className="block text-xs font-medium text-slate-700 mb-1">
                      Jurisdiction Paragraph (Page 1)
                    </label>
                    <textarea
                      id="cs-jurisdiction"
                      rows={2}
                      value={activeDraft.jurisdictionLine ?? buildJurisdictionLine(selectedRecord)}
                      onChange={(e) => updateDraftField('jurisdictionLine', e.target.value)}
                      className={textareaClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="cs-witness-summary" className="block text-xs font-medium text-slate-700 mb-1">
                      Witness Roles Summary Paragraph (Page 1)
                    </label>
                    <textarea
                      id="cs-witness-summary"
                      rows={2}
                      value={activeDraft.witnessRoleSummary ?? buildWitnessRoleSummary(selectedRecord, activeDraft.witnesses)}
                      onChange={(e) => updateDraftField('witnessRoleSummary', e.target.value)}
                      className={textareaClass}
                    />
                  </div>
                </div>

                {/* Evidence, CE Opinion & Confiscation Summary */}
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label htmlFor="cs-ce-opinion" className="block text-xs font-medium text-slate-700 mb-1">
                      Chemical Examiner (CE) Analysis Paragraph (Page 2)
                    </label>
                    <textarea
                      id="cs-ce-opinion"
                      rows={2}
                      value={activeDraft.ceResultSummary}
                      onChange={(e) => updateDraftField('ceResultSummary', e.target.value)}
                      className={textareaClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="cs-confiscation-summary" className="block text-xs font-medium text-slate-700 mb-1">
                      Property Destruction / Vehicle Confiscation Paragraph (Page 2)
                    </label>
                    <textarea
                      id="cs-confiscation-summary"
                      rows={2}
                      value={activeDraft.confiscationSummary ?? buildConfiscationSummary(selectedRecord)}
                      onChange={(e) => updateDraftField('confiscationSummary', e.target.value)}
                      className={textareaClass}
                    />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
                      Internal Evidence Notes (optional reference)
                    </h3>
                    <textarea
                      rows={3}
                      value={activeDraft.evidenceDetails}
                      onChange={(e) => updateDraftField('evidenceDetails', e.target.value)}
                      className={textareaClass}
                    />
                  </div>
                </div>

                {/* Witness List */}
                <div>
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 mb-3">
                    <h3 className="text-sm font-semibold text-[#0B2545]">
                      List of Witnesses ({activeDraft.witnesses.length})
                    </h3>
                    <button
                      type="button"
                      onClick={handleAddWitness}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Witness</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {activeDraft.witnesses.map((w) => (
                      <div
                        key={w.id}
                        className="p-3 bg-[#F8FAFC] border border-slate-200 rounded grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start"
                      >
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">LW No.</label>
                          <input
                            type="text"
                            value={w.lwNo}
                            onChange={(e) => handleUpdateWitness(w.id, 'lwNo', e.target.value)}
                            className="w-full h-9 px-2 text-xs font-mono bg-white border border-slate-300 rounded"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">Witness Name</label>
                          <input
                            type="text"
                            placeholder="Full name"
                            value={w.name}
                            onChange={(e) => handleUpdateWitness(w.id, 'name', e.target.value)}
                            className="w-full h-9 px-2 text-xs bg-white border border-slate-300 rounded"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Designation / Address
                          </label>
                          <input
                            type="text"
                            placeholder="Rank, village, or address"
                            value={w.designationOrAddress}
                            onChange={(e) => handleUpdateWitness(w.id, 'designationOrAddress', e.target.value)}
                            className="w-full h-9 px-2 text-xs bg-white border border-slate-300 rounded"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">Facts to Prove</label>
                          <input
                            type="text"
                            placeholder="Points witness speaks to"
                            value={w.factsToProve}
                            onChange={(e) => handleUpdateWitness(w.id, 'factsToProve', e.target.value)}
                            className="w-full h-9 px-2 text-xs bg-white border border-slate-300 rounded"
                          />
                        </div>
                        <div className="md:col-span-1 flex md:justify-end md:pt-5">
                          <button
                            type="button"
                            onClick={() => handleRemoveWitness(w.id)}
                            aria-label={`Remove ${w.lwNo}`}
                            className="p-2 text-red-700 hover:bg-red-50 border border-red-200 bg-white rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Prayer */}
                <div>
                  <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
                    Prayer (Page 2 — U/s. 193 BNSS)
                  </h3>
                  <textarea
                    rows={3}
                    value={activeDraft.prayerText}
                    onChange={(e) => updateDraftField('prayerText', e.target.value)}
                    className={textareaClass}
                  />
                </div>

                {/* Page 4 & 5 Form & Checklist Details */}
                <div>
                  <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
                    Court Form (Page 4) &amp; Check List Details (Page 5)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="cs-sent-trial" className="block text-xs font-medium text-slate-700 mb-1">
                        Accused Sent Up for Trial (Row 3)
                      </label>
                      <input
                        id="cs-sent-trial"
                        type="text"
                        value={activeDraft.accusedSentForTrial ?? '-do-'}
                        onChange={(e) => updateDraftField('accusedSentForTrial', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="cs-remand-warrants" className="block text-xs font-medium text-slate-700 mb-1">
                        Remand Warrants / Bail Bonds (Check List #8)
                      </label>
                      <input
                        id="cs-remand-warrants"
                        type="text"
                        value={activeDraft.remandWarrants ?? '--------'}
                        onChange={(e) => updateDraftField('remandWarrants', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="cs-fir-cd" className="block text-xs font-medium text-slate-700 mb-1">
                        FIR, Part-I C.D. &amp; Remand Report (Check List #6)
                      </label>
                      <input
                        id="cs-fir-cd"
                        type="text"
                        value={activeDraft.firCdNote ?? 'Filed F.I.R. with Part-1 C.Ds and other files.'}
                        onChange={(e) => updateDraftField('firCdNote', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="cs-docs-copies" className="block text-xs font-medium text-slate-700 mb-1">
                        Documents Copies for Accused (Check List #10)
                      </label>
                      <input
                        id="cs-docs-copies"
                        type="text"
                        value={activeDraft.documentsCopiesNote ?? 'Accused Copies files'}
                        onChange={(e) => updateDraftField('documentsCopiesNote', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="cs-checklist-forms" className="block text-xs font-medium text-slate-700 mb-1">
                        Enclosed Forms / Certificates / Reports (Check List #11 — one per line)
                      </label>
                      <textarea
                        id="cs-checklist-forms"
                        rows={4}
                        value={(activeDraft.checklistForms ?? [...DEFAULT_CHECKLIST_FORMS]).join('\n')}
                        onChange={(e) =>
                          updateDraftField(
                            'checklistForms',
                            e.target.value.split('\n').filter((line) => line.trim().length > 0)
                          )
                        }
                        className={`${textareaClass} font-mono text-xs`}
                      />
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportDocx}
                      disabled={isExportingDocx}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2545] bg-[#F8F1DA] border border-[#D4AF37] rounded hover:bg-[#F2E5BC] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#0B2545]" />
                      <span>{isExportingDocx ? 'Generating .docx...' : 'Download Charge Sheet (.docx)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-slate-50 hover:border-[#0B2545] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#1E4478]" />
                      <span>Print 5-Page Charge Sheet</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleSave}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#13315C] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="w-4 h-4 text-[#D4AF37]" />
                    <span>Save Charge Sheet Draft</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
