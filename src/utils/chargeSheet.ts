import type { ChargeSheetDraft, CrimeRecord, WitnessEntry } from '../types/record';
import {
  escapeHtml,
  formatCurrencyInr,
  formatDateDisplay,
  formatQuantity,
  getPropertyTotals,
  maskAadhaarDisplay,
} from './export';

export function formatDotDate(isoDate?: string): string {
  if (!isoDate) return '__________';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${day}.${month}.${year}`;
}

export const DEFAULT_CHECKLIST_FORMS: readonly string[] = [
  '1. PROPERTY FORM FILES',
  '2. ANALYSIS REPORT FILES',
  '3. PROPERTY DESTRUCTION ORDERS FILES',
  '4. PROPERTY DESTRUCTION PANCHAYATHINAMA FILES.',
] as const;

export function buildAccusedFullName(record: CrimeRecord): string {
  return [record.surname, record.accusedName].filter(Boolean).join(' ').trim();
}

export function buildAccusedAddress(record: CrimeRecord): string {
  return [
    record.dNo ? `D.No. ${record.dNo}` : '',
    record.ro,
    record.village,
    record.mandal ? `${record.mandal} Mandal` : '',
    record.district ? `${record.district} District` : '',
    record.state || '',
  ]
    .filter(Boolean)
    .join(', ');
}

export function buildJurisdictionLine(record: CrimeRecord): string {
  const residence = [record.village, record.mandal ? `${record.mandal} Mandal` : '', record.district ? `${record.district} District` : '']
    .filter(Boolean)
    .join(', ');
  const scene = record.sceneOfOffence || 'the scene of offence';
  const mandalPart = record.mandal ? ` of ${record.mandal} Mandal` : '';
  return (
    `The accused noted above is the resident of ${residence || 'the address noted above'} ` +
    `and the place of offence was at ${scene}${mandalPart}, ` +
    `which comes under the jurisdiction of the Hon'ble Court.`
  );
}

export function buildWitnessRoleSummary(record: CrimeRecord, witnesses: WitnessEntry[]): string {
  const lwCount = witnesses.length;
  const complainantLabel = [
    record.complainantDesignation || 'Enforcement Officer',
    record.complainantStation || '',
  ]
    .filter(Boolean)
    .join(', ');
  const ioLabel = [
    record.registeringOfficerRank || 'Proh. & Excise Sub-Inspector',
    record.complainantStation || '',
  ]
    .filter(Boolean)
    .join(', ');

  if (lwCount <= 1) {
    return `LW.1 is the ${complainantLabel || 'Investigating Officer'} who detected the case, seized the contraband, and laid the charge sheet.`;
  }
  if (lwCount === 2) {
    return `LW.1 is the ${complainantLabel || 'detecting officer'} who apprehended the accused and seized the contraband, and LW.2 is the ${ioLabel || 'Investigating Officer'} who laid the charge sheet.`;
  }
  return (
    `LW.1 & LW.2 are mediators / supporting witnesses and LW.3 to LW.${Math.max(lwCount - 1, 3)} assisted in the apprehension and seizure of contraband; ` +
    `the Detecting / Investigating Officer is ${complainantLabel || 'on record'} and LW.${lwCount} is the ${ioLabel || 'Investigating Officer'} who laid the charge sheet.`
  );
}

