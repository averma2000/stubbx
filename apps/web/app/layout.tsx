import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StubbX | Agricultural marketplace",
  description:
    "Connect farmers, agricultural machine owners, and biogas buyers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
