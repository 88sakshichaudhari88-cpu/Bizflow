import {
  CheckCircle2,
  Clock,
  MessageCircle,
  Pencil,
  QrCode,
  RotateCcw,
} from 'lucide-react';
import { Booking, BusinessSettings } from '../types';
import {
  buildWhatsAppReminderUrl,
  formatDisplayDate,
  formatDisplayTime,
  formatINR,
  formatIndianPhone,
} from '../utils/helpers';

interface BookingCardProps {
  booking: Booking;
  settings: BusinessSettings;
  onAdvance: (booking: Booking) => void;
  onEdit: (booking: Booking) => void;
  onOpenQr: (booking: Booking) => void;
}

export function BookingCard({
  booking,
  settings,
  onAdvance,
  onEdit,
  onOpenQr,
}: BookingCardProps) {
  const isPaid = booking.paymentStatus === 'paid';
  const isCompleted = booking.stage === 'completed';
  const whatsappUrl = buildWhatsAppReminderUrl(booking, settings);

  // Subtle status badge pairing color + icon + explicit text
  const badgeClasses =
    isPaid && isCompleted
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : isPaid
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : 'bg-amber-50 text-amber-800 border-amber-200';

  const badgeLabel = isPaid && isCompleted ? 'Completed' : isPaid ? 'Paid' : 'Unpaid';

  // Primary workflow button label & style
  const primaryLabel = !isPaid ? 'Mark Paid' : !isCompleted ? 'Complete' : 'Reopen';
  const primaryClasses = !isPaid
    ? 'bg-emerald-700 text-white hover:bg-emerald-800 border-transparent'
    : !isCompleted
      ? 'bg-slate-900 text-white hover:bg-slate-800 border-transparent'
      : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 sm:p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base font-semibold text-slate-900 truncate">
                {booking.customerName}
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${badgeClasses}`}
              >
                {isPaid ? (
                  <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                {badgeLabel}
              </span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-slate-700 line-clamp-2">
              {booking.service}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-end">
            <div className="flex items-center gap-1">
              <span className="font-mono text-base font-semibold text-slate-900 tabular-nums sm:text-lg">
                ₹{formatINR(booking.amount)}
              </span>
              <button
                type="button"
                onClick={() => onEdit(booking)}
                aria-label={`Edit booking for ${booking.customerName}`}
                className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
          <span className="tabular-nums">{formatDisplayDate(booking.date)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatDisplayTime(booking.timeSlot)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{formatIndianPhone(booking.phone)}</span>
          {!isPaid && isCompleted && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-600">Service done</span>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3.5">
        <button
          type="button"
          onClick={() => onAdvance(booking)}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${primaryClasses}`}
        >
          {isPaid && isCompleted ? (
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{primaryLabel}</span>
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100/80 whitespace-nowrap"
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={() => onOpenQr(booking)}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
        >
          <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">UPI QR</span>
        </button>
      </div>
    </article>
  );
}
