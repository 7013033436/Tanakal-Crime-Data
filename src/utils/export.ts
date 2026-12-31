import { CSV_HEADERS, type CrimeRecord, type RecordFilters, type SeizedPropertyItem } from '../types/record';
import { DEFAULT_STATION_NAME } from './storage';

export function formatDateDisplay(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

export function formatQuantity(qty: number): string {
  if (!Number.isFinite(qty)) return '0.00';
  return qty.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatCurrencyInr(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0.00';
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getPropertyTotals(items?: SeizedPropertyItem[]): {
  totalCount: number;
  totalValue: number;
  summaryText: string;
} {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) {
    return { totalCount: 0, totalValue: 0, summaryText: '' };
  }
  const totalCount = list.reduce((sum, it) => sum + (Number(it.count) || 0), 0);
  const totalValue = list.reduce((sum, it) => sum + (Number(it.totalPrice) || 0), 0);
  const summaryText = list
    .map((it) => {
      const label = it.itemName || 'Item';
      const sizePart = it.size ? ` (${it.size})` : '';
      return `${label}${sizePart} x ${it.count} @ ${formatCurrencyInr(it.mrp)} = ${formatCurrencyInr(it.totalPrice)}`;
    })
    .join(' | ');
  return { totalCount, totalValue: Number(totalValue.toFixed(2)), summaryText };
}

function slugifyStation(stationName?: string): string {
  const clean = (stationName || '').trim().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return clean ? clean.slice(0, 36) : 'AP_Excise';
}

export function maskAadhaarDisplay(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '—';
  if (cleaned === '[Aadhaar Redacted]') return '[Aadhaar Redacted]';
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 12) {
    return `XXXX-XXXX-${digits.slice(8)}`;
  }
  if (cleaned.length > 4 && !cleaned.includes('X')) {
    return `${'X'.repeat(Math.min(cleaned.length - 4, 8))}${cleaned.slice(-4)}`;
  }
  return cleaned;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  // Guard against spreadsheet formula injection on string values starting with dangerous characters
  const needsFormulaGuard =
    typeof value === 'string' && str.length > 0 && /^[=+\-@\t\r]/.test(str) && !/^\[Aadhaar Redacted\]$/.test(str);
  const safeStr = needsFormulaGuard ? `'${str}` : str;
  const escaped = safeStr.replaceAll('"', '""');
  return `"${escaped}"`;
}

export function recordToRow(rec: CrimeRecord): (string | number)[] {
  const propTotals = getPropertyTotals(rec.seizedPropertyItems);
  return [
    rec.crNo,
    formatDateDisplay(rec.date),
    rec.time || '',
    rec.reportTime || '',
    rec.sceneOfOffence,
    rec.sectionOfLaw,
    rec.surname || '',
    rec.accusedName,
    rec.swdo,
    rec.ro,
    rec.dNo,
    rec.village,
    rec.mandal,
    rec.district,
    rec.state || 'Andhra Pradesh',
    rec.aadharNo || '[Aadhaar Redacted]',
    rec.phoneNumber,
    rec.propertyType,
    rec.propertyName || rec.propertyType,
    Number(rec.quantityLts.toFixed(2)),
    rec.ceSent || 'No',
    rec.ceReceived || 'No',
    propTotals.summaryText,
    propTotals.totalCount,
    propTotals.totalValue,
    rec.vehicleDetails,
    rec.ceNumber,
    rec.sNo,
    formatDateDisplay(rec.ceDate),
    rec.complainantName || '',
    rec.complainantDesignation || '',
    rec.complainantTeam || '',
    rec.complainantStation || '',
    rec.complainantPhone || '',
    rec.registeringOfficerName || '',
    rec.registeringOfficerRank || '',
    rec.registeringOfficerTeam || '',
    rec.registeringOfficerBadgeNo || '',
    rec.registeringOfficerPhone || '',
    rec.confiscationStatus || 'Pending',
    rec.confiscationOrderNo || '',
    formatDateDisplay(rec.confiscationDate),
    rec.confiscationAuthority || '',
    rec.confiscationRemarks || '',
    rec.vehicleConfiscationStatus || 'Not Applicable',
    rec.vehicleConfiscationOrderNo || '',
    formatDateDisplay(rec.vehicleConfiscationDate),
    rec.vehicleConfiscationAuthority || '',
    rec.vehicleConfiscationRemarks || '',
  ];
}

export function exportToCsv(records: CrimeRecord[], stationName?: string): void {
  const headerLine = CSV_HEADERS.map((h) => escapeCsvCell(h)).join(',');
  const dataLines = records.map((rec) =>
    recordToRow(rec)
      .map((cell) => escapeCsvCell(cell))
      .join(',')
  );

  // Prefix UTF-8 BOM so Excel and Google Sheets preserve encoding cleanly
  const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slugifyStation(stationName)}_Crime_Records_${stamp}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportToDoc(
  records: CrimeRecord[],
  filters: RecordFilters,
  stationName?: string
): void {
  const resolvedStation = stationName?.trim() || DEFAULT_STATION_NAME;
  const totalCases = records.length;
  const totalQty = records.reduce((sum, r) => sum + (Number(r.quantityLts) || 0), 0);
  const totalVehicles = records.filter((r) => r.vehicleDetails.trim().length > 0).length;
  const grandTotalValue = records.reduce(
    (sum, r) => sum + getPropertyTotals(r.seizedPropertyItems).totalValue,
    0
  );
  const generatedOn = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const activeFilters: string[] = [];
  if (filters.search.trim()) activeFilters.push(`Search: "${filters.search.trim()}"`);
  if (filters.year !== 'ALL') activeFilters.push(`Year: ${filters.year}`);
  if (filters.mandal !== 'ALL') activeFilters.push(`Mandal: ${filters.mandal}`);
  if (filters.sectionOfLaw !== 'ALL') activeFilters.push(`Section: ${filters.sectionOfLaw}`);
  if (filters.propertyFilter !== 'ALL') activeFilters.push(`Property: ${filters.propertyFilter}`);
  if (filters.surnameFilter !== 'ALL') activeFilters.push(`Surname: ${filters.surnameFilter}`);
  if (filters.stateFilter !== 'ALL') activeFilters.push(`State: ${filters.stateFilter}`);
  const filterSummary = activeFilters.length > 0 ? activeFilters.join(' | ') : 'All Registered Records';

  const tableRows = records
    .map((rec, index) => {
      const addressParts = [rec.dNo ? `D.No: ${rec.dNo}` : '', rec.ro, rec.village, rec.mandal, rec.district, rec.state]
        .filter(Boolean)
        .join(', ');

      return `
        <tr style="background-color: ${index % 2 === 0 ? '#FFFFFF' : '#F4F6F9'};">
          <td style="border: 1px solid #CBD5E1; padding: 6px; font-size: 9pt; vertical-align: top;">${index + 1}</td>
          <td style="border: 1px solid #CBD5E1; padding: 6px; font-size: 9pt; vertical-align: top;">
            <strong>${escapeHtml(rec.crNo)}</strong><br/>
            ${escapeHtml(formatDateDisplay(rec.date))}${rec.time ? ` ${escapeHtml(rec.time)}` : ''}
            ${rec.reportTime ? `<br/>Report: ${escapeHtml(rec.reportTime)}` : ''}
          </td>
          <td style="border: 1px solid #CBD5E1; padding: 6px; font-size: 9pt; vertical-align: top;">
            <strong>${escapeHtml(rec.sectionOfLaw)}</strong><br/>
            Scene: ${escapeHtml(rec.sceneOfOffence || '—')}
          </td>
          <td style="border: 1px solid #CBD5E1; padding: 6px; font-size: 9pt; vertical-align: top;">
            <strong>${escapeHtml([rec.surname, rec.accusedName].filter(Boolean).join(' '))}</strong><br/>
            ${rec.swdo ? `${escapeHtml(rec.swdo)}<br/>` : ''}
            ${escapeHtml(addressParts || '—')}<br/>
            Aadhaar: ${escapeHtml(maskAadhaarDisplay(rec.aadharNo))}<br/>
            Ph: ${escapeHtml(rec.phoneNumber || '—')}
          </td>
          <td style="border: 1px solid #CBD5E1; padding: 6px; font-size: 9pt; vertical-align: top;">
            <strong>${escapeHtml(rec.propertyName || rec.propertyType)}</strong><br/>
            <span style="color: #475569; font-size: 8pt;">Type: ${escapeHtml(rec.propertyType)}</span><br/>
            <strong>${escapeHtml(formatQuantity(rec.quantityLts))} Lts</strong><br/>
            <span style="font-size: 8pt;">CE Sent: ${escapeHtml(rec.ceSent || 'No')} | Recd: ${escapeHtml(rec.ceReceived || 'No')}</span>
            ${
              rec.seizedPropertyItems && rec.seizedPropertyItems.length > 0
                ? `<div style="margin-top: 4px; padding-top: 4px; border-top: 1px solid #CBD5E1; font-size: 7.5pt; color: #334155;">${rec.seizedPropertyItems
                    .map(
                      (it) =>
                        `${escapeHtml(it.itemName || 'Item')}${it.size ? ` (${escapeHtml(it.size)})` : ''}: ${escapeHtml(String(it.count))} × ${escapeHtml(formatCurrencyInr(it.mrp))} = <strong>${escapeHtml(formatCurrencyInr(it.totalPrice))}</strong>`
                    )
                    .join('<br/>')}<br/><strong>Total: ${escapeHtml(String(getPropertyTotals(rec.seizedPropertyItems).totalCount))} pcs · ${escapeHtml(formatCurrencyInr(getPropertyTotals(rec.seizedPropertyItems).totalValue))}</strong></div>`
                : ''
            }
          </td>
          <td style="border: 1px solid #CBD5E1; padding: 6px; font-size: 8.5pt; vertical-align: top;">
            ${escapeHtml(rec.vehicleDetails || 'None')}
            ${rec.vehicleConfiscationStatus && rec.vehicleConfiscationStatus !== 'Not Applicable' ? `<br/><strong>Conf:</strong> ${escapeHtml(rec.vehicleConfiscationStatus)}` : ''}
            ${rec.vehicleConfiscationOrderNo ? `<br/>Order: ${escapeHtml(rec.vehicleConfiscationOrderNo)}` : ''}
          </td>
          <td style="border: 1px solid #CBD5E1; padding: 6px; font-size: 8.5pt; vertical-align: top;">
            CE No: ${escapeHtml(rec.ceNumber || '—')}<br/>
            S.No: ${escapeHtml(rec.sNo || '—')}<br/>
            Date: ${escapeHtml(formatDateDisplay(rec.ceDate))}<br/>
            <strong>Status: ${escapeHtml(rec.confiscationStatus || 'Pending')}</strong>
            ${rec.confiscationOrderNo ? `<br/>Order: ${escapeHtml(rec.confiscationOrderNo)}` : ''}
            ${rec.confiscationDate ? `<br/>Order Dt: ${escapeHtml(formatDateDisplay(rec.confiscationDate))}` : ''}
          </td>
          <td style="border: 1px solid #CBD5E1; padding: 6px; font-size: 8.5pt; vertical-align: top;">
            <strong>Complainant:</strong> ${escapeHtml(rec.complainantName || '—')}${rec.complainantDesignation ? `<br/>${escapeHtml(rec.complainantDesignation)}` : ''}${rec.complainantTeam ? `<br/>Team: ${escapeHtml(rec.complainantTeam)}` : ''}${rec.complainantPhone ? `<br/>Ph: ${escapeHtml(rec.complainantPhone)}` : ''}<br/>
            <strong>Reg. Officer:</strong> ${escapeHtml(rec.registeringOfficerName || '—')}${rec.registeringOfficerRank ? `<br/>${escapeHtml(rec.registeringOfficerRank)}` : ''}${rec.registeringOfficerTeam ? `<br/>Team: ${escapeHtml(rec.registeringOfficerTeam)}` : ''}${rec.registeringOfficerBadgeNo ? ` (${escapeHtml(rec.registeringOfficerBadgeNo)})` : ''}
          </td>
        </tr>
      `;
    })
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>AP Prohibition &amp; Excise Crime Records Report</title>
        <!--[if gte mso 9]>
          <xml>
            <w:WordDocument>
              <w:View>Print</w:View>
              <w:Zoom>100</w:Zoom>
              <w:DoNotOptimizeForBrowser/>
            </w:WordDocument>
          </xml>
        <![endif]-->
        <style>
          @page { size: landscape; margin: 0.5in; }
          body { font-family: Arial, Helvetica, sans-serif; color: #0F1E33; font-size: 10pt; }
          table { border-collapse: collapse; width: 100%; }
        </style>
      </head>
      <body>
        <div style="border-bottom: 3px solid #D4AF37; background-color: #0B2545; color: #FFFFFF; padding: 14px 18px; margin-bottom: 14px;">
          <div style="font-size: 9pt; letter-spacing: 1px; color: #F8F1DA; text-transform: uppercase;">Government of Andhra Pradesh · Prohibition &amp; Excise Department</div>
          <div style="font-size: 16pt; font-weight: bold; margin-top: 2px;">${escapeHtml(resolvedStation)} — Crime Records Report</div>
          <div style="font-size: 9pt; color: #E2E8F0; margin-top: 4px;">Generated: ${escapeHtml(generatedOn)} &nbsp;|&nbsp; Filter: ${escapeHtml(filterSummary)}</div>
        </div>

        <table style="margin-bottom: 14px;">
          <tr>
            <td style="border: 1px solid #CBD5E1; background-color: #F4F6F9; padding: 8px 12px; width: 25%;">
              <div style="font-size: 8pt; color: #475569; text-transform: uppercase;">Total Cases</div>
              <div style="font-size: 14pt; font-weight: bold; color: #0B2545;">${totalCases}</div>
            </td>
            <td style="border: 1px solid #CBD5E1; background-color: #F4F6F9; padding: 8px 12px; width: 25%;">
              <div style="font-size: 8pt; color: #475569; text-transform: uppercase;">Total Seized Quantity</div>
              <div style="font-size: 14pt; font-weight: bold; color: #0B2545;">${escapeHtml(formatQuantity(totalQty))} Lts</div>
            </td>
            <td style="border: 1px solid #CBD5E1; background-color: #F4F6F9; padding: 8px 12px; width: 25%;">
              <div style="font-size: 8pt; color: #475569; text-transform: uppercase;">Total Seized Value</div>
              <div style="font-size: 14pt; font-weight: bold; color: #0B2545;">${escapeHtml(formatCurrencyInr(grandTotalValue))}</div>
            </td>
            <td style="border: 1px solid #CBD5E1; background-color: #F4F6F9; padding: 8px 12px; width: 25%;">
              <div style="font-size: 8pt; color: #475569; text-transform: uppercase;">Total Vehicles Seized</div>
              <div style="font-size: 14pt; font-weight: bold; color: #0B2545;">${totalVehicles}</div>
            </td>
          </tr>
        </table>

        <table>
          <thead>
            <tr style="background-color: #0B2545; color: #FFFFFF;">
              <th style="border: 1px solid #0B2545; padding: 7px 6px; font-size: 8pt; text-align: left; width: 4%;">#</th>
              <th style="border: 1px solid #0B2545; padding: 7px 6px; font-size: 8pt; text-align: left; width: 10%;">Cr.No &amp; Date</th>
              <th style="border: 1px solid #0B2545; padding: 7px 6px; font-size: 8pt; text-align: left; width: 14%;">Section &amp; Scene</th>
              <th style="border: 1px solid #0B2545; padding: 7px 6px; font-size: 8pt; text-align: left; width: 20%;">Accused Details</th>
              <th style="border: 1px solid #0B2545; padding: 7px 6px; font-size: 8pt; text-align: left; width: 12%;">Seized Property</th>
              <th style="border: 1px solid #0B2545; padding: 7px 6px; font-size: 8pt; text-align: left; width: 10%;">Vehicle</th>
              <th style="border: 1px solid #0B2545; padding: 7px 6px; font-size: 8pt; text-align: left; width: 13%;">CE &amp; Confiscation</th>
              <th style="border: 1px solid #0B2545; padding: 7px 6px; font-size: 8pt; text-align: left; width: 17%;">Complainant &amp; Officer</th>
            </tr>
          </thead>
          <tbody>
            ${
              tableRows ||
              `<tr><td colspan="8" style="border: 1px solid #CBD5E1; padding: 14px; text-align: center; color: #64748B;">No records match the selected filters.</td></tr>`
            }
          </tbody>
        </table>

        <table style="margin-top: 32px;">
          <tr>
            <td style="width: 65%; font-size: 8.5pt; color: #64748B;">
              Station Register Export &mdash; Ready for review and archival in Google Docs or Microsoft Word.
            </td>
            <td style="width: 35%; text-align: right; font-size: 9.5pt; color: #0B2545;">
              <div style="border-top: 1px solid #334155; display: inline-block; padding-top: 5px; min-width: 210px; text-align: center;">
                <strong>Station House Officer</strong><br/>
                ${escapeHtml(resolvedStation)}
              </div>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  const blob = new Blob(['\uFEFF', html], { type: 'application/msword;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slugifyStation(resolvedStation)}_Report_${stamp}.doc`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
