import type { Metadata } from "next";
import { TimelineView } from "@/components/dossier/views";

export const metadata: Metadata = { title: "Parcours", description: "Le parcours de Yomoyaha Yeo, de la Licence SIGL au Master Cybersécurité et IA à l'ESATIC." };

export default function Page() {
  return <TimelineView />;
}
