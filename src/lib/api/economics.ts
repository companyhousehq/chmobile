import { useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ClientProjectItem,
  CompanyBillingOverview,
  CompanyMarketplaceQuote,
  MarketplaceListing,
  PartnerDashboardResponse,
  ProviderClientInquiry,
  VaultDocumentItem,
  VaultFolderItem,
  VaultSharingSummary,
} from "../economics";
import { useMe } from "./queries";
import { api } from "./runtime";

const enc = encodeURIComponent;
const co = (id: string) => `/v1/companies/${enc(id)}`;
const ws = (id: string) => `/v1/workspaces/${enc(id)}`;

export const econKeys = {
  companyBilling: (uid: string, companyId: string) =>
    ["u", uid, "co", companyId, "billing"] as const,
  companyVault: (uid: string, companyId: string) => ["u", uid, "co", companyId, "vault"] as const,
  companyQuotes: (uid: string, companyId: string) =>
    ["u", uid, "co", companyId, "marketplace", "quotes"] as const,
  directoryListings: (uid: string) => ["u", uid, "marketplace", "listings"] as const,
  publicListings: ["public", "marketplace", "listings"] as const,
  partnerDashboard: (uid: string, workspaceId: string) =>
    ["u", uid, "ws", workspaceId, "partner"] as const,
  providerListings: (uid: string, workspaceId: string) =>
    ["u", uid, "ws", workspaceId, "marketplace", "listings"] as const,
  providerQuotes: (uid: string, workspaceId: string) =>
    ["u", uid, "ws", workspaceId, "marketplace", "quotes"] as const,
  providerClientInquiries: (uid: string, workspaceId: string) =>
    ["u", uid, "ws", workspaceId, "marketplace", "client-requests"] as const,
  workspaceProjects: (uid: string, workspaceId: string) =>
    ["u", uid, "ws", workspaceId, "projects"] as const,
  myProjects: (uid: string) => ["u", uid, "me", "projects"] as const,
};

