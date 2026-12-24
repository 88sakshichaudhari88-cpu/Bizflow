import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  MessageCircle,
  Send,
  WifiOff,
} from 'lucide-react';
import { Booking, BusinessSettings, GeneratedMessage } from '../types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { buildWhatsAppShareUrl, formatINR } from '../utils/helpers';

interface AIAssistantViewProps {
  settings: BusinessSettings;
  bookings: Booking[];
  onNotify: (text: string, kind?: 'success' | 'info' | 'error') => void;
}

const GOAL_EXAMPLES = [
  'Diwali 20% discount for regular salon clients',
  'Polite follow-up for overdue payment',
  'Confirm tomorrow morning appointment slots',
  'Thank you message asking for a Google review',
];

const TONE_OPTIONS = ['Warm', 'Festive', 'Professional', 'Gentle Reminder'] as const;

export function AIAssistantView({
  settings,
  bookings,
  onNotify,
}: AIAssistantViewProps) {
  const isOnline = useOnlineStatus();
  const [goal, setGoal] = useState('');
  const [tone, setTone] = useState<string>('Warm');
  const [language, setLanguage] = useState<'english' | 'hinglish'>('english');
  const [selectedBookingId, setSelectedBookingId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<GeneratedMessage[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) ?? null,
    [bookings, selectedBookingId]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = goal.trim();
    if (!trimmed) {
      setError('Enter a short goal for the message you want to draft.');
      return;
    }
    if (!isOnline) {
      setError('You are offline. Reconnect to the internet to generate AI messages.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/ai/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: trimmed,
          businessName: settings.businessName,
          businessPhone: settings.businessPhone,
          upiId: settings.upiId,
          tone,
          language,
          customerName: selectedBooking?.customerName ?? '',
          amount:
            selectedBooking && selectedBooking.paymentStatus === 'unpaid'
              ? formatINR(selectedBooking.amount)
              : '',
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        messages?: GeneratedMessage[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Could not generate messages right now.');
      }

      if (!Array.isArray(data.messages) || data.messages.length === 0) {
        throw new Error('No messages were returned. Try a slightly more detailed prompt.');
      }

      setMessages(data.messages);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the message writer. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (msg: GeneratedMessage) => {
    try {
      await navigator.clipboard.writeText(msg.body);
      setCopiedId(msg.id);
      onNotify('Message copied to clipboard');
      setTimeout(() => {
        setCopiedId((current) => (current === msg.id ? null : current));
      }, 1800);
    } catch {
      onNotify('Could not copy message', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Smart Message &amp; Offer Writer
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Describe a festival offer, booking update, or payment follow-up and draft 3 ready-to-send WhatsApp messages tailored for {settings.businessName}.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5"
        >
          <div className="space-y-4">
            {!isOnline && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <span>AI drafting needs an internet connection. Your bookings and UPI QR codes continue working offline.</span>
              </div>
            )}

            <div>
              <label htmlFor="ai-goal" className="block text-xs font-medium text-slate-700">
                What do you want to tell your customers?
              </label>
              <textarea
                id="ai-goal"
                rows={4}
                maxLength={500}
                value={goal}
                onChange={(e) => {
                  setGoal(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Diwali 20% discount for regular salon clients this weekend"
                className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {GOAL_EXAMPLES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setGoal(sample);
                      setError('');
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700">Tone</span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
                {TONE_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setTone(option)}
                    className={`min-h-[38px] rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      tone === option
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div>
                <span className="block text-xs font-medium text-slate-700">Language</span>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setLanguage('english')}
                    className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                      language === 'english'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('hinglish')}
                    className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                      language === 'hinglish'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Hinglish
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="ai-recipient" className="block text-xs font-medium text-slate-700">
                  Recipient (Optional)
                </label>
                <select
                  id="ai-recipient"
                  value={selectedBookingId}
                  onChange={(e) => setSelectedBookingId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                >
                  <option value="">General / Pick in WhatsApp</option>
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.customerName} ({b.paymentStatus === 'unpaid' ? `₹${formatINR(b.amount)} due` : 'Paid'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Writing 3 Messages...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Generate 3 Messages
                </>
              )}
            </button>
          </div>
        </form>

        {/* Results */}
        <div className="space-y-3.5 lg:col-span-7">
          {loading ? (
            [0, 1, 2].map((i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-200 bg-white p-5"
                aria-hidden="true"
              >
                <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                <div className="mt-3 space-y-2">
                  <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-3.5 w-11/12 animate-pulse rounded bg-slate-100" />
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))
          ) : messages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
              <MessageCircle
                className="mx-auto h-8 w-8 text-slate-400"
                aria-hidden="true"
              />
              <h2 className="mt-3 font-display text-base font-semibold text-slate-900">
                Your 3 drafted messages will appear here
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
                Pick one of the quick goals on the left or write your own. Each draft comes with one-click copy and direct WhatsApp sharing.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isCopied = copiedId === msg.id;
              const waUrl = buildWhatsAppShareUrl(msg.body, selectedBooking?.phone);
              return (
                <article
                  key={msg.id}
                  className="animate-panel-in rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-semibold text-slate-900">
                      0{idx + 1}. {msg.title}
                    </h2>
                    <span className="text-xs text-slate-500">{msg.tone}</span>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                    {msg.body}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(msg)}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                          Copy Message
                        </>
                      )}
                    </button>

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {selectedBooking ? `Send to ${selectedBooking.customerName.split(' ')[0]}` : 'Send on WhatsApp'}
                    </a>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
