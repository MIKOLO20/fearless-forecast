import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fearless Forecast",
  description: "See what today's pick costs you later in a Fearless Draft series.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}