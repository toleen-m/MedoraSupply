import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { EnTete } from "./_composants/EnTete";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MedoraSupply",
  description: "Boutique en ligne de fournitures médicales pour les professionnels de la santé.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // lang="fr" : les lecteurs d'écran lisent la page en français (ENF-10).
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900">
        <ClerkProvider>
          <EnTete />
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
