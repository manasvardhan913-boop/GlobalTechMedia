import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GlobalTechMedia | Discover Technology. Build Innovation.",
  description:
    "A global technology media and innovation network connecting students, developers, companies, colleges and mentors.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}