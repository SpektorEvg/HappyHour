import bars, { type Bar } from "./bars";

export type VerificationStatus = "verified" | "recent" | "needs-update" | "under-review" | "disabled";
export type ConfirmedBy = "bar_owner" | "admin" | "system";

export interface DealVerification {
  dealIndex: number;
  lastConfirmedAt: Date;
  confirmedBy: ConfirmedBy;
  validUntil?: Date;
  isHidden: boolean;
  reportCount: number;
}

export interface BarVerification {
  barId: string;
  status: VerificationStatus;
  deals: DealVerification[];
  lastOverallConfirmation: Date;
  isDisabled: boolean;
  remindersSent: number;
  lastReminderAt?: Date;
}

export interface AuditEntry {
  id: string;
  barId: string;
  action: string;
  field?: string;
  oldValue?: string;
  newValue?: string;
  performedBy: string;
  performedAt: Date;
}

export interface UserReport {
  id: string;
  barId: string;
  dealIndex: number;
  reason: string;
  reportedAt: Date;
  resolved: boolean;
}

// Helper: compute verification status from last confirmed date
export function computeVerificationStatus(lastConfirmed: Date): VerificationStatus {
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - lastConfirmed.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 7) return "verified";
  if (diffDays <= 30) return "recent";
  return "needs-update";
}

export function statusLabel(status: VerificationStatus): string {
  switch (status) {
    case "verified": return "Verified";
    case "recent": return "Recently Verified";
    case "needs-update": return "Needs Update";
    case "under-review": return "Under Review";
    case "disabled": return "Disabled";
  }
}

function daysAgo(d: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - d);
  return date;
}

// Mock verification data
export const mockVerifications: BarVerification[] = [
  {
    barId: "libira",
    status: "verified",
    lastOverallConfirmation: daysAgo(2),
    isDisabled: false,
    remindersSent: 0,
    deals: [
      { dealIndex: 0, lastConfirmedAt: daysAgo(2), confirmedBy: "admin", isHidden: false, reportCount: 0 },
      { dealIndex: 1, lastConfirmedAt: daysAgo(2), confirmedBy: "admin", isHidden: false, reportCount: 0 },
    ],
  },
  {
    barId: "sinta-bar",
    status: "recent",
    lastOverallConfirmation: daysAgo(18),
    isDisabled: false,
    remindersSent: 1,
    lastReminderAt: daysAgo(4),
    deals: [
      { dealIndex: 0, lastConfirmedAt: daysAgo(18), confirmedBy: "bar_owner", isHidden: false, reportCount: 0 },
    ],
  },
  {
    barId: "fat-fish",
    status: "needs-update",
    lastOverallConfirmation: daysAgo(42),
    isDisabled: false,
    remindersSent: 3,
    lastReminderAt: daysAgo(2),
    deals: [
      { dealIndex: 0, lastConfirmedAt: daysAgo(42), confirmedBy: "system", isHidden: false, reportCount: 1 },
    ],
  },
  {
    barId: "elika",
    status: "under-review",
    lastOverallConfirmation: daysAgo(10),
    isDisabled: false,
    remindersSent: 0,
    deals: [
      { dealIndex: 0, lastConfirmedAt: daysAgo(10), confirmedBy: "admin", isHidden: false, reportCount: 3 },
    ],
  },
  {
    barId: "dukes",
    status: "verified",
    lastOverallConfirmation: daysAgo(1),
    isDisabled: false,
    remindersSent: 0,
    deals: [
      { dealIndex: 0, lastConfirmedAt: daysAgo(1), confirmedBy: "bar_owner", isHidden: false, reportCount: 0 },
    ],
  },
  {
    barId: "kabareet",
    status: "recent",
    lastOverallConfirmation: daysAgo(22),
    isDisabled: false,
    remindersSent: 1,
    deals: [
      { dealIndex: 0, lastConfirmedAt: daysAgo(22), confirmedBy: "admin", isHidden: false, reportCount: 0 },
    ],
  },
  {
    barId: "rak-dagim",
    status: "disabled",
    lastOverallConfirmation: daysAgo(55),
    isDisabled: true,
    remindersSent: 4,
    lastReminderAt: daysAgo(10),
    deals: [
      { dealIndex: 0, lastConfirmedAt: daysAgo(55), confirmedBy: "system", isHidden: true, reportCount: 0 },
    ],
  },
];

export const mockAuditLog: AuditEntry[] = [
  { id: "a1", barId: "libira", action: "Verified deals", performedBy: "admin@afterwork.co", performedAt: daysAgo(2) },
  { id: "a2", barId: "sinta-bar", action: "Owner confirmed deals", performedBy: "owner@sinta.co", performedAt: daysAgo(18) },
  { id: "a3", barId: "fat-fish", action: "Reminder sent", performedBy: "system", performedAt: daysAgo(2) },
  { id: "a4", barId: "elika", action: "Flagged under review", field: "status", oldValue: "verified", newValue: "under-review", performedBy: "system", performedAt: daysAgo(1) },
  { id: "a5", barId: "rak-dagim", action: "Auto-disabled (45+ days)", performedBy: "system", performedAt: daysAgo(10) },
  { id: "a6", barId: "dukes", action: "Owner confirmed deals", performedBy: "owner@dukes.co", performedAt: daysAgo(1) },
  { id: "a7", barId: "kabareet", action: "Admin verified deals", performedBy: "admin@afterwork.co", performedAt: daysAgo(22) },
];

export const mockReports: UserReport[] = [
  { id: "r1", barId: "elika", dealIndex: 0, reason: "Deal no longer available", reportedAt: daysAgo(3), resolved: false },
  { id: "r2", barId: "elika", dealIndex: 0, reason: "Wrong hours listed", reportedAt: daysAgo(2), resolved: false },
  { id: "r3", barId: "elika", dealIndex: 0, reason: "Prices are different", reportedAt: daysAgo(1), resolved: false },
  { id: "r4", barId: "fat-fish", dealIndex: 0, reason: "Deal changed", reportedAt: daysAgo(5), resolved: true },
];

// Enriched type for display
export interface AdminBarData {
  bar: Bar;
  verification: BarVerification;
  reports: UserReport[];
}

export function getAdminBarsData(): AdminBarData[] {
  return bars.map(bar => ({
    bar,
    verification: mockVerifications.find(v => v.barId === bar.id) || {
      barId: bar.id,
      status: "needs-update" as VerificationStatus,
      deals: [],
      lastOverallConfirmation: new Date(0),
      isDisabled: false,
      remindersSent: 0,
    },
    reports: mockReports.filter(r => r.barId === bar.id && !r.resolved),
  }));
}

export function getAdminStats() {
  const data = getAdminBarsData();
  const total = data.length;
  const verified = data.filter(d => d.verification.status === "verified").length;
  const recent = data.filter(d => d.verification.status === "recent").length;
  const needsUpdate = data.filter(d => d.verification.status === "needs-update").length;
  const underReview = data.filter(d => d.verification.status === "under-review").length;
  const disabled = data.filter(d => d.verification.status === "disabled").length;
  const openReports = mockReports.filter(r => !r.resolved).length;

  return { total, verified, recent, needsUpdate, underReview, disabled, openReports, verifiedPercent: Math.round(((verified + recent) / total) * 100) };
}
