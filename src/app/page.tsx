import { SITE_NAME } from "@/lib/site-config";

/** Placeholder home route. The course home replaces it in milestone 1. */
export default function HomePage() {
  return (
    <main>
      <h1>{SITE_NAME}</h1>
      <p>The course is being built. Lessons arrive in the next milestone.</p>
    </main>
  );
}
