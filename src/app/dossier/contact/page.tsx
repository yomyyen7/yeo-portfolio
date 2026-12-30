import type { Metadata } from "next";
import { ContactView } from "@/components/dossier/views";

export const metadata: Metadata = { title: "Contact", description: "Contacter Yomoyaha Yeo pour un stage en cybersécurité, IA ou développement, à Abidjan." };

export default function Page() {
  return <ContactView />;
}
