import Link from "next/link";
import { howItWorksPath } from "@/lib/routes";
import { OfflineStatus } from "./offline-status";
import { UnitErrorBoundary } from "./unit-error-boundary";

export const COPYRIGHT_LINE = "Copyright 2026 classHuman AI LLC.";
export const LICENSE_LINE = "Code and course content are licensed under the Apache License, Version 2.0.";

/** The foot of every page: the copyright and license lines, a link to the explainer, and the offline status. It must sit inside the offline provider. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap site-footer-parts">
        <div>
          <p>{COPYRIGHT_LINE}</p>
          <p>{LICENSE_LINE}</p>
          <p>
            <Link href={howItWorksPath()}>About this course and how the site works</Link>
          </p>
        </div>
        <UnitErrorBoundary unit="offline">
          <OfflineStatus />
        </UnitErrorBoundary>
      </div>
    </footer>
  );
}
