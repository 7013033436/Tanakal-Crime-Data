import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
} from 'docx';
import type { ChargeSheetDraft, CrimeRecord } from '../types/record';
import {
  DEFAULT_CHECKLIST_FORMS,
  buildAccusedFullName,
  buildConfiscationSummary,
  buildJurisdictionLine,
  buildPropertyParticularsLine,
  buildWitnessRoleSummary,
  formatDotDate,
} from './chargeSheet';

const FONT = 'Georgia';
const BODY_SIZE = 21; // 10.5pt
const TABLE_SIZE = 20; // 10pt
const HEADING_SIZE = 23; // 11.5pt
const LINE_SPACING = 285; // ~1.2 line height

const THIN_BORDER = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: '1E293B',
};

const ALL_BORDERS = {
  top: THIN_BORDER,
  bottom: THIN_BORDER,
  left: THIN_BORDER,
  right: THIN_BORDER,
};

const NO_BORDER = {
  style: BorderStyle.NONE,
  size: 0,
  color: 'FFFFFF',
};

const NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
};

const CELL_MARGIN = {
  top: 75,
  bottom: 75,
  left: 115,
  right: 115,
};

function txt(
  text: string,
  opts?: {
    bold?: boolean;
    italics?: boolean;
    underline?: boolean;
    size?: number;
    color?: string;
  }
): TextRun {
  return new TextRun({
    text,
    font: FONT,
    size: opts?.size ?? BODY_SIZE,
    bold: opts?.bold ?? false,
    italics: opts?.italics ?? false,
    color: opts?.color ?? '000000',
    underline: opts?.underline ? { type: UnderlineType.SINGLE } : undefined,
  });
}

function pJustified(text: string, indentFirstLine = 600, spaceAfter = 140): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: indentFirstLine > 0 ? { firstLine: indentFirstLine } : undefined,
    spacing: { after: spaceAfter, line: LINE_SPACING },
    children: [txt(text)],
  });
}

function signatureBlock(rank: string, stationName: string, spaceBefore = 520): Paragraph[] {
  const rankClean = (rank || 'Proh. & Excise Sub-Inspector').replace(/,?\s*$/, ',');
  const stationClean = (stationName || 'Proh. & Excise Station').replace(/\.?\s*$/, '.');
  return [
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: spaceBefore, after: 40, line: 260 },
      indent: { right: 200 },
      children: [txt(rankClean, { size: TABLE_SIZE })],
    }),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { before: 0, after: 0, line: 260 },
      indent: { right: 200 },
      children: [txt(stationClean, { size: TABLE_SIZE })],
    }),
  ];
}

function splitLinesToRuns(lines: string[], size = TABLE_SIZE): TextRun[] {
  const runs: TextRun[] = [];
  lines.forEach((line, idx) => {
    runs.push(
      new TextRun({
        text: line,
        font: FONT,
        size,
        break: idx === 0 ? 0 : 1,
      })
    );
  });
  return runs;
}

function buildAccusedAddressLines(record: CrimeRecord, draft: ChargeSheetDraft): string[] {
  const fullName = buildAccusedFullName(record) || '—';
  const ageSuffix = draft.accusedAge?.trim() ? `, Age: ${draft.accusedAge.trim()}` : '';
  const lines: string[] = [`${fullName}${ageSuffix},`];
  if (record.swdo.trim()) lines.push(`${record.swdo.trim().replace(/,$/, '')},`);
  const roPart = [record.dNo ? `D.No. ${record.dNo}` : '', record.ro].filter(Boolean).join(', ');
  if (roPart) lines.push(`R/o ${roPart},`);
  if (record.village.trim()) lines.push(`${record.village.trim()},`);
  if (record.mandal.trim()) lines.push(`${record.mandal.trim()} Mandal,`);
  const distState = [
    record.district.trim() ? `${record.district.trim()} District` : '',
    record.state && record.state.trim() && record.state.trim().toLowerCase() !== 'andhra pradesh'
      ? record.state.trim()
      : '',
  ]
    .filter(Boolean)
    .join(', ');
  if (distState) lines.push(`${distState}.`);
  return lines;
}

