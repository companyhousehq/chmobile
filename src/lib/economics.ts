/**
 * Independent mobile types & pure helpers for Company Billing (0023/0032),
 * Partner Network (0024/0033), Marketplace & Public Hire (0025/0030/0034),
 * Vault v2 & Sharing (0027), and Client Projects (0029).
 */

export interface BillingPlanOption {
  id: string;
  plan_code: string;
  name: string;
  description: string;
  currency: string;
  is_free: boolean;
  is_custom_pricing: boolean;
  annual_price_minor: number;
  monthly_price_minor: number;
  max_users: number;
  storage_quota_mb: number;
  ai_messages_per_month: number;
}

export interface CompanySubscription {
  id: string;
  plan_code?: string;
  plan_name?: string;
  status: string;
  billing_cycle: string;
  price_minor: number;
  discount_bps?: number;
  discount_minor: number;
  currency: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
}

export interface CompanyInvoice {
  id: string;
  invoice_number: string;
  status: string;
  currency: string;
  platform_fee_minor: number;
  statutory_fee_minor: number;
  vat_minor?: number;
  total_minor: number;
  due_at: string;
  paid_at?: string | null;
}

export interface CompanyEntitlements {
  plan_code: string;
  plan_name: string;
  subscription_status: string;
  is_free: boolean;
  in_grace_period: boolean;
  max_users: number;
  storage_quota_mb: number;
  ai_messages_per_month: number;
  usage: {
    active_users: number;
    storage_used_bytes: number;
    ai_messages_used: number;
  };
}

export interface CompanyBillingOverview {
  subscription?: CompanySubscription | null;
  entitlements: CompanyEntitlements;
  available_plans: BillingPlanOption[];
  invoices: CompanyInvoice[];
}

export interface PartnerProfile {
  workspace_id: string;
  partner_code: string;
  tier: string;
  tier_display_name: string;
  commission_rate_bps: number;
  active_paying_companies: number;
  next_tier_name?: string;
  companies_needed_for_next_tier?: number;
  payout_bank_code?: string;
  payout_bank_name?: string;
  payout_account_number?: string;
  payout_account_name?: string;
  tax_entity_type?: string;
  workspace_verified: boolean;
  wholesale_enabled: boolean;
}

export interface PartnerCommissionItem {
  id: string;
  company_name?: string;
  gross_subscription_minor: number;
  commission_rate_bps: number;
  commission_amount_minor: number;
  wht_minor: number;
  net_payout_minor: number;
  status: string;
  created_at: string;
}

export interface PartnerWholesaleSeatItem {
  id: string;
  code: string;
  plan_code: string;
  status: string;
  wholesale_price_minor: number;
  list_price_cap_minor: number;
  expires_at: string;
}

export interface PartnerDashboardResponse {
  enrolled: boolean;
  profile?: PartnerProfile | null;
  available_payout_minor: number;
  pending_cooling_off_minor: number;
  total_paid_minor: number;
  commissions: PartnerCommissionItem[];
  wholesale_seats: PartnerWholesaleSeatItem[];
}

export interface MarketplaceListing {
  id: string;
  workspace_id: string;
  provider_name?: string;
  provider_verification_status?: string;
  verified_credentials?: string[];
  avg_rating: number;
  review_count: number;
  title: string;
  description: string;
  professional_category: string;
  engagement_model: string;
  audience?: string;
  professional_fee_minor: number;
  estimated_statutory_fee_minor: number;
  currency: string;
  turnaround_days: number;
  operating_states: string[];
  active?: boolean;
  suspended_at?: string | null;
}

export interface CompanyMarketplaceQuote {
  id: string;
  company_id: string;
  listing_id: string;
  listing_title?: string;
  provider_workspace_id: string;
  provider_name?: string;
  scope_notes: string;
  status: string;
  quoted_professional_fee_minor: number;
  quoted_statutory_fee_minor: number;
  provider_notes: string;
  engagement_id?: string | null;
  has_active_authorization?: boolean;
  has_review?: boolean;
  created_at: string;
}

export interface ProviderClientInquiry {
  target_id: string;
  request_id: string;
  listing_id: string;
  listing_title: string;
  intent: string;
  service_category_key: string;
  description: string;
  proposed_name?: string;
  registration_identifier?: string;
  requester_first_name: string;
  request_status: string;
  target_status: string;
  created_project_id?: string | null;
  quote_id?: string | null;
  quote_status?: string;
  quote_professional_fee_minor?: number;
  quote_statutory_fee_minor?: number;
}

export interface VaultDocumentItem {
  id: string;
  title: string;
  document_type_name?: string;
  status: string;
  folder_id?: string | null;
  created_at: string;
}

export interface VaultFolderItem {
  id: string;
  name: string;
  document_count: number;
  shared?: boolean;
}

export interface VaultSharingSummary {
  active_guest_links: number;
  active_data_rooms: number;
  active_practice_shares: number;
}

export interface ClientProjectItem {
  id: string;
  title: string;
  kind: string;
  status: string;
  source?: string;
  provider_workspace_name?: string;
  updated_at: string;
}

export function formatNgnMinor(minor: number | null | undefined): string {
  const naira = (minor ?? 0) / 100;
  return `₦${Math.round(naira).toLocaleString("en-NG")}`;
}

export function formatBpsPercent(bps: number | null | undefined): string {
  const pct = (bps ?? 0) / 100;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(2)}%`;
}

export function normalizeWholesaleCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function isValidNuban(raw: string): boolean {
  return /^\d{10}$/.test(raw.trim());
}
