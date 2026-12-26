import type { Metadata } from "next";

// The plan page is a Client Component, which cannot export metadata itself.
export const metadata: Metadata = {
  title: "Plan Your Trip",
  description:
    "Enter your destination, dates, budget, and interests to get a detailed AI travel itinerary.",
};

export default function PlanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
