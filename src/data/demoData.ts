import { Booking, BusinessSettings } from '../types';
import { getLocalDateISO } from '../utils/helpers';

export const DEFAULT_SETTINGS: BusinessSettings = {
  businessName: 'Aura Skin & Hair Studio',
  businessPhone: '9820411290',
  upiId: 'aurastudio@okaxis',
};

export function createDemoBookings(): Booking[] {
  const today = getLocalDateISO(0);
  const tomorrow = getLocalDateISO(1);
  const yesterday = getLocalDateISO(-1);
  const now = new Date().toISOString();

  return [
    {
      id: 'demo-1',
      customerName: 'Ananya Deshmukh',
      phone: '9820145782',
      service: 'Hair Spa & Trim',
      date: today,
      timeSlot: '11:30',
      amount: 1450,
      paymentStatus: 'unpaid',
      stage: 'upcoming',
      createdAt: now,
    },
    {
      id: 'demo-2',
      customerName: 'Rohan Kulkarni',
      phone: '9819320415',
      service: 'Dental Consultation & Scaling',
      date: today,
      timeSlot: '13:00',
      amount: 1200,
      paymentStatus: 'paid',
      stage: 'completed',
      createdAt: now,
    },
    {
      id: 'demo-3',
      customerName: 'Meera Nair',
      phone: '9765088321',
      service: 'Hydra Facial Session',
      date: today,
      timeSlot: '16:15',
      amount: 2800,
      paymentStatus: 'unpaid',
      stage: 'upcoming',
      createdAt: now,
    },
    {
      id: 'demo-4',
      customerName: 'Vikramjit Singh',
      phone: '9845112098',
      service: 'Full Beard Grooming & Haircut',
      date: today,
      timeSlot: '18:00',
      amount: 650,
      paymentStatus: 'paid',
      stage: 'upcoming',
      createdAt: now,
    },
    {
      id: 'demo-5',
      customerName: 'Priya Sharma',
      phone: '9920567123',
      service: 'Bridal Makeup Trial',
      date: tomorrow,
      timeSlot: '10:30',
      amount: 3500,
      paymentStatus: 'unpaid',
      stage: 'upcoming',
      createdAt: now,
    },
    {
      id: 'demo-6',
      customerName: 'Siddharth Joshi',
      phone: '9870234891',
      service: 'Keratin Express Treatment',
      date: yesterday,
      timeSlot: '15:00',
      amount: 4200,
      paymentStatus: 'paid',
      stage: 'completed',
      createdAt: now,
    },
    {
      id: 'demo-7',
      customerName: 'Kavita Iyer',
      phone: '9884077156',
      service: 'Gel Manicure & Pedicure',
      date: yesterday,
      timeSlot: '17:30',
      amount: 1850,
      paymentStatus: 'unpaid',
      stage: 'completed',
      createdAt: now,
    },
  ];
}
