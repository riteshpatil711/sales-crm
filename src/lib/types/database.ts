// Hand-written to match supabase/migrations/0001_init.sql.
// Regenerate with `supabase gen types typescript` once the project is linked,
// and diff against this file rather than trusting it blindly.
//
// NOTE: these must be `type`, not `interface` — interfaces don't structurally
// satisfy the `Record<string, unknown>` index signature that postgrest-js's
// GenericTable/GenericSchema constraints require, which silently collapses
// every query's inferred row type to `never`.

export type UserRole = "admin" | "rep";
export type RepType = "setter" | "closer";
export type LeadStatus =
  | "new"
  | "proposal"
  | "deposit"
  | "follow_up_ongoing"
  | "meeting_follow_up"
  | "won"
  | "lost";
export type MeetingStatus =
  | "show"
  | "no_show"
  | "rescheduled_by_us"
  | "rescheduled_by_them"
  | "cancel"
  | "dq";
export type SaleType = "one_call" | "follow_up";
export type LossReason =
  | "price"
  | "timing"
  | "partner_spouse"
  | "competitor"
  | "ghosted"
  | "not_qualified";
export type ActivityType = "call" | "message" | "meeting" | "note" | "system";

export type UserRow = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  rep_type: RepType | null;
  created_at: string;
};

export type LeadRow = {
  id: string;
  lead_name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  source: string;
  setter_id: string | null;
  closer_id: string | null;
  status: LeadStatus;
  date_created: string;
  first_contact_at: string | null;
  date_meeting_booked: string | null;
  date_of_meeting: string | null;
  meeting_status: MeetingStatus | null;
  offer_made: boolean | null;
  sale_type: SaleType | null;
  loss_reason: LossReason | null;
  deposit_amount: number | null;
  total_deal_value: number | null;
  cash_collected: number | null;
  date_paid_in_full: string | null;
  refund_amount: number;
  commission_pct: number | null;
  created_at: string;
  updated_at: string;
};

export type LeadActivityRow = {
  id: string;
  lead_id: string;
  type: ActivityType;
  body: string | null;
  actor_id: string | null;
  occurred_at: string;
  created_at: string;
};

export type DailyActivityRow = {
  id: string;
  setter_id: string;
  activity_date: string;
  dials_dms_sent: number;
  conversations: number;
  created_at: string;
};

export type SettingsRow = {
  id: true;
  revenue_goal_monthly: number;
  default_commission_pct: number;
  lead_sources: string[];
  updated_at: string;
};

export type LeadLastTouchRow = {
  lead_id: string;
  last_touch_at: string;
};

type NoRelationships = { Relationships: [] };

export type Database = {
  public: {
    Tables: {
      users: { Row: UserRow; Insert: Partial<UserRow> & { id: string; email: string; name: string }; Update: Partial<UserRow> } & NoRelationships;
      leads: { Row: LeadRow; Insert: Partial<LeadRow> & { lead_name: string; source: string }; Update: Partial<LeadRow> } & NoRelationships;
      lead_activities: { Row: LeadActivityRow; Insert: Partial<LeadActivityRow> & { lead_id: string; type: ActivityType }; Update: Partial<LeadActivityRow> } & NoRelationships;
      daily_activity: { Row: DailyActivityRow; Insert: Partial<DailyActivityRow> & { setter_id: string; activity_date: string }; Update: Partial<DailyActivityRow> } & NoRelationships;
      settings: { Row: SettingsRow; Insert: Partial<SettingsRow>; Update: Partial<SettingsRow> } & NoRelationships;
      lead_last_touch: { Row: LeadLastTouchRow; Insert: LeadLastTouchRow; Update: Partial<LeadLastTouchRow> } & NoRelationships;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
  };
};
