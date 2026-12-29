import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_NAME } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `${SITE_NAME} Python course`,
  description: "Learn Python by keeping a Mars base alive.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
