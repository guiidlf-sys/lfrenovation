import type { Metadata, Viewport } from "next";
import "./globals.css";
import { URL_SITE } from "@/lib/config";
import { EnregistrerSW } from "@/components/ui/pwa";

export const metadata: Metadata = {
  metadataBase: new URL(URL_SITE),
  title: { default: "LFrenovation, rénovation et bâtiment à Chelles (77)", template: "%s | LFrenovation" },
  description: "Entreprise familiale de rénovation à Chelles (77500) : maçonnerie, peinture, plomberie, électricité, salle de bains, cuisine, façade. Devis en Seine-et-Marne et Île-de-France.",
  applicationName: "LFrenovation",
  appleWebApp: { capable: true, title: "LFrenovation", statusBarStyle: "default" },
  icons: { icon: [{ url: "/icone.svg", type: "image/svg+xml" }, { url: "/icone-192.png", sizes: "192x192" }], apple: "/apple-touch-icon.png" },
  openGraph: { type: "website", locale: "fr_FR", siteName: "LFrenovation", images: ["/partage.jpg"] },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#0c1d38", width: "device-width", initialScale: 1 };

export default function RacineLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body>
        {children}
        <EnregistrerSW />
      </body>
    </html>
  );
}
