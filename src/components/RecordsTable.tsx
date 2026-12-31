import { Eye, FilePlus2, FileText, Pencil, SearchX, Trash2 } from 'lucide-react';
import type { CrimeRecord } from '../types/record';
import { formatCurrencyInr, formatDateDisplay, formatQuantity, getPropertyTotals } from '../utils/export';

interface RecordsTableProps {
  records: CrimeRecord[];
  hasAnyRecords: boolean;
  onView: (record: CrimeRecord) => void;
  onEdit: (record: CrimeRecord) => void;
  onDelete: (record: CrimeRecord) => void;
  onPrepareChargeSheet: (record: CrimeRecord) => void;
  onClearFilters: () => void;
  onFocusNewForm: () => void;
}

export function RecordsTable({
  records,
  hasAnyRecords,
  onView,
  onEdit,
  onDelete,
  onPrepareChargeSheet,
  onClearFilters,
  onFocusNewForm,
}: RecordsTableProps) {
  if (!hasAnyRecords) {
    return (
      <div className="bg-white border border-slate-200 rounded-md py-14 px-6 text-center">
        <div className="w-11 h-11 rounded-md bg-slate-100 text-[#0B2545] mx-auto flex items-center justify-center mb-3">
          <FilePlus2 className="w-5 h-5" />
        </div>
        <h3 className="text-base font-semibold text-[#0B2545]">No crime records stored yet</h3>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          Add your first Prohibition &amp; Excise case using the Data Entry Form below or restore an existing JSON backup.
        </p>
        <button
          type="button"
          onClick={onFocusNewForm}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#13315C] rounded transition-colors cursor-pointer"
        >
          <span>Add First Case</span>
        </button>
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-md py-12 px-6 text-center">
        <div className="w-11 h-11 rounded-md bg-slate-100 text-slate-600 mx-auto flex items-center justify-center mb-3">
          <SearchX className="w-5 h-5" />
        </div>
        <h3 className="text-base font-semibold text-[#0B2545]">No matching records found</h3>
        <p className="text-sm text-slate-600 mt-1">
          Try adjusting your search query or clearing the Year, Mandal, or Section of Law filters.
        </p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0B2545] bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer"
        >
          <span>Clear All Filters</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1040px]">
          <thead>
            <tr className="bg-[#0B2545] text-white text-xs font-semibold tracking-wide">
              <th className="py-3 px-4 whitespace-nowrap">Cr.No &amp; Date</th>
              <th className="py-3 px-4 whitespace-nowrap">Section of Law</th>
              <th className="py-3 px-4 whitespace-nowrap">Accused &amp; Residence</th>
              <th className="py-3 px-4 whitespace-nowrap">Property Name</th>
              <th className="py-3 px-4 whitespace-nowrap text-right">Qty (Lts)</th>
              <th className="py-3 px-4 whitespace-nowrap">Vehicle Seized</th>
              <th className="py-3 px-4 whitespace-nowrap">CE &amp; Confiscation</th>
              <th className="py-3 px-4 whitespace-nowrap text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {records.map((rec) => {
              const locationLine = [rec.village, rec.mandal, rec.district, rec.state].filter(Boolean).join(' · ');
              const propTotals = getPropertyTotals(rec.seizedPropertyItems);
              const itemCountRows = rec.seizedPropertyItems?.length || 0;

              return (
                <tr key={rec.id} className="hover:bg-[#F4F6F9] transition-colors align-top">
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="font-mono font-semibold text-[#0B2545] tabular-nums">{rec.crNo}</div>
                    <div className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                      {formatDateDisplay(rec.date)}
                      {rec.time ? ` · ${rec.time}` : ''}
                    </div>
                    {rec.reportTime && (
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        Report: {rec.reportTime}
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-4 max-w-[210px]">
                    <div className="font-medium text-[#0F1E33] leading-snug">{rec.sectionOfLaw}</div>
                    <div className="text-xs text-slate-600 mt-0.5 truncate" title={rec.sceneOfOffence}>
                      {rec.sceneOfOffence}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 max-w-[230px]">
                    <div className="font-medium text-[#0F1E33] leading-snug">
                      {rec.surname ? `${rec.surname} ` : ''}
                      {rec.accusedName}
                    </div>
                    {rec.swdo && <div className="text-xs text-slate-600 mt-0.5">{rec.swdo}</div>}
                    <div className="text-xs text-slate-500 mt-0.5 truncate" title={locationLine}>
                      {locationLine || '—'}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 max-w-[210px]">
                    <div className="font-medium text-[#0F1E33] leading-snug">
                      {rec.propertyName || rec.propertyType}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{rec.propertyType}</div>
                    {itemCountRows > 0 && (
                      <div className="text-[11px] text-[#0B2545] font-mono tabular-nums mt-0.5">
                        {itemCountRows} {itemCountRows === 1 ? 'item' : 'items'} · {propTotals.totalCount.toLocaleString('en-IN')} pcs
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="font-mono font-semibold text-[#0B2545] tabular-nums">
                      {formatQuantity(rec.quantityLts)}{' '}
                      <span className="font-sans text-xs font-normal text-slate-500">Lts</span>
                    </div>
                    {propTotals.totalValue > 0 && (
                      <div className="font-mono text-[11px] text-slate-600 tabular-nums mt-0.5">
                        {formatCurrencyInr(propTotals.totalValue)}
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-4 max-w-[180px]">
                    {rec.vehicleDetails ? (
                      <>
                        <div className="text-xs text-[#0F1E33] leading-snug font-medium">
                          {rec.vehicleDetails}
                        </div>
                        {rec.vehicleConfiscationStatus && rec.vehicleConfiscationStatus !== 'Not Applicable' && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {rec.vehicleConfiscationStatus}
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-slate-400">None</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {rec.ceNumber ? (
                      <>
                        <div className="font-mono text-xs font-semibold text-[#0F1E33] tabular-nums">
                          {rec.ceNumber}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          {rec.sNo ? `S.No ${rec.sNo}` : ''}
                          {rec.sNo && rec.ceDate ? ' · ' : ''}
                          {rec.ceDate ? formatDateDisplay(rec.ceDate) : ''}
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-slate-400">CE Pending</span>
                    )}
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Sent: {rec.ceSent || 'No'} · Recd: {rec.ceReceived || 'No'}
                    </div>
                    <div className="text-xs text-[#0B2545] font-medium mt-0.5">
                      {rec.confiscationStatus || 'Pending'}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onView(rec)}
                        title="View case details"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(rec)}
                        title="Edit case record"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onPrepareChargeSheet(rec)}
                        title="Prepare Charge Sheet for this case"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0B2545] bg-[#F8F1DA] border border-[#D4AF37]/70 rounded hover:bg-[#F2E5BC] transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Charge Sheet</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(rec)}
                        title="Delete case record"
                        aria-label={`Delete Cr.No ${rec.crNo}`}
                        className="inline-flex items-center justify-center p-1.5 text-red-700 bg-white border border-red-200 rounded hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
  );
}
