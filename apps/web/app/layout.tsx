import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Life Admin — Paperwork in plain English",
  description:
    "Explore a preview of an open-source extension for Codex. Review forms, trace answers to their sources and understand the small print.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
