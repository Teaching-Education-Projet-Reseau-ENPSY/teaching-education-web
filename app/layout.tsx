import type { Metadata, Viewport } from "next";
import { Poppins, Rubik } from "next/font/google";
import { ThemeProvider } from "@/components/structure/theme";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LangueProvider } from "@/i18n/client";
import { dictionnaires } from "@/i18n/dictionnaires";
import { langueCourante } from "@/i18n/serveur";
import "../src/theme/globals.css";

const texte = Rubik({ variable: "--font-texte", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const titre = Poppins({ variable: "--font-titre", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "Teaching/Education", template: "%s · Teaching/Education" },
  description: "Campus privés des institutions et place de marché de formations, paiement Mobile Money."
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0E3C6E" },
    { media: "(prefers-color-scheme: dark)", color: "#081627" }
  ]
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const langue = await langueCourante();
  const t = dictionnaires[langue];
  return (
    <html lang={langue} suppressHydrationWarning className={`${texte.variable} ${titre.variable} antialiased`}>
      <body className="min-h-dvh bg-paper text-ink">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius)] focus:bg-surface focus:px-4 focus:py-2">
          {t.commun.allerAuContenu}
        </a>
        <LangueProvider langue={langue}>
          <ThemeProvider>
            <TooltipProvider>{children}</TooltipProvider>
            <Toaster position="bottom-center" />
          </ThemeProvider>
        </LangueProvider>
      </body>
    </html>
  );
}
