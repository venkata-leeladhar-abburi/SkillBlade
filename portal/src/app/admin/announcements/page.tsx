import type { Metadata } from "next";
import { PageHead, SampleTag } from "@/components/ui";
import { ANNOUNCEMENTS, POSTS } from "@/lib/admin-data";
import { Announcements } from "./Announcements";
import "./announcements.css";

export const metadata: Metadata = { title: "Announcements · Admin" };

export default function AdminAnnouncements() {
  return (
    <>
      <PageHead title="Announcements" lede="Write to players in the Arena feed, and decide what happens to reported posts." action={<SampleTag />} />
      <Announcements sent={ANNOUNCEMENTS} posts={POSTS.filter((p) => p.reports > 0)} />
    </>
  );
}
