export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      blood_bank_profiles: {
        Row: {
          address: string;
          city_id: number | null;
          created_at: string;
          district_id: number | null;
          email: string | null;
          emergency_helpline: string | null;
          id: number;
          license_number: string | null;
          name: string;
          phone: string;
          updated_at: string;
          user_id: string | null;
          verification_status: string;
        };
        Insert: {
          address: string;
          city_id?: number | null;
          created_at?: string;
          district_id?: number | null;
          email?: string | null;
          emergency_helpline?: string | null;
          id?: never;
          license_number?: string | null;
          name: string;
          phone: string;
          updated_at?: string;
          user_id?: string | null;
          verification_status?: string;
        };
        Update: {
          address?: string;
          city_id?: number | null;
          created_at?: string;
          district_id?: number | null;
          email?: string | null;
          emergency_helpline?: string | null;
          id?: never;
          license_number?: string | null;
          name?: string;
          phone?: string;
          updated_at?: string;
          user_id?: string | null;
          verification_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'blood_bank_profiles_city_id_fkey';
            columns: ['city_id'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'blood_bank_profiles_district_id_fkey';
            columns: ['district_id'];
            isOneToOne: false;
            referencedRelation: 'districts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'blood_bank_profiles_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      blood_inventories: {
        Row: {
          blood_bank_id: number | null;
          blood_group: string;
          hospital_id: number | null;
          id: number;
          last_updated: string;
          status: string;
          units_available: number;
        };
        Insert: {
          blood_bank_id?: number | null;
          blood_group: string;
          hospital_id?: number | null;
          id?: never;
          last_updated?: string;
          status?: string;
          units_available?: number;
        };
        Update: {
          blood_bank_id?: number | null;
          blood_group?: string;
          hospital_id?: number | null;
          id?: never;
          last_updated?: string;
          status?: string;
          units_available?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'blood_inventories_blood_bank_id_fkey';
            columns: ['blood_bank_id'];
            isOneToOne: false;
            referencedRelation: 'blood_bank_profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'blood_inventories_hospital_id_fkey';
            columns: ['hospital_id'];
            isOneToOne: false;
            referencedRelation: 'hospital_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      blood_requests: {
        Row: {
          area: string | null;
          blood_group: string;
          city_id: number | null;
          contact_phone: string | null;
          created_at: string;
          district_id: number | null;
          hospital_name: string;
          id: number;
          notes: string | null;
          patient_name: string;
          requester_id: string;
          required_date: string;
          status: string;
          units_required: number;
          updated_at: string;
          urgency: string;
        };
        Insert: {
          area?: string | null;
          blood_group: string;
          city_id?: number | null;
          contact_phone?: string | null;
          created_at?: string;
          district_id?: number | null;
          hospital_name: string;
          id?: never;
          notes?: string | null;
          patient_name: string;
          requester_id: string;
          required_date: string;
          status?: string;
          units_required?: number;
          updated_at?: string;
          urgency?: string;
        };
        Update: {
          area?: string | null;
          blood_group?: string;
          city_id?: number | null;
          contact_phone?: string | null;
          created_at?: string;
          district_id?: number | null;
          hospital_name?: string;
          id?: never;
          notes?: string | null;
          patient_name?: string;
          requester_id?: string;
          required_date?: string;
          status?: string;
          units_required?: number;
          updated_at?: string;
          urgency?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'blood_requests_city_id_fkey';
            columns: ['city_id'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'blood_requests_district_id_fkey';
            columns: ['district_id'];
            isOneToOne: false;
            referencedRelation: 'districts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'blood_requests_requester_id_fkey';
            columns: ['requester_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      cities: {
        Row: {
          area_name: string | null;
          district_id: number;
          id: number;
          name: string;
          pincode: string | null;
        };
        Insert: {
          area_name?: string | null;
          district_id: number;
          id?: never;
          name: string;
          pincode?: string | null;
        };
        Update: {
          area_name?: string | null;
          district_id?: number;
          id?: never;
          name?: string;
          pincode?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'cities_district_id_fkey';
            columns: ['district_id'];
            isOneToOne: false;
            referencedRelation: 'districts';
            referencedColumns: ['id'];
          },
        ];
      };
      connection_requests: {
        Row: {
          blood_group: string;
          created_at: string;
          donor_id: number;
          id: number;
          message: string | null;
          requester_id: string;
          status: string;
        };
        Insert: {
          blood_group: string;
          created_at?: string;
          donor_id: number;
          id?: never;
          message?: string | null;
          requester_id: string;
          status?: string;
        };
        Update: {
          blood_group?: string;
          created_at?: string;
          donor_id?: number;
          id?: never;
          message?: string | null;
          requester_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'connection_requests_donor_id_fkey';
            columns: ['donor_id'];
            isOneToOne: false;
            referencedRelation: 'donor_profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'connection_requests_requester_id_fkey';
            columns: ['requester_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      countries: {
        Row: {
          code: string;
          id: number;
          name: string;
        };
        Insert: {
          code: string;
          id?: never;
          name: string;
        };
        Update: {
          code?: string;
          id?: never;
          name?: string;
        };
        Relationships: [];
      };
      districts: {
        Row: {
          code: string | null;
          id: number;
          name: string;
          state_id: number;
        };
        Insert: {
          code?: string | null;
          id?: never;
          name: string;
          state_id: number;
        };
        Update: {
          code?: string | null;
          id?: never;
          name?: string;
          state_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'districts_state_id_fkey';
            columns: ['state_id'];
            isOneToOne: false;
            referencedRelation: 'states';
            referencedColumns: ['id'];
          },
        ];
      };
      donation_records: {
        Row: {
          created_at: string;
          donation_date: string;
          donor_id: number;
          hospital_name: string;
          id: number;
          notes: string | null;
          units_donated: number;
        };
        Insert: {
          created_at?: string;
          donation_date: string;
          donor_id: number;
          hospital_name: string;
          id?: never;
          notes?: string | null;
          units_donated?: number;
        };
        Update: {
          created_at?: string;
          donation_date?: string;
          donor_id?: number;
          hospital_name?: string;
          id?: never;
          notes?: string | null;
          units_donated?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'donation_records_donor_id_fkey';
            columns: ['donor_id'];
            isOneToOne: false;
            referencedRelation: 'donor_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      donor_directory: {
        Row: {
          availability_status: string;
          blood_group: string;
          city_id: number | null;
          display_name: string;
          district_id: number | null;
          donor_id: number;
          total_donations: number;
          verification_status: string;
        };
        Insert: {
          availability_status: string;
          blood_group: string;
          city_id?: number | null;
          display_name: string;
          district_id?: number | null;
          donor_id: number;
          total_donations?: number;
          verification_status: string;
        };
        Update: {
          availability_status?: string;
          blood_group?: string;
          city_id?: number | null;
          display_name?: string;
          district_id?: number | null;
          donor_id?: number;
          total_donations?: number;
          verification_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'donor_directory_city_id_fkey';
            columns: ['city_id'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'donor_directory_district_id_fkey';
            columns: ['district_id'];
            isOneToOne: false;
            referencedRelation: 'districts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'donor_directory_donor_id_fkey';
            columns: ['donor_id'];
            isOneToOne: true;
            referencedRelation: 'donor_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      donor_profiles: {
        Row: {
          area: string | null;
          availability_status: string;
          bio: string | null;
          blood_group: string;
          city_id: number | null;
          contact_preference: string;
          created_at: string;
          display_name: string;
          district_id: number | null;
          id: number;
          last_donation_date: string | null;
          total_donations: number;
          updated_at: string;
          user_id: string;
          verification_status: string;
        };
        Insert: {
          area?: string | null;
          availability_status?: string;
          bio?: string | null;
          blood_group: string;
          city_id?: number | null;
          contact_preference?: string;
          created_at?: string;
          display_name?: string;
          district_id?: number | null;
          id?: never;
          last_donation_date?: string | null;
          total_donations?: number;
          updated_at?: string;
          user_id: string;
          verification_status?: string;
        };
        Update: {
          area?: string | null;
          availability_status?: string;
          bio?: string | null;
          blood_group?: string;
          city_id?: number | null;
          contact_preference?: string;
          created_at?: string;
          display_name?: string;
          district_id?: number | null;
          id?: never;
          last_donation_date?: string | null;
          total_donations?: number;
          updated_at?: string;
          user_id?: string;
          verification_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'donor_profiles_city_id_fkey';
            columns: ['city_id'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'donor_profiles_district_id_fkey';
            columns: ['district_id'];
            isOneToOne: false;
            referencedRelation: 'districts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'donor_profiles_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      hospital_profiles: {
        Row: {
          address: string;
          city_id: number | null;
          created_at: string;
          district_id: number | null;
          email: string | null;
          emergency_helpline: string | null;
          id: number;
          license_number: string | null;
          name: string;
          phone: string;
          updated_at: string;
          user_id: string | null;
          verification_status: string;
        };
        Insert: {
          address: string;
          city_id?: number | null;
          created_at?: string;
          district_id?: number | null;
          email?: string | null;
          emergency_helpline?: string | null;
          id?: never;
          license_number?: string | null;
          name: string;
          phone: string;
          updated_at?: string;
          user_id?: string | null;
          verification_status?: string;
        };
        Update: {
          address?: string;
          city_id?: number | null;
          created_at?: string;
          district_id?: number | null;
          email?: string | null;
          emergency_helpline?: string | null;
          id?: never;
          license_number?: string | null;
          name?: string;
          phone?: string;
          updated_at?: string;
          user_id?: string | null;
          verification_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'hospital_profiles_city_id_fkey';
            columns: ['city_id'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'hospital_profiles_district_id_fkey';
            columns: ['district_id'];
            isOneToOne: false;
            referencedRelation: 'districts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'hospital_profiles_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: number;
          is_read: boolean;
          link: string | null;
          message: string;
          notification_type: string;
          title: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: never;
          is_read?: boolean;
          link?: string | null;
          message: string;
          notification_type?: string;
          title: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          is_read?: boolean;
          link?: string | null;
          message?: string;
          notification_type?: string;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      platform_stats: {
        Row: {
          active_requests: number;
          fulfilled_requests: number;
          id: boolean;
          total_bloodbanks: number;
          total_donors: number;
          total_hospitals: number;
          updated_at: string;
        };
        Insert: {
          active_requests?: number;
          fulfilled_requests?: number;
          id?: boolean;
          total_bloodbanks?: number;
          total_donors?: number;
          total_hospitals?: number;
          updated_at?: string;
        };
        Update: {
          active_requests?: number;
          fulfilled_requests?: number;
          id?: boolean;
          total_bloodbanks?: number;
          total_donors?: number;
          total_hospitals?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          first_name: string;
          id: string;
          is_verified: boolean;
          last_name: string;
          phone_number: string | null;
          role: string;
          updated_at: string;
          username: string;
        };
        Insert: {
          created_at?: string;
          email?: string | null;
          first_name?: string;
          id: string;
          is_verified?: boolean;
          last_name?: string;
          phone_number?: string | null;
          role?: string;
          updated_at?: string;
          username: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          first_name?: string;
          id?: string;
          is_verified?: boolean;
          last_name?: string;
          phone_number?: string | null;
          role?: string;
          updated_at?: string;
          username?: string;
        };
        Relationships: [];
      };
      request_responses: {
        Row: {
          blood_request_id: number;
          created_at: string;
          donor_blood_group: string;
          donor_display_name: string;
          donor_user_id: string;
          id: number;
          message: string | null;
          response_type: string;
        };
        Insert: {
          blood_request_id: number;
          created_at?: string;
          donor_blood_group?: string;
          donor_display_name?: string;
          donor_user_id: string;
          id?: never;
          message?: string | null;
          response_type?: string;
        };
        Update: {
          blood_request_id?: number;
          created_at?: string;
          donor_blood_group?: string;
          donor_display_name?: string;
          donor_user_id?: string;
          id?: never;
          message?: string | null;
          response_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'request_responses_blood_request_id_fkey';
            columns: ['blood_request_id'];
            isOneToOne: false;
            referencedRelation: 'blood_requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'request_responses_donor_user_id_fkey';
            columns: ['donor_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      states: {
        Row: {
          code: string;
          country_id: number;
          id: number;
          name: string;
        };
        Insert: {
          code: string;
          country_id: number;
          id?: never;
          name: string;
        };
        Update: {
          code?: string;
          country_id?: number;
          id?: never;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'states_country_id_fkey';
            columns: ['country_id'];
            isOneToOne: false;
            referencedRelation: 'countries';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_verify_organization: {
        Args: { p_org_id: number; p_org_type: string; p_status: string };
        Returns: Json;
      };
      batch_update_inventory: {
        Args: { p_items: Json };
        Returns: Database['public']['Tables']['blood_inventories']['Row'][];
      };
      find_matching_blood_banks: {
        Args: {
          p_blood_group: string;
          p_district_name?: string;
          p_limit?: number;
        };
        Returns: {
          blood_group: string;
          district_name: string;
          emergency_helpline: string;
          inventory_id: number;
          last_updated: string;
          match_score: number;
          organization_name: string;
          organization_type: string;
          phone: string;
          status: string;
          units_available: number;
        }[];
      };
      find_matching_donors: {
        Args: {
          p_blood_group: string;
          p_city_name?: string;
          p_district_name?: string;
          p_limit?: number;
          p_urgency?: string;
        };
        Returns: {
          availability_status: string;
          blood_group: string;
          city_name: string;
          display_name: string;
          district_name: string;
          donor_id: number;
          is_exact_match: boolean;
          match_score: number;
          verification_status: string;
        }[];
      };
      get_admin_analytics: { Args: Record<PropertyKey, never>; Returns: Json };
      get_public_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      request_donor_connection: {
        Args: { p_blood_group: string; p_donor_id: number; p_message?: string };
        Returns: number;
      };
      respond_to_blood_request: {
        Args: {
          p_message?: string;
          p_request_id: number;
          p_response_type: string;
        };
        Returns: Database['public']['Tables']['request_responses']['Row'];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
