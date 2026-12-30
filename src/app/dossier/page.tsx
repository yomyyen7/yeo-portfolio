import type { Metadata } from "next";
import Dossier from "@/components/dossier/Dossier";
import "./dossier.css";

export const metadata: Metadata = {
  title: "Dossier",
  description:
    "Dossier complet de Yomoyaha Yeo, développeur logiciel en Master 1 Cybersécurité et IA à l'ESATIC : projets, parcours, compétences et contact.",
};

export default function DossierPage() {
  return <Dossier />;
}
