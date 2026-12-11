export type VetRole = 'founder' | 'doctor' | 'client';
export type AccountStatus = 'active' | 'pending' | 'suspended' | 'rejected';
export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type SubscriptionStatus = 'inactive' | 'active' | 'expired';
export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'rejected';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'completed';
export type ConsultationType = 'clinic' | 'online';

export interface VetUser {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  role: VetRole;
  account_status: AccountStatus;
  created_at: string;
}

export interface VetClinic {
  id: number;
  name: string;
  city: string;
  address: string;
  phone: string;
  hours: string;
  specialties: string[];
  image_url: string;
  is_active: boolean;
}

export interface VetDoctor {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  phone: string;
  clinic_id: number | null;
  clinic_name: string;
  specialty: string;
  bio: string;
  years_experience: number;
  consultation_fee_egp: number;
  online_fee_egp: number;
  license_number: string;
  certificate_file: string;
  avatar_url: string;
  verification_status: VerificationStatus;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: string;
  availability: {
    days: string[];
    slots: string[];
  };
  account_status: AccountStatus;
  created_at: string;
}

export interface VetServiceItem {
  id: number;
  title: string;
  category: string;
  description: string;
  duration_minutes: number;
  base_fee_egp: number;
  is_online_available: boolean;
}

export interface VaccinationEntry {
  vaccine: string;
  date: string;
  next_due: string;
  notes: string;
}

export interface MedicalHistoryEntry {
  date: string;
  title: string;
  doctor_name: string;
  notes: string;
}

export interface VetPet {
  id: number;
  owner_id: number;
  owner_name?: string;
  name: string;
  species: string;
  breed: string;
  dob_or_age: string;
  gender: string;
  weight_kg: number;
  photo_url: string;
  allergies: string;
  vaccinations: VaccinationEntry[];
  medical_history: MedicalHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface VetAppointment {
  id: number;
  pet_id: number;
  pet_name: string;
  pet_species: string;
  owner_id: number;
  owner_name: string;
  owner_email: string;
  doctor_id: number;
  doctor_name: string;
  doctor_specialty: string;
  clinic_id: number | null;
  clinic_name: string;
  consultation_type: ConsultationType;
  service_name: string;
  appointment_date: string;
  time_slot: string;
  status: AppointmentStatus;
  reason: string;
  doctor_notes: string;
  fee_egp: number;
  commission_egp: number;
  doctor_earnings_egp: number;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
}

export interface MedicationItem {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface VetPrescription {
  id: number;
  appointment_id: number | null;
  pet_id: number;
  pet_name: string;
  doctor_id: number;
  doctor_name: string;
  owner_id: number;
  diagnosis: string;
  medications: MedicationItem[];
  instructions: string;
  created_at: string;
}

export interface VetTransaction {
  id: number;
  type: 'booking_fee' | 'doctor_subscription' | 'commission' | 'refund';
  user_id: number | null;
  user_name?: string;
  doctor_id: number | null;
  doctor_name?: string;
  appointment_id: number | null;
  gross_amount_egp: number;
  commission_egp: number;
  doctor_net_egp: number;
  status: PaymentStatus;
  payment_provider: string;
  reference_note: string;
  created_at: string;
}

export interface VetNotification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  category: string;
  is_read: boolean;
  created_at: string;
}

export interface VetSupportTicket {
  id: number;
  user_id: number | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  created_at: string;
}

export interface VetPlatformSettings {
  monthly_subscription_egp: number;
  booking_commission_egp: number;
  allow_new_doctor_registrations: boolean;
  cancellation_window_hours: number;
  payment_gateway_configured: boolean;
}

export interface VetFounderOverview {
  totalUsers: number;
  totalClients: number;
  totalVerifiedDoctors: number;
  pendingDoctorApplications: number;
  totalAppointments: number;
  completedAppointments: number;
  monthlyRevenueEgp: number;
  platformCommissionsEgp: number;
  activeSubscriptions: number;
  expiredSubscriptions: number;
  appointmentsByStatus: Array<{ status: string; count: number }>;
  revenueBreakdown: Array<{ label: string; amount_egp: number }>;
  recentActivities: Array<{
    id: number;
    actor_role: string;
    actor_name: string;
    action: string;
    details: string;
    created_at: string;
  }>;
}
