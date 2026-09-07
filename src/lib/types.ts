export type UserRole = 'customer' | 'trainer' | 'gym' | 'admin';
export type AccountStatus = 'active' | 'pending' | 'rejected';

export type Profile = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  created_at: string;
};

export type ScheduleSlot = {
  day: string; // 'Monday' | 'Tuesday' | ...
  start: string; // '06:00'
  end: string; // '07:00'
  specialty?: string; // which of the trainer's specialties this session is for
};

export type Gym = {
  id: string;
  owner_id: string | null;
  name: string;
  location: string;
  founded: number | null;
  tags: string[];
  description: string;
  photo_url: string | null;
  lat: number;
  lng: number;
  status: AccountStatus;
  business_cert_url: string | null;
  business_cert_name: string | null;
  owner_id_card_url: string | null;
  owner_id_card_name: string | null;
  created_at: string;
};

export type Trainer = {
  id: string;
  owner_id: string | null;
  gym_id: string | null;
  name: string;
  specialties: string[];
  rate: number;
  bio: string;
  diet: string;
  workout_plan: string;
  meal_plan: string;
  photo_url: string | null;
  schedule: ScheduleSlot[];
  status: AccountStatus;
  cert_url: string | null;
  cert_name: string | null;
  created_at: string;
};

export type Booking = {
  id: string;
  trainer_id: string;
  gym_id: string | null;
  customer_id: string | null;
  client_name: string;
  client_contact: string;
  note: string;
  day: string;
  start_time: string;
  end_time: string;
  booking_date: string; // ISO date
  created_at: string;
};

/** Minimal Database type for @supabase/ssr's generics. Extend with
 *  `supabase gen types typescript` for full type-safety once your
 *  project is live. */
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile>;
        Update: Partial<Profile>;
        Relationships: [];
      };
      gyms: {
        Row: Gym;
        Insert: Partial<Gym>;
        Update: Partial<Gym>;
        Relationships: [];
      };
      trainers: {
        Row: Trainer;
        Insert: Partial<Trainer>;
        Update: Partial<Trainer>;
        Relationships: [];
      };
      bookings: {
        Row: Booking;
        Insert: Partial<Booking>;
        Update: Partial<Booking>;
        Relationships: [];
      };
    };
    Views: {
      trainer_booked_slots: {
        Row: {
          trainer_id: string;
          day: string;
          start_time: string;
          booking_date: string;
        };
        Relationships: [];
      };
    };
    Functions: {};
    Enums: {};
    CompositeTypes: {};
  };
}
