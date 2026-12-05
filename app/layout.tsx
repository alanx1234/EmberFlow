import type { Metadata } from "next";
import { Playfair_Display, Poppins } from "next/font/google";
import Link from "next/link";
import { Nav } from "@/components/nav";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://chronoflow-emberflow.vercel.app"),
  title: {
    default: "EmberFlow: M dwarf gyrochronology",
    template: "%s · EmberFlow",
  },
  description:
    "Probabilistic stellar ages for M dwarfs from rotation period and mass, powered by the EmberFlow conditional normalizing flow.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${playfair.variable} ${poppins.variable}`}>
      <body>
        <header className="site-header">
          <div className="container inner">
            <Link href="/" className="brand">
              <span className="ember" aria-hidden />
              EmberFlow
            </Link>
            <Nav />
          </div>
        </header>
        <main>{children}</main>
        <footer className="footer">
          <div className="container footer-bottom">
            <span className="footer-credit">
              <span className="ember" aria-hidden />
              EmberFlow · Xia, Van-Lane, Theissen, Cloutier, Gagné &amp; Speagle ·{" "}
              <Link href="/docs#citation">How to cite</Link>
            </span>
            <span>
              Built on{" "}
              <a href="https://arxiv.org/abs/2412.12244" target="_blank" rel="noreferrer">
                ChronoFlow
              </a>{" "}
              (Van-Lane et al. 2025)
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
