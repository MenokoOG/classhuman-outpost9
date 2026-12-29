import "@fontsource/chakra-petch/latin-600.css";
import "@fontsource/chakra-petch/latin-700.css";
import "@fontsource/nunito-sans/latin-400.css";
import "@fontsource/nunito-sans/latin-700.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-700.css";
import "@/styles/palettes.css";
import "@/styles/globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { TrainerNotesProvider } from "@/components/trainer-notes";
import { SITE_NAME } from "@/lib/site-config";

export const metadata: Metadata = {
  title: { default: `${SITE_NAME} Python course`, template: `%s | ${SITE_NAME}` },
  description: "Learn Python by keeping a Mars base alive.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="t-pcep r0">
        <a className="skip-link" href="#main">
          Skip to the content
        </a>
        <TrainerNotesProvider>{children}</TrainerNotesProvider>
      </body>
    </html>
  );
}
