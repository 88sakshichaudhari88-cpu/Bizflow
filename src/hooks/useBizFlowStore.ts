import { useCallback, useEffect, useState } from 'react';
import { Booking, BusinessSettings } from '../types';
import { createDemoBookings, DEFAULT_SETTINGS } from '../data/demoData';

const BOOKINGS_STORAGE_KEY = 'bizflow_bookings_v1';
const SETTINGS_STORAGE_KEY = 'bizflow_settings_v1';
const INIT_STORAGE_KEY = 'bizflow_initialized_v1';

function readInitialBookings(): Booking[] {
  try {
    const initialized = localStorage.getItem(INIT_STORAGE_KEY);
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed as Booking[];
      }
    }
    if (!initialized) {
      const initial = createDemoBookings().slice(0, 5);
      localStorage.setItem(INIT_STORAGE_KEY, '1');
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
  } catch {
    // Fall back safely if storage is unavailable
  }
  return [];
}

function readInitialSettings(): BusinessSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BusinessSettings>;
      return {
        businessName:
          typeof parsed.businessName === 'string' && parsed.businessName.trim()
            ? parsed.businessName
            : DEFAULT_SETTINGS.businessName,
        businessPhone:
          typeof parsed.businessPhone === 'string'
            ? parsed.businessPhone
            : DEFAULT_SETTINGS.businessPhone,
        upiId:
          typeof parsed.upiId === 'string' ? parsed.upiId : DEFAULT_SETTINGS.upiId,
      };
    }
  } catch {
    // Fall back safely
  }
  return DEFAULT_SETTINGS;
}

export function useBizFlowStore() {
  const [bookings, setBookings] = useState<Booking[]>(readInitialBookings);
  const [settings, setSettings] = useState<BusinessSettings>(readInitialSettings);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
      localStorage.setItem(INIT_STORAGE_KEY, '1');
    } catch {
      // Ignore quota or storage restriction errors silently
    }
  }, [bookings]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors silently
    }
  }, [settings]);

  const addBooking = useCallback(
    (entry: Omit<Booking, 'id' | 'createdAt' | 'stage'>) => {
      const newBooking: Booking = {
        ...entry,
        id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        stage: 'upcoming',
        createdAt: new Date().toISOString(),
      };
      setBookings((prev) => [newBooking, ...prev]);
      return newBooking;
    },
    []
  );

  const updateBooking = useCallback(
    (id: string, updates: Partial<Omit<Booking, 'id' | 'createdAt'>>) => {
      setBookings((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
      );
    },
    []
  );

  const deleteBooking = useCallback((id: string) => {
    setBookings((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const togglePaymentStatus = useCallback((id: string) => {
    setBookings((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              paymentStatus: item.paymentStatus === 'paid' ? 'unpaid' : 'paid',
            }
          : item
      )
    );
  }, []);

  const advanceBookingAction = useCallback((id: string) => {
    let outcome: 'paid' | 'completed' | 'reopened' = 'paid';
    setBookings((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (item.paymentStatus === 'unpaid') {
          outcome = 'paid';
          return { ...item, paymentStatus: 'paid' };
        }
        if (item.stage === 'upcoming') {
          outcome = 'completed';
          return { ...item, stage: 'completed' };
        }
        outcome = 'reopened';
        return { ...item, stage: 'upcoming' };
      })
    );
    return outcome;
  }, []);

  const loadDemoData = useCallback(() => {
    const demo = createDemoBookings();
    setBookings(demo);
    return demo.length;
  }, []);

  const clearAllBookings = useCallback(() => {
    setBookings([]);
  }, []);

  const saveSettings = useCallback((next: BusinessSettings) => {
    setSettings({
      businessName: next.businessName.trim() || 'My Business',
      businessPhone: next.businessPhone.replace(/\D/g, '').slice(-10),
      upiId: next.upiId.trim(),
    });
  }, []);

  return {
    bookings,
    settings,
    addBooking,
    updateBooking,
    deleteBooking,
    togglePaymentStatus,
    advanceBookingAction,
    loadDemoData,
    clearAllBookings,
    saveSettings,
  };
}
