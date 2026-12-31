import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Landmark,
  Printer,
  RotateCcw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { Header, type ActiveDashboardView } from './components/Header';
import { KpiStrip } from './components/KpiStrip';
import { RecordForm, recordToFormValues } from './components/RecordForm';
import { RecordsTable } from './components/RecordsTable';
import { RecordDetailModal } from './components/RecordDetailModal';
import { DeleteConfirmModal, RestoreConfirmModal } from './components/ConfirmDialogs';
import { PrintRegister } from './components/PrintRegister';
import { PrintChargeSheet } from './components/PrintChargeSheet';
import { ChargeSheetDashboard } from './components/ChargeSheetDashboard';
import {
  EMPTY_FORM_VALUES,
  type ChargeSheetDraft,
  type CrimeRecord,
  type RecordFilters,
  type RecordFormValues,
} from './types/record';
import { exportToCsv, exportToDoc } from './utils/export';
import {
  DEFAULT_STATION_NAME,
  exportBackupJson,
  loadChargeSheetsFromStorage,
  loadRecordsFromStorage,
  loadStationNameFromStorage,
  parseBackupJson,
  saveChargeSheetsToStorage,
  saveRecordsToStorage,
  saveStationNameToStorage,
} from './utils/storage';

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

const DEFAULT_FILTERS: RecordFilters = {
  search: '',
  year: 'ALL',
  mandal: 'ALL',
  sectionOfLaw: 'ALL',
  propertyFilter: 'ALL',
  surnameFilter: 'ALL',
  stateFilter: 'ALL',
};

