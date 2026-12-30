import type { ReactNode } from "react";
import Shell from "@/components/dossier/Shell";
import "./dossier.css";

export default function DossierLayout({ children }: { children: ReactNode }) {
  return <Shell>{children}</Shell>;
}
