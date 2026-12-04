export type UserRole = 'DONOR' | 'SEEKER' | 'HOSPITAL' | 'BLOOD_BANK' | 'ADMIN';

export interface User {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  role_display: string;
  phone_number?: string;
  is_verified: boolean;
  created_at: string;
}

export type BloodGroupType = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type AvailabilityStatus = 'AVAILABLE' | 'TEMPORARILY_UNAVAILABLE' | 'UNAVAILABLE';

export interface DonorProfile {
  id: number;
  user_id: string;
  display_name: string;
  blood_group: BloodGroupType;
  district_id: number | null;
  district_name: string;
  city_id: number | null;
  city_name: string;
  area?: string | null;
  availability_status: AvailabilityStatus;
  availability_display: string;
  contact_preference: string;
  last_donation_date?: string | null;
  total_donations: number;
  verification_status: 'VERIFIED' | 'PENDING' | 'UNVERIFIED';
  bio?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DonationRecord {
  id: number;
  donor_id: number;
  hospital_name: string;
  donation_date: string;
  units_donated: number;
  notes?: string | null;
  created_at: string;
}

export interface ConnectionRequestItem {
  id: number;
  requester_id: string;
  donor_id: number;
  blood_group: BloodGroupType;
  message?: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  created_at: string;
}

export type UrgencyLevel = 'NORMAL' | 'URGENT' | 'EMERGENCY';
export type RequestStatus = 'SEARCHING' | 'DONOR_CONTACTED' | 'DONOR_CONFIRMED' | 'FULFILLED' | 'CANCELLED';

export interface RequestResponseItem {
  id: number;
  blood_request_id: number;
  donor_user_id: string;
  donor_name: string;
  donor_blood_group: string;
  response_type: 'CAN_HELP' | 'NOT_AVAILABLE';
  message?: string | null;
  created_at: string;
}

export interface BloodRequest {
  id: number;
  requester_id: string;
  patient_name: string;
  blood_group: BloodGroupType;
  units_required: number;
  hospital_name: string;
  district_id?: number | null;
  district_name: string;
  city_id?: number | null;
  city_name: string;
  area?: string | null;
  required_date: string;
  urgency: UrgencyLevel;
  urgency_display: string;
  status: RequestStatus;
  status_display: string;
  contact_phone?: string | null;
  notes?: string | null;
  responses: RequestResponseItem[];
  response_count: number;
  created_at: string;
  updated_at: string;
}

export interface BloodInventoryItem {
  id: number;
  hospital_id?: number | null;
  blood_bank_id?: number | null;
  blood_group: BloodGroupType;
  units_available: number;
  status: 'AVAILABLE' | 'CRITICAL' | 'OUT_OF_STOCK';
  last_updated: string;
  last_updated_human: string;
}

export interface HospitalProfile {
  id: number;
  user_id: string | null;
  name: string;
  license_number?: string | null;
  address: string;
  district_id: number | null;
  district_name: string;
  city_id: number | null;
  city_name: string;
  phone: string;
  email?: string | null;
  emergency_helpline?: string | null;
  verification_status: 'VERIFIED' | 'PENDING' | 'REJECTED';
  inventory: BloodInventoryItem[];
  created_at: string;
}

export interface BloodBankProfile {
  id: number;
  user_id: string | null;
  name: string;
  license_number?: string | null;
  address: string;
  district_id: number | null;
  district_name: string;
  city_id: number | null;
  city_name: string;
  phone: string;
  email?: string | null;
  emergency_helpline?: string | null;
  verification_status: 'VERIFIED' | 'PENDING' | 'REJECTED';
  inventory: BloodInventoryItem[];
  created_at: string;
}

export interface District {
  id: number;
  state_id: number;
  name: string;
  code?: string | null;
}

export interface City {
  id: number;
  district_id: number;
  name: string;
  area_name?: string | null;
  pincode?: string | null;
}

export interface MatchDonorResult {
  donor_id: number;
  display_name: string;
  blood_group: BloodGroupType;
  district_name: string;
  city_name: string;
  availability_status: string;
  verification_status: string;
  match_score: number;
  is_exact_match: boolean;
}

export interface MatchBloodBankResult {
  inventory_id: number;
  organization_name: string;
  organization_type: 'Blood Bank' | 'Hospital';
  blood_group: BloodGroupType;
  units_available: number;
  status: string;
  district_name: string;
  phone: string;
  emergency_helpline?: string | null;
  last_updated: string;
  last_updated_human: string;
  match_score: number;
}

export interface NotificationItem {
  id: number;
  user_id: string;
  title: string;
  message: string;
  notification_type: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface PublicStats {
  total_donors: number;
  active_requests: number;
  fulfilled_requests: number;
  total_hospitals: number;
  total_bloodbanks: number;
}

export interface PendingVerificationItem {
  org_type: 'hospital' | 'blood_bank';
  id: number;
  name: string;
  district_name: string;
  license_number: string;
  created_at: string;
}

export interface AdminAnalytics {
  overview: {
    total_users: number;
    total_donors: number;
    total_seekers: number;
    total_hospitals: number;
    total_bloodbanks: number;
  };
  requests: {
    active: number;
    emergency: number;
    fulfilled: number;
    cancelled: number;
    total: number;
  };
  breakdown: {
    by_blood_group: Record<string, number>;
    requests_by_district: Record<string, number>;
    donors_by_district: Record<string, number>;
  };
  verifications: {
    pending_hospitals: number;
    pending_bloodbanks: number;
    total_pending: number;
    pending_queue: PendingVerificationItem[];
  };
}
