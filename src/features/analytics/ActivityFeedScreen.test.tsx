import { fireEvent, render, screen } from "@testing-library/react-native";
import { ActivityFeedScreen } from "./ActivityFeedScreen";
import * as an from "@/lib/api/analytics";

jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ workspaceId: "w1", period: "30d" }),
}));
jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("@/lib/api/analytics", () => ({
  useActivityFeed: jest.fn(),
  useAnalyticsSummary: jest.fn(),
  useAnalyticsTeam: jest.fn(),
}));
const m = an as jest.Mocked<typeof an>;
const q = <T,>(data: T) =>
  ({ data, isPending: false, isSuccess: true, error: null, refetch: jest.fn() }) as never;

const item = (id: string, summary: string) => ({
  id,
  event_type: "engagement.created",
  category: "engagements",
  summary,
  actor: null,
  actor_label: "x",
  company_id: null,
  company_name: null,
  target_type: null,
  target_id: null,
  occurred_at: "2026-11-29T15:04:05Z",
});
const row = (id: string, name: string) => ({
  user: { id, full_name: name, role_name: "Owner", status: "active" },
});

function feed(extra: Record<string, unknown> = {}) {
  const fetchNextPage = jest.fn();
  m.useActivityFeed.mockReturnValue({
    data: { pages: [{ items: [item("1", "Ada created an engagement")], next_cursor: "c" }] },
    isPending: false,
    error: null,
    refetch: jest.fn(),
    hasNextPage: true,
    isFetchingNextPage: false,
    fetchNextPage,
    ...extra,
  } as never);
  return fetchNextPage;
}

describe("ActivityFeedScreen", () => {
  it("lists items and loads more, without a member filter or team call for a personal workspace", async () => {
    m.useAnalyticsSummary.mockReturnValue(q({ workspace_type: "personal" }));
    m.useAnalyticsTeam.mockReturnValue(q(undefined));
    const next = feed();
    await render(<ActivityFeedScreen />);
    expect(screen.getByText("Ada created an engagement")).toBeTruthy();
    expect(screen.queryByText("Team member")).toBeNull();
    expect(m.useAnalyticsTeam).toHaveBeenLastCalledWith("w1", "30d", false);
    await fireEvent.press(screen.getByText("Load more"));
    expect(next).toHaveBeenCalled();
  });
  it("passes the category filter to the feed and offers a member filter for a team", async () => {
    m.useAnalyticsSummary.mockReturnValue(q({ workspace_type: "agency" }));
    m.useAnalyticsTeam.mockReturnValue(q({ items: [row("u1", "Ada"), row("u2", "Bayo")] }));
    feed();
    await render(<ActivityFeedScreen />);
    expect(screen.getByText("Team member")).toBeTruthy();
    await fireEvent.press(screen.getByText("Documents"));
    expect(m.useActivityFeed).toHaveBeenLastCalledWith("w1", {
      period: "30d",
      category: "documents",
      actorUserId: undefined,
    });
  });
  it("shows an empty state", async () => {
    m.useAnalyticsSummary.mockReturnValue(q({ workspace_type: "agency" }));
    m.useAnalyticsTeam.mockReturnValue(q({ items: [] }));
    feed({ data: { pages: [{ items: [], next_cursor: null }] }, hasNextPage: false });
    await render(<ActivityFeedScreen />);
    expect(screen.getByText("No activity matches these filters yet.")).toBeTruthy();
  });
});
