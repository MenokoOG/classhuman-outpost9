import Link from "next/link";
import { SITE_NAME } from "@/lib/site-config";
import { homePath, progressPath } from "@/lib/routes";
import { TrainerNotesToggle } from "./trainer-notes";

export interface Crumb {
  readonly label: string;
  readonly href: string;
}

/** The sticky top bar: site name, where you are, the Progress link and the trainer notes switch. */
export function SiteHeader({ crumbs = [], onProgressPage = false }: { crumbs?: readonly Crumb[]; onProgressPage?: boolean }) {
  return (
    <header className="site-header">
      <nav className="wrap" aria-label="Course">
        <Link href={homePath()}>{SITE_NAME}</Link>
        {crumbs.map((crumb, index) => (
          <Link key={crumb.href} href={crumb.href} className="crumb" aria-current={index === crumbs.length - 1 ? "page" : undefined}>
            {crumb.label}
          </Link>
        ))}
        <span className="push">
          <Link href={progressPath()} aria-current={onProgressPage ? "page" : undefined}>
            Progress
          </Link>
          <TrainerNotesToggle />
        </span>
      </nav>
    </header>
  );
}
