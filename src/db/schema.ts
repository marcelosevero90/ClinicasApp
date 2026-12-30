import {
  pgSchema,
  text,
  integer,
  boolean,
  timestamp,
} from 'drizzle-orm/pg-core';

export const clinicasSchema = pgSchema('clinicas');

export const users = clinicasSchema.table('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  isSuperAdmin: boolean('is_super_admin').notNull().default(false),
  blockedAt: timestamp('blocked_at'),
  lgpdAcceptedAt: timestamp('lgpd_accepted_at').defaultNow(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const clinics = clinicasSchema.table('clinics', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  segment: text('segment').notNull().default('odontologia'), // odontologia | medica | estetica | hibrida
  cnpj: text('cnpj'),
  councilReg: text('council_reg'), // CRO / CRM / etc.
  whatsapp: text('whatsapp'),
  phone: text('phone'),
  email: text('email'),
  address: text('address'),
  city: text('city'),
  uf: text('uf'),
  googleReviewUrl: text('google_review_url'),
  brandColor: text('brand_color').notNull().default('#0f766e'),
  followupD2Enabled: boolean('followup_d2_enabled').notNull().default(true),
  followupD5Enabled: boolean('followup_d5_enabled').notNull().default(true),
  followupD15Enabled: boolean('followup_d15_enabled').notNull().default(true),
  recallEnabled: boolean('recall_enabled').notNull().default(true),
  recallDaysDefault: integer('recall_days_default').notNull().default(180),
  autoBotEnabled: boolean('auto_bot_enabled').notNull().default(true),
  blockedAt: timestamp('blocked_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const clinicMembers = clinicasSchema.table('clinic_members', {
  id: text('id').primaryKey(),
  clinicId: text('clinic_id')
    .notNull()
    .references(() => clinics.id, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('owner'), // owner | professional | receptionist
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const professionals = clinicasSchema.table('professionals', {
  id: text('id').primaryKey(),
  clinicId: text('clinic_id')
    .notNull()
    .references(() => clinics.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  specialty: text('specialty'),
  councilNumber: text('council_number'),
  whatsapp: text('whatsapp'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const patients = clinicasSchema.table('patients', {
  id: text('id').primaryKey(),
  clinicId: text('clinic_id')
    .notNull()
    .references(() => clinics.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  whatsapp: text('whatsapp').notNull(),
  email: text('email'),
  cpf: text('cpf'),
  birthDate: text('birth_date'),
  lastVisitAt: timestamp('last_visit_at'),
  recallDueAt: timestamp('recall_due_at'),
  recallProcedure: text('recall_procedure'),
  notes: text('notes'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const procedures = clinicasSchema.table('procedures', {
  id: text('id').primaryKey(),
  clinicId: text('clinic_id')
    .notNull()
    .references(() => clinics.id, { onDelete: 'cascade' }),
  segment: text('segment').notNull().default('odontologia'),
  name: text('name').notNull(),
  category: text('category'),
  defaultPriceCents: integer('default_price_cents').notNull().default(0),
  recallDays: integer('recall_days').notNull().default(180),
  patientFriendlyDesc: text('patient_friendly_desc'),
  riskOfDelay: text('risk_of_delay'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const proposals = clinicasSchema.table('proposals', {
  id: text('id').primaryKey(),
  clinicId: text('clinic_id')
    .notNull()
    .references(() => clinics.id, { onDelete: 'cascade' }),
  patientId: text('patient_id')
    .notNull()
    .references(() => patients.id, { onDelete: 'cascade' }),
  professionalId: text('professional_id').references(() => professionals.id, {
    onDelete: 'set null',
  }),
  publicToken: text('public_token').notNull().unique(),
  title: text('title').notNull(),
  segment: text('segment').notNull().default('odontologia'),
  rawDictation: text('raw_dictation'),
  aiSummary: text('ai_summary'),
  aiBenefitsJson: text('ai_benefits_json'),
  aiRiskOfDelay: text('ai_risk_of_delay'),
  aiCareStepsJson: text('ai_care_steps_json'),
  aiWhatsappMessage: text('ai_whatsapp_message'),
  itemsJson: text('items_json').notNull().default('[]'),
  totalCents: integer('total_cents').notNull().default(0),
  discountCents: integer('discount_cents').notNull().default(0),
  finalCents: integer('final_cents').notNull().default(0),
  installmentsCount: integer('installments_count').notNull().default(1),
  installmentValueCents: integer('installment_value_cents').notNull().default(0),
  paymentNotes: text('payment_notes'),
  status: text('status').notNull().default('draft'), // draft | sent | viewed | approved | lost | expired
  sentAt: timestamp('sent_at'),
  firstViewedAt: timestamp('first_viewed_at'),
  lastViewedAt: timestamp('last_viewed_at'),
  viewCount: integer('view_count').notNull().default(0),
  approvedAt: timestamp('approved_at'),
  patientFeedbackNote: text('patient_feedback_note'),
  lostReason: text('lost_reason'),
  followupStage: integer('followup_stage').notNull().default(0), // 0..3
  lastFollowupAt: timestamp('last_followup_at'),
  nextFollowupAt: timestamp('next_followup_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const proposalViews = clinicasSchema.table('proposal_views', {
  id: text('id').primaryKey(),
  proposalId: text('proposal_id')
    .notNull()
    .references(() => proposals.id, { onDelete: 'cascade' }),
  clinicId: text('clinic_id')
    .notNull()
    .references(() => clinics.id, { onDelete: 'cascade' }),
  ipHash: text('ip_hash'),
  userAgent: text('user_agent'),
  viewedAt: timestamp('viewed_at').notNull().defaultNow(),
});

export const reviews = clinicasSchema.table('reviews', {
  id: text('id').primaryKey(),
  clinicId: text('clinic_id')
    .notNull()
    .references(() => clinics.id, { onDelete: 'cascade' }),
  patientId: text('patient_id')
    .notNull()
    .references(() => patients.id, { onDelete: 'cascade' }),
  proposalId: text('proposal_id').references(() => proposals.id, {
    onDelete: 'set null',
  }),
  publicToken: text('public_token').notNull().unique(),
  rating: integer('rating'),
  comment: text('comment'),
  aiSuggestedReview: text('ai_suggested_review'),
  redirectedToGoogle: boolean('redirected_to_google').notNull().default(false),
  referralCode: text('referral_code'),
  status: text('status').notNull().default('pending'), // pending | completed | needs_attention | resolved
  createdAt: timestamp('created_at').notNull().defaultNow(),
  answeredAt: timestamp('answered_at'),
});

export const objectionLogs = clinicasSchema.table('objection_logs', {
  id: text('id').primaryKey(),
  clinicId: text('clinic_id')
    .notNull()
    .references(() => clinics.id, { onDelete: 'cascade' }),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  objective: text('objective').notNull().default('agendar'),
  patientMessage: text('patient_message').notNull(),
  aiRepliesJson: text('ai_replies_json').notNull().default('[]'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const plans = clinicasSchema.table('plans', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  priceCents: integer('price_cents').notNull(),
  monthlyProposalLimit: integer('monthly_proposal_limit').notNull().default(60),
  maxClinics: integer('max_clinics').notNull().default(1),
  maxProfessionals: integer('max_professionals').notNull().default(3),
  includesWhatsappBot: boolean('includes_whatsapp_bot').notNull().default(false),
  includesCopilot: boolean('includes_copilot').notNull().default(false),
  includesGoogleReviews: boolean('includes_google_reviews').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  active: boolean('active').notNull().default(true),
});

export const subscriptions = clinicasSchema.table('subscriptions', {
  id: text('id').primaryKey(),
  clinicId: text('clinic_id')
    .notNull()
    .references(() => clinics.id, { onDelete: 'cascade' }),
  planId: text('plan_id')
    .notNull()
    .references(() => plans.id),
  status: text('status').notNull().default('trial'), // trial | active | pending | past_due | cancelled
  provider: text('provider').notNull().default('trial'),
  externalId: text('external_id'),
  initPointUrl: text('init_point_url'),
  monthlyProposalLimit: integer('monthly_proposal_limit').notNull().default(60),
  currentPeriodStart: timestamp('current_period_start').notNull().defaultNow(),
  currentPeriodEnd: timestamp('current_period_end').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const payments = clinicasSchema.table('payments', {
  id: text('id').primaryKey(),
  clinicId: text('clinic_id')
    .notNull()
    .references(() => clinics.id, { onDelete: 'cascade' }),
  subscriptionId: text('subscription_id').references(() => subscriptions.id, {
    onDelete: 'set null',
  }),
  planId: text('plan_id')
    .notNull()
    .references(() => plans.id),
  amountCents: integer('amount_cents').notNull().default(0),
  status: text('status').notNull().default('pending'), // pending | paid | overdue | refunded
  provider: text('provider').notNull().default('mercadopago'),
  externalId: text('external_id'),
  dueDate: timestamp('due_date').notNull().defaultNow(),
  paidAt: timestamp('paid_at'),
  notes: text('notes'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const platformSettings = clinicasSchema.table('platform_settings', {
  id: text('id').primaryKey(),
  deepseekApiKeyEnc: text('deepseek_api_key_enc'),
  deepseekModel: text('deepseek_model').notNull().default('deepseek-chat'),
  aiEnabled: boolean('ai_enabled').notNull().default(true),
  notifySenderName: text('notify_sender_name').notNull().default('ClínicaVende'),
  notifyWhatsappNumber: text('notify_whatsapp_number'),
  whatsappConnected: boolean('whatsapp_connected').notNull().default(false),
  whatsappConnectedAt: timestamp('whatsapp_connected_at'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const whatsappDispatchLogs = clinicasSchema.table('whatsapp_dispatch_logs', {
  jobKey: text('job_key').primaryKey(),
  clinicId: text('clinic_id'),
  kind: text('kind').notNull(),
  recipientPhone: text('recipient_phone'),
  payloadPreview: text('payload_preview'),
  sentAt: timestamp('sent_at').notNull().defaultNow(),
});

export const auditLogs = clinicasSchema.table('audit_logs', {
  id: text('id').primaryKey(),
  clinicId: text('clinic_id'),
  userId: text('user_id'),
  action: text('action').notNull(),
  entity: text('entity').notNull(),
  entityId: text('entity_id'),
  metadataJson: text('metadata_json'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
