import type { ChargeSheetDraft, CrimeRecord } from '../types/record';
import {
  DEFAULT_CHECKLIST_FORMS,
  buildAccusedFullName,
  buildConfiscationSummary,
  buildJurisdictionLine,
  buildPropertyParticularsLine,
  buildWitnessRoleSummary,
  formatDotDate,
} from '../utils/chargeSheet';

interface PrintChargeSheetProps {
  draft: ChargeSheetDraft | null;
  record: CrimeRecord | null;
}

export function PrintChargeSheet({ draft, record }: PrintChargeSheetProps) {
  if (!draft || !record) return null;

  const fullName = buildAccusedFullName(record) || 'the accused';
  const station = draft.stationName.trim() || 'Proh. & Excise Station';
  const courtHeadingRaw = draft.courtName.trim() || 'ADDL. JUDICIAL FIRST CLASS MAGISTRATE';
  const courtUpper = courtHeadingRaw.toUpperCase().startsWith('IN THE COURT')
    ? courtHeadingRaw.toUpperCase()
    : `IN THE COURT OF HON'BLE ${courtHeadingRaw.toUpperCase()}`;
  const dateDot = formatDotDate(record.date);
  const filingDot = draft.filingDate ? formatDotDate(draft.filingDate) : '';
  const ccDisplay = draft.ccNumber?.trim() || '       /      ';

  const accusedLines: string[] = [
    `${fullName}${draft.accusedAge?.trim() ? `, Age: ${draft.accusedAge.trim()}` : ''},`,
  ];
  if (record.swdo.trim()) accusedLines.push(`${record.swdo.trim().replace(/,$/, '')},`);
  const roPart = [record.dNo ? `D.No. ${record.dNo}` : '', record.ro].filter(Boolean).join(', ');
  if (roPart) accusedLines.push(`R/o ${roPart},`);
  if (record.village.trim()) accusedLines.push(`${record.village.trim()},`);
  if (record.mandal.trim()) accusedLines.push(`${record.mandal.trim()} Mandal,`);
  const distState = [
    record.district.trim() ? `${record.district.trim()} District` : '',
    record.state && record.state.trim().toLowerCase() !== 'andhra pradesh' ? record.state.trim() : '',
  ]
    .filter(Boolean)
    .join(', ');
  if (distState) accusedLines.push(`${distState}.`);

  const complainantLines = [
    record.complainantName.trim() ? `${record.complainantName.trim()},` : '',
    `${record.complainantDesignation.trim() || 'Enforcement Sub-Inspector'},`,
    `${record.complainantStation.trim() || station}.`,
  ].filter(Boolean);

  const briefParagraphs = (draft.briefFacts || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const jurisdictionText = draft.jurisdictionLine?.trim() || buildJurisdictionLine(record);
  const witnessSummaryText =
    draft.witnessRoleSummary?.trim() || buildWitnessRoleSummary(record, draft.witnesses);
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
  const magistrateLines = (draft.magistrateTitle?.trim() || `${courtHeadingRaw}.`)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const ioRank = (draft.investigatingOfficerRank || 'Proh. & Excise Sub-Inspector').replace(/,?\s*$/, ',');
  const ioStation = `${station.replace(/\.?\s*$/, '.')}`;

  return (
    <div
      className="print-only hidden print-page-portrait text-black leading-relaxed text-[11pt]"
      style={{ fontFamily: 'var(--font-serif)' }}
    >
      {/* PAGES 1 & 2: CAUSE TITLE + NARRATIVE */}
      <section>
        <h1 className="text-center font-bold underline text-[12pt] uppercase tracking-wide mb-4">
          {courtUpper}
        </h1>
        <p className="text-center mb-3 text-[10.5pt]">CC No. {ccDisplay}</p>

        <p className="underline mb-1">BETWEEN :</p>
        <div className="flex justify-between items-end mb-4">
          <div>
            <div>State Represented through</div>
            <div>The {record.complainantDesignation.trim() || 'Enforcement Sub-Inspector'},</div>
            <div>{record.complainantStation.trim() || station}.</div>
          </div>
          <div className="whitespace-nowrap">..... Complainant</div>
        </div>

        <p className="text-center my-3">-Vs-</p>

        <div className="flex justify-between items-end mb-6">
          <div>
            {accusedLines.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
          <div className="whitespace-nowrap">............Accused</div>
        </div>

        <p className="text-center font-bold underline mb-5 text-[10.5pt]">
          Charge sheet filed in Cr. No.{record.crNo}, U/Sec. {record.sectionOfLaw} of {station}.
        </p>

        <div className="space-y-3 text-justify text-[10.5pt]">
          <p className="indent-10">{jurisdictionText}</p>
          <p className="indent-10">{witnessSummaryText}</p>
          {briefParagraphs.map((para, i) => (
            <p key={i} className="indent-10">
              {para}
            </p>
          ))}
          {draft.ceResultSummary?.trim() && <p className="indent-10">{draft.ceResultSummary.trim()}</p>}
          {confiscationParagraph && <p className="indent-10">{confiscationParagraph}</p>}
          <p className="indent-10">
            Thus, the accused committed an offence punishable under section {record.sectionOfLaw}.
          </p>
          <p className="indent-10">{draft.prayerText}</p>
        </div>

        <div className="mt-14 flex justify-end pr-6 text-[10pt]">
          <div className="text-center">
            <div>{ioRank}</div>
            <div>{ioStation}</div>
          </div>
        </div>
      </section>

      {/* PAGE 3: MEMO OF EVIDENCE */}
      <section className="break-before-page pt-4">
        <h2 className="text-center font-bold underline text-[11pt] mb-6">
          Memo of Evidence in Cr. No. {record.crNo}, Dt: {dateDot}, U/Sec. {record.sectionOfLaw} of {station}.
        </h2>

        <table className="w-full border-collapse border border-black text-[10pt]">
          <tbody>
            {draft.witnesses.map((w) => (
              <tr key={w.id} className="break-inside-avoid">
                <td className="border border-black px-3 py-2.5 text-center w-[12%] align-middle">
                  {w.lwNo}
                </td>
                <td className="border border-black px-3 py-2.5 w-[42%] align-middle">
                  <div>{w.name || '____________________'}</div>
                  {w.designationOrAddress
                    ? w.designationOrAddress
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .map((part, idx) => <div key={idx}>{part}</div>)
                    : <div>—</div>}
                </td>
                <td className="border border-black px-3 py-2.5 w-[46%] text-justify align-middle">
                  {w.factsToProve || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-14 flex justify-end pr-6 text-[10pt]">
          <div className="text-center">
            <div>{ioRank}</div>
            <div>{ioStation}</div>
          </div>
        </div>
      </section>

      {/* PAGE 4: GOVERNMENT OF ANDHRA PRADESH CHARGE SHEET FORM */}
      <section className="break-before-page pt-4">
        <div className="text-center mb-4">
          <div className="font-bold text-[11.5pt]">GOVERNMENT OF ANDHRA PRADESH</div>
          <div className="font-bold text-[10.5pt] mt-0.5">PROHIBITION AND EXCISE DEPARTMENT</div>
          <div className="font-bold text-[15pt] mt-1 tracking-wide">CHARGE SHEET</div>
        </div>

        <hr className="border-black border-t mb-3" />

        <div className="flex justify-between text-[10pt] mb-4">
          <span>{station}</span>
          <span>F.I.R : {record.crNo}</span>
          <span>DATE : {dateDot}</span>
        </div>

        <table className="w-full border-collapse border border-black text-[10pt]">
          <tbody>
            <tr className="break-inside-avoid">
              <td className="border-t border-b border-l border-black px-2 py-2.5 w-[5%] align-top">1.</td>
              <td className="border-t border-b border-r border-black px-2 py-2.5 w-[36%] align-top">
                Name and address of Complainant or Informant
              </td>
              <td className="border border-black px-3 py-2.5 w-[59%] align-middle">
                {complainantLines.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </td>
            </tr>
            <tr className="break-inside-avoid">
              <td className="border-t border-b border-l border-black px-2 py-2.5 align-top">2.</td>
              <td className="border-t border-b border-r border-black px-2 py-2.5 align-top">
                Name and address of Accused person not sent up for trial whether arrested including absconders (show absconders in red ink)
              </td>
              <td className="border border-black px-3 py-2.5 align-middle">
                {accusedLines.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </td>
            </tr>
            <tr className="break-inside-avoid">
              <td className="border-t border-b border-l border-black px-2 py-2.5 align-top">3.</td>
              <td className="border-t border-b border-r border-black px-2 py-2.5 align-top">
                Name and address of accused persons sent up for trial
              </td>
              <td className="border border-black px-3 py-2.5 text-center align-middle">
                {draft.accusedSentForTrial?.trim() || '-do-'}
              </td>
            </tr>
            <tr className="break-inside-avoid">
              <td className="border-t border-b border-l border-black px-2 py-2.5 align-top">4.</td>
              <td className="border-t border-b border-r border-black px-2 py-2.5 align-top">
                On bail or recognizance
              </td>
              <td className="border border-black px-3 py-2.5 align-middle">
                {draft.bailStatus?.trim() || 'On Bail.'}
              </td>
            </tr>
            <tr className="break-inside-avoid">
              <td className="border-t border-b border-l border-black px-2 py-2.5 align-top">5.</td>
              <td className="border-t border-b border-r border-black px-2 py-2.5 align-top">
                Property (Including weapons) found with particulars of where, when and by whom found and whether forwarded to Magistrate
              </td>
              <td className="border border-black px-3 py-2.5 align-middle">
                {propertyParticulars}
              </td>
            </tr>
            <tr className="break-inside-avoid">
              <td className="border-t border-b border-l border-black px-2 py-2.5 align-top">6.</td>
              <td className="border-t border-b border-r border-black px-2 py-2.5 align-top">
                Name and address of Witnesses
              </td>
              <td className="border border-black px-3 py-2.5 align-middle">
                Memo of evidence enclosed
              </td>
            </tr>
            <tr className="break-inside-avoid">
              <td className="border-t border-b border-l border-black px-2 py-2.5 align-top">7.</td>
              <td className="border-t border-b border-r border-black px-2 py-2.5 align-top">
                Charge or information, Name of offence and circumstances connected with it, intensive details and what section of law charged
              </td>
              <td className="border border-black px-3 py-2.5 align-middle">
                U/Sec. {record.sectionOfLaw}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-14 flex justify-end pr-6 text-[10pt]">
          <div className="text-center">
            <div>{ioRank}</div>
            <div>{ioStation}</div>
          </div>
        </div>
      </section>

      {/* PAGE 5: CHECK LIST FOR CHECKING THE CHARGE SHEET */}
      <section className="break-before-page pt-2">
        <div className="text-center mb-3">
          <div className="font-bold text-[11.5pt]">In the Court of the {courtHeadingRaw}</div>
          <div className="font-bold underline text-[10.5pt] mt-1">
            CHECK LIST FOR CHECKING THE CHARGE SHEET
          </div>
        </div>

        <table className="w-full border-collapse border border-black text-[9.5pt]">
          <tbody>
            {[
              ['1', 'Name of the Police Station', station.toUpperCase()],
              ['2', 'F.I.R No. and Section of Law', `Cr. No.${record.crNo}, Dt: ${dateDot}, U/Sec. ${record.sectionOfLaw}`],
              ['3', 'Number of Accused', draft.numberOfAccused?.trim() || '01'],
              ['4', 'Alleged offences against the Accused in Charge sheet.', `U/Sec. ${record.sectionOfLaw}`],
              ['5', 'Particulars about statements of Witnesses', lwRange],
              ['6', 'FIR, Part-I C.D. & Remand Report', draft.firCdNote?.trim() || 'Filed F.I.R. with Part-1 C.Ds and other files.'],
              ['7', 'Whether the accused is on Bail / Judicial Custody', draft.bailStatus?.trim() || 'On Bail'],
              ['8', 'Remand Warrants / Bail Bonds', draft.remandWarrants?.trim() || '--------'],
              ['9', 'Date of filing the charge sheet', filingDot],
              ['10', 'Whether copies of documents for the accused are filed', draft.documentsCopiesNote?.trim() || 'Accused Copies files'],
            ].map(([n, label, val]) => (
              <tr key={n} className="break-inside-avoid">
                <td className="border border-black px-2 py-1.5 text-center w-[6%]">{n}</td>
                <td className="border border-black px-2.5 py-1.5 w-[39%]">{label}</td>
                <td className="border border-black px-1 py-1.5 text-center w-[3%]">:</td>
                <td className="border border-black px-2.5 py-1.5 w-[52%]">{val}</td>
              </tr>
            ))}
            <tr className="break-inside-avoid">
              <td className="border border-black px-2 py-1.5 text-center">11</td>
              <td colSpan={3} className="border border-black px-2.5 py-1.5 text-center">
                Particulars about the Forms / certificates / Reports etc.,
              </td>
            </tr>
            {checklistForms.map((item, idx) => (
              <tr key={idx} className="break-inside-avoid">
                <td className="border border-black px-2 py-1.5">&nbsp;</td>
                <td colSpan={3} className="border border-black px-3 py-1.5">
                  {item}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 text-[10pt] space-y-5">
          <p>Checked by me and is in order. Hence, submitted for orders.</p>
          <p>Chief Ministerial Officer.</p>
          <div className="space-y-2 text-slate-800 tracking-widest">
            <div>......................................................................................</div>
            <div>......................................................................................</div>
          </div>
          <div className="flex justify-between font-bold">
            <span>Dt. ..............................</span>
            <span>C.C. No. {ccDisplay}</span>
          </div>
          <p>Perused the entire case record and checklist.</p>
          <p className="text-justify">
            As there are sufficient grounds to proceed against the Accused {fullName}, this case is taken on cognizance for the offences <strong>U/Sec. {record.sectionOfLaw}</strong>, Issue Summons to the Accused.
          </p>
          <p>Call on ________________________ .</p>
        </div>

        <div className="mt-12 flex justify-end pr-6 text-[10pt]">
          <div className="text-center">
            {magistrateLines.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
