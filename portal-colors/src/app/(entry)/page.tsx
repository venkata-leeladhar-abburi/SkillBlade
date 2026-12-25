import { SEASON } from "@/lib/data";
import { Gate } from "@/components/entry/Gate";

export default function Welcome() {
  return <Gate season={SEASON.name} />;
}
