import { render, screen } from "@testing-library/react-native";
import { PerformanceScreen } from "./PerformanceScreen";
import * as an from "@/lib/api/analytics";

jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: jest.fn() }),
  useLocalSearchParams: () => ({ workspaceId: "w1" }),
}));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("@/lib/api/analytics", () => ({
  useAnalyticsSummary: jest.fn(),
  useAnalyticsTeam: jest.fn(),
}));
const m = an as jest.Mocked<typeof an>;
const q = <T,>(data: T) =>
  ({ data, isPending: false, isSuccess: true, error: null, refetch: jest.fn() }) as never;

const fees = {
  currency: "NGN",
  open_professional_fee_minor: 1000000,
  open_estimated_statutory_fee_minor: 500000,
  completed_professional_fee_minor: 0,
  completed_estimated_statutory_fee_minor: 0,
  excluded_non_ngn_engagements: 1,
  monthly_trend: [
    {
      month: "2026-06",
      completed_engagements: 0,
      professional_fee_minor: 0,
      estimated_statutory_fee_minor: 0,
    },
  ],
  by_service_category: [],
};
const summary = (type: string, fee: unknown) => ({
  workspace_type: type,
  period: "30d",
  period_start: null,
  period_end: "2026-11-30T09:00:00Z",
  clients: {
    active_clients: 2,
    new_clients_in_period: 0,
    ended_clients_in_period: 1,
    client_retention_rate_pct: 66.7,
  },
  delivery: {
    engagements_created: 2,
    engagements_completed: 1,
    engagements_cancelled: 0,
    open_engagements: 1,
    paused_engagements: 0,
    overdue_milestones: 1,
    avg_completion_days: 5,
    documents_uploaded: 0,
    document_requests_created: 0,
    document_requests_fulfilled: 0,
  },
  service_categories: [],
  fee_analytics: fee,
});
const team = {
  period: "30d",
  items: [
    {
      user: { id: "u1", full_name: "Ada Obi", role_name: "Owner", status: "active" },
      account_lead_clients: 1,
      active_engagements: 1,
      overdue_milestones: 1,
      completed_engagements: 1,
      documents_uploaded: 2,
      updates_posted: 3,
      last_activity_at: null,
    },
  ],
};

function setup(type: string, fee: unknown) {
  m.useAnalyticsSummary.mockReturnValue(q(summary(type, fee)));
  m.useAnalyticsTeam.mockReturnValue(q(team));
}

describe("PerformanceScreen", () => {
  it("shows KPIs, separated fees and the team list for an agency", async () => {
    setup("agency", fees);
    await render(<PerformanceScreen />);
    expect(screen.getByText("66.7%")).toBeTruthy();
    expect(screen.getByText("5 days")).toBeTruthy();
    expect(screen.getByText("Fees")).toBeTruthy();
    expect(screen.getAllByText(/Estimated statutory fees:/).length).toBeGreaterThan(0);
    expect(screen.getByText("Ada Obi")).toBeTruthy();
    expect(screen.getByText("Team activity")).toBeTruthy();
  });
  it("hides the fee card when fee_analytics is null", async () => {
    setup("agency", null);
    await render(<PerformanceScreen />);
    expect(screen.queryByText("Fees")).toBeNull();
  });
  it("hides the team list for a personal workspace", async () => {
    setup("personal", null);
    await render(<PerformanceScreen />);
    expect(screen.queryByText("Team workload")).toBeNull();
    expect(screen.queryByText("Ada Obi")).toBeNull();
  });
});
