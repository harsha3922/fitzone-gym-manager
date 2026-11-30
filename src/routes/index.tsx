import { createFileRoute } from "@tanstack/react-router";

import { FitZoneDashboard } from "@/features/fitzone/fitzone-dashboard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FitZone Gym | Fitness Management Dashboard" },
      { name: "description", content: "Manage FitZone Gym members, memberships, payments, attendance, and expiry reminders." },
      { property: "og:title", content: "FitZone Gym | Fitness Management Dashboard" },
      { property: "og:description", content: "Manage FitZone Gym members, memberships, payments, attendance, and expiry reminders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FitZoneDashboard,
});
