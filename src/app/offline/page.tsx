import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { homePath } from "@/lib/routes";

export const metadata: Metadata = { title: "You are offline", robots: { index: false } };

/** What the service worker shows when a page is asked for offline and it is not part of the saved course. */
export default function OfflinePage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="band">
        <div className="wrap stack">
          <h1>You are offline</h1>
          <p>This page is not saved on this device. Every lesson, practice exam and your progress still work offline.</p>
          <p>
            <Link className="btn" href={homePath()}>
              Go to the course home
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
