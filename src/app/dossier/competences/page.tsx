import type { Metadata } from "next";
import { SkillsView } from "@/components/dossier/views";

export const metadata: Metadata = { title: "Compétences", description: "Langages, frameworks et outils de Yomoyaha Yeo, reliés à ses projets." };

export default function Page() {
  return <SkillsView />;
}
