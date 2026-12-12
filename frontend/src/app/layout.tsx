import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import { Suspense } from "react";
import { PortalShell } from "@/components/PortalShell";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Home - Zoom Workplace",
  description: "Video meetings, calendar, team chat, and contacts in one workplace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jetbrainsMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#f1f4f6] text-[#222325]">
        <Suspense fallback={null}>
          <PortalShell>{children}</PortalShell>
        </Suspense>
      </body>
    </html>
  );
}
