import { supabase } from '../lib/supabase';
import type {
  User,
  UserRole,
  DonorProfile,
  BloodRequest,
  HospitalProfile,
  BloodBankProfile,
  District,
  City,
  MatchDonorResult,
  MatchBloodBankResult,
  NotificationItem,
  AdminAnalytics,
  DonationRecord,
  PublicStats,
  ConnectionRequestItem,
  BloodGroupType,
  UrgencyLevel,
  RequestStatus,
  AvailabilityStatus,
  BloodInventoryItem,
} from '../types';

const ROLE_LABELS: Record<string, string> = {
  DONOR: 'Blood Donor',
  SEEKER: 'Blood Seeker',
  HOSPITAL: 'Hospital',
  BLOOD_BANK: 'Blood Bank',
  ADMIN: 'Administrator',
};

const AVAILABILITY_LABELS: Record<string, string> = {
  AVAILABLE: 'Available',
  TEMPORARILY_UNAVAILABLE: 'Temporarily Unavailable',
  UNAVAILABLE: 'Not Available',
};

const URGENCY_LABELS: Record<string, string> = {
  NORMAL: 'Normal',
  URGENT: 'Urgent',
  EMERGENCY: 'Emergency',
};

const STATUS_LABELS: Record<string, string> = {
  SEARCHING: 'Searching',
  DONOR_CONTACTED: 'Donor Contacted',
  DONOR_CONFIRMED: 'Donor Confirmed',
  FULFILLED: 'Fulfilled',
  CANCELLED: 'Cancelled',
};

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min${minutes > 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

function mapUserProfile(row: {
  id: string;
  username: string;
  email: string | null;
  first_name: string;
  last_name: string;
  role: string;
  phone_number: string | null;
  is_verified: boolean;
  created_at: string;
}): User {
  return {
    id: row.id,
    username: row.username,
    email: row.email || '',
    first_name: row.first_name,
    last_name: row.last_name,
    role: row.role as UserRole,
    role_display: ROLE_LABELS[row.role] || row.role,
    phone_number: row.phone_number || undefined,
    is_verified: row.is_verified,
    created_at: row.created_at,
  };
}

function mapDonorProfile(row: any): DonorProfile {
  return {
    id: row.id,
    user_id: row.user_id,
    display_name: row.display_name,
    blood_group: row.blood_group as BloodGroupType,
    district_id: row.district_id,
    district_name: row.districts?.name || '',
    city_id: row.city_id,
    city_name: row.cities?.name || '',
    area: row.area,
    availability_status: row.availability_status as AvailabilityStatus,
    availability_display: AVAILABILITY_LABELS[row.availability_status] || row.availability_status,
    contact_preference: row.contact_preference,
    last_donation_date: row.last_donation_date,
    total_donations: row.total_donations,
    verification_status: row.verification_status,
    bio: row.bio,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapBloodRequest(row: any): BloodRequest {
  const responses = (row.request_responses || []).map((r: any) => ({
    id: r.id,
    blood_request_id: r.blood_request_id,
    donor_user_id: r.donor_user_id,
    donor_name: r.donor_display_name || 'Donor',
    donor_blood_group: r.donor_blood_group || 'Unknown',
    response_type: r.response_type,
    message: r.message,
    created_at: r.created_at,
  }));

  return {
    id: row.id,
    requester_id: row.requester_id,
    patient_name: row.patient_name,
    blood_group: row.blood_group as BloodGroupType,
    units_required: row.units_required,
    hospital_name: row.hospital_name,
    district_id: row.district_id,
    district_name: row.districts?.name || '',
    city_id: row.city_id,
    city_name: row.cities?.name || '',
    area: row.area,
    required_date: row.required_date,
    urgency: row.urgency as UrgencyLevel,
    urgency_display: URGENCY_LABELS[row.urgency] || row.urgency,
    status: row.status as RequestStatus,
    status_display: STATUS_LABELS[row.status] || row.status,
    contact_phone: row.contact_phone,
    notes: row.notes,
    responses,
    response_count: responses.length,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapInventory(inv: any): BloodInventoryItem {
  return {
    id: inv.id,
    hospital_id: inv.hospital_id,
    blood_bank_id: inv.blood_bank_id,
    blood_group: inv.blood_group as BloodGroupType,
    units_available: inv.units_available,
    status: inv.status,
    last_updated: inv.last_updated,
    last_updated_human: formatRelativeTime(inv.last_updated),
  };
}

async function requireAuthUserId(): Promise<string> {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error('Please sign in to continue.');
  }
  return user.id;
}

export interface RegisterPayload {
  email: string;
  password: string;
  username?: string;
  first_name: string;
  last_name: string;
  role: 'DONOR' | 'SEEKER' | 'HOSPITAL' | 'BLOOD_BANK';
  phone_number?: string;
  blood_group?: BloodGroupType;
  district_id?: number;
  city_id?: number;
  org_name?: string;
  org_address?: string;
  license_number?: string;
  emergency_helpline?: string;
}

export const api = {
  auth: {
    login: async (credentials: { email: string; password: string }) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.email.trim(),
        password: credentials.password,
      });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Unable to sign in.');

      const user = await api.auth.me();
      return { user };
    },

    register: async (payload: RegisterPayload): Promise<{ user: User | null; needsEmailConfirmation: boolean; message: string }> => {
      const { data, error } = await supabase.auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            username: payload.username?.trim() || undefined,
            first_name: payload.first_name.trim(),
            last_name: payload.last_name.trim(),
            role: payload.role,
            phone_number: payload.phone_number?.trim() || undefined,
            blood_group: payload.blood_group,
            district_id: payload.district_id ? String(payload.district_id) : undefined,
            city_id: payload.city_id ? String(payload.city_id) : undefined,
            org_name: payload.org_name?.trim() || undefined,
            org_address: payload.org_address?.trim() || undefined,
            license_number: payload.license_number?.trim() || undefined,
            emergency_helpline: payload.emergency_helpline?.trim() || undefined,
          },
        },
      });
      if (error) throw new Error(error.message);

      if (data.session && data.user) {
        const user = await api.auth.me();
        return {
          user,
          needsEmailConfirmation: false,
          message: 'Registration successful!',
        };
      }

      return {
        user: null,
        needsEmailConfirmation: true,
        message: 'Account created! Please check your email and click the confirmation link before signing in.',
      };
    },

    me: async (): Promise<User> => {
      const uid = await requireAuthUserId();
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .single();
      if (error || !data) throw new Error(error?.message || 'Profile not found');
      return mapUserProfile(data);
    },

    resetPassword: async (email: string) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (error) throw new Error(error.message);
      return { message: `Password reset instructions sent to ${email.trim()}.` };
    },

    updatePassword: async (newPassword: string) => {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      return { message: 'Password updated successfully.' };
    },

    logout: async () => {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(error.message);
    },
  },

  locations: {
    getDistricts: async (state = 'Tamil Nadu'): Promise<District[]> => {
      const { data, error } = await supabase
        .from('districts')
        .select('id, state_id, name, code, states!inner(name)')
        .ilike('states.name', state)
        .order('name');
      if (error) throw new Error(error.message);
      return (data || []).map((d) => ({
        id: d.id,
        state_id: d.state_id,
        name: d.name,
        code: d.code,
      }));
    },

    getCities: async (districtId?: number, districtName?: string): Promise<City[]> => {
      if (districtId) {
        const { data, error } = await supabase
          .from('cities')
          .select('id, district_id, name, area_name, pincode')
          .eq('district_id', districtId)
          .order('name');
        if (error) throw new Error(error.message);
        return data || [];
      }

      if (districtName) {
        const { data, error } = await supabase
          .from('cities')
          .select('id, district_id, name, area_name, pincode, districts!inner(name)')
          .ilike('districts.name', districtName)
          .order('name');
        if (error) throw new Error(error.message);
        return (data || []).map((c) => ({
          id: c.id,
          district_id: c.district_id,
          name: c.name,
          area_name: c.area_name,
          pincode: c.pincode,
        }));
      }

      const { data, error } = await supabase
        .from('cities')
        .select('id, district_id, name, area_name, pincode')
        .order('name');
      if (error) throw new Error(error.message);
      return data || [];
    },
  },

  donors: {
    getProfile: async (): Promise<DonorProfile | null> => {
      const uid = await requireAuthUserId();
      const { data, error } = await supabase
        .from('donor_profiles')
        .select('*, districts(name), cities(name)')
        .eq('user_id', uid)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapDonorProfile(data) : null;
    },

    createProfile: async (payload: {
      blood_group: BloodGroupType;
      district_id: number;
      city_id?: number | null;
      area?: string;
    }): Promise<DonorProfile> => {
      const uid = await requireAuthUserId();
      const { data, error } = await supabase
        .from('donor_profiles')
        .insert({
          user_id: uid,
          blood_group: payload.blood_group,
          district_id: payload.district_id,
          city_id: payload.city_id || null,
          area: payload.area || null,
          availability_status: 'AVAILABLE',
        })
        .select('*, districts(name), cities(name)')
        .single();
      if (error || !data) throw new Error(error?.message || 'Failed to create donor profile');
      return mapDonorProfile(data);
    },

    updateProfile: async (patch: {
      availability_status?: AvailabilityStatus;
      blood_group?: BloodGroupType;
      district_id?: number | null;
      city_id?: number | null;
      area?: string | null;
      bio?: string | null;
    }): Promise<DonorProfile> => {
      const uid = await requireAuthUserId();
      const { data, error } = await supabase
        .from('donor_profiles')
        .update(patch)
        .eq('user_id', uid)
        .select('*, districts(name), cities(name)')
        .single();
      if (error || !data) throw new Error(error?.message || 'Failed to update donor profile');
      return mapDonorProfile(data);
    },

    getRecords: async (): Promise<DonationRecord[]> => {
      const profile = await api.donors.getProfile();
      if (!profile) return [];
      const { data, error } = await supabase
        .from('donation_records')
        .select('*')
        .eq('donor_id', profile.id)
        .order('donation_date', { ascending: false });
      if (error) throw new Error(error.message);
      return data || [];
    },

    addRecord: async (payload: {
      donor_id: number;
      hospital_name: string;
      donation_date: string;
      units_donated: number;
      notes?: string;
    }): Promise<DonationRecord> => {
      const { data, error } = await supabase
        .from('donation_records')
        .insert(payload)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Failed to log donation record');
      return data;
    },

    getConnectionRequests: async (): Promise<ConnectionRequestItem[]> => {
      const profile = await api.donors.getProfile();
      if (!profile) return [];
      const { data, error } = await supabase
        .from('connection_requests')
        .select('*')
        .eq('donor_id', profile.id)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []) as ConnectionRequestItem[];
    },

    respondConnectionRequest: async (id: number, status: 'ACCEPTED' | 'DECLINED') => {
      const { data, error } = await supabase
        .from('connection_requests')
        .update({ status })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as ConnectionRequestItem;
    },
  },

  requests: {
    getRequests: async (filters?: {
      blood_group?: string;
      district_id?: number;
      urgency?: string;
      status?: string;
    }): Promise<BloodRequest[]> => {
      let query = supabase
        .from('blood_requests')
        .select('*, districts(name), cities(name)')
        .not('status', 'in', '("CANCELLED","FULFILLED")')
        .order('created_at', { ascending: false });

      if (filters?.blood_group) query = query.eq('blood_group', filters.blood_group);
      if (filters?.district_id) query = query.eq('district_id', filters.district_id);
      if (filters?.urgency) query = query.eq('urgency', filters.urgency);
      if (filters?.status) query = query.eq('status', filters.status);

      const { data, error } = await query;
      if (error) throw new Error(error.message);
      const urgencyWeight: Record<string, number> = { EMERGENCY: 3, URGENT: 2, NORMAL: 1 };
      return (data || [])
        .map(mapBloodRequest)
        .sort((a, b) => (urgencyWeight[b.urgency] || 0) - (urgencyWeight[a.urgency] || 0));
    },

    createRequest: async (requestData: {
      patient_name: string;
      blood_group: BloodGroupType;
      units_required: number;
      hospital_name: string;
      district_id?: number;
      city_id?: number;
      required_date: string;
      urgency: UrgencyLevel;
      contact_phone?: string;
      notes?: string;
    }): Promise<BloodRequest> => {
      const uid = await requireAuthUserId();
      const { data, error } = await supabase
        .from('blood_requests')
        .insert({
          requester_id: uid,
          patient_name: requestData.patient_name.trim(),
          blood_group: requestData.blood_group,
          units_required: requestData.units_required,
          hospital_name: requestData.hospital_name.trim(),
          district_id: requestData.district_id || null,
          city_id: requestData.city_id || null,
          required_date: requestData.required_date,
          urgency: requestData.urgency,
          contact_phone: requestData.contact_phone?.trim() || null,
          notes: requestData.notes?.trim() || null,
        })
        .select('*, districts(name), cities(name)')
        .single();
      if (error || !data) throw new Error(error?.message || 'Failed to create blood request');
      return mapBloodRequest(data);
    },

    getMyRequests: async (): Promise<BloodRequest[]> => {
      const uid = await requireAuthUserId();
      const { data, error } = await supabase
        .from('blood_requests')
        .select('*, districts(name), cities(name), request_responses(*)')
        .eq('requester_id', uid)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []).map(mapBloodRequest);
    },

    updateStatus: async (requestId: number, status: RequestStatus): Promise<BloodRequest> => {
      const uid = await requireAuthUserId();
      const { data, error } = await supabase
        .from('blood_requests')
        .update({ status })
        .eq('id', requestId)
        .eq('requester_id', uid)
        .select('*, districts(name), cities(name), request_responses(*)')
        .single();
      if (error || !data) throw new Error(error?.message || 'Failed to update status');
      return mapBloodRequest(data);
    },

    respond: async (
      requestId: number,
      responseType: 'CAN_HELP' | 'NOT_AVAILABLE',
      message?: string
    ) => {
      const { data, error } = await supabase.rpc('respond_to_blood_request', {
        p_request_id: requestId,
        p_response_type: responseType,
        p_message: message || '',
      });
      if (error) throw new Error(error.message);
      return data;
    },
  },

  hospitals: {
    getProfile: async (): Promise<{
      type: 'hospital' | 'blood_bank';
      profile: HospitalProfile | BloodBankProfile;
    } | null> => {
      const uid = await requireAuthUserId();
      const { data: hosp, error: hospErr } = await supabase
        .from('hospital_profiles')
        .select('*, districts(name), cities(name), blood_inventories(*)')
        .eq('user_id', uid)
        .maybeSingle();
      if (hospErr) throw new Error(hospErr.message);

      if (hosp) {
        return {
          type: 'hospital',
          profile: {
            id: hosp.id,
            user_id: hosp.user_id,
            name: hosp.name,
            license_number: hosp.license_number,
            address: hosp.address,
            district_id: hosp.district_id,
            district_name: (hosp as any).districts?.name || '',
            city_id: hosp.city_id,
            city_name: (hosp as any).cities?.name || '',
            phone: hosp.phone,
            email: hosp.email,
            emergency_helpline: hosp.emergency_helpline,
            verification_status: hosp.verification_status as HospitalProfile['verification_status'],
            inventory: ((hosp as any).blood_inventories || []).map(mapInventory),
            created_at: hosp.created_at,
          },
        };
      }

      const { data: bb, error: bbErr } = await supabase
        .from('blood_bank_profiles')
        .select('*, districts(name), cities(name), blood_inventories(*)')
        .eq('user_id', uid)
        .maybeSingle();
      if (bbErr) throw new Error(bbErr.message);

      if (bb) {
        return {
          type: 'blood_bank',
          profile: {
            id: bb.id,
            user_id: bb.user_id,
            name: bb.name,
            license_number: bb.license_number,
            address: bb.address,
            district_id: bb.district_id,
            district_name: (bb as any).districts?.name || '',
            city_id: bb.city_id,
            city_name: (bb as any).cities?.name || '',
            phone: bb.phone,
            email: bb.email,
            emergency_helpline: bb.emergency_helpline,
            verification_status: bb.verification_status as BloodBankProfile['verification_status'],
            inventory: ((bb as any).blood_inventories || []).map(mapInventory),
            created_at: bb.created_at,
          },
        };
      }

      return null;
    },

    createOrganizationProfile: async (
      type: 'hospital' | 'blood_bank',
      payload: {
        name: string;
        license_number?: string;
        address: string;
        district_id: number;
        phone: string;
        emergency_helpline?: string;
      }
    ) => {
      const uid = await requireAuthUserId();
      const table = type === 'blood_bank' ? 'blood_bank_profiles' : 'hospital_profiles';
      const { error } = await supabase.from(table).insert({
        user_id: uid,
        name: payload.name.trim(),
        license_number: payload.license_number?.trim() || null,
        address: payload.address.trim(),
        district_id: payload.district_id,
        phone: payload.phone.trim(),
        emergency_helpline: payload.emergency_helpline?.trim() || null,
      });
      if (error) throw new Error(error.message);
      return api.hospitals.getProfile();
    },

    updateInventory: async (
      items: Array<{ blood_group: BloodGroupType; units_available: number; status: string }>
    ): Promise<BloodInventoryItem[]> => {
      const { data, error } = await supabase.rpc('batch_update_inventory', {
        p_items: items,
      });
      if (error) throw new Error(error.message);
      return (data || []).map(mapInventory);
    },
  },

  matching: {
    findMatches: async (
      bloodGroup: string,
      districtName?: string,
      cityName?: string,
      urgency: UrgencyLevel = 'NORMAL'
    ) => {
      const [donorsRes, banksRes] = await Promise.all([
        supabase.rpc('find_matching_donors', {
          p_blood_group: bloodGroup,
          p_district_name: districtName || undefined,
          p_city_name: cityName || undefined,
          p_urgency: urgency,
          p_limit: 20,
        }),
        supabase.rpc('find_matching_blood_banks', {
          p_blood_group: bloodGroup,
          p_district_name: districtName || undefined,
          p_limit: 12,
        }),
      ]);

      if (donorsRes.error) throw new Error(donorsRes.error.message);
      if (banksRes.error) throw new Error(banksRes.error.message);

      const donor_matches: MatchDonorResult[] = (donorsRes.data || []).map((d) => ({
        donor_id: d.donor_id,
        display_name: d.display_name,
        blood_group: d.blood_group as BloodGroupType,
        district_name: d.district_name,
        city_name: d.city_name,
        availability_status: d.availability_status,
        verification_status: d.verification_status,
        match_score: Number(d.match_score),
        is_exact_match: d.is_exact_match,
      }));

      const blood_bank_matches: MatchBloodBankResult[] = (banksRes.data || []).map((b) => ({
        inventory_id: b.inventory_id,
        organization_name: b.organization_name,
        organization_type: b.organization_type as 'Blood Bank' | 'Hospital',
        blood_group: b.blood_group as BloodGroupType,
        units_available: b.units_available,
        status: b.status,
        district_name: b.district_name,
        phone: b.phone,
        emergency_helpline: b.emergency_helpline,
        last_updated: b.last_updated,
        last_updated_human: formatRelativeTime(b.last_updated),
        match_score: Number(b.match_score),
      }));

      return {
        requested_blood_group: bloodGroup,
        donor_matches,
        blood_bank_matches,
        total_donors_found: donor_matches.length,
        total_blood_banks_found: blood_bank_matches.length,
      };
    },

    requestConnection: async (donorId: number, bloodGroup: BloodGroupType, message?: string) => {
      const { data, error } = await supabase.rpc('request_donor_connection', {
        p_donor_id: donorId,
        p_blood_group: bloodGroup,
        p_message: message || undefined,
      });
      if (error) throw new Error(error.message);
      return data;
    },
  },

  notifications: {
    getNotifications: async (): Promise<NotificationItem[]> => {
      const uid = await requireAuthUserId();
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw new Error(error.message);
      return data || [];
    },

    markRead: async (id: number): Promise<NotificationItem> => {
      const uid = await requireAuthUserId();
      const { data, error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .eq('user_id', uid)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message || 'Failed to update notification');
      return data;
    },

    markAllRead: async () => {
      const uid = await requireAuthUserId();
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', uid)
        .eq('is_read', false);
      if (error) throw new Error(error.message);
      return { message: 'All notifications marked as read.' };
    },
  },

  analytics: {
    getPublicStats: async (): Promise<PublicStats> => {
      const { data, error } = await supabase.rpc('get_public_stats');
      if (error) throw new Error(error.message);
      return data as unknown as PublicStats;
    },

    getAdminStats: async (): Promise<AdminAnalytics> => {
      const { data, error } = await supabase.rpc('get_admin_analytics');
      if (error) throw new Error(error.message);
      return data as unknown as AdminAnalytics;
    },

    verifyOrganization: async (
      orgType: 'hospital' | 'blood_bank',
      orgId: number,
      status: 'VERIFIED' | 'REJECTED'
    ) => {
      const { data, error } = await supabase.rpc('admin_verify_organization', {
        p_org_type: orgType,
        p_org_id: orgId,
        p_status: status,
      });
      if (error) throw new Error(error.message);
      return data;
    },
  },
};
