import { Booking, BusinessSettings } from '../types';

/**
 * Returns local calendar date in YYYY-MM-DD format.
 */
export function getLocalDateISO(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Strips non-digits and extracts the last 10 digits for Indian mobile numbers.
 */
export function sanitizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function isValidIndianPhone(raw: string): boolean {
  const clean = raw.replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(clean);
}

export function formatIndianPhone(phone: string): string {
  const clean = phone.replace(/\D/g, '').slice(-10);
  if (clean.length !== 10) return phone;
  return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

export function formatHeaderDate(): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const today = getLocalDateISO(0);
  const tomorrow = getLocalDateISO(1);
  const yesterday = getLocalDateISO(-1);
  if (dateStr === today) return 'Today';
  if (dateStr === tomorrow) return 'Tomorrow';
  if (dateStr === yesterday) return 'Yesterday';

  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(d);
}

export function formatDisplayTime(timeSlot: string): string {
  if (!timeSlot) return '';
  const [hStr, mStr] = timeSlot.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeSlot;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Builds standard NPCI UPI payment deep-link URI.
 */
export function buildUpiUri(
  booking: Pick<Booking, 'amount' | 'service' | 'customerName'>,
  settings: BusinessSettings
): string {
  const params = new URLSearchParams({
    pa: settings.upiId.trim(),
    pn: settings.businessName.trim() || 'BizFlow Merchant',
    am: booking.amount.toFixed(2),
    cu: 'INR',
    tn: `${booking.service.slice(0, 32)} - ${booking.customerName.slice(0, 18)}`,
  });
  return `upi://pay?${params.toString()}`;
}

/**
 * Builds a pre-filled WhatsApp reminder link for a specific booking.
 */
export function buildWhatsAppReminderUrl(
  booking: Booking,
  settings: BusinessSettings
): string {
  const cleanPhone = booking.phone.replace(/\D/g, '').slice(-10);
  const dateLabel = formatDisplayDate(booking.date);
  const timeLabel = formatDisplayTime(booking.timeSlot);
  const business = settings.businessName.trim() || 'our business';
  const amountText = `₹${formatINR(booking.amount)}`;

  let message = '';
  if (booking.paymentStatus === 'paid' && booking.stage === 'completed') {
    message = `Hi ${booking.customerName}, thank you for visiting ${business}! Your order for ${booking.service} (${dateLabel}, ${timeLabel}) is completed and ${amountText} has been received. We look forward to serving you again.`;
  } else if (booking.paymentStatus === 'paid') {
    message = `Hi ${booking.customerName}, this is a gentle reminder for your upcoming booking at ${business}:\n• Service: ${booking.service}\n• When: ${dateLabel} at ${timeLabel}\n• Status: Paid (${amountText})\nPlease reply if you need to reschedule.`;
  } else {
    const upiLine = settings.upiId.trim()
      ? `\nYou can pay easily via UPI: ${settings.upiId.trim()}`
      : '';
    message = `Hi ${booking.customerName}, polite reminder from ${business} regarding your booking:\n• Service: ${booking.service}\n• Date & Time: ${dateLabel} at ${timeLabel}\n• Amount due: ${amountText}${upiLine}\n\nThank you!`;
  }

  return `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds a WhatsApp link for sharing an arbitrary AI-generated message.
 */
export function buildWhatsAppShareUrl(text: string, phone?: string): string {
  const clean = phone ? phone.replace(/\D/g, '').slice(-10) : '';
  const target = clean.length === 10 ? `91${clean}` : '';
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

/**
 * Escapes a single CSV field per RFC 4180 and neutralizes formula injection.
 */
function escapeCsvField(value: string | number): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportBookingsToCsv(
  bookings: Booking[],
  businessName: string
): void {
  const headers = [
    'Customer Name',
    'Phone Number',
    'Service / Description',
    'Date',
    'Time Slot',
    'Amount (INR)',
    'Payment Status',
    'Order Status',
  ];

  const rows = bookings.map((b) => [
    escapeCsvField(b.customerName),
    escapeCsvField(`+91 ${b.phone}`),
    escapeCsvField(b.service),
    escapeCsvField(b.date),
    escapeCsvField(b.timeSlot),
    escapeCsvField(b.amount),
    escapeCsvField(b.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'),
    escapeCsvField(b.stage === 'completed' ? 'Completed' : 'Upcoming'),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const safeSlug =
    businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'bizflow';

  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeSlug}-bookings-${getLocalDateISO(0)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
