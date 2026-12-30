import type { Metadata } from "next";
import "./globals.css";
import BackNavigation from "./back-navigation";

export const metadata: Metadata = {
  title: "NIRAV | Wear Your Worth",
  description: "Discover timeless, everyday jewellery from NIRAV. Anti-tarnish, water resistant and made for every you.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<BackNavigation /></body></html>;
}