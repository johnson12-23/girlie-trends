import type { Metadata } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import "./globals.css";
import { CartProvider } from "./components/CartProvider";
import LuxuryBackground from "./components/LuxuryBackground";
import Navbar from "./components/Navbar";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["300", "400", "500", "600"],
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: "Girlie Trends | Luxury Ladies Boutique",
  description: "Quiet luxury fashion experience with editorial layouts and curated collections.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${montserrat.variable} ${playfair.variable}`}>
        <CartProvider>
          <LuxuryBackground />
          <Navbar />
          <main className="relative z-10 pt-20 md:pt-24">{children}</main>
        </CartProvider>
      </body>
    </html>
  );
}