export function buildConfiscationSummary(record: CrimeRecord): string {
  const parts: string[] = [];
  const propStatus = record.confiscationStatus || 'Pending';
  const propDetails = [
    record.confiscationOrderNo ? `vide ${record.confiscationOrderNo}` : '',
    record.confiscationDate ? `Dt: ${formatDotDate(record.confiscationDate)}` : '',
    record.confiscationAuthority ? `of the ${record.confiscationAuthority}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  parts.push(
    `Further, the contraband seized in this case carries confiscation status "${propStatus}"${propDetails ? ` ${propDetails}` : ''}.`
  );

  if (record.vehicleDetails.trim()) {
    const vehStatus = record.vehicleConfiscationStatus || 'Not Applicable';
    const vehDetails = [
      record.vehicleConfiscationOrderNo ? `vide ${record.vehicleConfiscationOrderNo}` : '',
      record.vehicleConfiscationDate ? `Dt: ${formatDotDate(record.vehicleConfiscationDate)}` : '',
      record.vehicleConfiscationAuthority ? `of the ${record.vehicleConfiscationAuthority}` : '',
    ]
      .filter(Boolean)
      .join(', ');
    parts.push(
      `The vehicle (${record.vehicleDetails}) seized in this case carries confiscation status "${vehStatus}"${vehDetails ? ` ${vehDetails}` : ''}.`
    );
  }
  return parts.join(' ');
}

export function buildPropertyParticularsLine(record: CrimeRecord): string {
  const items = record.seizedPropertyItems || [];
  let propText: string;
  if (items.length > 0) {
    const totals = getPropertyTotals(items);
    const listStr = items
      .map(
        (it) =>
          `${it.count} ${it.itemName || 'units'}${it.size ? ` (each ${it.size})` : ''}${it.mrp > 0 ? ` @ MRP ${formatCurrencyInr(it.mrp)}` : ''}`
      )
      .join(', ');
    propText = `${listStr} — total ${formatQuantity(record.quantityLts)} Lts (${totals.totalCount} pcs, total value ${formatCurrencyInr(totals.totalValue)}) of ${record.propertyName || record.propertyType} (${record.propertyType})`;
  } else {
    propText = `${formatQuantity(record.quantityLts)} Lts of ${record.propertyName || record.propertyType} (${record.propertyType})`;
  }

  const vehicleText = record.vehicleDetails.trim()
    ? ` and ${record.vehicleDetails.trim()} seized.`
    : ' seized.';
  return propText + vehicleText;
}

export function buildBriefFacts(record: CrimeRecord): string {
  const fullName = buildAccusedFullName(record) || 'the accused';
  const relation = record.swdo ? `, ${record.swdo}` : '';
  const address = buildAccusedAddress(record) || 'address on record';
  const dateStr = formatDateDisplay(record.date);
  const timeStr = record.time ? ` at about ${record.time} hrs` : '';
  const reportTimeStr = record.reportTime ? ` (reported at ${record.reportTime} hrs)` : '';
  const scene = record.sceneOfOffence || 'the scene of offence';
  const propName = record.propertyName || record.propertyType || 'contraband';
  const qtyStr = `${formatQuantity(record.quantityLts)} Lts`;
  const vehicleSentence = record.vehicleDetails
    ? ` The conveyance bearing details "${record.vehicleDetails}" used in the commission of the offence was also seized under the cover of a panchanama${record.vehicleConfiscationStatus && record.vehicleConfiscationStatus !== 'Not Applicable' ? ` (Vehicle confiscation status: ${record.vehicleConfiscationStatus}${record.vehicleConfiscationOrderNo ? `, Order No. ${record.vehicleConfiscationOrderNo}` : ''})` : ''}.`
    : '';
  const complainantLine = record.complainantName
    ? `${record.complainantName}${record.complainantDesignation ? ` (${record.complainantDesignation})` : ''}${record.complainantTeam ? `, ${record.complainantTeam}` : ''}`
    : 'the complainant';
  const officerLine = record.registeringOfficerName
    ? `${record.registeringOfficerName}${record.registeringOfficerRank ? `, ${record.registeringOfficerRank}` : ''}${record.registeringOfficerTeam ? ` (${record.registeringOfficerTeam})` : ''}`
    : 'the Station House Officer';
  const ceSentence = record.ceNumber
    ? ` Sample bottles were duly sealed — CE Sent: ${record.ceSent || 'No'}, CE Received: ${record.ceReceived || 'No'} — vide ${record.ceNumber} (S.No. ${record.sNo || '—'}, dated ${formatDateDisplay(record.ceDate)}).`
    : ` Sample status — CE Sent: ${record.ceSent || 'No'}, CE Received: ${record.ceReceived || 'No'}.`;
  const confSentence =
    record.confiscationOrderNo || record.confiscationStatus !== 'Pending'
      ? ` Property confiscation status: ${record.confiscationStatus || 'Pending'}${record.confiscationOrderNo ? ` (Order No. ${record.confiscationOrderNo}, dated ${formatDateDisplay(record.confiscationDate)})` : ''}.`
      : '';

  return (
    `On ${dateStr}${timeStr}, during prohibition and excise patrol / raid duty at ${scene}, ` +
    `${complainantLine} detected and apprehended ${fullName}${relation}, R/o ${address}, ` +
    `in illegal possession of ${qtyStr} of ${propName} (${record.propertyType}).` +
    `${vehicleSentence}\n\n` +
    `Based on the occurrence report / special report submitted by ${complainantLine}${reportTimeStr}, ` +
    `a case in Cr.No. ${record.crNo} was registered under ${record.sectionOfLaw} by ${officerLine}, ` +
    `and investigation was taken up in accordance with law.${ceSentence}${confSentence}\n\n` +
    `The oral and documentary evidence gathered during investigation prima facie establishes the offence ` +
    `punishable under ${record.sectionOfLaw} against the accused. Hence, this Charge Sheet is respectfully filed.`
  );
}

export function buildEvidenceSummary(record: CrimeRecord): string {
  const lines: string[] = [
    `1. Seized Contraband: ${record.propertyName || record.propertyType} (${record.propertyType}) — ${formatQuantity(record.quantityLts)} Lts. (CE Sent: ${record.ceSent || 'No'} | CE Received: ${record.ceReceived || 'No'})`,
  ];
  if (record.seizedPropertyItems && record.seizedPropertyItems.length > 0) {
    const totals = getPropertyTotals(record.seizedPropertyItems);
    const itemLines = record.seizedPropertyItems.map(
      (it) =>
        `   - ${it.itemName || 'Item'}${it.size ? ` (${it.size})` : ''}: Count ${it.count}, MRP ${formatCurrencyInr(it.mrp)}, Total ${formatCurrencyInr(it.totalPrice)}`
    );
    lines.push(...itemLines);
    lines.push(
      `   Total Seized Count: ${totals.totalCount} | Total Seized Value: ${formatCurrencyInr(totals.totalValue)}`
    );
  }
  if (record.vehicleDetails) {
    lines.push(
      `2. Seized Vehicle: ${record.vehicleDetails}${record.vehicleConfiscationStatus && record.vehicleConfiscationStatus !== 'Not Applicable' ? ` — Confiscation Status: ${record.vehicleConfiscationStatus}${record.vehicleConfiscationOrderNo ? ` | Order No: ${record.vehicleConfiscationOrderNo}` : ''}` : ''}.`
    );
  }
  if (record.ceNumber) {
    lines.push(
      `${lines.length + 1}. Chemical Examiner (CE) Dispatch: ${record.ceNumber}, S.No. ${record.sNo || '—'}, Date: ${formatDateDisplay(record.ceDate)}.`
    );
  }
  lines.push(
    `${lines.length + 1}. Property Confiscation Status: ${record.confiscationStatus || 'Pending'}${record.confiscationOrderNo ? ` | Order No: ${record.confiscationOrderNo}` : ''}${record.confiscationAuthority ? ` | Authority: ${record.confiscationAuthority}` : ''}.`
  );
  return lines.join('\n');
}

export function buildDefaultWitnesses(record: CrimeRecord): WitnessEntry[] {
  const list: WitnessEntry[] = [];
  if (record.complainantName.trim()) {
    list.push({
      id: `w-complainant-${record.id}`,
      lwNo: 'LW-1',
      name: record.complainantName,
      designationOrAddress: [record.complainantDesignation, record.complainantTeam, record.complainantStation]
        .filter(Boolean)
        .join(', '),
      factsToProve: 'Complainant / Detecting Officer — speaks to raid, seizure panchanama, and arrest of accused.',
    });
  }
  list.push({
    id: `w-mediator-${record.id}`,
    lwNo: `LW-${list.length + 1}`,
    name: '',
    designationOrAddress: 'Mediator / Independent Panch Witness',
    factsToProve: 'Speaks to scene of offence observation, seizure of contraband, and sealing of samples.',
  });
  if (record.registeringOfficerName.trim()) {
    list.push({
      id: `w-io-${record.id}`,
      lwNo: `LW-${list.length + 1}`,
      name: record.registeringOfficerName,
      designationOrAddress: [
        record.registeringOfficerRank,
        record.registeringOfficerTeam,
        record.registeringOfficerBadgeNo ? `ID: ${record.registeringOfficerBadgeNo}` : '',
      ]
        .filter(Boolean)
        .join(', '),
      factsToProve: 'Registering & Investigating Officer — speaks to FIR registration, CE forwarding, and filing of Charge Sheet.',
    });
  }
  return list;
}

export function generateChargeSheetDraft(
  record: CrimeRecord,
  defaultStationName?: string
): ChargeSheetDraft {
  const year = (record.date || new Date().toISOString()).slice(0, 4);
  const resolvedStation =
    defaultStationName?.trim() ||
    record.complainantStation ||
    `Proh. & Excise Station${record.mandal ? `, ${record.mandal}` : ''}`;
  const defaultWitnesses = buildDefaultWitnesses(record);
  const districtUpper = (record.district || '').trim().toUpperCase();

  return {
    recordId: record.id,
    crNo: record.crNo,
    status: 'Draft',
    chargeSheetNo: `CS/${record.crNo.replace(/\//g, '-')}`,
    filingDate: new Date().toISOString().slice(0, 10),
    courtName: `ADDL. JUDICIAL FIRST CLASS MAGISTRATE${districtUpper ? `, ${districtUpper}` : ''}`,
    magistrateTitle: `Addl. Judicial Magistrate of First Class${districtUpper ? `,\n${districtUpper}` : ''}.`,
    stationName: resolvedStation,
    investigatingOfficer: record.registeringOfficerName || '',
    investigatingOfficerRank: record.registeringOfficerRank || 'Proh. & Excise Sub-Inspector',
    ccNumber: `   / ${year}`,
    accusedAge: '',
    bailStatus: 'On Bail.',
    accusedSentForTrial: '-do-',
    numberOfAccused: '01',
    remandWarrants: '--------',
    firCdNote: 'Filed F.I.R. with Part-1 C.Ds and other files.',
    documentsCopiesNote: 'Accused Copies files',
    ceLabDetails: `Regional Proh. & Excise Laboratory${record.district ? `, ${record.district}` : ''}`,
    jurisdictionLine: buildJurisdictionLine(record),
    witnessRoleSummary: buildWitnessRoleSummary(record, defaultWitnesses),
    briefFacts: buildBriefFacts(record),
    evidenceDetails: buildEvidenceSummary(record),
    ceResultSummary: record.ceNumber
      ? `The sample was sent to the Chemical Examiner for analysis (CE Sent: ${record.ceSent || 'No'}, CE Received: ${record.ceReceived || 'No'}). Vide C.E.No: ${record.ceNumber}, Dt: ${formatDotDate(record.ceDate)}, Sl.No. ${record.sNo || '—'}, the Chemical Examiner opinion is to be attached / recorded here.`
      : `CE Sent: ${record.ceSent || 'No'} | CE Received: ${record.ceReceived || 'No'}. Enter Chemical Examiner report number, date, Sl.No., and analytical opinion.`,
    confiscationSummary: buildConfiscationSummary(record),
    prayerText:
      `It is therefore, prayed in the light of the averments herein, documents and other materials ` +
      `filed with this report U/s. 193 BNSS., this Hon'ble court may kindly take cognizance of the ` +
      `offence committed by the accused person as noted above and take such steps for trial as deemed appropriate.`,
    checklistForms: [...DEFAULT_CHECKLIST_FORMS],
    witnesses: defaultWitnesses,
    updatedAt: new Date().toISOString(),
  };
}

export function exportChargeSheetDoc(draft: ChargeSheetDraft, record: CrimeRecord): void {
  const fullName = buildAccusedFullName(record);
  const address = buildAccusedAddress(record);
  const witnessRows = draft.witnesses
    .map(
      (w, idx) => `
      <tr style="background-color: ${idx % 2 === 0 ? '#FFFFFF' : '#F4F6F9'};">
        <td style="border: 1px solid #94A3B8; padding: 6px; font-size: 9.5pt; width: 10%; vertical-align: top;"><strong>${escapeHtml(w.lwNo)}</strong></td>
        <td style="border: 1px solid #94A3B8; padding: 6px; font-size: 9.5pt; width: 25%; vertical-align: top;">${escapeHtml(w.name || '________________')}</td>
        <td style="border: 1px solid #94A3B8; padding: 6px; font-size: 9.5pt; width: 30%; vertical-align: top;">${escapeHtml(w.designationOrAddress || '—')}</td>
        <td style="border: 1px solid #94A3B8; padding: 6px; font-size: 9.5pt; width: 35%; vertical-align: top;">${escapeHtml(w.factsToProve || '—')}</td>
      </tr>`
    )
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>Charge Sheet - Cr.No ${escapeHtml(record.crNo)}</title>
        <style>
          @page { size: portrait; margin: 0.65in; }
          body { font-family: "Times New Roman", Georgia, serif; color: #0F1E33; font-size: 11pt; line-height: 1.45; }
          table { border-collapse: collapse; width: 100%; }
          h2 { font-size: 12pt; color: #0B2545; border-bottom: 1.5px solid #0B2545; padding-bottom: 3px; margin: 14px 0 8px 0; }
        </style>
      </head>
      <body>
        <div style="text-align: center; border-bottom: 2px solid #0B2545; padding-bottom: 10px; margin-bottom: 14px;">
          <div style="font-size: 10pt; letter-spacing: 1px; text-transform: uppercase; color: #334155;">In the Court of</div>
          <div style="font-size: 13.5pt; font-weight: bold; color: #0B2545; margin-top: 2px;">${escapeHtml(draft.courtName)}</div>
          <div style="font-size: 12pt; font-weight: bold; text-decoration: underline; margin-top: 6px;">CHARGE SHEET / FINAL REPORT</div>
          <div style="font-size: 9.5pt; color: #334155; margin-top: 3px;">${escapeHtml(draft.stationName)} &nbsp;|&nbsp; Andhra Pradesh Prohibition &amp; Excise Department</div>
        </div>

        <table style="margin-bottom: 12px; font-size: 10pt;">
          <tr>
            <td style="border: 1px solid #94A3B8; padding: 6px; width: 25%;"><strong>Cr.No:</strong> ${escapeHtml(record.crNo)}</td>
            <td style="border: 1px solid #94A3B8; padding: 6px; width: 25%;"><strong>FIR Date:</strong> ${escapeHtml(formatDateDisplay(record.date))}</td>
            <td style="border: 1px solid #94A3B8; padding: 6px; width: 25%;"><strong>CS No:</strong> ${escapeHtml(draft.chargeSheetNo || '—')}</td>
            <td style="border: 1px solid #94A3B8; padding: 6px; width: 25%;"><strong>CC No:</strong> ${escapeHtml(draft.ccNumber || '—')}</td>
          </tr>
          <tr>
            <td colspan="2" style="border: 1px solid #94A3B8; padding: 6px;"><strong>Section of Law:</strong> ${escapeHtml(record.sectionOfLaw)}</td>
            <td style="border: 1px solid #94A3B8; padding: 6px;"><strong>Filing Date:</strong> ${escapeHtml(formatDateDisplay(draft.filingDate))}</td>
            <td style="border: 1px solid #94A3B8; padding: 6px;"><strong>Status:</strong> ${escapeHtml(draft.status)}</td>
          </tr>
        </table>

        <h2>1. Complainant &amp; Registering Officer</h2>
        <table style="font-size: 10pt;">
          <tr>
            <td style="border: 1px solid #94A3B8; padding: 6px; width: 50%;">
              <strong>Complainant:</strong> ${escapeHtml(record.complainantName || '—')}<br/>
              ${escapeHtml([record.complainantDesignation, record.complainantStation].filter(Boolean).join(', ') || '—')}<br/>
              Phone: ${escapeHtml(record.complainantPhone || '—')}
            </td>
            <td style="border: 1px solid #94A3B8; padding: 6px; width: 50%;">
              <strong>Investigating Officer:</strong> ${escapeHtml(draft.investigatingOfficer || record.registeringOfficerName || '—')}<br/>
              ${escapeHtml(draft.investigatingOfficerRank || record.registeringOfficerRank || '—')}<br/>
              Badge / ID: ${escapeHtml(record.registeringOfficerBadgeNo || '—')}
            </td>
          </tr>
        </table>

        <h2>2. Particulars of Accused</h2>
        <table style="font-size: 10pt;">
          <tr>
            <td style="border: 1px solid #94A3B8; padding: 6px; width: 50%;">
              <strong>Name:</strong> ${escapeHtml(fullName || '—')}<br/>
              <strong>S/W/D/o:</strong> ${escapeHtml(record.swdo || '—')}<br/>
              <strong>Aadhaar:</strong> ${escapeHtml(maskAadhaarDisplay(record.aadharNo))}
            </td>
            <td style="border: 1px solid #94A3B8; padding: 6px; width: 50%;">
              <strong>Address:</strong> ${escapeHtml(address || '—')}<br/>
              <strong>Phone:</strong> ${escapeHtml(record.phoneNumber || '—')}
            </td>
          </tr>
        </table>

        <h2>3. Brief Facts of the Case</h2>
        <div style="text-align: justify; white-space: pre-line; font-size: 10.5pt;">${escapeHtml(draft.briefFacts)}</div>

        <h2>4. Seized Property, Vehicle &amp; Confiscation Summary</h2>
        <div style="white-space: pre-line; font-size: 10pt; border: 1px solid #94A3B8; padding: 8px; background-color: #F8FAFC;">${escapeHtml(draft.evidenceDetails)}</div>
        <p style="font-size: 10pt; margin-top: 6px;"><strong>Chemical Examiner Opinion:</strong> ${escapeHtml(draft.ceResultSummary || '—')}</p>

        <h2>5. List of Witnesses (Prosecution)</h2>
        <table>
          <thead>
            <tr style="background-color: #0B2545; color: #FFFFFF;">
              <th style="border: 1px solid #0B2545; padding: 6px; font-size: 9pt; text-align: left;">LW No.</th>
              <th style="border: 1px solid #0B2545; padding: 6px; font-size: 9pt; text-align: left;">Name</th>
              <th style="border: 1px solid #0B2545; padding: 6px; font-size: 9pt; text-align: left;">Designation / Address</th>
              <th style="border: 1px solid #0B2545; padding: 6px; font-size: 9pt; text-align: left;">Facts to Prove</th>
            </tr>
          </thead>
          <tbody>${witnessRows}</tbody>
        </table>

        <h2>6. Prayer</h2>
        <p style="text-align: justify; font-size: 10.5pt;">${escapeHtml(draft.prayerText)}</p>

        <table style="margin-top: 38px; font-size: 10pt;">
          <tr>
            <td style="width: 50%; vertical-align: bottom;">
              Place: ${escapeHtml(record.mandal || record.district || '____________')}<br/>
              Date: ${escapeHtml(formatDateDisplay(draft.filingDate))}
            </td>
            <td style="width: 50%; text-align: center;">
              <div style="border-top: 1px solid #0F1E33; display: inline-block; padding-top: 5px; min-width: 240px;">
                <strong>${escapeHtml(draft.investigatingOfficer || 'Investigating Officer')}</strong><br/>
                ${escapeHtml(draft.investigatingOfficerRank || 'Station House Officer')}<br/>
                ${escapeHtml(draft.stationName)}
              </div>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  const blob = new Blob(['\uFEFF', html], { type: 'application/msword;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const safeCr = record.crNo.replace(/[^a-zA-Z0-9_-]/g, '_');
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `Charge_Sheet_CrNo_${safeCr}.doc`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
