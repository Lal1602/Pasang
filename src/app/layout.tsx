import type { Metadata, Viewport } from "next";
import { Fraunces, Geist_Mono, Hanken_Grotesk } from "next/font/google";
import { site } from "@/content/copy";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  authors: [{ name: site.author }],
  openGraph: {
    title: site.title,
    description: site.description,
    type: "website",
  },
  twitter: { card: "summary_large_image", title: site.title, description: site.description },
};

export const viewport: Viewport = {
  themeColor: "#0b1c24",
  width: "device-width",
  initialScale: 1,
};

/**
 * Runs before first paint: marks JS, picks the hero palette from the visitor's
 * hour (or ?t=), and mirrors reduced-motion so every normal visit & refresh shows
 * the full rising-tide asset preloader cleanly without unhydrated flashes.
 */
const bootScript = `(function(){var d=document.documentElement,s=location.search;d.setAttribute('data-js','');var n=new Date();var m=/[?&]t=([^&]+)/.exec(s);if(m){var p=Date.parse(decodeURIComponent(m[1]));if(!isNaN(p))n=new Date(p)}var h=n.getHours()+n.getMinutes()/60;d.setAttribute('data-daypart',h<6.2?'night':h<7.5?'dawn':h<17.6?'day':h<18.6?'dusk':'night');if(/[?&]motion=reduce(?:&|$)/.test(s)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)d.setAttribute('data-motion','reduce')})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fraunces.variable} ${hanken.variable} ${geistMono.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
