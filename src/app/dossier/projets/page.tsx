import type { Metadata } from "next";
import { ProjectsIndex } from "@/components/dossier/views";

export const metadata: Metadata = { title: "Projets", description: "Les projets web et mobiles de Yomoyaha Yeo : OxyNova, SmartWatt et d'autres." };

export default function Page() {
  return <ProjectsIndex />;
}