export default function App() {
  const [records, setRecords] = useState<CrimeRecord[]>(() => loadRecordsFromStorage());
  const [chargeSheets, setChargeSheets] = useState<Record<string, ChargeSheetDraft>>(() =>
    loadChargeSheetsFromStorage()
  );
  const [stationName, setStationName] = useState<string>(() => loadStationNameFromStorage());
  const [activeView, setActiveView] = useState<ActiveDashboardView>('register');
  const [selectedChargeSheetRecordId, setSelectedChargeSheetRecordId] = useState<string | null>(null);
  const [filters, setFilters] = useState<RecordFilters>(DEFAULT_FILTERS);
  const [formValues, setFormValues] = useState<RecordFormValues>(EMPTY_FORM_VALUES);
  const [editingRecord, setEditingRecord] = useState<CrimeRecord | null>(null);
  const [viewingRecord, setViewingRecord] = useState<CrimeRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<CrimeRecord | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{
    records: CrimeRecord[];
    chargeSheets?: Record<string, ChargeSheetDraft>;
    stationName?: string;
  } | null>(null);
  const [printSingleRecord, setPrintSingleRecord] = useState<CrimeRecord | null>(null);
  const [printChargeSheetTarget, setPrintChargeSheetTarget] = useState<{
    draft: ChargeSheetDraft;
    record: CrimeRecord;
  } | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  useEffect(() => {
    saveRecordsToStorage(records);
  }, [records]);

  useEffect(() => {
    saveChargeSheetsToStorage(chargeSheets);
  }, [chargeSheets]);

  useEffect(() => {
    saveStationNameToStorage(stationName);
  }, [stationName]);

  useEffect(() => {
    const handleAfterPrint = () => {
      setPrintSingleRecord(null);
      setPrintChargeSheetTarget(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Derive unique sorted filter options
  const filterOptions = useMemo(() => {
    const years = new Set<string>();
    const mandals = new Set<string>();
    const sections = new Set<string>();
    const propertyCounts = new Map<string, number>();
    const surnameCounts = new Map<string, number>();
    const stateCounts = new Map<string, number>();

    for (const r of records) {
      if (r.date && /^\d{4}/.test(r.date)) {
        years.add(r.date.slice(0, 4));
      }
      if (r.mandal.trim()) mandals.add(r.mandal.trim());
      if (r.sectionOfLaw.trim()) sections.add(r.sectionOfLaw.trim());
      const propKey = (r.propertyType || r.propertyName || '').trim();
      if (propKey) {
        propertyCounts.set(propKey, (propertyCounts.get(propKey) || 0) + 1);
      }
      const surKey = (r.surname || '').trim();
      if (surKey) {
        surnameCounts.set(surKey, (surnameCounts.get(surKey) || 0) + 1);
      }
      const stateKey = (r.state || 'Andhra Pradesh').trim();
      if (stateKey) {
        stateCounts.set(stateKey, (stateCounts.get(stateKey) || 0) + 1);
      }
    }

    return {
      years: Array.from(years).sort((a, b) => b.localeCompare(a)),
      mandals: Array.from(mandals).sort((a, b) => a.localeCompare(b)),
      sections: Array.from(sections).sort((a, b) => a.localeCompare(b)),
      properties: Array.from(propertyCounts.entries()).sort((a, b) => a[0].localeCompare(b[0])),
      surnames: Array.from(surnameCounts.entries()).sort((a, b) => a[0].localeCompare(b[0])),
      states: Array.from(stateCounts.entries()).sort((a, b) => a[0].localeCompare(b[0])),
    };
  }, [records]);

  // Apply search & filters
  const filteredRecords = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return [...records]
      .filter((rec) => {
        if (filters.year !== 'ALL' && !rec.date.startsWith(filters.year)) {
          return false;
        }
        if (filters.mandal !== 'ALL' && rec.mandal.trim().toLowerCase() !== filters.mandal.toLowerCase()) {
          return false;
        }
        if (
          filters.sectionOfLaw !== 'ALL' &&
          rec.sectionOfLaw.trim().toLowerCase() !== filters.sectionOfLaw.toLowerCase()
        ) {
          return false;
        }
        if (
          filters.propertyFilter !== 'ALL' &&
          rec.propertyType.trim().toLowerCase() !== filters.propertyFilter.toLowerCase() &&
          (rec.propertyName || '').trim().toLowerCase() !== filters.propertyFilter.toLowerCase()
        ) {
          return false;
        }
        if (
          filters.surnameFilter !== 'ALL' &&
          (rec.surname || '').trim().toLowerCase() !== filters.surnameFilter.toLowerCase()
        ) {
          return false;
        }
        if (
          filters.stateFilter !== 'ALL' &&
          (rec.state || 'Andhra Pradesh').trim().toLowerCase() !== filters.stateFilter.toLowerCase()
        ) {
          return false;
        }
        if (query) {
          const haystacks = [
            rec.crNo,
            rec.surname || '',
            rec.accusedName,
            rec.village,
            rec.state || '',
            rec.ceNumber,
            rec.vehicleDetails,
            rec.propertyType,
            rec.propertyName || '',
            rec.complainantName || '',
            rec.complainantTeam || '',
            rec.registeringOfficerName || '',
            rec.registeringOfficerBadgeNo || '',
            rec.registeringOfficerTeam || '',
            rec.confiscationOrderNo || '',
            rec.confiscationStatus || '',
            rec.vehicleConfiscationOrderNo || '',
            rec.vehicleConfiscationStatus || '',
            ...(rec.seizedPropertyItems || []).flatMap((it) => [it.itemName || '', it.size || '']),
          ];
          const matches = haystacks.some((val) => val.toLowerCase().includes(query));
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [records, filters]);

  const isFiltered =
    filters.search.trim().length > 0 ||
    filters.year !== 'ALL' ||
    filters.mandal !== 'ALL' ||
    filters.sectionOfLaw !== 'ALL' ||
    filters.propertyFilter !== 'ALL' ||
    filters.surnameFilter !== 'ALL' ||
    filters.stateFilter !== 'ALL';

  const summary = useMemo(() => {
    const totalCases = filteredRecords.length;
    const totalQuantityLts = filteredRecords.reduce((sum, r) => sum + (Number(r.quantityLts) || 0), 0);
    const totalVehiclesSeized = filteredRecords.filter((r) => r.vehicleDetails.trim().length > 0).length;
    return { totalCases, totalQuantityLts, totalVehiclesSeized };
  }, [filteredRecords]);

  const existingCrNumbers = useMemo(() => records.map((r) => r.crNo), [records]);

  const scrollToSection = (id: string, focusFieldId?: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (focusFieldId) {
        window.setTimeout(() => {
          document.getElementById(focusFieldId)?.focus();
        }, 350);
      }
    }
  };

  const navigateRegisterAndScroll = (sectionId: string, focusFieldId?: string) => {
    if (activeView !== 'register') {
      setActiveView('register');
      window.setTimeout(() => {
        scrollToSection(sectionId, focusFieldId);
      }, 60);
    } else {
      scrollToSection(sectionId, focusFieldId);
    }
  };

  const handleOpenChargeSheet = (record?: CrimeRecord) => {
    if (record) {
      setSelectedChargeSheetRecordId(record.id);
    }
    setActiveView('chargesheet');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveChargeSheetDraft = (draft: ChargeSheetDraft) => {
    setChargeSheets((prev) => ({
      ...prev,
      [draft.recordId]: draft,
    }));
    showToast(`Saved Charge Sheet draft for Cr.No ${draft.crNo}.`);
  };

  const handleNewCaseClick = () => {
    setEditingRecord(null);
    setFormValues(EMPTY_FORM_VALUES);
    navigateRegisterAndScroll('entry-form-section', 'field-crNo');
  };

  const handleSaveRecord = (payload: Omit<CrimeRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    if (editingRecord) {
      setRecords((prev) =>
        prev.map((rec) =>
          rec.id === editingRecord.id
            ? { ...rec, ...payload, updatedAt: now }
            : rec
        )
      );
      showToast(`Updated record Cr.No ${payload.crNo}.`);
      setEditingRecord(null);
      setFormValues(EMPTY_FORM_VALUES);
    } else {
      const newRecord: CrimeRecord = {
        ...payload,
        id:
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `rec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: now,
        updatedAt: now,
      };
      setRecords((prev) => [newRecord, ...prev]);
      showToast(`Saved new record Cr.No ${payload.crNo}.`);
      setFormValues(EMPTY_FORM_VALUES);
      scrollToSection('register-section');
    }
  };

  const handleEditRecord = (record: CrimeRecord) => {
    setEditingRecord(record);
    setFormValues(recordToFormValues(record));
    scrollToSection('entry-form-section', 'field-crNo');
  };

  const handleCancelEdit = () => {
    setEditingRecord(null);
    setFormValues(EMPTY_FORM_VALUES);
  };

  const handleConfirmDelete = (record: CrimeRecord) => {
    setRecords((prev) => prev.filter((item) => item.id !== record.id));
    setChargeSheets((prev) => {
      if (!prev[record.id]) return prev;
      const next = { ...prev };
      delete next[record.id];
      return next;
    });
    if (editingRecord?.id === record.id) {
      setEditingRecord(null);
      setFormValues(EMPTY_FORM_VALUES);
    }
    setDeletingRecord(null);
    showToast(`Deleted record Cr.No ${record.crNo}.`);
  };

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) {
      showToast('No records available to export for the current filters.', 'error');
      return;
    }
    exportToCsv(filteredRecords, stationName);
    showToast(`Exported ${filteredRecords.length} record(s) to CSV for Google Sheets.`);
  };

  const handleExportDoc = () => {
    if (filteredRecords.length === 0) {
      showToast('No records available to generate a report.', 'error');
      return;
    }
    exportToDoc(filteredRecords, filters, stationName);
    showToast(`Downloaded formatted report (.doc) with ${filteredRecords.length} record(s).`);
  };

  const handlePrintRegister = () => {
    setPrintChargeSheetTarget(null);
    setPrintSingleRecord(null);
    window.setTimeout(() => {
      window.print();
    }, 60);
  };

  const handlePrintSingleCase = (record: CrimeRecord) => {
    setPrintChargeSheetTarget(null);
    setPrintSingleRecord(record);
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const handlePrintChargeSheet = (draft: ChargeSheetDraft, record: CrimeRecord) => {
    setPrintSingleRecord(null);
    setPrintChargeSheetTarget({ draft, record });
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleBackupJson = () => {
    exportBackupJson(records, chargeSheets, stationName);
    showToast(
      `Downloaded JSON backup (${records.length} record(s), ${Object.keys(chargeSheets).length} charge sheet draft(s)).`
    );
  };

  const handleRestoreFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseBackupJson(content);
      if (result.error) {
        showToast(result.error, 'error');
        return;
      }
      setPendingRestore({
        records: result.records,
        chargeSheets: result.chargeSheets,
        stationName: result.stationName,
      });
    };
    reader.onerror = () => {
      showToast('Failed to read the selected backup file.', 'error');
    };
    reader.readAsText(file);
  };

  const handleRestoreMerge = () => {
    if (!pendingRestore) return;
    setRecords((prev) => {
      const existingSet = new Set(prev.map((r) => r.crNo.trim().toLowerCase()));
      const additions = pendingRestore.records.filter(
        (rec) => !existingSet.has(rec.crNo.trim().toLowerCase())
      );
      showToast(
        additions.length > 0
          ? `Merged ${additions.length} new record(s) from backup.`
          : 'All backup records already exist (skipped duplicates).'
      );
      return [...additions, ...prev];
    });
    if (pendingRestore.chargeSheets) {
      setChargeSheets((prev) => ({ ...pendingRestore.chargeSheets, ...prev }));
    }
    setPendingRestore(null);
  };

  const handleRestoreReplace = () => {
    if (!pendingRestore) return;
    setRecords(pendingRestore.records);
    setChargeSheets(pendingRestore.chargeSheets ?? {});
    if (pendingRestore.stationName) {
      setStationName(pendingRestore.stationName);
    }
    setEditingRecord(null);
    setFormValues(EMPTY_FORM_VALUES);
    setPendingRestore(null);
    showToast(`Restored ${pendingRestore.records.length} record(s), replacing previous register.`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#0F1E33]">
      {/* Hidden dedicated print layouts */}
      {printChargeSheetTarget ? (
        <PrintChargeSheet
          draft={printChargeSheetTarget.draft}
          record={printChargeSheetTarget.record}
        />
      ) : (
        <PrintRegister
          records={filteredRecords}
          filters={filters}
          singleRecord={printSingleRecord}
          stationName={stationName}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-md shadow-lg border text-sm font-medium flex items-center gap-2.5 ${
            toast.tone === 'error'
              ? 'bg-red-900 text-white border-red-700'
              : 'bg-[#0B2545] text-white border-[#D4AF37]'
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${toast.tone === 'error' ? 'text-red-300' : 'text-[#D4AF37]'}`}
          />
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Masthead */}
      <Header
        activeView={activeView}
        onNavigateRegister={() => navigateRegisterAndScroll('register-section')}
        onNavigateForm={() => navigateRegisterAndScroll('entry-form-section')}
        onNavigateExports={() => navigateRegisterAndScroll('exports-toolbar')}
        onNavigateChargeSheet={() => handleOpenChargeSheet()}
        onNewCaseClick={handleNewCaseClick}
      />

      {/* Main Content */}
      <main className="no-print flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Top Station Name Selector / Config Bar */}
        <div className="bg-white border border-slate-200 rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
          <label
            htmlFor="global-station-name"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B2545] whitespace-nowrap shrink-0"
          >
            <Landmark className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>Station Name:</span>
          </label>
          <div className="flex-1 flex items-center gap-2">
            <input
              id="global-station-name"
              type="text"
              list="ap-excise-stations-list"
              placeholder="Enter Prohibition & Excise Station name (e.g., P&E Station, Chandragiri)"
              value={stationName}
              onChange={(e) => setStationName(e.target.value)}
              className="flex-1 h-9 px-3 text-sm font-medium bg-[#F8FAFC] border border-slate-300 rounded text-[#0B2545] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545] focus:bg-white transition-colors"
            />
            <datalist id="ap-excise-stations-list">
              <option value="P&E Station, Chandragiri" />
              <option value="P&E Station, Tirupati" />
              <option value="P&E Station, Chittoor" />
              <option value="P&E Station, Palamaner" />
              <option value="P&E Station, Vijayawada" />
              <option value="P&E Station, Guntur" />
              <option value="P&E Station, Visakhapatnam" />
              <option value="P&E Station, Nellore" />
              <option value="P&E Station, Kurnool" />
              <option value="P&E Station, Kadapa" />
            </datalist>
            {stationName !== DEFAULT_STATION_NAME && (
              <button
                type="button"
                onClick={() => setStationName(DEFAULT_STATION_NAME)}
                title="Reset to default station name"
                className="inline-flex items-center gap-1 px-2.5 h-9 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Default</span>
              </button>
            )}
          </div>
          <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0 hidden md:inline">
            Applied to reports, prints &amp; charge sheets
          </span>
        </div>

        {activeView === 'chargesheet' ? (
          <ChargeSheetDashboard
            records={records}
            chargeSheets={chargeSheets}
            selectedRecordId={selectedChargeSheetRecordId}
            stationName={stationName}
            onSelectRecordId={setSelectedChargeSheetRecordId}
            onSaveDraft={handleSaveChargeSheetDraft}
            onPrintDraft={handlePrintChargeSheet}
            onBackToRegister={() => setActiveView('register')}
            onNotify={showToast}
          />
        ) : (
          <>
        {/* Page Heading + Backup/Restore */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-slate-600">
              Government of Andhra Pradesh · {stationName.trim() || DEFAULT_STATION_NAME}
            </p>
            <h1
              className="mt-1 text-2xl sm:text-3xl font-bold text-[#0B2545] tracking-tight"
              style={{ fontFamily: 'var(--font-serif)', textWrap: 'balance' }}
            >
              Crime Records Management System
            </h1>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Maintain station case registers, seized contraband quantities, vehicle confiscation entries, and export reports directly for Google Sheets, Google Docs, or official print filing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleBackupJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup (JSON)</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Restore (JSON)</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreFileSelected}
              className="hidden"
              aria-hidden="true"
            />
          </div>
        </section>

        {/* Summary KPI Cards */}
        <KpiStrip
          totalCases={summary.totalCases}
          allCasesCount={records.length}
          totalQuantityLts={summary.totalQuantityLts}
          totalVehiclesSeized={summary.totalVehiclesSeized}
          isFiltered={isFiltered}
        />

        {/* Register: Search, Filters, Exports & Table */}
        <section id="register-section" aria-label="Registered crime records" className="space-y-4">
          {/* Search + Filters + Export Toolbar */}
          <div
            id="exports-toolbar"
            className="bg-white border border-slate-200 rounded-md p-4 sm:p-5 space-y-4"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* Search Bar */}
              <div className="lg:col-span-5 relative">
                <label htmlFor="register-search" className="sr-only">
                  Search crime records
                </label>
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="register-search"
                  type="search"
                  placeholder="Search Cr.No, Surname, Accused Name, Property, Village, CE No..."
                  value={filters.search}
                  onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                  className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded text-[#0F1E33] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
                />
              </div>

              {/* Filter: Year */}
              <div className="lg:col-span-2">
                <label htmlFor="filter-year" className="sr-only">
                  Filter by Year
                </label>
                <select
                  id="filter-year"
                  value={filters.year}
                  onChange={(e) => setFilters((prev) => ({ ...prev, year: e.target.value }))}
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded text-[#0F1E33] focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
                >
                  <option value="ALL">All Years</option>
                  {filterOptions.years.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter: Mandal */}
              <div className="lg:col-span-2">
                <label htmlFor="filter-mandal" className="sr-only">
                  Filter by Mandal
                </label>
                <select
                  id="filter-mandal"
                  value={filters.mandal}
                  onChange={(e) => setFilters((prev) => ({ ...prev, mandal: e.target.value }))}
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded text-[#0F1E33] focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
                >
                  <option value="ALL">All Mandals</option>
                  {filterOptions.mandals.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter: Section of Law */}
              <div className="lg:col-span-3">
                <label htmlFor="filter-section" className="sr-only">
                  Filter by Section of Law
                </label>
                <select
                  id="filter-section"
                  value={filters.sectionOfLaw}
                  onChange={(e) => setFilters((prev) => ({ ...prev, sectionOfLaw: e.target.value }))}
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded text-[#0F1E33] focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
                >
                  <option value="ALL">All Sections of Law</option>
                  {filterOptions.sections.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Export Options & Result Count */}
            <div className="pt-3 border-t border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span className="font-mono tabular-nums font-medium text-[#0B2545]">
                  {filteredRecords.length} {filteredRecords.length === 1 ? 'record' : 'records'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{isFiltered ? 'Filtered view ready for export' : 'Full station register'}</span>
                {isFiltered && (
                  <button
                    type="button"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                    className="inline-flex items-center gap-1 text-[#0B2545] hover:underline font-medium ml-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Clear filters</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-[#F4F6F9] hover:border-[#0B2545] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#1E4478]" />
                  <span>Download for Google Sheets (.csv)</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportDoc}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-[#F4F6F9] hover:border-[#0B2545] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#1E4478]" />
                  <span>Download Report for Google Docs (.doc)</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintRegister}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B2545] hover:bg-[#13315C] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Print / Save as PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Property Name Filter Tabs */}
          {filterOptions.properties.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter by property name"
              className="flex items-center gap-1.5 overflow-x-auto pb-1"
            >
              <span className="text-xs font-medium text-slate-500 mr-1.5 whitespace-nowrap shrink-0">
                Property Name:
              </span>
              <button
                type="button"
                role="tab"
                aria-selected={filters.propertyFilter === 'ALL'}
                onClick={() => setFilters((prev) => ({ ...prev, propertyFilter: 'ALL' }))}
                className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filters.propertyFilter === 'ALL'
                    ? 'bg-[#0B2545] text-white border-[#0B2545]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                All Properties ({records.length})
              </button>
              {filterOptions.properties.map(([propLabel, count]) => {
                const isActive = filters.propertyFilter === propLabel;
                return (
                  <button
                    key={propLabel}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilters((prev) => ({ ...prev, propertyFilter: propLabel }))}
                    className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#0B2545] text-white border-[#0B2545]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {propLabel} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Surname Filter Tabs */}
          {filterOptions.surnames.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter by accused surname"
              className="flex items-center gap-1.5 overflow-x-auto pb-1"
            >
              <span className="text-xs font-medium text-slate-500 mr-1.5 whitespace-nowrap shrink-0">
                Surname:
              </span>
              <button
                type="button"
                role="tab"
                aria-selected={filters.surnameFilter === 'ALL'}
                onClick={() => setFilters((prev) => ({ ...prev, surnameFilter: 'ALL' }))}
                className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filters.surnameFilter === 'ALL'
                    ? 'bg-[#0B2545] text-white border-[#0B2545]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                All Surnames ({records.length})
              </button>
              {filterOptions.surnames.map(([surLabel, count]) => {
                const isActive = filters.surnameFilter === surLabel;
                return (
                  <button
                    key={surLabel}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilters((prev) => ({ ...prev, surnameFilter: surLabel }))}
                    className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#0B2545] text-white border-[#0B2545]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {surLabel} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {/* State Filter Tabs */}
          {filterOptions.states.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter by accused state"
              className="flex items-center gap-1.5 overflow-x-auto pb-1"
            >
              <span className="text-xs font-medium text-slate-500 mr-1.5 whitespace-nowrap shrink-0">
                State:
              </span>
              <button
                type="button"
                role="tab"
                aria-selected={filters.stateFilter === 'ALL'}
                onClick={() => setFilters((prev) => ({ ...prev, stateFilter: 'ALL' }))}
                className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filters.stateFilter === 'ALL'
                    ? 'bg-[#0B2545] text-white border-[#0B2545]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                All States ({records.length})
              </button>
              {filterOptions.states.map(([stateLabel, count]) => {
                const isActive = filters.stateFilter === stateLabel;
                return (
                  <button
                    key={stateLabel}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilters((prev) => ({ ...prev, stateFilter: stateLabel }))}
                    className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#0B2545] text-white border-[#0B2545]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {stateLabel} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Data Table */}
          <RecordsTable
            records={filteredRecords}
            hasAnyRecords={records.length > 0}
            onView={(rec) => setViewingRecord(rec)}
            onEdit={handleEditRecord}
            onDelete={(rec) => setDeletingRecord(rec)}
            onPrepareChargeSheet={handleOpenChargeSheet}
            onClearFilters={() => setFilters(DEFAULT_FILTERS)}
            onFocusNewForm={handleNewCaseClick}
          />
        </section>

        {/* Full 8-Section Data Entry Form */}
        <RecordForm
          values={formValues}
          editingRecord={editingRecord}
          existingCrNumbers={existingCrNumbers}
          onChange={setFormValues}
          onSave={handleSaveRecord}
          onCancelEdit={handleCancelEdit}
          onReset={() => setFormValues(EMPTY_FORM_VALUES)}
        />
          </>
        )}
      </main>

      {/* Quiet Official Footer */}
      <footer className="no-print bg-white border-t border-slate-200 mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>{stationName.trim() || DEFAULT_STATION_NAME} · Crime Records Register</span>
          <span>Data stored locally in your browser. Export JSON backups regularly.</span>
        </div>
      </footer>

      {/* Case Details Modal */}
      <RecordDetailModal
        record={viewingRecord}
        stationName={stationName}
        onClose={() => setViewingRecord(null)}
        onEdit={handleEditRecord}
        onPrintSingle={handlePrintSingleCase}
        onPrepareChargeSheet={handleOpenChargeSheet}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        record={deletingRecord}
        onCancel={() => setDeletingRecord(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Restore JSON Confirmation Modal */}
      <RestoreConfirmModal
        pendingRecords={pendingRestore?.records ?? null}
        currentCount={records.length}
        onCancel={() => setPendingRestore(null)}
        onMerge={handleRestoreMerge}
        onReplace={handleRestoreReplace}
      />
    </div>
  );
}