export const econApi = {
  // Company Billing (0023 / 0032)
  getCompanyBilling: (companyId: string) =>
    api.request<CompanyBillingOverview>(`${co(companyId)}/billing`),
  subscribeCompany: (
    companyId: string,
    body: { plan_code: string; billing_cycle: "annual" | "monthly"; partner_code?: string },
  ) =>
    api.request<{ invoice?: { id: string } }>(`${co(companyId)}/billing/subscribe`, {
      method: "POST",
      body,
    }),
  checkoutInvoice: (companyId: string, invoiceId: string) =>
    api.request<{ checkout_url: string }>(
      `${co(companyId)}/billing/invoices/${enc(invoiceId)}/checkout`,
      { method: "POST" },
    ),
  cancelSubscription: (companyId: string) =>
    api.request<void>(`${co(companyId)}/billing/cancel`, { method: "POST" }),
  redeemWholesaleSeat: (companyId: string, code: string) =>
    api.request<void>(`${co(companyId)}/billing/redeem-wholesale-seat`, {
      method: "POST",
      body: { code },
    }),

  // Partner Network (0024 / 0033)
  getPartnerDashboard: (workspaceId: string) =>
    api.request<PartnerDashboardResponse>(`${ws(workspaceId)}/partner`),
  enrollPartner: (workspaceId: string) =>
    api.request<void>(`${ws(workspaceId)}/partner/enroll`, { method: "POST" }),
  resolvePayoutBank: (workspaceId: string, bankCode: string, accountNumber: string) =>
    api.request<{ account_name: string }>(`${ws(workspaceId)}/partner/payout-profile/resolve`, {
      method: "POST",
      body: { bank_code: bankCode, account_number: accountNumber },
    }),
  savePayoutProfile: (
    workspaceId: string,
    body: {
      bank_code: string;
      bank_name: string;
      account_number: string;
      account_name: string;
      tax_entity_type: string;
    },
  ) =>
    api.request<void>(`${ws(workspaceId)}/partner/payout-profile`, {
      method: "PUT",
      body,
    }),

  // Company & Provider Marketplace (0025 / 0034 / 0030)
  listDirectoryListings: () =>
    api
      .request<{ items: MarketplaceListing[] }>("/v1/marketplace/listings")
      .then((r) => r.items ?? []),
  listCompanyQuotes: (companyId: string) =>
    api
      .request<{ items: CompanyMarketplaceQuote[] }>(`${co(companyId)}/marketplace/quote-requests`)
      .then((r) => r.items ?? []),
  requestCompanyQuote: (companyId: string, listingId: string, scopeNotes: string) =>
    api.request<CompanyMarketplaceQuote>(`${co(companyId)}/marketplace/quote-requests`, {
      method: "POST",
      body: { listing_id: listingId, scope_notes: scopeNotes },
    }),
  acceptCompanyQuote: (companyId: string, quoteId: string) =>
    api.request<void>(`${co(companyId)}/marketplace/quote-requests/${enc(quoteId)}/accept`, {
      method: "POST",
    }),
  declineCompanyQuote: (companyId: string, quoteId: string, reason: string) =>
    api.request<void>(`${co(companyId)}/marketplace/quote-requests/${enc(quoteId)}/decline`, {
      method: "POST",
      body: { reason },
    }),
  startMarketplaceEngagement: (companyId: string, quoteId: string) =>
    api.request<{ engagement_id: string }>(
      `${co(companyId)}/marketplace/quote-requests/${enc(quoteId)}/engagement`,
      { method: "POST" },
    ),

  // Provider Marketplace
  getProviderListings: (workspaceId: string) =>
    api.request<{
      workspace_verified: boolean;
      take_rate_bps: number;
      items: MarketplaceListing[];
    }>(`${ws(workspaceId)}/marketplace/listings`),
  toggleProviderListing: (workspaceId: string, listingId: string, active: boolean) =>
    api.request<void>(`${ws(workspaceId)}/marketplace/listings/${enc(listingId)}`, {
      method: "PATCH",
      body: { active },
    }),
  listProviderQuotes: (workspaceId: string) =>
    api
      .request<{ items: CompanyMarketplaceQuote[] }>(
        `${ws(workspaceId)}/marketplace/quote-requests`,
      )
      .then((r) => r.items ?? []),
  submitProviderQuote: (
    workspaceId: string,
    quoteId: string,
    profMinor: number,
    statMinor: number,
    notes: string,
  ) =>
    api.request<void>(`${ws(workspaceId)}/marketplace/quote-requests/${enc(quoteId)}/quote`, {
      method: "POST",
      body: {
        quoted_professional_fee_minor: profMinor,
        quoted_statutory_fee_minor: statMinor,
        provider_notes: notes,
      },
    }),
  listProviderClientInquiries: (workspaceId: string) =>
    api
      .request<{ items: ProviderClientInquiry[] }>(`${ws(workspaceId)}/marketplace/client-requests`)
      .then((r) => r.items ?? []),
  submitProviderClientQuote: (
    workspaceId: string,
    requestId: string,
    body: {
      engagement_model: string;
      professional_fee_minor: number;
      estimated_statutory_fee_minor: number;
      scope_text: string;
      indicative_timeline: string;
    },
  ) =>
    api.request<void>(`${ws(workspaceId)}/marketplace/client-requests/${enc(requestId)}/quote`, {
      method: "POST",
      body,
    }),

  // Public Spec 0030 Hire (anonymous or signed-in)
  listPublicListings: () =>
    api
      .request<{ items: MarketplaceListing[] }>("/v1/public/marketplace/listings", {
        anonymous: true,
      })
      .then((r) => r.items ?? []),
  createPublicRequest: (body: {
    intent: "start_business" | "help_with_company";
    service_category_key: string;
    listing_ids: string[];
    description: string;
    proposed_name?: string;
    entity_type_intent?: string;
    registration_authority?: string;
    registration_identifier?: string;
    entity_type?: string;
    requester_name: string;
    requester_email: string;
    requester_phone?: string;
  }) =>
    api.request<{
      request: { id: string; status: string };
      status_token: string;
      status_url: string;
      requires_otp: boolean;
    }>("/v1/public/marketplace/requests", { method: "POST", body }),
  verifyPublicOtp: (requestId: string, code: string) =>
    api.request<void>(`/v1/public/marketplace/requests/${enc(requestId)}/verify-otp`, {
      method: "POST",
      anonymous: true,
      body: { code },
    }),

  // Vault v2 & Sharing (0027)
  getCompanyVault: async (companyId: string) => {
    const [docs, folders, sharing] = await Promise.all([
      api
        .request<{ items: VaultDocumentItem[] }>(`${co(companyId)}/documents`)
        .then((r) => r.items ?? []),
      api
        .request<{ items: VaultFolderItem[] }>(`${co(companyId)}/document-folders`)
        .then((r) => r.items ?? []),
      api.request<VaultSharingSummary>(`${co(companyId)}/sharing/summary`),
    ]);
    return { docs, folders, sharing };
  },

  // Client Projects (0029)
  listWorkspaceProjects: (workspaceId: string) =>
    api
      .request<{ items: ClientProjectItem[] }>(`${ws(workspaceId)}/projects`)
      .then((r) => r.items ?? []),
  listMyProjects: () =>
    api.request<{ items: ClientProjectItem[] }>("/v1/me/projects").then((r) => r.items ?? []),
};

