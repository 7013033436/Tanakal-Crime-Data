import { useEffect } from 'react';
import { FileText, Pencil, Printer, X } from 'lucide-react';
import type { CrimeRecord } from '../types/record';
import {
  formatCurrencyInr,
  formatDateDisplay,
  formatQuantity,
  getPropertyTotals,
  maskAadhaarDisplay,
} from '../utils/export';
import { DEFAULT_STATION_NAME } from '../utils/storage';

interface RecordDetailModalProps {
  record: CrimeRecord | null;
  stationName?: string;
  onClose: () => void;
  onEdit: (record: CrimeRecord) => void;
  onPrintSingle: (record: CrimeRecord) => void;
  onPrepareChargeSheet: (record: CrimeRecord) => void;
}

function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className={`mt-0.5 text-sm font-medium text-[#0F1E33] break-words ${mono ? 'font-mono tabular-nums' : ''}`}>
        {value || '—'}
      </dd>
    </div>
  );
}

export function RecordDetailModal({
  record,
  stationName,
  onClose,
  onEdit,
  onPrintSingle,
  onPrepareChargeSheet,
}: RecordDetailModalProps) {
  useEffect(() => {
    if (!record) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [record, onClose]);

  if (!record) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071930]/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-detail-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-3xl max-h-[90vh] rounded-md border border-slate-300 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#0B2545] text-white border-b-2 border-[#D4AF37] flex items-start justify-between gap-4 shrink-0">
          <div>
            <p className="text-xs text-[#F8F1DA]">{stationName?.trim() || DEFAULT_STATION_NAME}</p>
            <h2
              id="case-detail-title"
              className="text-xl font-semibold mt-0.5 text-white"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Case Record Sheet — Cr.No {record.crNo}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close case details"
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Details */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Section 1 */}
          <div>
            <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
              Section 1: Case Information
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <DetailRow label="Cr.No" value={record.crNo} mono />
              <DetailRow label="Date" value={formatDateDisplay(record.date)} mono />
              <DetailRow label="Time" value={record.time || '—'} mono />
              <DetailRow label="Report Time" value={record.reportTime || '—'} mono />
              <div className="sm:col-span-4">
                <DetailRow label="Section of Law" value={record.sectionOfLaw} />
              </div>
              <div className="sm:col-span-4">
                <DetailRow label="Scene of Offence" value={record.sceneOfOffence} />
              </div>
            </dl>
          </div>

          {/* Section 2 */}
          <div>
            <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
              Section 2: Accused Details
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <DetailRow label="Surname" value={record.surname} />
              <DetailRow label="Name" value={record.accusedName} />
              <DetailRow label="S/W/D/o" value={record.swdo} />
              <DetailRow label="R/o" value={record.ro} />
              <DetailRow label="D.No" value={record.dNo} mono />
              <DetailRow label="Village" value={record.village} />
              <DetailRow label="Mandal" value={record.mandal} />
              <DetailRow label="District" value={record.district} />
              <DetailRow label="State" value={record.state || 'Andhra Pradesh'} />
              <DetailRow label="Aadhar No." value={maskAadhaarDisplay(record.aadharNo)} mono />
              <DetailRow label="Phone Number" value={record.phoneNumber} mono />
            </dl>
          </div>

          {/* Section 3 & 4 */}
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
                Section 3: Seized Property Details
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
                <DetailRow label="Property Type" value={record.propertyType} />
                <DetailRow label="Quantity In Lts" value={`${formatQuantity(record.quantityLts)} Lts`} mono />
                <DetailRow label="CE Sent" value={record.ceSent || 'No'} />
                <DetailRow label="CE Received" value={record.ceReceived || 'No'} />
                <div className="sm:col-span-4">
                  <DetailRow label="Property Name" value={record.propertyName || record.propertyType} />
                </div>
              </dl>

              {record.seizedPropertyItems && record.seizedPropertyItems.length > 0 && (() => {
                const totals = getPropertyTotals(record.seizedPropertyItems);
                return (
                  <div className="border border-slate-200 rounded overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 font-semibold">
                          <th className="py-2 px-3 w-[6%]">#</th>
                          <th className="py-2 px-3">Item / Brand Name</th>
                          <th className="py-2 px-3">Size</th>
                          <th className="py-2 px-3 text-right">Count</th>
                          <th className="py-2 px-3 text-right">MRP (₹)</th>
                          <th className="py-2 px-3 text-right">Total Price (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {record.seizedPropertyItems.map((it, idx) => (
                          <tr key={it.id}>
                            <td className="py-2 px-3 font-mono text-slate-500">{idx + 1}</td>
                            <td className="py-2 px-3 font-medium text-[#0F1E33]">{it.itemName || '—'}</td>
                            <td className="py-2 px-3 text-slate-700">{it.size || '—'}</td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">{it.count.toLocaleString('en-IN')}</td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">{formatCurrencyInr(it.mrp)}</td>
                            <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-[#0B2545]">
                              {formatCurrencyInr(it.totalPrice)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-[#F4F6F9] border-t border-slate-300 font-semibold text-[#0B2545]">
                          <td colSpan={3} className="py-2 px-3 text-right">Totals:</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {totals.totalCount.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-500 font-normal">—</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatCurrencyInr(totals.totalValue)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                );
              })()}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
                Section 4: Seized Vehicle Details
              </h3>
              <dl>
                <DetailRow label="Vehicle Details (Make / Model / Reg No)" value={record.vehicleDetails || 'No vehicle seized'} />
              </dl>
            </div>
          </div>

          {/* Section 5 */}
          <div>
            <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
              Section 5: CE (Confiscation / Case) Details
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <DetailRow label="CE Number" value={record.ceNumber} mono />
              <DetailRow label="S.No" value={record.sNo} mono />
              <DetailRow label="CE Date" value={formatDateDisplay(record.ceDate)} mono />
            </dl>
          </div>

          {/* Section 6 */}
          <div>
            <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
              Section 6: Complainant Details
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DetailRow label="Complainant Name" value={record.complainantName} />
              <DetailRow label="Designation / Relation" value={record.complainantDesignation} />
              <DetailRow label="Team" value={record.complainantTeam} />
              <DetailRow label="Station / Unit / Address" value={record.complainantStation} />
              <DetailRow label="Phone Number" value={record.complainantPhone} mono />
            </dl>
          </div>

          {/* Section 7 */}
          <div>
            <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
              Section 7: Case Registering Officer Details
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DetailRow label="Officer Name" value={record.registeringOfficerName} />
              <DetailRow label="Rank / Designation" value={record.registeringOfficerRank} />
              <DetailRow label="Team" value={record.registeringOfficerTeam} />
              <DetailRow label="Badge / General No. / ID" value={record.registeringOfficerBadgeNo} mono />
              <DetailRow label="Phone Number" value={record.registeringOfficerPhone} mono />
            </dl>
          </div>

          {/* Section 8 */}
          <div>
            <h3 className="text-sm font-semibold text-[#0B2545] pb-2 border-b border-slate-200 mb-3">
              Section 8: Property Confiscation Details
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DetailRow label="Confiscation Status" value={record.confiscationStatus || 'Pending'} />
              <DetailRow label="Order / Proceedings No." value={record.confiscationOrderNo} mono />
              <DetailRow label="Order / Confiscation Date" value={formatDateDisplay(record.confiscationDate)} mono />
              <DetailRow label="Issuing Authority" value={record.confiscationAuthority} />
              <div className="sm:col-span-2">
                <DetailRow label="Disposal / Storage Remarks" value={record.confiscationRemarks} />
              </div>
            </dl>

            <div className="mt-4 pt-4 border-t border-slate-200">
              <h4 className="text-xs font-semibold text-[#0B2545] mb-3">
                Seized Vehicle Confiscation Details
              </h4>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DetailRow
                  label="Vehicle Confiscation Status"
                  value={record.vehicleConfiscationStatus || 'Not Applicable'}
                />
                <DetailRow
                  label="Vehicle Order / Proceedings No."
                  value={record.vehicleConfiscationOrderNo}
                  mono
                />
                <DetailRow
                  label="Vehicle Confiscation Date"
                  value={formatDateDisplay(record.vehicleConfiscationDate)}
                  mono
                />
                <DetailRow
                  label="Issuing Authority"
                  value={record.vehicleConfiscationAuthority}
                />
                <div className="sm:col-span-2">
                  <DetailRow
                    label="Vehicle Confiscation Remarks"
                    value={record.vehicleConfiscationRemarks}
                  />
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#F4F6F9] border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPrepareChargeSheet(record);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0B2545] bg-[#F8F1DA] border border-[#D4AF37] rounded hover:bg-[#F2E5BC] transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Prepare Charge Sheet</span>
          </button>
          <button
            type="button"
            onClick={() => onPrintSingle(record)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#0B2545] bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Case Sheet</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(record);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#13315C] rounded transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4 text-[#D4AF37]" />
            <span>Edit Record</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
