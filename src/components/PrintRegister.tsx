import type { CrimeRecord, RecordFilters } from '../types/record';
import {
  formatCurrencyInr,
  formatDateDisplay,
  formatQuantity,
  getPropertyTotals,
  maskAadhaarDisplay,
} from '../utils/export';
import { DEFAULT_STATION_NAME } from '../utils/storage';

interface PrintRegisterProps {
  records: CrimeRecord[];
  filters: RecordFilters;
  singleRecord: CrimeRecord | null;
  stationName?: string;
}

const EMBLEM_SRC = '/src/assets/images/excise_station_emblem_1798697485113.jpg';

export function PrintRegister({ records, filters, singleRecord, stationName }: PrintRegisterProps) {
  const resolvedStation = stationName?.trim() || DEFAULT_STATION_NAME;
  const printedOn = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (singleRecord) {
    const addressLine = [
      singleRecord.dNo ? `D.No: ${singleRecord.dNo}` : '',
      singleRecord.ro,
      singleRecord.village,
      singleRecord.mandal,
      singleRecord.district,
      singleRecord.state,
    ]
      .filter(Boolean)
      .join(', ');

    return (
      <div className="print-only hidden print-page-portrait text-[#0F1E33]">
        <div className="flex items-center gap-4 pb-4 border-b-2 border-[#0B2545] mb-6">
          <img
            src={EMBLEM_SRC}
            alt="Station emblem"
            className="w-14 h-14 rounded-full object-cover border border-[#D4AF37]"
          />
          <div>
            <p className="text-xs uppercase tracking-widest text-slate-600">Government of Andhra Pradesh · Prohibition &amp; Excise Department</p>
            <h1 className="text-xl font-bold text-[#0B2545]" style={{ fontFamily: 'var(--font-serif)' }}>
              {resolvedStation} — Official Case Sheet
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">Printed: {printedOn}</p>
          </div>
        </div>

        <table className="w-full border-collapse text-sm mb-6">
          <tbody>
            <tr>
              <th colSpan={2} className="text-left bg-[#0B2545] text-white px-3 py-2 text-xs">
                Section 1: Case Information
              </th>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold w-1/3 border-r border-slate-300">Cr.No</td>
              <td className="px-3 py-2 font-mono">{singleRecord.crNo}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Date &amp; Time</td>
              <td className="px-3 py-2 font-mono">
                {formatDateDisplay(singleRecord.date)} {singleRecord.time ? `at ${singleRecord.time}` : ''}
                {singleRecord.reportTime ? ` | Report Time: ${singleRecord.reportTime}` : ''}
              </td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Section of Law</td>
              <td className="px-3 py-2">{singleRecord.sectionOfLaw}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Scene of Offence</td>
              <td className="px-3 py-2">{singleRecord.sceneOfOffence || '—'}</td>
            </tr>

            <tr>
              <th colSpan={2} className="text-left bg-[#0B2545] text-white px-3 py-2 text-xs">
                Section 2: Accused Details
              </th>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Surname</td>
              <td className="px-3 py-2">{singleRecord.surname || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Accused Name</td>
              <td className="px-3 py-2">{singleRecord.accusedName}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">S/W/D/o</td>
              <td className="px-3 py-2">{singleRecord.swdo || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Address (D.No / R/o / Village / Mandal / District)</td>
              <td className="px-3 py-2">{addressLine || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Aadhar No.</td>
              <td className="px-3 py-2 font-mono">{maskAadhaarDisplay(singleRecord.aadharNo)}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Phone Number</td>
              <td className="px-3 py-2 font-mono">{singleRecord.phoneNumber || '—'}</td>
            </tr>

            <tr>
              <th colSpan={2} className="text-left bg-[#0B2545] text-white px-3 py-2 text-xs">
                Section 3 &amp; 4: Seized Property and Vehicle
              </th>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Property Name &amp; Type</td>
              <td className="px-3 py-2">
                {singleRecord.propertyName || singleRecord.propertyType} ({singleRecord.propertyType})
              </td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Quantity In Lts</td>
              <td className="px-3 py-2 font-mono font-semibold">{formatQuantity(singleRecord.quantityLts)} Lts</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">CE Sent / CE Received</td>
              <td className="px-3 py-2">
                CE Sent: <strong>{singleRecord.ceSent || 'No'}</strong> &nbsp;|&nbsp; CE Received: <strong>{singleRecord.ceReceived || 'No'}</strong>
              </td>
            </tr>
            {singleRecord.seizedPropertyItems && singleRecord.seizedPropertyItems.length > 0 && (() => {
              const totals = getPropertyTotals(singleRecord.seizedPropertyItems);
              return (
                <tr className="border border-slate-300">
                  <td colSpan={2} className="p-2">
                    <div className="text-[11px] font-semibold text-[#0B2545] mb-1">
                      Individual Seized Property Breakdown (Size, Count, MRP &amp; Total Price)
                    </div>
                    <table className="w-full border-collapse text-[10px]">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-300 px-2 py-1 text-left">Item / Brand</th>
                          <th className="border border-slate-300 px-2 py-1 text-left">Size</th>
                          <th className="border border-slate-300 px-2 py-1 text-right">Count</th>
                          <th className="border border-slate-300 px-2 py-1 text-right">MRP (₹)</th>
                          <th className="border border-slate-300 px-2 py-1 text-right">Total (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {singleRecord.seizedPropertyItems.map((it) => (
                          <tr key={it.id}>
                            <td className="border border-slate-300 px-2 py-1">{it.itemName || '—'}</td>
                            <td className="border border-slate-300 px-2 py-1">{it.size || '—'}</td>
                            <td className="border border-slate-300 px-2 py-1 text-right font-mono">{it.count}</td>
                            <td className="border border-slate-300 px-2 py-1 text-right font-mono">{formatCurrencyInr(it.mrp)}</td>
                            <td className="border border-slate-300 px-2 py-1 text-right font-mono font-semibold">{formatCurrencyInr(it.totalPrice)}</td>
                          </tr>
                        ))}
                        <tr className="bg-slate-50 font-semibold">
                          <td colSpan={2} className="border border-slate-300 px-2 py-1 text-right">Totals:</td>
                          <td className="border border-slate-300 px-2 py-1 text-right font-mono">{totals.totalCount}</td>
                          <td className="border border-slate-300 px-2 py-1 text-right">—</td>
                          <td className="border border-slate-300 px-2 py-1 text-right font-mono">{formatCurrencyInr(totals.totalValue)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              );
            })()}
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Vehicle Details</td>
              <td className="px-3 py-2">{singleRecord.vehicleDetails || 'No vehicle seized'}</td>
            </tr>

            <tr>
              <th colSpan={2} className="text-left bg-[#0B2545] text-white px-3 py-2 text-xs">
                Section 5: CE (Confiscation / Case) Details
              </th>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">CE Number</td>
              <td className="px-3 py-2 font-mono">{singleRecord.ceNumber || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">S.No</td>
              <td className="px-3 py-2 font-mono">{singleRecord.sNo || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">CE Date</td>
              <td className="px-3 py-2 font-mono">{formatDateDisplay(singleRecord.ceDate)}</td>
            </tr>

            <tr>
              <th colSpan={2} className="text-left bg-[#0B2545] text-white px-3 py-2 text-xs">
                Section 6: Complainant Details
              </th>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Complainant Name</td>
              <td className="px-3 py-2">{singleRecord.complainantName || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Designation / Relation</td>
              <td className="px-3 py-2">{singleRecord.complainantDesignation || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Team</td>
              <td className="px-3 py-2">{singleRecord.complainantTeam || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Station / Unit / Address</td>
              <td className="px-3 py-2">{singleRecord.complainantStation || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Phone Number</td>
              <td className="px-3 py-2 font-mono">{singleRecord.complainantPhone || '—'}</td>
            </tr>

            <tr>
              <th colSpan={2} className="text-left bg-[#0B2545] text-white px-3 py-2 text-xs">
                Section 7: Case Registering Officer Details
              </th>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Officer Name</td>
              <td className="px-3 py-2">{singleRecord.registeringOfficerName || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Rank / Designation</td>
              <td className="px-3 py-2">{singleRecord.registeringOfficerRank || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Team</td>
              <td className="px-3 py-2">{singleRecord.registeringOfficerTeam || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Badge / General No. / ID</td>
              <td className="px-3 py-2 font-mono">{singleRecord.registeringOfficerBadgeNo || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Phone Number</td>
              <td className="px-3 py-2 font-mono">{singleRecord.registeringOfficerPhone || '—'}</td>
            </tr>

            <tr>
              <th colSpan={2} className="text-left bg-[#0B2545] text-white px-3 py-2 text-xs">
                Section 8: Property Confiscation Details
              </th>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Confiscation Status</td>
              <td className="px-3 py-2 font-semibold">{singleRecord.confiscationStatus || 'Pending'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Order / Proceedings No.</td>
              <td className="px-3 py-2 font-mono">{singleRecord.confiscationOrderNo || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Order / Confiscation Date</td>
              <td className="px-3 py-2 font-mono">{formatDateDisplay(singleRecord.confiscationDate)}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Issuing Authority</td>
              <td className="px-3 py-2">{singleRecord.confiscationAuthority || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Disposal / Storage Remarks</td>
              <td className="px-3 py-2">{singleRecord.confiscationRemarks || '—'}</td>
            </tr>
            <tr>
              <th colSpan={2} className="text-left bg-slate-100 text-[#0B2545] border border-slate-300 px-3 py-1.5 text-xs">
                Seized Vehicle Confiscation Details
              </th>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Vehicle Confiscation Status</td>
              <td className="px-3 py-2">{singleRecord.vehicleConfiscationStatus || 'Not Applicable'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Vehicle Order / Proceedings No.</td>
              <td className="px-3 py-2 font-mono">{singleRecord.vehicleConfiscationOrderNo || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Vehicle Confiscation Date</td>
              <td className="px-3 py-2 font-mono">{formatDateDisplay(singleRecord.vehicleConfiscationDate)}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Vehicle Issuing Authority</td>
              <td className="px-3 py-2">{singleRecord.vehicleConfiscationAuthority || '—'}</td>
            </tr>
            <tr className="border border-slate-300">
              <td className="px-3 py-2 font-semibold border-r border-slate-300">Vehicle Confiscation Remarks</td>
              <td className="px-3 py-2">{singleRecord.vehicleConfiscationRemarks || '—'}</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-16 flex justify-end">
          <div className="text-center border-t border-slate-700 pt-2 min-w-[220px] text-xs">
            <p className="font-bold text-[#0B2545]">Station House Officer</p>
            <p className="text-slate-600">{resolvedStation}</p>
          </div>
        </div>
      </div>
    );
  }

  const totalQty = records.reduce((sum, r) => sum + (Number(r.quantityLts) || 0), 0);
  const totalVehicles = records.filter((r) => r.vehicleDetails.trim().length > 0).length;
  const totalValue = records.reduce(
    (sum, r) => sum + getPropertyTotals(r.seizedPropertyItems).totalValue,
    0
  );
  const activeFilters: string[] = [];
  if (filters.search.trim()) activeFilters.push(`Search: "${filters.search.trim()}"`);
  if (filters.year !== 'ALL') activeFilters.push(`Year: ${filters.year}`);
  if (filters.mandal !== 'ALL') activeFilters.push(`Mandal: ${filters.mandal}`);
  if (filters.sectionOfLaw !== 'ALL') activeFilters.push(`Section: ${filters.sectionOfLaw}`);
  if (filters.propertyFilter !== 'ALL') activeFilters.push(`Property: ${filters.propertyFilter}`);
  if (filters.surnameFilter !== 'ALL') activeFilters.push(`Surname: ${filters.surnameFilter}`);
  if (filters.stateFilter !== 'ALL') activeFilters.push(`State: ${filters.stateFilter}`);

  return (
    <div className="print-only hidden text-[#0F1E33]">
      <div className="flex items-center justify-between gap-4 pb-3 border-b-2 border-[#0B2545] mb-4">
        <div className="flex items-center gap-3">
          <img
            src={EMBLEM_SRC}
            alt="Station emblem"
            className="w-12 h-12 rounded-full object-cover border border-[#D4AF37]"
          />
          <div>
            <p className="text-[10px] uppercase tracking-widest text-slate-600">Government of Andhra Pradesh · Prohibition &amp; Excise Department</p>
            <h1 className="text-lg font-bold text-[#0B2545]" style={{ fontFamily: 'var(--font-serif)' }}>
              {resolvedStation} — Crime Records Register
            </h1>
            <p className="text-[11px] text-slate-600">
              {activeFilters.length > 0 ? `Filters: ${activeFilters.join(' · ')}` : 'All Registered Cases'}
            </p>
          </div>
        </div>
        <div className="text-right text-[11px] text-slate-600">
          <div>Printed: {printedOn}</div>
          <div className="font-mono font-semibold text-[#0B2545] mt-1">
            Cases: {records.length} · Qty: {formatQuantity(totalQty)} Lts · Value: {formatCurrencyInr(totalValue)} · Vehicles: {totalVehicles}
          </div>
        </div>
      </div>

      <table className="w-full border-collapse text-[10px]">
        <thead>
          <tr className="bg-[#0B2545] text-white">
            <th className="border border-[#0B2545] px-2 py-1.5 text-left">#</th>
            <th className="border border-[#0B2545] px-2 py-1.5 text-left">Cr.No &amp; Date</th>
            <th className="border border-[#0B2545] px-2 py-1.5 text-left">Section &amp; Scene</th>
            <th className="border border-[#0B2545] px-2 py-1.5 text-left">Accused &amp; Address</th>
            <th className="border border-[#0B2545] px-2 py-1.5 text-left">Aadhaar / Phone</th>
            <th className="border border-[#0B2545] px-2 py-1.5 text-right">Property (Lts)</th>
            <th className="border border-[#0B2545] px-2 py-1.5 text-left">Vehicle Seized</th>
            <th className="border border-[#0B2545] px-2 py-1.5 text-left">CE &amp; Confiscation</th>
            <th className="border border-[#0B2545] px-2 py-1.5 text-left">Complainant &amp; Officer</th>
          </tr>
        </thead>
        <tbody>
          {records.map((rec, idx) => (
            <tr key={rec.id} className="align-top break-inside-avoid">
              <td className="border border-slate-300 px-2 py-1.5 font-mono">{idx + 1}</td>
              <td className="border border-slate-300 px-2 py-1.5 font-mono whitespace-nowrap">
                <div className="font-semibold">{rec.crNo}</div>
                <div>{formatDateDisplay(rec.date)} {rec.time}</div>
                {rec.reportTime && <div>Rpt: {rec.reportTime}</div>}
              </td>
              <td className="border border-slate-300 px-2 py-1.5">
                <div className="font-semibold">{rec.sectionOfLaw}</div>
                <div>{rec.sceneOfOffence}</div>
              </td>
              <td className="border border-slate-300 px-2 py-1.5">
                <div className="font-semibold">
                  {[rec.surname, rec.accusedName].filter(Boolean).join(' ')}
                </div>
                {rec.swdo && <div>{rec.swdo}</div>}
                <div>
                  {[rec.dNo ? `D.No ${rec.dNo}` : '', rec.ro, rec.village, rec.mandal, rec.district, rec.state]
                    .filter(Boolean)
                    .join(', ')}
                </div>
              </td>
              <td className="border border-slate-300 px-2 py-1.5 font-mono">
                <div>{maskAadhaarDisplay(rec.aadharNo)}</div>
                <div>{rec.phoneNumber || '—'}</div>
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-right whitespace-nowrap">
                <div className="font-mono font-semibold">{formatQuantity(rec.quantityLts)} Lts</div>
                <div className="font-medium">{rec.propertyName || rec.propertyType}</div>
                {(() => {
                  const pt = getPropertyTotals(rec.seizedPropertyItems);
                  return pt.totalCount > 0 || pt.totalValue > 0 ? (
                    <div className="font-mono text-[#0B2545]">
                      {pt.totalCount} pcs · {formatCurrencyInr(pt.totalValue)}
                    </div>
                  ) : null;
                })()}
                <div className="text-slate-600">
                  CE Sent: {rec.ceSent || 'No'} · Recd: {rec.ceReceived || 'No'}
                </div>
              </td>
              <td className="border border-slate-300 px-2 py-1.5">
                <div>{rec.vehicleDetails || 'None'}</div>
                {rec.vehicleConfiscationStatus && rec.vehicleConfiscationStatus !== 'Not Applicable' && (
                  <div className="text-slate-600">{rec.vehicleConfiscationStatus}</div>
                )}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 font-mono whitespace-nowrap">
                <div>{rec.ceNumber || '—'}</div>
                <div>{rec.sNo ? `S.No ${rec.sNo}` : ''}</div>
                <div>{rec.ceDate ? formatDateDisplay(rec.ceDate) : ''}</div>
                <div className="font-sans font-semibold mt-0.5">{rec.confiscationStatus || 'Pending'}</div>
                {rec.confiscationOrderNo && <div>{rec.confiscationOrderNo}</div>}
              </td>
              <td className="border border-slate-300 px-2 py-1.5">
                <div>
                  <strong>C:</strong> {rec.complainantName || '—'}
                  {rec.complainantTeam ? ` (${rec.complainantTeam})` : ''}
                </div>
                <div>
                  <strong>O:</strong> {rec.registeringOfficerName || '—'}
                  {rec.registeringOfficerTeam ? ` (${rec.registeringOfficerTeam})` : ''}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-10 flex justify-end">
        <div className="text-center border-t border-slate-700 pt-1.5 min-w-[210px] text-[10px]">
          <div className="font-bold text-[#0B2545]">Station House Officer</div>
          <div className="text-slate-600">{resolvedStation}</div>
        </div>
      </div>
    </div>
  );
}
