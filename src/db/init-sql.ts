export const INIT_DDL = `
CREATE SCHEMA IF NOT EXISTS clinicas;

CREATE TABLE IF NOT EXISTS clinicas.users (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  is_super_admin boolean NOT NULL DEFAULT false,
  blocked_at timestamp,
  lgpd_accepted_at timestamp DEFAULT now(),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS clinicas.clinics (
  id text PRIMARY KEY,
  name text NOT NULL,
  segment text NOT NULL DEFAULT 'odontologia',
  cnpj text,
  council_reg text,
  whatsapp text,
  phone text,
  email text,
  address text,
  city text,
  uf text,
  google_review_url text,
  brand_color text NOT NULL DEFAULT '#0f766e',
  followup_d2_enabled boolean NOT NULL DEFAULT true,
  followup_d5_enabled boolean NOT NULL DEFAULT true,
  followup_d15_enabled boolean NOT NULL DEFAULT true,
  recall_enabled boolean NOT NULL DEFAULT true,
  recall_days_default integer NOT NULL DEFAULT 180,
  auto_bot_enabled boolean NOT NULL DEFAULT true,
  blocked_at timestamp,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS clinicas.clinic_members (
  id text PRIMARY KEY,
  clinic_id text NOT NULL REFERENCES clinicas.clinics(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES clinicas.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'owner',
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinicas_members_user ON clinicas.clinic_members(user_id);
CREATE INDEX IF NOT EXISTS idx_clinicas_members_clinic ON clinicas.clinic_members(clinic_id);

CREATE TABLE IF NOT EXISTS clinicas.professionals (
  id text PRIMARY KEY,
  clinic_id text NOT NULL REFERENCES clinicas.clinics(id) ON DELETE CASCADE,
  name text NOT NULL,
  specialty text,
  council_number text,
  whatsapp text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinicas_prof_clinic ON clinicas.professionals(clinic_id);

CREATE TABLE IF NOT EXISTS clinicas.patients (
  id text PRIMARY KEY,
  clinic_id text NOT NULL REFERENCES clinicas.clinics(id) ON DELETE CASCADE,
  name text NOT NULL,
  whatsapp text NOT NULL,
  email text,
  cpf text,
  birth_date text,
  last_visit_at timestamp,
  recall_due_at timestamp,
  recall_procedure text,
  notes text,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinicas_patients_clinic ON clinicas.patients(clinic_id);
CREATE INDEX IF NOT EXISTS idx_clinicas_patients_recall ON clinicas.patients(clinic_id, recall_due_at);

CREATE TABLE IF NOT EXISTS clinicas.procedures (
  id text PRIMARY KEY,
  clinic_id text NOT NULL REFERENCES clinicas.clinics(id) ON DELETE CASCADE,
  segment text NOT NULL DEFAULT 'odontologia',
  name text NOT NULL,
  category text,
  default_price_cents integer NOT NULL DEFAULT 0,
  recall_days integer NOT NULL DEFAULT 180,
  patient_friendly_desc text,
  risk_of_delay text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinicas_proc_clinic ON clinicas.procedures(clinic_id);

CREATE TABLE IF NOT EXISTS clinicas.proposals (
  id text PRIMARY KEY,
  clinic_id text NOT NULL REFERENCES clinicas.clinics(id) ON DELETE CASCADE,
  patient_id text NOT NULL REFERENCES clinicas.patients(id) ON DELETE CASCADE,
  professional_id text REFERENCES clinicas.professionals(id) ON DELETE SET NULL,
  public_token text NOT NULL UNIQUE,
  title text NOT NULL,
  segment text NOT NULL DEFAULT 'odontologia',
  raw_dictation text,
  ai_summary text,
  ai_benefits_json text,
  ai_risk_of_delay text,
  ai_care_steps_json text,
  ai_whatsapp_message text,
  items_json text NOT NULL DEFAULT '[]',
  total_cents integer NOT NULL DEFAULT 0,
  discount_cents integer NOT NULL DEFAULT 0,
  final_cents integer NOT NULL DEFAULT 0,
  installments_count integer NOT NULL DEFAULT 1,
  installment_value_cents integer NOT NULL DEFAULT 0,
  payment_notes text,
  status text NOT NULL DEFAULT 'draft',
  sent_at timestamp,
  first_viewed_at timestamp,
  last_viewed_at timestamp,
  view_count integer NOT NULL DEFAULT 0,
  approved_at timestamp,
  patient_feedback_note text,
  lost_reason text,
  followup_stage integer NOT NULL DEFAULT 0,
  last_followup_at timestamp,
  next_followup_at timestamp,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinicas_proposals_clinic ON clinicas.proposals(clinic_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_clinicas_proposals_status ON clinicas.proposals(clinic_id, status);

CREATE TABLE IF NOT EXISTS clinicas.proposal_views (
  id text PRIMARY KEY,
  proposal_id text NOT NULL REFERENCES clinicas.proposals(id) ON DELETE CASCADE,
  clinic_id text NOT NULL REFERENCES clinicas.clinics(id) ON DELETE CASCADE,
  ip_hash text,
  user_agent text,
  viewed_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinicas_propviews_prop ON clinicas.proposal_views(proposal_id);

CREATE TABLE IF NOT EXISTS clinicas.reviews (
  id text PRIMARY KEY,
  clinic_id text NOT NULL REFERENCES clinicas.clinics(id) ON DELETE CASCADE,
  patient_id text NOT NULL REFERENCES clinicas.patients(id) ON DELETE CASCADE,
  proposal_id text REFERENCES clinicas.proposals(id) ON DELETE SET NULL,
  public_token text NOT NULL UNIQUE,
  rating integer,
  comment text,
  ai_suggested_review text,
  redirected_to_google boolean NOT NULL DEFAULT false,
  referral_code text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamp NOT NULL DEFAULT now(),
  answered_at timestamp
);
CREATE INDEX IF NOT EXISTS idx_clinicas_reviews_clinic ON clinicas.reviews(clinic_id, created_at DESC);

CREATE TABLE IF NOT EXISTS clinicas.objection_logs (
  id text PRIMARY KEY,
  clinic_id text NOT NULL REFERENCES clinicas.clinics(id) ON DELETE CASCADE,
  user_id text REFERENCES clinicas.users(id) ON DELETE SET NULL,
  objective text NOT NULL DEFAULT 'agendar',
  patient_message text NOT NULL,
  ai_replies_json text NOT NULL DEFAULT '[]',
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinicas_obj_clinic ON clinicas.objection_logs(clinic_id, created_at DESC);

CREATE TABLE IF NOT EXISTS clinicas.plans (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  price_cents integer NOT NULL,
  monthly_proposal_limit integer NOT NULL DEFAULT 60,
  max_clinics integer NOT NULL DEFAULT 1,
  max_professionals integer NOT NULL DEFAULT 3,
  includes_whatsapp_bot boolean NOT NULL DEFAULT false,
  includes_copilot boolean NOT NULL DEFAULT false,
  includes_google_reviews boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS clinicas.subscriptions (
  id text PRIMARY KEY,
  clinic_id text NOT NULL REFERENCES clinicas.clinics(id) ON DELETE CASCADE,
  plan_id text NOT NULL REFERENCES clinicas.plans(id),
  status text NOT NULL DEFAULT 'trial',
  provider text NOT NULL DEFAULT 'trial',
  external_id text,
  init_point_url text,
  monthly_proposal_limit integer NOT NULL DEFAULT 60,
  current_period_start timestamp NOT NULL DEFAULT now(),
  current_period_end timestamp NOT NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinicas_subs_clinic ON clinicas.subscriptions(clinic_id, created_at DESC);

CREATE TABLE IF NOT EXISTS clinicas.payments (
  id text PRIMARY KEY,
  clinic_id text NOT NULL REFERENCES clinicas.clinics(id) ON DELETE CASCADE,
  subscription_id text REFERENCES clinicas.subscriptions(id) ON DELETE SET NULL,
  plan_id text NOT NULL REFERENCES clinicas.plans(id),
  amount_cents integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  provider text NOT NULL DEFAULT 'mercadopago',
  external_id text,
  due_date timestamp NOT NULL DEFAULT now(),
  paid_at timestamp,
  notes text,
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinicas_pay_clinic ON clinicas.payments(clinic_id, created_at DESC);

CREATE TABLE IF NOT EXISTS clinicas.platform_settings (
  id text PRIMARY KEY,
  deepseek_api_key_enc text,
  deepseek_model text NOT NULL DEFAULT 'deepseek-chat',
  ai_enabled boolean NOT NULL DEFAULT true,
  notify_sender_name text NOT NULL DEFAULT 'ClínicaVende',
  notify_whatsapp_number text,
  whatsapp_connected boolean NOT NULL DEFAULT false,
  whatsapp_connected_at timestamp,
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS clinicas.whatsapp_dispatch_logs (
  job_key text PRIMARY KEY,
  clinic_id text,
  kind text NOT NULL,
  recipient_phone text,
  payload_preview text,
  sent_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS clinicas.audit_logs (
  id text PRIMARY KEY,
  clinic_id text,
  user_id text,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  metadata_json text,
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinicas_audit_clinic ON clinicas.audit_logs(clinic_id, created_at DESC);
`;
