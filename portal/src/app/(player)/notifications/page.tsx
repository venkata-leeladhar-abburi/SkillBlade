import type { Metadata } from "next";
import { PageHead, SampleTag } from "@/components/ui";
import { Hear } from "./Hear";
import { Inbox } from "./Inbox";

export const metadata: Metadata = { title: "Notifications" };

export default function Notifications() {
  return (
    <>
      <PageHead title="Notifications" action={<SampleTag />} />
      <Inbox />
      <Hear />
    </>
  );
}
