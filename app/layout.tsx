import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NIRAV | Wear Your Worth",
  description: "Discover timeless, everyday jewellery from NIRAV. Anti-tarnish, water resistant and made for every you.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}