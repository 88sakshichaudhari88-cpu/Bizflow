export type PaymentStatus = 'paid' | 'unpaid';

export type BookingStage = 'upcoming' | 'completed';

export type BookingFilter = 'all' | 'upcoming' | 'unpaid' | 'completed';

export type AppView = 'bookings' | 'assistant';

export interface Booking {
  id: string;
  customerName: string;
  phone: string; // 10-digit Indian mobile number
  service: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:MM (24h)
  amount: number; // in INR
  paymentStatus: PaymentStatus;
  stage: BookingStage;
  createdAt: string;
}

export interface BusinessSettings {
  businessName: string;
  businessPhone: string; // 10-digit Indian mobile number
  upiId: string; // e.g. name@upi
}

export interface GeneratedMessage {
  id: string;
  title: string;
  tone: string;
  body: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  kind?: 'success' | 'info' | 'error';
}
