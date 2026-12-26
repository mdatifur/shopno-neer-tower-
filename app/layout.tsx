import type { Metadata } from "next";
import "@fontsource/manrope/latin-400.css";
import "@fontsource/manrope/latin-600.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "./style.css";
import { project as p, title } from "./data";
export const metadata: Metadata = {
  title: title + " | " + p.area,
  description: p.description,
  metadataBase: new URL(p.site || "http://localhost:3000"),
  alternates: p.site ? { canonical: "/" } : undefined,
  openGraph: { images: ["/dusk.webp"] },
  robots: { index: !p.demo && !!p.site },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ApartmentComplex",
              name: title,
              address: p.address,
            }),
          }}
        />
      </body>
    </html>
  );
}
