import { FormEvent, useEffect, useState } from 'react';
import {
  Database,
  Download,
  Trash2,
  X,
} from 'lucide-react';
import { BusinessSettings } from '../types';
import { sanitizeIndianPhone } from '../utils/helpers';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsDrawerProps {
  isOpen: boolean;
  settings: BusinessSettings;
  bookingCount: number;
  onClose: () => void;
  onSave: (next: BusinessSettings) => void;
  onLoadDemo: () => void;
  onExportCsv: () => void;
  onClearAll: () => void;
}

export function SettingsDrawer({
  isOpen,
  settings,
  bookingCount,
  onClose,
  onSave,
  onLoadDemo,
  onExportCsv,
  onClearAll,
}: SettingsDrawerProps) {
  const [businessName, setBusinessName] = useState(settings.businessName);
  const [businessPhone, setBusinessPhone] = useState(settings.businessPhone);
  const [upiId, setUpiId] = useState(settings.upiId);
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setBusinessName(settings.businessName);
    setBusinessPhone(settings.businessPhone);
    setUpiId(settings.upiId);
    setError('');
    setConfirmClear(false);
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = businessName.trim();
    const cleanPhone = sanitizeIndianPhone(businessPhone);
    const cleanUpi = upiId.trim();

    if (!cleanName) {
      setError('Business name cannot be empty.');
      return;
    }
    if (cleanPhone && cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit business phone number.');
      return;
    }
    if (cleanUpi && !cleanUpi.includes('@')) {
      setError('UPI ID should look like name@upi or business@okaxis.');
      return;
    }

    onSave({
      businessName: cleanName,
      businessPhone: cleanPhone,
      upiId: cleanUpi,
    });
    onClose();
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-end bg-slate-900/50 backdrop-blur-[2px] sm:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label="Business Settings"
      onClick={onClose}
    >
      <aside
        className="animate-panel-in flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:max-h-none sm:h-full sm:max-w-md sm:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Business Settings
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Saved locally on this device for offline access
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 pb-safe sm:px-6">
          <form id="settings-form" onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="st-name" className="block text-xs font-medium text-slate-700">
                Business Name
              </label>
              <input
                id="st-name"
                type="text"
                value={businessName}
                onChange={(e) => {
                  setBusinessName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Aura Skin & Hair Studio"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div>
              <label htmlFor="st-phone" className="block text-xs font-medium text-slate-700">
                Business Phone
              </label>
              <div className="mt-1.5 flex overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-emerald-700 focus-within:ring-2 focus-within:ring-emerald-700/15">
                <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 font-mono text-xs font-medium text-slate-600">
                  +91
                </span>
                <input
                  id="st-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={14}
                  value={businessPhone}
                  onChange={(e) => {
                    setBusinessPhone(sanitizeIndianPhone(e.target.value));
                    if (error) setError('');
                  }}
                  placeholder="9820411290"
                  className="min-h-[44px] w-full px-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="st-upi" className="block text-xs font-medium text-slate-700">
                UPI ID (for QR payments)
              </label>
              <input
                id="st-upi"
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                value={upiId}
                onChange={(e) => {
                  setUpiId(e.target.value);
                  if (error) setError('');
                }}
                placeholder="name@upi or business@okaxis"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Used to generate exact-amount UPI QR codes and payment reminders.
              </p>
            </div>

            <button
              type="submit"
              className="min-h-[44px] w-full rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
            >
              Save Settings
            </button>
          </form>

          <hr className="my-6 border-slate-100" />

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-700">
              Data &amp; Backup
            </h3>
            <p className="text-xs text-slate-500">
              {bookingCount} {bookingCount === 1 ? 'record' : 'records'} stored on this device.
            </p>

            <div className="grid grid-cols-1 gap-2 pt-1">
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
              >
                <Database className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Load Demo Data
              </button>

              <button
                type="button"
                onClick={onExportCsv}
                disabled={bookingCount === 0}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Export to CSV
              </button>

              {bookingCount > 0 && (
                confirmClear ? (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmClear(false);
                      }}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-red-600 px-3 text-xs font-medium text-white transition-colors hover:bg-red-700"
                    >
                      Yes, Clear All Bookings
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear All Bookings
                  </button>
                )
              )}
            </div>
          </div>

          <div className="mt-6">
            <PWAInstallButton variant="full" />
          </div>
        </div>
      </aside>
    </div>
  );
}
