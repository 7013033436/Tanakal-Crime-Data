import { Car, Droplets, FileSpreadsheet } from 'lucide-react';
import { formatQuantity } from '../utils/export';

interface KpiStripProps {
  totalCases: number;
  allCasesCount: number;
  totalQuantityLts: number;
  totalVehiclesSeized: number;
  isFiltered: boolean;
}

export function KpiStrip({
  totalCases,
  allCasesCount,
  totalQuantityLts,
  totalVehiclesSeized,
  isFiltered,
}: KpiStripProps) {
  return (
    <section aria-label="Summary metrics" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
      {/* Total Cases */}
      <div className="bg-white border border-slate-200 rounded-md p-5 sm:p-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-slate-600">Total Cases</p>
          <p className="mt-2 text-3xl font-semibold text-[#0B2545] font-mono tabular-nums tracking-tight">
            {totalCases.toLocaleString('en-IN')}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {isFiltered
              ? `Showing ${totalCases} of ${allCasesCount} registered cases`
              : 'Registered in station ledger'}
          </p>
        </div>
        <div className="w-10 h-10 rounded-md bg-[#0B2545]/6 text-[#0B2545] flex items-center justify-center shrink-0">
          <FileSpreadsheet className="w-5 h-5" />
        </div>
      </div>

      {/* Total Quantity in Lts */}
      <div className="bg-white border border-slate-200 rounded-md p-5 sm:p-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-slate-600">Total Quantity in Lts</p>
          <p className="mt-2 text-3xl font-semibold text-[#0B2545] font-mono tabular-nums tracking-tight">
            {formatQuantity(totalQuantityLts)}
            <span className="ml-1.5 text-sm font-sans font-medium text-slate-500">Lts</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {isFiltered ? 'Sum across filtered records' : 'Cumulative seized contraband volume'}
          </p>
        </div>
        <div className="w-10 h-10 rounded-md bg-[#D4AF37]/15 text-[#7A5E0B] flex items-center justify-center shrink-0">
          <Droplets className="w-5 h-5" />
        </div>
      </div>

      {/* Total Vehicles Seized */}
      <div className="bg-white border border-slate-200 rounded-md p-5 sm:p-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-slate-600">Total Vehicles Seized</p>
          <p className="mt-2 text-3xl font-semibold text-[#0B2545] font-mono tabular-nums tracking-tight">
            {totalVehiclesSeized.toLocaleString('en-IN')}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {isFiltered ? 'Vehicles in filtered cases' : 'Cases with vehicle details logged'}
          </p>
        </div>
        <div className="w-10 h-10 rounded-md bg-[#0B2545]/6 text-[#0B2545] flex items-center justify-center shrink-0">
          <Car className="w-5 h-5" />
        </div>
      </div>
    </section>
  );
}
