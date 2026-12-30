import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Providers from "@/components/Providers";
import "./globals.css";

const sans = Inter({ variable: "--font-sans", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://yeo-portfolio-theta.vercel.app"),
  title: { default: "Yomoyaha Yeo — Opération YEO", template: "%s — Yomoyaha Yeo" },
  description:
    "Portfolio de Yomoyaha Yeo, développeur logiciel en Master 1 Cybersécurité et IA à l'ESATIC : infiltrez son serveur, capturez cinq drapeaux et déverrouillez son dossier. Mode recruteur disponible.",
  openGraph: {
    title: "Opération YEO — un serveur, cinq drapeaux",
    description: "Le portfolio de Yomoyaha Yeo, développeur en cybersécurité et IA, sous forme de CTF jouable dans le navigateur.",
    type: "website",
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b0d10" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" translate="no" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
