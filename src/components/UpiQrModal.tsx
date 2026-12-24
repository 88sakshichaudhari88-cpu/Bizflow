import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  MessageCircle,
  Settings,
  Share2,
  X,
} from 'lucide-react';
import { Booking, BusinessSettings } from '../types';
import {
  buildUpiUri,
  buildWhatsAppReminderUrl,
  formatINR,
} from '../utils/helpers';

interface UpiQrModalProps {
  booking: Booking | null;
  settings: BusinessSettings;
  onClose: () => void;
  onOpenSettings: () => void;
  onNotify: (text: string, kind?: 'success' | 'info' | 'error') => void;
}

export function UpiQrModal({
  booking,
  settings,
  onClose,
  onOpenSettings,
  onNotify,
}: UpiQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const hasUpi = Boolean(settings.upiId.trim());
  const upiUri = booking && hasUpi ? buildUpiUri(booking, settings) : '';

  useEffect(() => {
    if (!booking || !upiUri) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(upiUri, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [booking, upiUri]);

  useEffect(() => {
    if (!booking) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [booking, onClose]);

  if (!booking) return null;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(settings.upiId.trim());
      setCopiedUpi(true);
      onNotify('UPI ID copied');
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      onNotify('Could not copy UPI ID', 'error');
    }
  };

  const handleShareLink = async () => {
    const shareText = `Payment request from ${settings.businessName}: ₹${formatINR(
      booking.amount
    )} for ${booking.service}. Pay via UPI: ${settings.upiId.trim()}\n${upiUri}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Pay ${settings.businessName}`,
          text: shareText,
        });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      onNotify('Payment link copied to clipboard');
    } catch {
      onNotify('Unable to copy payment link', 'error');
    }
  };

  const whatsappUrl = buildWhatsAppReminderUrl(booking, settings);

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="UPI Payment QR Code"
      onClick={onClose}
    >
      <div
        className="animate-panel-in w-full max-w-sm rounded-t-3xl bg-white p-6 pb-safe shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto -mt-3 mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              UPI Payment QR
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {booking.customerName} · {booking.service}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR dialog"
            className="-mr-2 -mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!hasUpi ? (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center">
            <p className="text-sm font-medium text-amber-900">
              UPI ID not configured yet
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-800">
              Add your business UPI ID (for example, <span className="font-mono">name@okaxis</span>) in Settings to generate instant payment QR codes.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              Open Settings
            </button>
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center">
            <p className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              ₹{formatINR(booking.amount)}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-600">
              {settings.businessName}
            </p>

            <div className="mt-4 flex h-[220px] w-[220px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-2">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`UPI QR code to pay ₹${formatINR(booking.amount)} to ${settings.upiId}`}
                  className="h-full w-full rounded-lg object-contain"
                />
              ) : (
                <div className="h-44 w-44 animate-pulse rounded-xl bg-slate-100" />
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyUpi}
              className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <span className="font-mono">{settings.upiId}</span>
              {copiedUpi ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              )}
            </button>

            <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleShareLink}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
              >
                <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Share Link
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                WhatsApp
              </a>
            </div>

            <p className="mt-3 text-center text-[11px] text-slate-400">
              Scan with GPay, PhonePe, Paytm, or any BHIM UPI app
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
