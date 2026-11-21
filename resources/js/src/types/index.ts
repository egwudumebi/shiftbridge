export type UserRole = 'worker' | 'employer' | 'admin' | 'super_admin';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  avatar?: string;
  createdAt: Date;
  isVerified: boolean;
}

export interface Worker extends User {
  role: 'worker';
  skills: string[];
  certifications: string[];
  hourlyRate: number;
  availabilityRadius: number;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  rating: number;
  completedShifts: number;
  reliabilityScore: number;
  referralCode: string;
  referredBy?: string;
}

export interface Employer extends User {
  role: 'employer';
  companyName: string;
  companyLogo?: string;
  industry: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  rating: number;
  totalShiftsPosted: number;
}

export type ShiftStatus = 'draft' | 'open' | 'filled' | 'in_progress' | 'completed' | 'cancelled';

export interface Shift {
  id: string;
  employerId: string;
  employerName: string;
  employerLogo?: string;
  title: string;
  description: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  date: Date;
  startTime: string;
  endTime: string;
  hourlyRate: number;
  requiredSkills: string[];
  requiredCertifications: string[];
  status: ShiftStatus;
  isUrgent: boolean;
  applicantsCount: number;
  assignedWorkerId?: string;
  createdAt: Date;
}

export interface ShiftApplication {
  id: string;
  shiftId: string;
  workerId: string;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  appliedAt: Date;
  message?: string;
}

export interface Payment {
  id: string;
  shiftId: string;
  employerId: string;
  workerId: string;
  amount: number;
  platformFee: number;
  referralPayout: number;
  workerPayout: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
  createdAt: Date;
}

export interface Referral {
  id: string;
  referrerId: string;
  referredId: string;
  referralCode: string;
  status: 'active' | 'expired';
  earnings: number;
  expiresAt: Date;
  createdAt: Date;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  readAt?: Date;
  createdAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'shift' | 'payment' | 'message' | 'system';
  title: string;
  body: string;
  read: boolean;
  createdAt: Date;
}
