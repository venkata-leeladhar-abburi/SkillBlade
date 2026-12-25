import { AppShell } from "@/components/Shell";

export default function JudgeLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="judge">{children}</AppShell>;
}
