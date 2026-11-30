import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  Mail,
  Menu,
  Pencil,
  Phone,
  Plus,
  QrCode,
  ScanLine,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { initialExpiryNotices, initialMembers, initialPayments, monthlyRevenue, planCatalog } from "./mock-data";
import type { ExpiryNotice, Member, MemberStatus, MembershipPlan, Payment, PaymentStatus } from "./types";

type ViewKey = "Dashboard" | "Members" | "Memberships" | "Attendance" | "Payments" | "Notifications";
type PaymentFilter = "All" | PaymentStatus;
type MemberFormState = Pick<Member, "name" | "email" | "phone" | "plan" | "expiresAt" | "status">;

const navigationSections: { title: string; items: { label: ViewKey; icon: typeof LayoutDashboard }[] }[] = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Dashboard", icon: LayoutDashboard },
      { label: "Members", icon: Users },
      { label: "Memberships", icon: ShieldCheck },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      { label: "Attendance", icon: ScanLine },
      { label: "Payments", icon: CreditCard },
      { label: "Notifications", icon: Bell },
    ],
  },
];

const emptyForm: MemberFormState = {
  name: "",
  email: "",
  phone: "",
  plan: "Monthly",
  expiresAt: "",
  status: "Active",
};

const demoCheckIns = [
  { id: "visit-01", memberName: "Ethan Brooks", plan: "Yearly" as MembershipPlan, time: "08:42 AM" },
  { id: "visit-02", memberName: "Amara Johnson", plan: "Yearly" as MembershipPlan, time: "08:37 AM" },
  { id: "visit-03", memberName: "Sofia Chen", plan: "Quarterly" as MembershipPlan, time: "08:21 AM" },
];

const statusStyles: Record<MemberStatus | PaymentStatus, string> = {
  Active: "border-success/20 bg-success/10 text-success",
  Paid: "border-success/20 bg-success/10 text-success",
  Pending: "border-warning/20 bg-warning/10 text-warning",
  Expired: "border-destructive/20 bg-destructive/10 text-destructive",
  Overdue: "border-destructive/20 bg-destructive/10 text-destructive",
};

const pageDescriptions: Record<ViewKey, string> = {
  Dashboard: "Your gym, at a glance.",
  Members: "Keep member details up to date.",
  Memberships: "Plans that keep your community moving.",
  Attendance: "A live look at today's check-ins.",
  Payments: "Track dues and follow up on balances.",
  Notifications: "Membership reminders that need attention.",
};

function todayString() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);
}

function memberInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function StatusBadge({ status }: { status: MemberStatus | PaymentStatus }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold", statusStyles[status])}>
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function MemberIdentity({ member, compact = false }: { member: Pick<Member, "name" | "email">; compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar className="size-10 shrink-0 border border-border">
        <AvatarFallback className="bg-surface-hover text-xs font-bold text-foreground">
          {memberInitials(member.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className={cn("truncate font-semibold text-foreground", compact ? "text-sm" : "text-sm")}>{member.name}</p>
        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
      </div>
    </div>
  );
}

function SectionTitle({ title, note, action }: { title: string; note?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {note ? <p className="mt-1 text-sm text-muted-foreground">{note}</p> : null}
      </div>
      {action}
    </div>
  );
}

function NavigationLinks({ activeView, onNavigate }: { activeView: ViewKey; onNavigate: (view: ViewKey) => void }) {
  return (
    <div className="space-y-7">
      {navigationSections.map((section) => (
        <div key={section.title}>
          <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.14em] text-muted-foreground">{section.title}</p>
          <nav aria-label={section.title.toLowerCase()} className="space-y-1">
            {section.items.map(({ label, icon: Icon }) => {
              const isActive = activeView === label;
              return (
                <Button
                  key={label}
                  variant="ghost"
                  onClick={() => onNavigate(label)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "h-11 w-full justify-start gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    isActive && "bg-sidebar-accent text-sidebar-primary hover:bg-sidebar-accent hover:text-sidebar-primary",
                  )}
                >
                  <Icon className="size-[18px]" />
                  <span>{label}</span>
                  {label === "Notifications" ? (
                    <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      2
                    </span>
                  ) : null}
                </Button>
              );
            })}
          </nav>
        </div>
      ))}
    </div>
  );
}

function Sidebar({ activeView, onNavigate }: { activeView: ViewKey; onNavigate: (view: ViewKey) => void }) {
  return (
    <aside className="hidden w-[258px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <div className="flex h-[76px] items-center gap-3 border-b border-sidebar-border px-6">
        <div className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Dumbbell className="size-5" strokeWidth={2.5} />
        </div>
        <div className="leading-tight">
          <p className="font-display text-[22px] font-bold uppercase tracking-[0.02em] text-foreground">FitZone</p>
          <p className="text-[9px] font-bold tracking-[0.18em] text-muted-foreground">GYM MANAGEMENT</p>
        </div>
      </div>

      <div className="flex-1 px-4 py-8">
        <NavigationLinks activeView={activeView} onNavigate={onNavigate} />
      </div>

      <div className="border-t border-sidebar-border p-4">
        <div className="mb-4 flex items-center gap-2 rounded-md border border-sidebar-border bg-surface px-3 py-2.5">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-50" />
            <span className="relative inline-flex size-2.5 rounded-full bg-success" />
          </span>
          <span className="text-xs font-medium text-muted-foreground">Studio is online</span>
        </div>
        <div className="flex items-center gap-3 px-2 py-1">
          <Avatar className="size-9 border border-border">
            <AvatarFallback className="bg-chart-3/15 text-xs font-bold text-chart-3">AR</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">Alex Rivera</p>
            <p className="text-xs text-muted-foreground">Gym owner</p>
          </div>
          <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label="Account options">
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}

function MemberTable({
  members,
  onEdit,
  onDelete,
  showJoined = false,
}: {
  members: Member[];
  onEdit: (member: Member) => void;
  onDelete: (member: Member) => void;
  showJoined?: boolean;
}) {
  if (members.length === 0) {
    return (
      <div className="flex min-h-44 flex-col items-center justify-center px-5 text-center">
        <Users className="mb-3 size-8 text-muted-foreground" />
        <p className="font-medium text-foreground">No members found</p>
        <p className="mt-1 text-sm text-muted-foreground">Try another search or add a new member.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[690px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            <th className="px-5 py-3.5">Member</th>
            <th className="px-4 py-3.5">Membership</th>
            {showJoined ? <th className="px-4 py-3.5">Joined</th> : <th className="px-4 py-3.5">Expires</th>}
            <th className="px-4 py-3.5">Status</th>
            <th className="px-4 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {members.map((member) => (
            <tr key={member.id} className="group transition-colors hover:bg-surface-hover/50">
              <td className="px-5 py-3.5"><MemberIdentity member={member} /></td>
              <td className="px-4 py-3.5">
                <span className="font-medium text-foreground">{member.plan}</span>
              </td>
              <td className="px-4 py-3.5 text-muted-foreground">
                {formatDate(showJoined ? member.joinedAt : member.expiresAt)}
              </td>
              <td className="px-4 py-3.5"><StatusBadge status={member.status} /></td>
              <td className="px-4 py-3.5">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-foreground" aria-label={`Edit ${member.name}`} onClick={() => onEdit(member)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" aria-label={`Delete ${member.name}`} onClick={() => onDelete(member)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DashboardHome({
  members,
  onViewMembers,
  onEditMember,
  onDeleteMember,
}: {
  members: Member[];
  onViewMembers: () => void;
  onEditMember: (member: Member) => void;
  onDeleteMember: (member: Member) => void;
}) {
  const recentMembers = [...members].sort((left, right) => right.joinedAt.localeCompare(left.joinedAt)).slice(0, 5);
  const stats = [
    { title: "Total members", value: "1,248", detail: "+8.2% this month", icon: Users, tone: "text-info", glyph: "bg-info/10" },
    { title: "Active memberships", value: "1,086", detail: "87% of all members", icon: ShieldCheck, tone: "text-success", glyph: "bg-success/10" },
    { title: "Expired memberships", value: "64", detail: "12 need follow-up", icon: Clock3, tone: "text-warning", glyph: "bg-warning/10" },
    { title: "Monthly revenue", value: "$24,860", detail: "+12.8% vs. October", icon: CircleDollarSign, tone: "text-chart-3", glyph: "bg-chart-3/10" },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-primary">Monday, November 30, 2026</p>
          <h2 className="font-display text-4xl font-semibold leading-none text-foreground sm:text-5xl">Your gym, at a glance.</h2>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">Good morning, Alex. Here’s what’s happening at FitZone today.</p>
        </div>
        <Button onClick={onViewMembers} className="h-10 gap-2 px-4 font-semibold">
          <Plus className="size-4" /> Add new member
        </Button>
      </div>

      <section aria-label="Gym overview" className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="min-w-0 rounded-md border border-border bg-card p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="max-w-[125px] text-xs font-medium leading-5 text-muted-foreground sm:text-sm">{stat.title}</p>
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", stat.glyph)}>
                  <Icon className={cn("size-[18px]", stat.tone)} />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-semibold leading-none text-foreground sm:text-[34px]">{stat.value}</p>
              <div className="mt-3 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                {index === 2 ? <ArrowDownRight className="size-3.5 text-warning" /> : <ArrowUpRight className="size-3.5 text-success" />}
                <span>{stat.detail}</span>
              </div>
            </div>
          );
        })}
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,1fr)]">
        <section className="rounded-md border border-border bg-card p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-foreground">Revenue overview</p>
              <p className="mt-1 text-xs text-muted-foreground">Membership income · last 6 months</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-success/20 bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
              <ArrowUpRight className="size-3.5" /> 12.8%
            </div>
          </div>
          <div className="mb-3 flex items-baseline gap-2">
            <p className="font-display text-3xl font-semibold text-foreground">$24,860</p>
            <span className="text-xs text-muted-foreground">this month</span>
          </div>
          <div className="relative flex h-44 items-end gap-3 border-b border-l border-border px-3 pb-0 pt-4 sm:gap-6">
            {[20, 40, 60, 80].map((line) => (
              <div key={line} className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-border/70" style={{ bottom: `${line}%` }} />
            ))}
            {monthlyRevenue.map((point, index) => (
              <div key={point.month} className="relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                <div className="flex h-full w-full items-end justify-center">
                  <div
                    className={cn("w-full max-w-10 rounded-t-sm transition-[height] duration-500", index === monthlyRevenue.length - 1 ? "bg-primary" : "bg-chart-2/70")}
                    style={{ height: `${(point.amount / 26) * 100}%` }}
                    aria-label={`${point.month} revenue $${(point.amount * 1000).toFixed(0)}`}
                  />
                </div>
                <span className="text-[10px] font-medium text-muted-foreground sm:text-xs">{point.month}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-md border border-border bg-card p-5 sm:p-6">
          <div className="mb-5">
            <p className="text-sm font-semibold text-foreground">Membership mix</p>
            <p className="mt-1 text-xs text-muted-foreground">Active members by plan</p>
          </div>
          <div className="mb-5 flex h-2.5 overflow-hidden rounded-full bg-surface-hover">
            <div className="bg-chart-2" style={{ width: `${(426 / 1086) * 100}%` }} />
            <div className="bg-chart-4" style={{ width: `${(382 / 1086) * 100}%` }} />
            <div className="bg-primary" style={{ width: `${(278 / 1086) * 100}%` }} />
          </div>
          <div className="space-y-4">
            {planCatalog.map((plan) => {
              const percentage = Math.round((plan.activeMembers / 1086) * 100);
              return (
                <div key={plan.name} className="flex items-center gap-3">
                  <span className={cn("size-2.5 shrink-0 rounded-full", plan.accent === "primary" ? "bg-primary" : plan.accent === "chart-2" ? "bg-chart-2" : "bg-chart-4")} />
                  <span className="flex-1 text-sm text-muted-foreground">{plan.name}</span>
                  <span className="text-sm font-semibold text-foreground">{plan.activeMembers.toLocaleString()}</span>
                  <span className="w-9 text-right text-xs text-muted-foreground">{percentage}%</span>
                </div>
              );
            })}
          </div>
          <Button variant="ghost" className="mt-5 h-9 w-full justify-between px-2 text-sm text-muted-foreground hover:text-foreground" onClick={onViewMembers}>
            View membership details <ChevronRight className="size-4" />
          </Button>
        </section>
      </div>

      <section className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Recently joined</h2>
            <p className="mt-1 text-xs text-muted-foreground">Your newest FitZone members</p>
          </div>
          <Button variant="ghost" size="sm" className="gap-1.5 text-primary hover:text-primary" onClick={onViewMembers}>
            View all members <ChevronRight className="size-4" />
          </Button>
        </div>
        <MemberTable members={recentMembers} onEdit={onEditMember} onDelete={onDeleteMember} showJoined />
      </section>
    </div>
  );
}

function MembersPage({
  members,
  searchQuery,
  onAdd,
  onEdit,
  onDelete,
}: {
  members: Member[];
  searchQuery: string;
  onAdd: () => void;
  onEdit: (member: Member) => void;
  onDelete: (member: Member) => void;
}) {
  const activeCount = members.filter((member) => member.status === "Active").length;
  const expiredCount = members.filter((member) => member.status === "Expired").length;

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Member directory"
        note={`${members.length} members · ${activeCount} active · ${expiredCount} expired`}
        action={<Button onClick={onAdd} className="h-10 gap-2 px-4"><Plus className="size-4" /> Add member</Button>}
      />
      <section className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <p className="text-sm font-semibold text-foreground">All members</p>
            <p className="mt-1 text-xs text-muted-foreground">Member details, plan and expiry date</p>
          </div>
          <p className="text-xs text-muted-foreground" aria-live="polite">Showing {members.length} {members.length === 1 ? "member" : "members"}</p>
        </div>
        {searchQuery ? <p className="px-5 pt-4 text-xs text-muted-foreground sm:px-6">Search results for “{searchQuery}”</p> : null}
        <MemberTable members={members} onEdit={onEdit} onDelete={onDelete} />
      </section>
    </div>
  );
}

function MembershipsPage({ onBrowseMembers }: { onBrowseMembers: () => void }) {
  const planIcons = [Activity, CalendarDays, ShieldCheck];
  const planHighlights = [
    ["Flexible month-to-month", "Group classes included", "No long-term commitment"],
    ["Three-month commitment", "Two guest passes", "Priority class booking"],
    ["Best value for regulars", "Unlimited classes", "One complimentary assessment"],
  ];

  return (
    <div className="space-y-6">
      <SectionTitle title="Membership plans" note="Three simple ways to train at FitZone." />
      <div className="grid gap-4 xl:grid-cols-3">
        {planCatalog.map((plan, index) => {
          const Icon = planIcons[index] ?? Activity;
          const percent = Math.round((plan.activeMembers / 1086) * 100);
          return (
            <section key={plan.name} className="rounded-md border border-border bg-card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className={cn("flex size-11 items-center justify-center rounded-md", index === 0 ? "bg-chart-2/10 text-chart-2" : index === 1 ? "bg-warning/10 text-warning" : "bg-primary/10 text-primary")}>
                  <Icon className="size-5" />
                </div>
                {index === 2 ? <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-primary">Best value</span> : null}
              </div>
              <h3 className="mt-5 font-display text-3xl font-semibold text-foreground">{plan.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{plan.duration} access</p>
              <div className="mt-5 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-semibold text-foreground">{formatCurrency(plan.price)}</span>
                <span className="text-sm text-muted-foreground">/ {plan.name === "Monthly" ? "month" : plan.name === "Quarterly" ? "quarter" : "year"}</span>
              </div>
              <div className="my-5 border-t border-border" />
              <ul className="space-y-3">
                {(planHighlights[index] ?? []).map((highlight) => (
                  <li key={highlight} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                    <Check className="size-4 shrink-0 text-success" /> {highlight}
                  </li>
                ))}
              </ul>
              <div className="mt-6 border-t border-border pt-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Active members</span>
                  <span className="font-semibold text-foreground">{plan.activeMembers}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-hover">
                  <div className={cn("h-full rounded-full", index === 0 ? "bg-chart-2" : index === 1 ? "bg-warning" : "bg-primary")} style={{ width: `${percent}%` }} />
                </div>
              </div>
            </section>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-surface px-5 py-4 sm:px-6">
        <div>
          <p className="text-sm font-semibold text-foreground">Need a member breakdown?</p>
          <p className="mt-1 text-xs text-muted-foreground">Browse members by plan and membership status.</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={onBrowseMembers}>Browse members <ChevronRight className="size-4" /></Button>
      </div>
    </div>
  );
}

function AttendancePage({ members }: { members: Member[] }) {
  const [checkIns, setCheckIns] = useState(demoCheckIns);
  const [scanMessage, setScanMessage] = useState("");
  const activeMembers = members.filter((member) => member.status === "Active");

  const simulateCheckIn = () => {
    if (activeMembers.length === 0) return;
    const member = activeMembers[checkIns.length % activeMembers.length];
    if (!member) return;
    const currentTime = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit" }).format(new Date());
    setCheckIns((current) => [{ id: `visit-${Date.now()}`, memberName: member.name, plan: member.plan, time: currentTime }, ...current]);
    setScanMessage(`${member.name} checked in successfully.`);
  };

  return (
    <div className="space-y-6">
      <SectionTitle title="Attendance" note="Monday, November 30 · Front desk check-ins" />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <section className="rounded-md border border-border bg-card p-5 sm:p-7">
          <div className="mb-6 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-foreground">QR check-in</p>
              <p className="mt-1 text-xs text-muted-foreground">Scan a member pass to record their visit.</p>
            </div>
            <span className="flex items-center gap-1.5 rounded-full border border-success/20 bg-success/10 px-2.5 py-1 text-[11px] font-semibold text-success">
              <span className="size-1.5 rounded-full bg-success" /> Scanner ready
            </span>
          </div>
          <div className="relative mx-auto flex aspect-[1.65] max-w-[480px] items-center justify-center overflow-hidden rounded-md border border-dashed border-border bg-surface">
            <div className="absolute inset-0 opacity-40" aria-hidden="true">
              <div className="absolute left-1/4 top-0 h-full border-l border-dashed border-border" />
              <div className="absolute left-2/4 top-0 h-full border-l border-dashed border-border" />
              <div className="absolute left-3/4 top-0 h-full border-l border-dashed border-border" />
              <div className="absolute left-0 top-1/3 w-full border-t border-dashed border-border" />
              <div className="absolute left-0 top-2/3 w-full border-t border-dashed border-border" />
            </div>
            <div className="relative flex flex-col items-center text-center">
              <div className="relative flex size-24 items-center justify-center rounded-md border border-primary/25 bg-primary/5 text-primary">
                <QrCode className="size-14" strokeWidth={1.2} />
                <span className="scan-line absolute left-2 right-2 top-1/2 h-px bg-primary shadow-[0_0_10px_var(--primary)]" />
              </div>
              <p className="mt-4 text-sm font-semibold text-foreground">Camera preview</p>
              <p className="mt-1 text-xs text-muted-foreground">Member QR codes appear here when scanned</p>
            </div>
            <span className="absolute left-3 top-3 size-5 border-l-2 border-t-2 border-primary/70" />
            <span className="absolute right-3 top-3 size-5 border-r-2 border-t-2 border-primary/70" />
            <span className="absolute bottom-3 left-3 size-5 border-b-2 border-l-2 border-primary/70" />
            <span className="absolute bottom-3 right-3 size-5 border-b-2 border-r-2 border-primary/70" />
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="min-h-5 text-xs text-success" aria-live="polite">{scanMessage}</p>
            <Button onClick={simulateCheckIn} className="gap-2">
              <ScanLine className="size-4" /> Simulate QR scan
            </Button>
          </div>
        </section>

        <section className="overflow-hidden rounded-md border border-border bg-card">
          <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-foreground">Today's check-ins</p>
              <p className="mt-1 text-xs text-muted-foreground">Latest member visits</p>
            </div>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">{checkIns.length} visits</span>
          </div>
          <div className="divide-y divide-border">
            {checkIns.slice(0, 6).map((visit) => (
              <div key={visit.id} className="flex items-center gap-3 px-5 py-4">
                <Avatar className="size-9 border border-border">
                  <AvatarFallback className="bg-surface-hover text-[10px] font-bold text-foreground">{memberInitials(visit.memberName)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{visit.memberName}</p>
                  <p className="text-xs text-muted-foreground">{visit.plan} membership</p>
                </div>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{visit.time}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function PaymentsPage({ payments, onMarkPaid }: { payments: Payment[]; onMarkPaid: (paymentId: string) => void }) {
  const [filter, setFilter] = useState<PaymentFilter>("All");
  const filteredPayments = filter === "All" ? payments : payments.filter((payment) => payment.status === filter);
  const totalCollected = payments.filter((payment) => payment.status === "Paid").reduce((sum, payment) => sum + payment.amount, 0);
  const totalOutstanding = payments.filter((payment) => payment.status !== "Paid").reduce((sum, payment) => sum + payment.amount, 0);
  const overdueCount = payments.filter((payment) => payment.status === "Overdue").length;

  return (
    <div className="space-y-6">
      <SectionTitle title="Fee tracking" note="Membership dues and recent payment activity." />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <div className="rounded-md border border-border bg-card p-4 sm:p-5">
          <p className="text-xs font-medium text-muted-foreground sm:text-sm">Collected this cycle</p>
          <p className="mt-2 font-display text-3xl font-semibold text-foreground">{formatCurrency(totalCollected)}</p>
          <p className="mt-2 flex items-center gap-1 text-xs text-success"><ArrowUpRight className="size-3.5" /> Payments received</p>
        </div>
        <div className="rounded-md border border-border bg-card p-4 sm:p-5">
          <p className="text-xs font-medium text-muted-foreground sm:text-sm">Outstanding balance</p>
          <p className="mt-2 font-display text-3xl font-semibold text-foreground">{formatCurrency(totalOutstanding)}</p>
          <p className="mt-2 flex items-center gap-1 text-xs text-warning"><Clock3 className="size-3.5" /> Pending or overdue</p>
        </div>
        <div className="col-span-2 rounded-md border border-border bg-card p-4 sm:p-5 xl:col-span-1">
          <p className="text-xs font-medium text-muted-foreground sm:text-sm">Overdue payments</p>
          <p className="mt-2 font-display text-3xl font-semibold text-foreground">{overdueCount}</p>
          <p className="mt-2 flex items-center gap-1 text-xs text-destructive"><ArrowDownRight className="size-3.5" /> Members need a reminder</p>
        </div>
      </div>
      <section className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <p className="text-sm font-semibold text-foreground">Recent payments</p>
            <p className="mt-1 text-xs text-muted-foreground">Payment status by member</p>
          </div>
          <Select value={filter} onValueChange={(value) => setFilter(value as PaymentFilter)}>
            <SelectTrigger aria-label="Filter by payment status" className="h-9 w-[150px] bg-surface text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All statuses</SelectItem>
              <SelectItem value="Paid">Paid</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead><tr className="border-b border-border text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              <th className="px-5 py-3.5">Member</th><th className="px-4 py-3.5">Plan</th><th className="px-4 py-3.5">Due date</th><th className="px-4 py-3.5">Amount</th><th className="px-4 py-3.5">Status</th><th className="px-4 py-3.5 text-right">Action</th>
            </tr></thead>
            <tbody className="divide-y divide-border">
              {filteredPayments.map((payment) => (
                <tr key={payment.id} className="hover:bg-surface-hover/50">
                  <td className="px-5 py-3.5"><MemberIdentity member={{ name: payment.memberName, email: `${payment.memberName.toLowerCase().replaceAll(" ", ".")}@email.com` }} compact /></td>
                  <td className="px-4 py-3.5 text-muted-foreground">{payment.plan}</td>
                  <td className="px-4 py-3.5 text-muted-foreground">{formatDate(payment.dueAt)}</td>
                  <td className="px-4 py-3.5 font-semibold text-foreground">{formatCurrency(payment.amount)}</td>
                  <td className="px-4 py-3.5"><StatusBadge status={payment.status} /></td>
                  <td className="px-4 py-3.5 text-right">
                    {payment.status === "Paid" ? <span className="inline-flex items-center gap-1 text-xs font-medium text-success"><CheckCircle2 className="size-4" /> Received</span> : (
                      <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => onMarkPaid(payment.id)}><Check className="size-3.5" /> Mark paid</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredPayments.length === 0 ? <p className="px-5 py-12 text-center text-sm text-muted-foreground">No payments in this status.</p> : null}
        </div>
      </section>
    </div>
  );
}

function NotificationsPage({ notices, onMarkRead }: { notices: ExpiryNotice[]; onMarkRead: (noticeId?: string) => void }) {
  const unreadCount = notices.filter((notice) => !notice.read).length;

  return (
    <div className="space-y-6">
      <SectionTitle
        title="Expiry reminders"
        note={`${unreadCount} unread · upcoming membership renewals`}
        action={unreadCount > 0 ? <Button variant="outline" className="h-9 gap-2" onClick={() => onMarkRead()}><Check className="size-4" /> Mark all read</Button> : undefined}
      />
      <div className="space-y-3">
        {notices.map((notice) => (
          <article key={notice.id} className={cn("flex flex-col gap-4 rounded-md border p-4 sm:flex-row sm:items-center sm:px-5", notice.read ? "border-border bg-card" : "border-warning/20 bg-warning/5")}>
            <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-md", notice.read ? "bg-surface-hover text-muted-foreground" : "bg-warning/10 text-warning")}>
              <Bell className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-foreground">{notice.memberName}</p>
                {!notice.read ? <span className="size-1.5 rounded-full bg-warning" aria-label="Unread" /> : null}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{notice.plan} membership expires {notice.daysLeft === 1 ? "tomorrow" : `in ${notice.daysLeft} days`} · {formatDate(notice.expiresAt)}</p>
            </div>
            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <span className={cn("shrink-0 text-xs font-semibold", notice.daysLeft <= 2 ? "text-warning" : "text-muted-foreground")}>
                {notice.daysLeft <= 2 ? "Soon" : "Upcoming"}
              </span>
              {!notice.read ? <Button variant="ghost" size="sm" className="h-8 text-muted-foreground" onClick={() => onMarkRead(notice.id)}>Mark read</Button> : <span className="text-xs text-muted-foreground">Read</span>}
            </div>
          </article>
        ))}
        {notices.length === 0 ? <div className="rounded-md border border-border bg-card px-5 py-12 text-center"><CheckCircle2 className="mx-auto mb-3 size-8 text-success" /><p className="font-medium text-foreground">You’re all caught up</p><p className="mt-1 text-sm text-muted-foreground">No upcoming membership expiries.</p></div> : null}
      </div>
    </div>
  );
}

export function FitZoneDashboard() {
  const [activeView, setActiveView] = useState<ViewKey>("Dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [memberDialogOpen, setMemberDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [memberForm, setMemberForm] = useState<MemberFormState>(emptyForm);
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [notices, setNotices] = useState<ExpiryNotice[]>(initialExpiryNotices);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredMembers = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) return members;
    return members.filter((member) =>
      [member.name, member.email, member.phone, member.plan, member.status].some((value) => value.toLowerCase().includes(normalized)),
    );
  }, [members, searchQuery]);

  const navigateTo = (view: ViewKey) => {
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  const openAddMember = () => {
    setEditingMember(null);
    setMemberForm({ ...emptyForm, expiresAt: todayString() });
    setMemberDialogOpen(true);
  };

  const openEditMember = (member: Member) => {
    setEditingMember(member);
    setMemberForm({
      name: member.name,
      email: member.email,
      phone: member.phone,
      plan: member.plan,
      expiresAt: member.expiresAt,
      status: member.status,
    });
    setMemberDialogOpen(true);
  };

  const saveMember = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editingMember) {
      setMembers((current) => current.map((member) => member.id === editingMember.id ? { ...member, ...memberForm } : member));
    } else {
      const newMember: Member = {
        id: `fz-${Date.now()}`,
        ...memberForm,
        joinedAt: todayString(),
      };
      setMembers((current) => [newMember, ...current]);
    }
    setMemberDialogOpen(false);
    setEditingMember(null);
  };

  const deleteMember = (member: Member) => {
    setMembers((current) => current.filter((entry) => entry.id !== member.id));
  };

  const markPaymentPaid = (paymentId: string) => {
    setPayments((current) => current.map((payment) => payment.id === paymentId ? { ...payment, status: "Paid" } : payment));
  };

  const markNoticeRead = (noticeId?: string) => {
    setNotices((current) => current.map((notice) => noticeId ? notice.id === noticeId ? { ...notice, read: true } : notice : { ...notice, read: true }));
  };

  const todayLabel = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(new Date());
  const pageTitle = activeView === "Memberships" ? "Memberships" : activeView;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <Sidebar activeView={activeView} onNavigate={navigateTo} />
        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
            <div className="flex min-h-[76px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobileMenuOpen(true)}>
                  <Menu className="size-5" />
                </Button>
                <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground lg:hidden">
                  <Dumbbell className="size-5" strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{pageTitle}</p>
                  <p className="hidden truncate text-xs text-muted-foreground sm:block">{pageDescriptions[activeView]}</p>
                </div>
              </div>
              <div className="hidden min-w-0 flex-1 justify-center px-4 md:flex">
                <div className="relative w-full max-w-[360px]">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    aria-label="Search members"
                    placeholder="Search members..."
                    value={searchQuery}
                    onChange={(event) => {
                      setSearchQuery(event.target.value);
                      if (event.target.value.length > 0) setActiveView("Members");
                    }}
                    className="h-10 border-border bg-surface pl-9 text-sm placeholder:text-muted-foreground"
                  />
                  {searchQuery ? <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 size-8 -translate-y-1/2 text-muted-foreground" aria-label="Clear search" onClick={() => setSearchQuery("")}><X className="size-4" /></Button> : null}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <span className="hidden items-center gap-2 text-xs font-medium text-muted-foreground xl:flex"><CalendarDays className="size-4" /> {todayLabel}</span>
                <Button variant="ghost" size="icon" className="relative" aria-label="Open notifications" onClick={() => navigateTo("Notifications")}>
                  <Bell className="size-[18px]" />
                  <span className="absolute right-1.5 top-1.5 size-2 rounded-full border-2 border-background bg-primary" />
                </Button>
                <Avatar className="size-9 border border-border">
                  <AvatarFallback className="bg-chart-3/15 text-xs font-bold text-chart-3">AR</AvatarFallback>
                </Avatar>
              </div>
            </div>
            <div className="px-4 pb-3 md:hidden">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Search members"
                  placeholder="Search members..."
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    if (event.target.value.length > 0) setActiveView("Members");
                  }}
                  className="h-10 border-border bg-surface pl-9 text-sm placeholder:text-muted-foreground"
                />
                {searchQuery ? <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 size-8 -translate-y-1/2 text-muted-foreground" aria-label="Clear search" onClick={() => setSearchQuery("")}><X className="size-4" /></Button> : null}
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1520px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9">
            {activeView === "Dashboard" ? (
              <DashboardHome members={members} onViewMembers={() => navigateTo("Members")} onEditMember={openEditMember} onDeleteMember={deleteMember} />
            ) : null}
            {activeView === "Members" ? (
              <MembersPage members={filteredMembers} searchQuery={searchQuery} onAdd={openAddMember} onEdit={openEditMember} onDelete={deleteMember} />
            ) : null}
            {activeView === "Memberships" ? <MembershipsPage onBrowseMembers={() => navigateTo("Members")} /> : null}
            {activeView === "Attendance" ? <AttendancePage members={members} /> : null}
            {activeView === "Payments" ? <PaymentsPage payments={payments} onMarkPaid={markPaymentPaid} /> : null}
            {activeView === "Notifications" ? <NotificationsPage notices={notices} onMarkRead={markNoticeRead} /> : null}
            <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
              <span>FitZone Gym · Member operations</span>
              <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-success" /> All systems operational</span>
            </footer>
          </div>
        </main>
      </div>

      <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DialogContent className="left-0 top-0 h-dvh max-w-[300px] translate-x-0 translate-y-0 rounded-none border-y-0 border-l-0 border-r border-sidebar-border bg-sidebar p-0 sm:rounded-none">
          <DialogHeader className="flex h-[76px] flex-row items-center gap-3 border-b border-sidebar-border px-5 text-left">
            <div className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground"><Dumbbell className="size-5" /></div>
            <div className="leading-tight">
              <DialogTitle className="font-display text-[22px] font-bold uppercase text-foreground">FitZone</DialogTitle>
              <DialogDescription className="text-[9px] font-bold tracking-[0.18em] text-muted-foreground">GYM MANAGEMENT</DialogDescription>
            </div>
          </DialogHeader>
          <div className="px-4 py-8"><NavigationLinks activeView={activeView} onNavigate={navigateTo} /></div>
        </DialogContent>
      </Dialog>

      <Dialog open={memberDialogOpen} onOpenChange={setMemberDialogOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto border-border bg-card sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-semibold">{editingMember ? "Edit member" : "Add a member"}</DialogTitle>
            <DialogDescription>Keep membership details accurate and current.</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveMember} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label htmlFor="member-name" className="text-xs font-semibold text-foreground">Full name</label>
              <Input id="member-name" autoComplete="name" value={memberForm.name} onChange={(event) => setMemberForm((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Olivia Martinez" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="member-email" className="text-xs font-semibold text-foreground">Email</label>
                <Input id="member-email" type="email" autoComplete="email" value={memberForm.email} onChange={(event) => setMemberForm((current) => ({ ...current, email: event.target.value }))} placeholder="name@email.com" required />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="member-phone" className="text-xs font-semibold text-foreground">Phone</label>
                <Input id="member-phone" type="tel" autoComplete="tel" value={memberForm.phone} onChange={(event) => setMemberForm((current) => ({ ...current, phone: event.target.value }))} placeholder="+1 (555) 000-0000" required />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Membership plan</label>
                <Select value={memberForm.plan} onValueChange={(value) => setMemberForm((current) => ({ ...current, plan: value as MembershipPlan }))}>
                  <SelectTrigger aria-label="Membership plan"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Monthly">Monthly</SelectItem>
                    <SelectItem value="Quarterly">Quarterly</SelectItem>
                    <SelectItem value="Yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="member-expires" className="text-xs font-semibold text-foreground">Expiry date</label>
                <Input id="member-expires" type="date" value={memberForm.expiresAt} onChange={(event) => setMemberForm((current) => ({ ...current, expiresAt: event.target.value }))} required />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Membership status</label>
              <Select value={memberForm.status} onValueChange={(value) => setMemberForm((current) => ({ ...current, status: value as MemberStatus }))}>
                <SelectTrigger aria-label="Membership status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="gap-2 pt-3 sm:gap-2">
              <Button type="button" variant="outline" onClick={() => setMemberDialogOpen(false)}>Cancel</Button>
              <Button type="submit" className="gap-2"><Check className="size-4" /> {editingMember ? "Save changes" : "Add member"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}