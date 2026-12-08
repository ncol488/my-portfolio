import type { Metadata } from "next";
import { Average_Sans, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import Navigation from "@/components/Navigation";
import { assetPath } from "@/lib/asset-path";

const averageSans = Average_Sans({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-average-sans",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
});

export const metadata: Metadata = {
  title: "Lining Ao | Software Engineering",
  description: "4th Year Software Engineering Student at uOttawa",
  icons: {
    icon: assetPath("/icon.svg"),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${averageSans.variable} ${hanken.variable}`}>
        <Navigation />
        {children}
      </body>
    </html>
  );
}
