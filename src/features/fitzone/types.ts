export type MembershipPlan = "Monthly" | "Quarterly" | "Yearly";
export type MemberStatus = "Active" | "Expired";
export type PaymentStatus = "Paid" | "Pending" | "Overdue";

export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  plan: MembershipPlan;
  joinedAt: string;
  expiresAt: string;
  status: MemberStatus;
}

export interface Payment {
  id: string;
  memberId: string;
  memberName: string;
  plan: MembershipPlan;
  amount: number;
  dueAt: string;
  status: PaymentStatus;
}

export interface ExpiryNotice {
  id: string;
  memberName: string;
  plan: MembershipPlan;
  expiresAt: string;
  daysLeft: number;
  read: boolean;
}