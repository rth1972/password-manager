import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Password Manager",
  description: "A secure local password manager",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Read the nonce injected by middleware so Next.js can stamp it on its
  // inline <script> tags — this is what makes strict CSP work with Next.js.
  const headersList = await headers();
  const nonce = headersList.get("x-nonce") ?? "";

  return (
    <html lang="en">
      <body>
        {/* Pass nonce to Next.js script handling */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: "" }} />
        {children}
      </body>
    </html>
  );
}
