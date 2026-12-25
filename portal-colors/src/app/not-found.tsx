import type { Metadata } from "next";
import { Lost } from "@/components/entry/Lost";
import "@/components/entry/entry.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return <Lost />;
}
