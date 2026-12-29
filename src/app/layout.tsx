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
import { OfflineProvider } from "@/components/offline-provider";
import { OfflineStatus } from "@/components/offline-status";
import { ProgressProvider } from "@/components/progress-provider";
import { StorageBanner } from "@/components/storage-banner";
import { TrainerNotesProvider } from "@/components/trainer-notes";
import { UnitErrorBoundary } from "@/components/unit-error-boundary";
import { UpdatePrompt } from "@/components/update-prompt";
import { toCourseIndex } from "@/content/course-index";
import { loadCourse } from "@/content/load-course";
import { SITE_NAME, withBasePath } from "@/lib/site-config";
import packageJson from "../../package.json";

export const metadata: Metadata = {
  title: { default: `${SITE_NAME} Python course`, template: `%s | ${SITE_NAME}` },
  description: "Learn Python by keeping a Mars base alive.",
  manifest: withBasePath("/manifest.webmanifest"),
  icons: {
    icon: [
      { url: withBasePath("/icons/favicon-32.png"), sizes: "32x32", type: "image/png" },
      { url: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: withBasePath("/icons/apple-touch-icon-180.png"), sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="t-pcep r0">
        <a className="skip-link" href="#main">
          Skip to the content
        </a>
        <ProgressProvider course={toCourseIndex(loadCourse())} appVersion={packageJson.version}>
          <OfflineProvider>
            <UnitErrorBoundary unit="offline">
              <UpdatePrompt />
            </UnitErrorBoundary>
            <UnitErrorBoundary unit="progress">
              <StorageBanner />
            </UnitErrorBoundary>
            <TrainerNotesProvider>
              <UnitErrorBoundary unit="content">{children}</UnitErrorBoundary>
            </TrainerNotesProvider>
            <footer className="site-footer">
              <div className="wrap">
                <UnitErrorBoundary unit="offline">
                  <OfflineStatus />
                </UnitErrorBoundary>
              </div>
            </footer>
          </OfflineProvider>
        </ProgressProvider>
      </body>
    </html>
  );
}
