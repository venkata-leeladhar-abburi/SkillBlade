import type { Metadata } from "next";
import { Onboarding } from "@/components/entry/Onboarding";

export const metadata: Metadata = { title: "Create your player" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ tour?: string }> }) {
  const { tour } = await searchParams;
  return <Onboarding tour={tour === "1"} />;
}
