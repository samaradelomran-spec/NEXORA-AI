import type { Metadata } from "next";
import "./globals.css";
import { LocaleDocumentSync } from "./components/locale-document-sync";

export const metadata: Metadata = {
  title: "NEXORA AI — Create Without Limits",
  description: "One AI workspace to create websites, apps, games, images, video, and audio."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body>
        <LocaleDocumentSync />
        {children}
      </body>
    </html>
  );
}
