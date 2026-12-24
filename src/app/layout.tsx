import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { cartConfig } from "@/config/cartConfig";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  weight: ["600", "700", "800"],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["500", "600", "700", "800"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBF7F0",
};

export const metadata: Metadata = {
  title: `${cartConfig.brandName} — ${cartConfig.delhiLandmark} | Order Fresh Momos`,
  description: `${cartConfig.tagline}. Order steamed, kurkure, and pan-fried momos directly at ${cartConfig.delhiLandmark} with zero-fee UPI & instant WhatsApp token.`,
  openGraph: {
    title: `${cartConfig.brandName} — Hot Steamed & Kurkure Momos`,
    description: `Skip the queue at ${cartConfig.delhiLandmark}. Build your momo plate in seconds and pay zero-fee UPI or cash at cart.`,
    type: "website",
    url: cartConfig.siteUrl,
    siteName: cartConfig.brandName,
    locale: "en_IN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased selection:bg-[#C83E2B]/15 selection:text-[#1C1917]">
        {children}
      </body>
    </html>
  );
}
