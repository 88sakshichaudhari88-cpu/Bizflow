import { useCallback, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  MessageSquareText,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import {
  AppView,
  Booking,
  BookingFilter,
  BookingStage,
  PaymentStatus,
  ToastMessage,
} from './types';
import { useBizFlowStore } from './hooks/useBizFlowStore';
import {
  exportBookingsToCsv,
  formatHeaderDate,
  getLocalDateISO,
} from './utils/helpers';
import { SummaryCards } from './components/SummaryCards';
import { BookingCard } from './components/BookingCard';
import { BookingModal } from './components/BookingModal';
import { UpiQrModal } from './components/UpiQrModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { AIAssistantView } from './components/AIAssistantView';
import { OfflineBanner } from './components/OfflineBanner';
import { Toast } from './components/Toast';
import { PWAInstallButton } from './components/PWAInstallButton';

const FILTER_TABS: Array<{ key: BookingFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'unpaid', label: 'Unpaid' },
  { key: 'completed', label: 'Completed' },
];

export default function App() {
  const {
    bookings,
    settings,
    addBooking,
    updateBooking,
    deleteBooking,
    advanceBookingAction,
    loadDemoData,
    clearAllBookings,
    saveSettings,
  } = useBizFlowStore();

  const [activeView, setActiveView] = useState<AppView>('bookings');
  const [activeFilter, setActiveFilter] = useState<BookingFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [qrBooking, setQrBooking] = useState<Booking | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback(
    (text: string, kind: ToastMessage['kind'] = 'success') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: String(Date.now()), text, kind });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2600);
    },
    []
  );

  const todayISO = getLocalDateISO(0);
  const headerDateLabel = useMemo(() => formatHeaderDate(), []);

  // Summary metrics
  const stats = useMemo(() => {
    let todaysCount = 0;
    let pendingAmount = 0;
    let unpaidCount = 0;
    let completedCount = 0;
    let upcomingCount = 0;

    for (const b of bookings) {
      if (b.date === todayISO) todaysCount += 1;
      if (b.paymentStatus === 'unpaid') {
        pendingAmount += b.amount;
        unpaidCount += 1;
      }
      if (b.stage === 'completed') {
        completedCount += 1;
      } else {
        upcomingCount += 1;
      }
    }

    return {
      todaysCount,
      pendingAmount,
      unpaidCount,
      completedCount,
      upcomingCount,
      allCount: bookings.length,
    };
  }, [bookings, todayISO]);

  // Filtered and sorted bookings list
  const filteredBookings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const digitsQuery = searchQuery.replace(/\D/g, '');

    return bookings
      .filter((b) => {
        if (activeFilter === 'upcoming' && b.stage !== 'upcoming') return false;
        if (activeFilter === 'unpaid' && b.paymentStatus !== 'unpaid') return false;
        if (activeFilter === 'completed' && b.stage !== 'completed') return false;

        if (!query) return true;
        const nameMatch = b.customerName.toLowerCase().includes(query);
        const serviceMatch = b.service.toLowerCase().includes(query);
        const phoneMatch = digitsQuery.length > 0 && b.phone.includes(digitsQuery);
        return nameMatch || serviceMatch || phoneMatch;
      })
      .sort((a, b) => {
        const keyA = `${a.date} ${a.timeSlot}`;
        const keyB = `${b.date} ${b.timeSlot}`;
        return keyA.localeCompare(keyB);
      });
  }, [bookings, activeFilter, searchQuery]);

  const filterCount = (key: BookingFilter) => {
    switch (key) {
      case 'all':
        return stats.allCount;
      case 'upcoming':
        return stats.upcomingCount;
      case 'unpaid':
        return stats.unpaidCount;
      case 'completed':
        return stats.completedCount;
    }
  };

  const handleOpenNewBooking = () => {
    setEditingBooking(null);
    setIsBookingModalOpen(true);
  };

  const handleEditBooking = (booking: Booking) => {
    setEditingBooking(booking);
    setIsBookingModalOpen(true);
  };

  const handleSaveBooking = (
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
  ) => {
    if (editingId) {
      updateBooking(editingId, data);
      notify('Booking updated');
    } else {
      addBooking({
        customerName: data.customerName,
        phone: data.phone,
        service: data.service,
        date: data.date,
        timeSlot: data.timeSlot,
        amount: data.amount,
        paymentStatus: data.paymentStatus,
      });
      notify('New booking added');
    }
  };

  const handleDeleteBooking = (id: string) => {
    deleteBooking(id);
    notify('Booking deleted', 'info');
  };

  const handleAdvanceBooking = (booking: Booking) => {
    const outcome = advanceBookingAction(booking.id);
    if (outcome === 'paid') {
      notify(`Marked ${booking.customerName} as paid`);
    } else if (outcome === 'completed') {
      notify(`Completed ${booking.customerName}'s order`);
    } else {
      notify(`Moved ${booking.customerName} back to upcoming`, 'info');
    }
  };

  const handleSaveSettings = (next: typeof settings) => {
    saveSettings(next);
    notify('Business settings saved');
  };

  const handleLoadDemo = () => {
    const count = loadDemoData();
    setActiveFilter('all');
    setSearchQuery('');
    setIsSettingsOpen(false);
    setActiveView('bookings');
    notify(`Loaded ${count} sample bookings`);
  };

  const handleExportCsv = () => {
    if (bookings.length === 0) return;
    exportBookingsToCsv(bookings, settings.businessName);
    notify('Exported bookings to CSV');
  };

  const handleClearAll = () => {
    clearAllBookings();
    setIsSettingsOpen(false);
    notify('All bookings cleared', 'info');
  };

  return (
    <div className="min-h-screen bg-[#f6f7f8] text-slate-900">
      {/* Desktop & Mobile Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 md:h-16 md:gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('bookings')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            BizFlow
          </button>

          {/* Zone 2: Clean single-line navigation links (desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium md:flex"
          >
            <button
              type="button"
              onClick={() => setActiveView('bookings')}
              className={`border-b-2 py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'bookings'
                  ? 'border-emerald-700 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Bookings
            </button>
            <button
              type="button"
              onClick={() => setActiveView('assistant')}
              className={`border-b-2 py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'assistant'
                  ? 'border-emerald-700 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              AI Writer
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="border-b-2 border-transparent py-5 text-slate-500 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Settings
            </button>
          </nav>

          {/* Zone 3: Primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenNewBooking}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>New Booking</span>
            </button>
          </div>
        </div>
      </header>

      <OfflineBanner />

      <main className="mx-auto max-w-6xl px-4 py-5 pb-24 sm:px-6 sm:py-7 md:pb-12">
        {activeView === 'bookings' ? (
          <div className="space-y-6">
            {/* Clean Dashboard Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl truncate">
                  {settings.businessName}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs font-medium text-slate-500 sm:text-sm">
                  <span>{headerDateLabel}</span>
                  {settings.upiId && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-xs text-slate-600">
                        {settings.upiId}
                      </span>
                    </>
                  )}
                </p>
              </div>

              <div className="hidden items-center gap-2 sm:flex">
                <PWAInstallButton variant="compact" />
              </div>
            </div>

            {/* 3 Summary Metric Cards */}
            <SummaryCards
              todaysBookingsCount={stats.todaysCount}
              pendingAmount={stats.pendingAmount}
              unpaidCount={stats.unpaidCount}
              completedCount={stats.completedCount}
            />

            {/* Filter Tabs & Search Toolbar */}
            <section aria-label="Bookings and orders" className="space-y-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div
                  role="tablist"
                  aria-label="Filter bookings"
                  className="flex overflow-x-auto rounded-xl bg-slate-200/70 p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {FILTER_TABS.map((tab) => {
                    const active = activeFilter === tab.key;
                    const count = filterCount(tab.key);
                    return (
                      <button
                        key={tab.key}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setActiveFilter(tab.key)}
                        className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 md:flex-none ${
                          active
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`tabular-nums text-[11px] ${
                            active ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full md:w-72">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, phone, or service"
                    aria-label="Search bookings by customer name, phone number, or service"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Bookings Grid / Empty State */}
              {filteredBookings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                  <CalendarDays
                    className="mx-auto h-9 w-9 text-slate-400"
                    aria-hidden="true"
                  />
                  <h2 className="mt-3 font-display text-base font-semibold text-slate-900">
                    {bookings.length === 0
                      ? 'No bookings added yet'
                      : 'No matching bookings found'}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
                    {bookings.length === 0
                      ? 'Add your first customer booking or load sample entries from Settings to explore BizFlow.'
                      : 'Try clearing your search term or switching to another filter tab.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    {bookings.length === 0 ? (
                      <>
                        <button
                          type="button"
                          onClick={handleOpenNewBooking}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          Add First Booking
                        </button>
                        <button
                          type="button"
                          onClick={handleLoadDemo}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          Load Demo Data
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setActiveFilter('all');
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        Reset Filters
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {filteredBookings.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      settings={settings}
                      onAdvance={handleAdvanceBooking}
                      onEdit={handleEditBooking}
                      onOpenQr={setQrBooking}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          <AIAssistantView
            settings={settings}
            bookings={bookings}
            onNotify={notify}
          />
        )}
      </main>

      {/* Fixed Mobile Bottom Navigation Bar (compact 64px height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-3 items-center">
          <button
            type="button"
            onClick={() => setActiveView('bookings')}
            className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
              activeView === 'bookings' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px] font-medium">Bookings</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('assistant')}
            className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
              activeView === 'assistant' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <MessageSquareText className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px] font-medium">AI Writer</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="flex h-full min-h-[44px] flex-col items-center justify-center gap-1 text-slate-500 transition-colors hover:text-slate-900"
          >
            <Settings className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px] font-medium">Settings</span>
          </button>
        </div>
      </nav>

      {/* Modals & Drawers */}
      <BookingModal
        isOpen={isBookingModalOpen}
        editingBooking={editingBooking}
        onClose={() => {
          setIsBookingModalOpen(false);
          setEditingBooking(null);
        }}
        onSave={handleSaveBooking}
        onDelete={handleDeleteBooking}
      />

      <UpiQrModal
        booking={qrBooking}
        settings={settings}
        onClose={() => setQrBooking(null)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onNotify={notify}
      />

      <SettingsDrawer
        isOpen={isSettingsOpen}
        settings={settings}
        bookingCount={bookings.length}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveSettings}
        onLoadDemo={handleLoadDemo}
        onExportCsv={handleExportCsv}
        onClearAll={handleClearAll}
      />

      <Toast toast={toast} />
    </div>
  );
}