export function useCompanyBilling(companyId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: econKeys.companyBilling(uid ?? "", companyId),
    enabled: !!uid && !!companyId,
    queryFn: () => econApi.getCompanyBilling(companyId),
  });
}

export function useCompanyVault(companyId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: econKeys.companyVault(uid ?? "", companyId),
    enabled: !!uid && !!companyId,
    queryFn: () => econApi.getCompanyVault(companyId),
  });
}

export function useDirectoryListings() {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: econKeys.directoryListings(uid ?? ""),
    enabled: !!uid,
    queryFn: econApi.listDirectoryListings,
  });
}

export function useCompanyMarketplaceQuotes(companyId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: econKeys.companyQuotes(uid ?? "", companyId),
    enabled: !!uid && !!companyId,
    queryFn: () => econApi.listCompanyQuotes(companyId),
  });
}

export function usePartnerDashboard(workspaceId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: econKeys.partnerDashboard(uid ?? "", workspaceId),
    enabled: !!uid && !!workspaceId,
    queryFn: () => econApi.getPartnerDashboard(workspaceId),
  });
}

export function useProviderListings(workspaceId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: econKeys.providerListings(uid ?? "", workspaceId),
    enabled: !!uid && !!workspaceId,
    queryFn: () => econApi.getProviderListings(workspaceId),
  });
}

export function useProviderQuotes(workspaceId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: econKeys.providerQuotes(uid ?? "", workspaceId),
    enabled: !!uid && !!workspaceId,
    queryFn: () => econApi.listProviderQuotes(workspaceId),
  });
}

export function useProviderClientInquiries(workspaceId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: econKeys.providerClientInquiries(uid ?? "", workspaceId),
    enabled: !!uid && !!workspaceId,
    queryFn: () => econApi.listProviderClientInquiries(workspaceId),
  });
}

export function useWorkspaceProjects(workspaceId: string) {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: econKeys.workspaceProjects(uid ?? "", workspaceId),
    enabled: !!uid && !!workspaceId,
    queryFn: () => econApi.listWorkspaceProjects(workspaceId),
  });
}

export function useMyProjects() {
  const uid = useMe().data?.id;
  return useQuery({
    queryKey: econKeys.myProjects(uid ?? ""),
    enabled: !!uid,
    queryFn: econApi.listMyProjects,
  });
}

export function usePublicListings() {
  return useQuery({
    queryKey: econKeys.publicListings,
    queryFn: econApi.listPublicListings,
  });
}

export function useInvalidateEcon() {
  const qc = useQueryClient();
  const uid = useMe().data?.id ?? "";
  return {
    billing: (companyId: string) =>
      qc.invalidateQueries({ queryKey: econKeys.companyBilling(uid, companyId) }),
    companyMarketplace: (companyId: string) =>
      qc.invalidateQueries({ queryKey: econKeys.companyQuotes(uid, companyId) }),
    partner: (workspaceId: string) =>
      qc.invalidateQueries({ queryKey: econKeys.partnerDashboard(uid, workspaceId) }),
    providerMarketplace: (workspaceId: string) =>
      Promise.all([
        qc.invalidateQueries({ queryKey: econKeys.providerListings(uid, workspaceId) }),
        qc.invalidateQueries({ queryKey: econKeys.providerQuotes(uid, workspaceId) }),
        qc.invalidateQueries({ queryKey: econKeys.providerClientInquiries(uid, workspaceId) }),
      ]),
  };
}
