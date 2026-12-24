import { formatINR } from '../utils/helpers';

interface SummaryCardsProps {
  todaysBookingsCount: number;
  pendingAmount: number;
  unpaidCount: number;
  completedCount: number;
}

export function SummaryCards({
  todaysBookingsCount,
  pendingAmount,
  unpaidCount,
  completedCount,
}: SummaryCardsProps) {
  return (
    <section aria-label="Daily summary" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-medium text-slate-500">Today&apos;s Bookings</p>
        <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
          {todaysBookingsCount}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {todaysBookingsCount === 1 ? '1 scheduled slot' : `${todaysBookingsCount} scheduled slots`}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-medium text-slate-500">Completed Orders</p>
        <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
          {completedCount}
        </p>
        <p className="mt-1 text-xs text-slate-500">All-time finished</p>
      </div>

      <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-4 sm:col-span-1 sm:p-5">
        <p className="text-xs font-medium text-slate-500">Pending Payments (₹)</p>
        <p
          className={`mt-2 font-display text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${
            pendingAmount > 0 ? 'text-amber-700' : 'text-emerald-700'
          }`}
        >
          ₹{formatINR(pendingAmount)}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {unpaidCount === 0
            ? 'All dues settled'
            : `${unpaidCount} unpaid ${unpaidCount === 1 ? 'entry' : 'entries'}`}
        </p>
      </div>
    </section>
  );
}
