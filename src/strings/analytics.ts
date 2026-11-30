/**
 * Performance and team activity copy (spec 0016). Figures come from Company
 * House records only. Estimated statutory fees are paid to the regulator, not
 * to the agency, and are never added to professional fees (rule 8).
 */
export const analytics = {
  entry: "Performance",
  entryHint: "Results, team workload and activity",
  title: "Performance",
  activityTitle: "Team activity",
  activityHint: "What your team did recently",
  periodLabel: "Period",
  periods: { "7d": "7 days", "30d": "30 days", "90d": "90 days", all: "All time" },
  kpis: {
    title: "Results",
    activeClients: "Authorized clients",
    retention: "Client retention",
    retentionNone: "Not enough data",
    completed: "Completed engagements",
    turnaround: "Average turnaround",
    turnaroundNone: "No completed work yet",
    days: (n: string) => `${n} days`,
  },
  delivery: {
    title: "Delivery",
    newClients: "New clients",
    endedClients: "Clients who left",
    created: "Engagements created",
    cancelled: "Engagements cancelled",
    open: "Open engagements",
    paused: "Paused engagements",
    overdue: "Overdue milestones",
    documents: "Documents uploaded",
    requestsCreated: "Document requests sent",
    requestsFulfilled: "Document requests fulfilled",
  },
  services: {
    title: "By service",
    row: (open: number, done: number) => `${open} open, ${done} completed`,
  },
  fees: {
    title: "Fees",
    professional: "Professional fees",
    statutory: "Estimated statutory fees",
    openLabel: "Open engagements",
    completedLabel: "Completed in period",
    trendTitle: "Last 6 months",
    trendRow: (done: number) => `${done} completed`,
    note: "Estimated statutory fees are paid to the regulator, not to you. They are shown separately and never added to your professional fees.",
    excluded: (n: number) =>
      `${n} engagement${n === 1 ? "" : "s"} in another currency ${n === 1 ? "is" : "are"} not included in these totals.`,
    ngnOnly: "Amounts in naira only.",
  },
  team: {
    title: "Team workload",
    empty: "No active team members yet.",
    noActivity: "No recent activity",
    lastActive: (when: string) => `Last active ${when}`,
    summary: (lead: number, active: number, overdue: number) =>
      `${lead} as account lead, ${active} active, ${overdue} overdue`,
    summary2: (done: number, docs: number, updates: number) =>
      `${done} completed, ${docs} documents, ${updates} updates`,
  },
  feed: {
    categoryLabel: "Type of activity",
    categories: {
      all: "All",
      engagements: "Engagements",
      clients: "Clients",
      documents: "Documents",
      onboarding: "Onboarding",
      team: "Team",
      settings: "Settings",
      other: "Other",
    },
    member: "Team member",
    memberAll: "Everyone",
    memberPick: "Choose a team member",
    empty: "No activity matches these filters yet.",
    loadMore: "Load more",
    loadingMore: "Loading",
    formerMember: "Former member",
    by: (name: string) => `By ${name}`,
    itemLabel: (summary: string, when: string) => `${summary}. ${when}`,
  },
  readOnlyNote: "Figures are counted from Company House records for your workspace.",
};
