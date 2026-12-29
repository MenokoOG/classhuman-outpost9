import Link from "next/link";
import { SITE_NAME } from "@/lib/site-config";
import { homePath, howItWorksPath, progressPath } from "@/lib/routes";
import { TrainerNotesToggle } from "./trainer-notes";

export interface Crumb {
  readonly label: string;
  readonly href: string;
}

interface SiteHeaderProps {
  readonly crumbs?: readonly Crumb[];
  readonly onProgressPage?: boolean;
  readonly onHowItWorksPage?: boolean;
}

/** The sticky top bar: site name, where you are, the How it works and Progress links and the trainer notes switch. */
export function SiteHeader({ crumbs = [], onProgressPage = false, onHowItWorksPage = false }: SiteHeaderProps) {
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
          <Link href={howItWorksPath()} aria-current={onHowItWorksPage ? "page" : undefined}>
            How it works
          </Link>
          <Link href={progressPath()} aria-current={onProgressPage ? "page" : undefined}>
            Progress
          </Link>
          <TrainerNotesToggle />
        </span>
      </nav>
    </header>
  );
}
