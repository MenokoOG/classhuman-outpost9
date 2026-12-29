import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { homePath } from "@/lib/routes";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="band">
        <div className="wrap">
          <h1>Page not found</h1>
          <p>That page isn&apos;t part of the course.</p>
          <Link className="btn" href={homePath()}>
            Go to the course home
          </Link>
        </div>
      </main>
    </>
  );
}