function buildComplainantLines(record: CrimeRecord, draft: ChargeSheetDraft): string[] {
  const lines: string[] = [];
  if (record.complainantName.trim()) {
    lines.push(`${record.complainantName.trim()},`);
  }
  lines.push(`${record.complainantDesignation.trim() || 'Enforcement Sub-Inspector'},`);
  lines.push(`${record.complainantStation.trim() || draft.stationName}.`);
  return lines;
}

export async function exportChargeSheetDocx(
  draft: ChargeSheetDraft,
  record: CrimeRecord
): Promise<void> {
  const fullName = buildAccusedFullName(record) || 'the accused';
  const station = draft.stationName.trim() || 'Proh. & Excise Station';
  const courtHeadingRaw = draft.courtName.trim() || 'ADDL. JUDICIAL FIRST CLASS MAGISTRATE';
  const courtUpper = courtHeadingRaw.toUpperCase().startsWith("IN THE COURT")
    ? courtHeadingRaw.toUpperCase()
    : `IN THE COURT OF HON'BLE ${courtHeadingRaw.toUpperCase()}`;
  const dateDot = formatDotDate(record.date);
  const filingDot = draft.filingDate ? formatDotDate(draft.filingDate) : '';
  const firLine = `Cr. No.${record.crNo}, Dt: ${dateDot}, U/Sec. ${record.sectionOfLaw}`;
  const ccDisplay = draft.ccNumber?.trim() ? draft.ccNumber.trim() : '       /      ';

  const accusedLines = buildAccusedAddressLines(record, draft);
  const complainantLines = buildComplainantLines(record, draft);
  const jurisdictionText = draft.jurisdictionLine?.trim() || buildJurisdictionLine(record);
  const witnessSummaryText =
    draft.witnessRoleSummary?.trim() || buildWitnessRoleSummary(record, draft.witnesses);
  const briefParagraphs = (draft.briefFacts || '')
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter(Boolean);
  const ceParagraph =
    draft.ceResultSummary?.trim() ||
    (record.ceNumber
      ? `During the course of further investigation, the samples were sent to the ${draft.ceLabDetails || 'Chemical Examiner Laboratory'} for chemical analysis and the Chemical Examiner report vide C.E.No: ${record.ceNumber}, Dt: ${formatDotDate(record.ceDate)}, Sl.No. ${record.sNo || '—'} is enclosed.`
      : '');
  const confiscationParagraph =
    draft.confiscationSummary?.trim() || buildConfiscationSummary(record);
  const propertyParticulars = buildPropertyParticularsLine(record);
  const checklistForms =
    draft.checklistForms && draft.checklistForms.length > 0
      ? draft.checklistForms
      : [...DEFAULT_CHECKLIST_FORMS];
  const lwRange =
    draft.witnesses.length > 0
      ? draft.witnesses.length === 1
        ? draft.witnesses[0].lwNo
        : `${draft.witnesses[0].lwNo} to ${draft.witnesses[draft.witnesses.length - 1].lwNo}`
      : '—';
  const magistrateLines = (
    draft.magistrateTitle?.trim() ||
    `${courtHeadingRaw.replace(/,?\s*$/, '.')}`
  )
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // Content width in twips for A4 (11906) minus 1080*2 margins = 9746 twips
  const CONTENT_W = 9746;

  // Cause Title: Complainant / Accused borderless 2-col table
  const betweenTable = new Table({
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [6800, CONTENT_W - 6800],
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 6800, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                spacing: { after: 30, line: 260 },
                children: [txt('State Represented through')],
              }),
              new Paragraph({
                spacing: { after: 30, line: 260 },
                children: [txt(`The ${record.complainantDesignation.trim() || 'Enforcement Sub-Inspector'},`)],
              }),
              new Paragraph({
                spacing: { after: 0, line: 260 },
                children: [txt(`${record.complainantStation.trim() || station}.`)],
              }),
            ],
          }),
          new TableCell({
            width: { size: CONTENT_W - 6800, type: WidthType.DXA },
            borders: NO_BORDERS,
            verticalAlign: VerticalAlign.BOTTOM,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 0 },
                children: [txt('..... Complainant')],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const accusedTable = new Table({
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [6800, CONTENT_W - 6800],
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 6800, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                spacing: { after: 0, line: 265 },
                children: splitLinesToRuns(accusedLines, BODY_SIZE),
              }),
            ],
          }),
          new TableCell({
            width: { size: CONTENT_W - 6800, type: WidthType.DXA },
            borders: NO_BORDERS,
            verticalAlign: VerticalAlign.BOTTOM,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 0 },
                children: [txt('............Accused')],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // PAGE 3: Memo of Evidence Table
  const memoWidths = [1100, 3946, 4700];
  const memoRows: TableRow[] = draft.witnesses.map((w) => {
    const col2Lines = [
      w.name || '____________________',
      ...(w.designationOrAddress ? w.designationOrAddress.split(',').map((s) => s.trim()).filter(Boolean) : ['—']),
    ];
    return new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: memoWidths[0], type: WidthType.DXA },
          borders: ALL_BORDERS,
          margins: CELL_MARGIN,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [txt(w.lwNo, { size: TABLE_SIZE, bold: false })],
            }),
          ],
        }),
        new TableCell({
          width: { size: memoWidths[1], type: WidthType.DXA },
          borders: ALL_BORDERS,
          margins: CELL_MARGIN,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              spacing: { line: 255 },
              children: splitLinesToRuns(col2Lines, TABLE_SIZE),
            }),
          ],
        }),
        new TableCell({
          width: { size: memoWidths[2], type: WidthType.DXA },
          borders: ALL_BORDERS,
          margins: CELL_MARGIN,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { line: 255 },
              children: [txt(w.factsToProve || '—', { size: TABLE_SIZE })],
            }),
          ],
        }),
      ],
    });
  });

  const memoTable = new Table({
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: memoWidths,
    rows:
      memoRows.length > 0
        ? memoRows
        : [
            new TableRow({
              children: [
                new TableCell({
                  columnSpan: 3,
                  borders: ALL_BORDERS,
                  margins: CELL_MARGIN,
                  children: [new Paragraph({ children: [txt('No witnesses recorded.', { size: TABLE_SIZE })] })],
                }),
              ],
            }),
          ],
  });

  // PAGE 4: AP Excise Charge Sheet numbered table (1-7)
  const formWidths = [600, 3546, 5600];
  const formRow = (num: string, label: string, valueRuns: TextRun[], centerValue = false) =>
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: formWidths[0], type: WidthType.DXA },
          borders: { top: THIN_BORDER, bottom: THIN_BORDER, left: THIN_BORDER, right: NO_BORDER },
          margins: CELL_MARGIN,
          verticalAlign: VerticalAlign.TOP,
          children: [new Paragraph({ children: [txt(num, { size: TABLE_SIZE })] })],
        }),
        new TableCell({
          width: { size: formWidths[1], type: WidthType.DXA },
          borders: { top: THIN_BORDER, bottom: THIN_BORDER, left: NO_BORDER, right: THIN_BORDER },
          margins: CELL_MARGIN,
          verticalAlign: VerticalAlign.TOP,
          children: [
            new Paragraph({
              spacing: { line: 250 },
              children: [txt(label, { size: TABLE_SIZE })],
            }),
          ],
        }),
        new TableCell({
          width: { size: formWidths[2], type: WidthType.DXA },
          borders: ALL_BORDERS,
          margins: CELL_MARGIN,
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              alignment: centerValue ? AlignmentType.CENTER : AlignmentType.LEFT,
              spacing: { line: 255 },
              children: valueRuns,
            }),
          ],
        }),
      ],
    });

  const csFormHeaderTable = new Table({
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [4000, 3146, 2600],
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 4000, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [new Paragraph({ children: [txt(station, { size: TABLE_SIZE })] })],
          }),
          new TableCell({
            width: { size: 3146, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [txt(`F.I.R : ${record.crNo}`, { size: TABLE_SIZE })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 2600, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [txt(`DATE : ${dateDot}`, { size: TABLE_SIZE })],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const csFormTable = new Table({
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: formWidths,
    rows: [
      formRow(
        '1.',
        'Name and address of Complainant or Informant',
        splitLinesToRuns(complainantLines, TABLE_SIZE)
      ),
      formRow(
        '2.',
        'Name and address of Accused person not sent up for trial whether arrested including absconders (show absconders in red ink)',
        splitLinesToRuns(accusedLines, TABLE_SIZE)
      ),
      formRow(
        '3.',
        'Name and address of accused persons sent up for trial',
        [txt(draft.accusedSentForTrial?.trim() || '-do-', { size: TABLE_SIZE })],
        true
      ),
      formRow(
        '4.',
        'On bail or recognizance',
        [txt(draft.bailStatus?.trim() || 'On Bail.', { size: TABLE_SIZE })]
      ),
      formRow(
        '5.',
        'Property (Including weapons) found with particulars of where, when and by whom found and whether forwarded to Magistrate',
        [txt(propertyParticulars, { size: TABLE_SIZE })]
      ),
      formRow(
        '6.',
        'Name and address of Witnesses',
        [txt('Memo of evidence enclosed', { size: TABLE_SIZE })]
      ),
      formRow(
        '7.',
        'Charge or information, Name of offence and circumstances connected with it, intensive details and what section of law charged',
        [txt(`U/Sec. ${record.sectionOfLaw}`, { size: TABLE_SIZE })]
      ),
    ],
  });

  // PAGE 5: CHECK LIST FOR CHECKING THE CHARGE SHEET (1-11)
  const chkWidths = [600, 3846, 300, 5000];
  const chkRow = (num: string, label: string, val: string) =>
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          width: { size: chkWidths[0], type: WidthType.DXA },
          borders: ALL_BORDERS,
          margins: CELL_MARGIN,
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [txt(num, { size: TABLE_SIZE })] })],
        }),
        new TableCell({
          width: { size: chkWidths[1], type: WidthType.DXA },
          borders: ALL_BORDERS,
          margins: CELL_MARGIN,
          children: [new Paragraph({ spacing: { line: 245 }, children: [txt(label, { size: TABLE_SIZE })] })],
        }),
        new TableCell({
          width: { size: chkWidths[2], type: WidthType.DXA },
          borders: ALL_BORDERS,
          margins: { top: 75, bottom: 75, left: 40, right: 40 },
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [txt(':', { size: TABLE_SIZE })] })],
        }),
        new TableCell({
          width: { size: chkWidths[3], type: WidthType.DXA },
          borders: ALL_BORDERS,
          margins: CELL_MARGIN,
          children: [new Paragraph({ spacing: { line: 245 }, children: [txt(val, { size: TABLE_SIZE })] })],
        }),
      ],
    });

  const checklistSubRows: TableRow[] = checklistForms.map(
    (itemText) =>
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: chkWidths[0], type: WidthType.DXA },
            borders: ALL_BORDERS,
            margins: CELL_MARGIN,
            children: [new Paragraph({ children: [txt('', { size: TABLE_SIZE })] })],
          }),
          new TableCell({
            width: { size: CONTENT_W - chkWidths[0], type: WidthType.DXA },
            columnSpan: 3,
            borders: ALL_BORDERS,
            margins: CELL_MARGIN,
            children: [new Paragraph({ children: [txt(itemText, { size: TABLE_SIZE })] })],
          }),
        ],
      })
  );

  const checklistTable = new Table({
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: chkWidths,
    rows: [
      chkRow('1', 'Name of the Police Station', station.toUpperCase()),
      chkRow('2', 'F.I.R No. and Section of Law', firLine),
      chkRow('3', 'Number of Accused', draft.numberOfAccused?.trim() || '01'),
      chkRow('4', 'Alleged offences against the Accused in Charge sheet.', `U/Sec. ${record.sectionOfLaw}`),
      chkRow('5', 'Particulars about statements of Witnesses', lwRange),
      chkRow('6', 'FIR, Part-I C.D. & Remand Report', draft.firCdNote?.trim() || 'Filed F.I.R. with Part-1 C.Ds and other files.'),
      chkRow('7', 'Whether the accused is on Bail / Judicial Custody', draft.bailStatus?.trim() || 'On Bail'),
      chkRow('8', 'Remand Warrants / Bail Bonds', draft.remandWarrants?.trim() || '--------'),
      chkRow('9', 'Date of filing the charge sheet', filingDot),
      chkRow('10', 'Whether copies of documents for the accused are filed', draft.documentsCopiesNote?.trim() || 'Accused Copies files'),
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: chkWidths[0], type: WidthType.DXA },
            borders: ALL_BORDERS,
            margins: CELL_MARGIN,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [txt('11', { size: TABLE_SIZE })] })],
          }),
          new TableCell({
            width: { size: CONTENT_W - chkWidths[0], type: WidthType.DXA },
            columnSpan: 3,
            borders: ALL_BORDERS,
            margins: CELL_MARGIN,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [txt('Particulars about the Forms / certificates / Reports etc.,', { size: TABLE_SIZE })],
              }),
            ],
          }),
        ],
      }),
      ...checklistSubRows,
    ],
  });

  const dtCcTable = new Table({
    layout: TableLayoutType.FIXED,
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [5200, CONTENT_W - 5200],
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 5200, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                children: [txt('Dt. ..............................', { bold: true, size: TABLE_SIZE })],
              }),
            ],
          }),
          new TableCell({
            width: { size: CONTENT_W - 5200, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [txt(`C.C. No. ${ccDisplay}`, { bold: true, size: TABLE_SIZE })],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4 Portrait
            margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 },
          },
        },
        children: [
          // ==================== PAGE 1 & 2: CAUSE TITLE + NARRATIVE ====================
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200, line: 290 },
            children: [txt(courtUpper, { bold: true, underline: true, size: HEADING_SIZE })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 120 },
            children: [txt(`CC No.  ${ccDisplay}`, { size: BODY_SIZE })],
          }),
          new Paragraph({
            spacing: { after: 60 },
            children: [txt('BETWEEN :', { underline: true, size: BODY_SIZE })],
          }),
          betweenTable,
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 140, after: 140 },
            children: [txt('-Vs-', { bold: false, size: BODY_SIZE })],
          }),
          accusedTable,
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 240, after: 220, line: 280 },
            children: [
              txt(`Charge sheet filed in Cr. No.${record.crNo}, U/Sec. ${record.sectionOfLaw} of ${station}.`, {
                bold: true,
                underline: true,
                size: BODY_SIZE,
              }),
            ],
          }),
          pJustified(jurisdictionText),
          pJustified(witnessSummaryText),
          ...briefParagraphs.map((para) => pJustified(para)),
          ...(ceParagraph ? [pJustified(ceParagraph)] : []),
          ...(confiscationParagraph ? [pJustified(confiscationParagraph)] : []),
          pJustified(
            `Thus, the accused committed an offence punishable under section ${record.sectionOfLaw}.`
          ),
          pJustified(
            draft.prayerText ||
              `It is therefore, prayed in the light of the averments herein, documents and other materials filed with this report U/s. 193 BNSS., this Hon'ble court may kindly take cognizance of the offence committed by the accused person as noted above and take such steps for trial as deemed appropriate.`
          ),
          ...signatureBlock(draft.investigatingOfficerRank, station, 540),

          // ==================== PAGE 3: MEMO OF EVIDENCE ====================
          new Paragraph({ children: [new PageBreak()] }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 260, line: 290 },
            children: [
              txt(
                `Memo of Evidence in Cr. No. ${record.crNo}, Dt: ${dateDot}, U/Sec. ${record.sectionOfLaw} of ${station}.`,
                { bold: true, underline: true, size: BODY_SIZE }
              ),
            ],
          }),
          memoTable,
          ...signatureBlock(draft.investigatingOfficerRank, station, 600),

          // ==================== PAGE 4: AP EXCISE CHARGE SHEET FORM (1-7) ====================
          new Paragraph({ children: [new PageBreak()] }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 100, after: 40 },
            children: [txt('GOVERNMENT OF ANDHRA PRADESH', { bold: true, size: HEADING_SIZE })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 60 },
            children: [txt('PROHIBITION AND EXCISE DEPARTMENT', { bold: true, size: BODY_SIZE })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 180 },
            children: [txt('CHARGE SHEET', { bold: true, size: 30 })],
          }),
          new Paragraph({
            border: {
              bottom: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
            },
            spacing: { after: 140 },
            children: [],
          }),
          csFormHeaderTable,
          new Paragraph({ spacing: { after: 140 }, children: [] }),
          csFormTable,
          ...signatureBlock(draft.investigatingOfficerRank, station, 560),

          // ==================== PAGE 5: CHECK LIST FOR CHECKING THE CHARGE SHEET ====================
          new Paragraph({ children: [new PageBreak()] }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 40, after: 60 },
            children: [txt(`In the Court of the ${courtHeadingRaw}`, { bold: true, size: HEADING_SIZE })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 180 },
            children: [
              txt('CHECK LIST FOR CHECKING THE CHARGE SHEET', {
                bold: true,
                underline: true,
                size: BODY_SIZE,
              }),
            ],
          }),
          checklistTable,
          new Paragraph({
            spacing: { before: 180, after: 280 },
            children: [txt('Checked by me and is in order. Hence, submitted for orders.', { size: TABLE_SIZE })],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [txt('Chief Ministerial Officer.', { size: TABLE_SIZE })],
          }),
          new Paragraph({
            spacing: { after: 80 },
            children: [
              txt(
                '................................................................................................................',
                { size: TABLE_SIZE }
              ),
            ],
          }),
          new Paragraph({
            spacing: { after: 220 },
            children: [
              txt(
                '................................................................................................................',
                { size: TABLE_SIZE }
              ),
            ],
          }),
          dtCcTable,
          new Paragraph({
            spacing: { before: 160, after: 140 },
            children: [txt('Perused the entire case record and checklist.', { size: TABLE_SIZE })],
          }),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 160, line: 270 },
            children: [
              txt(`As there are sufficient grounds to proceed against the Accused ${fullName}, this case is taken on cognizance for the offences `, { size: TABLE_SIZE }),
              txt(`U/Sec. ${record.sectionOfLaw}`, { bold: true, size: TABLE_SIZE }),
              txt(', Issue Summons to the Accused.', { size: TABLE_SIZE }),
            ],
          }),
          new Paragraph({
            spacing: { after: 560 },
            children: [txt('Call on ________________________ .', { size: TABLE_SIZE })],
          }),
          ...magistrateLines.map((line, idx) =>
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              indent: { right: 200 },
              spacing: { before: 0, after: idx === magistrateLines.length - 1 ? 0 : 40, line: 260 },
              children: [txt(line, { size: TABLE_SIZE })],
            })
          ),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const safeCr = record.crNo.replace(/[^a-zA-Z0-9_-]/g, '_');
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `Charge_Sheet_CrNo_${safeCr}.docx`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
