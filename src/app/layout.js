import { Poppins } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/react";
import ClientLayout from "./ClientLayout";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const poppins = Poppins({
  variable: "--font-body",
  subsets: ["latin"],
  display: 'swap',
  weight: ["400", "500", "600", "700"],
});



export const metadata = {
  title: "Computing Students Society | University of Peshawar",
  description: "Official website of Computing Students Society, Department of Computer Science. Empowering students through technology, workshops, and innovation.",
  metadataBase: new URL('https://cssuop.org'),
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "ldZlwQNWsZI7VkfH99Nu_NyMiB3TSuf_vD3JJ_u2Pco",
  },
  openGraph: {
    title: "Computing Students Society",
    description: "Workshops, hackathons, and a student-first tech community.",
    url: 'https://cssuop.org',
    siteName: 'CSS UOP',
    images: [
      {
        url: '/images/og/home.jpg',
        width: 1200,
        height: 630,
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="scroll-smooth" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Certificate template fonts */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playfair+Display:wght@400;700&display=swap" />
      </head>
      <body
        className={`${poppins.variable} antialiased`}
      >
        <ClientLayout>
          {children}
          <Analytics />
        </ClientLayout>
      </body>
    </html>
  );
}
