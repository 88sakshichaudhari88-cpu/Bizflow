import { FormEvent, useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { Booking, BookingStage, PaymentStatus } from '../types';
import {
  getLocalDateISO,
  isValidIndianPhone,
  sanitizeIndianPhone,
} from '../utils/helpers';

interface BookingModalProps {
  isOpen: boolean;
  editingBooking: Booking | null;
  onClose: () => void;
  onSave: (
    data: {
      customerName: string;
      phone: string;
      service: string;
      date: string;
      timeSlot: string;
      amount: number;
      paymentStatus: PaymentStatus;
      stage?: BookingStage;
    },
    editingId?: string
  ) => void;
  onDelete?: (id: string) => void;
}

const TIME_PRESETS = ['09:30', '11:00', '12:30', '15:00', '16:30', '18:00'];

export function BookingModal({
  isOpen,
  editingBooking,
  onClose,
  onSave,
  onDelete,
}: BookingModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState('');
  const [date, setDate] = useState(getLocalDateISO(0));
  const [timeSlot, setTimeSlot] = useState('11:00');
  const [amount, setAmount] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [stage, setStage] = useState<BookingStage>('upcoming');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingBooking) {
      setCustomerName(editingBooking.customerName);
      setPhone(editingBooking.phone);
      setService(editingBooking.service);
      setDate(editingBooking.date);
      setTimeSlot(editingBooking.timeSlot);
      setAmount(String(editingBooking.amount));
      setPaymentStatus(editingBooking.paymentStatus);
      setStage(editingBooking.stage);
    } else {
      setCustomerName('');
      setPhone('');
      setService('');
      setDate(getLocalDateISO(0));
      setTimeSlot('11:00');
      setAmount('');
      setPaymentStatus('unpaid');
      setStage('upcoming');
    }
    setError('');
    setConfirmDelete(false);
  }, [isOpen, editingBooking]);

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
    const cleanName = customerName.trim();
    const cleanPhone = sanitizeIndianPhone(phone);
    const cleanService = service.trim();
    const parsedAmount = Number(amount);

    if (!cleanName) {
      setError('Please enter the customer name.');
      return;
    }
    if (!isValidIndianPhone(cleanPhone)) {
      setError('Enter a valid 10-digit Indian mobile number (starts with 6–9).');
      return;
    }
    if (!cleanService) {
      setError('Please describe the service or item.');
      return;
    }
    if (!date || !timeSlot) {
      setError('Please choose both a date and time slot.');
      return;
    }
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Enter an amount greater than ₹0.');
      return;
    }

    onSave(
      {
        customerName: cleanName,
        phone: cleanPhone,
        service: cleanService,
        date,
        timeSlot,
        amount: Math.round(parsedAmount * 100) / 100,
        paymentStatus,
        stage: editingBooking ? stage : 'upcoming',
      },
      editingBooking?.id
    );
    onClose();
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingBooking ? 'Edit booking' : 'Add new booking'}
      onClick={onClose}
    >
      <div
        className="animate-panel-in flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {editingBooking ? 'Edit Booking' : 'New Booking'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          <div className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="bk-name" className="block text-xs font-medium text-slate-700">
                Customer Name
              </label>
              <input
                id="bk-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Ananya Deshmukh"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (error) setError('');
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div>
              <label htmlFor="bk-phone" className="block text-xs font-medium text-slate-700">
                Phone Number (India)
              </label>
              <div className="mt-1.5 flex overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-emerald-700 focus-within:ring-2 focus-within:ring-emerald-700/15">
                <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 font-mono text-xs font-medium text-slate-600">
                  +91
                </span>
                <input
                  id="bk-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={14}
                  placeholder="98201 45782"
                  value={phone}
                  onChange={(e) => {
                    setPhone(sanitizeIndianPhone(e.target.value));
                    if (error) setError('');
                  }}
                  className="min-h-[44px] w-full px-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bk-service" className="block text-xs font-medium text-slate-700">
                Service / Item Description
              </label>
              <input
                id="bk-service"
                type="text"
                placeholder="e.g. Hair Spa & Trim, Dental Checkup"
                value={service}
                onChange={(e) => {
                  setService(e.target.value);
                  if (error) setError('');
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bk-date" className="block text-xs font-medium text-slate-700">
                  Date
                </label>
                <input
                  id="bk-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15 tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="bk-time" className="block text-xs font-medium text-slate-700">
                  Time Slot
                </label>
                <input
                  id="bk-time"
                  type="time"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15 tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {TIME_PRESETS.map((preset) => {
                const active = timeSlot === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTimeSlot(preset)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                      active
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bk-amount" className="block text-xs font-medium text-slate-700">
                  Amount (₹)
                </label>
                <div className="mt-1.5 flex overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-emerald-700 focus-within:ring-2 focus-within:ring-emerald-700/15">
                  <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-600">
                    ₹
                  </span>
                  <input
                    id="bk-amount"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="any"
                    placeholder="1500"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (error) setError('');
                    }}
                    className="min-h-[44px] w-full px-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700">Payment Status</span>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('unpaid')}
                    className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                      paymentStatus === 'unpaid'
                        ? 'bg-white text-amber-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Unpaid
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('paid')}
                    className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                      paymentStatus === 'paid'
                        ? 'bg-white text-emerald-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Paid
                  </button>
                </div>
              </div>
            </div>

            {editingBooking && (
              <div>
                <span className="block text-xs font-medium text-slate-700">Order Progress</span>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setStage('upcoming')}
                    className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                      stage === 'upcoming'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Upcoming
                  </button>
                  <button
                    type="button"
                    onClick={() => setStage('completed')}
                    className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                      stage === 'completed'
                        ? 'bg-white text-emerald-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Completed
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 pb-safe sm:flex-row sm:items-center sm:justify-between">
            {editingBooking && onDelete ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(editingBooking.id);
                      onClose();
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 text-xs font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 sm:justify-start"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete
                </button>
              )
            ) : (
              <div className="hidden sm:block" />
            )}

            <div className="flex items-center gap-2 sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:flex-none whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] flex-1 rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 sm:flex-none whitespace-nowrap"
              >
                {editingBooking ? 'Save Changes' : 'Save Booking'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
