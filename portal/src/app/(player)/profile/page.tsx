import type { Metadata } from "next";
import { ProfileView } from "@/components/ProfileView";
import { ME } from "@/lib/data";

export const metadata: Metadata = { title: "Profile" };

export default function Profile() {
  return <ProfileView p={ME} isMe />;
}
