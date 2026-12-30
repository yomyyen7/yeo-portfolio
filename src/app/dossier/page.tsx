import type { Metadata } from "next";
import { Overview } from "@/components/dossier/views";

export const metadata: Metadata = {
  title: "Dossier",
  description:
    "Dossier de Yomoyaha Yeo, développeur logiciel en Master 1 Cybersécurité et IA à l'ESATIC : profil, projets, parcours, compétences et contact.",
};

export default function DossierPage() {
  return <Overview />;
}
