import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { TrackScene } from "@/components/track-scene";
import { TrackSection } from "@/components/track-section";
import { getModule, loadCourse } from "@/content/load-course";
import { modulePath } from "@/lib/routes";

interface Params {
  readonly moduleId: string;
}

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return loadCourse().modules.map((courseModule) => ({ moduleId: courseModule.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const courseModule = getModule((await params).moduleId);
  return { title: `${courseModule.title}: ${courseModule.subtitle}`, description: courseModule.blurb };
}

export default async function ModulePage({ params }: { params: Promise<Params> }) {
  const courseModule = getModule((await params).moduleId);
  return (
    <>
      <SiteHeader crumbs={[{ label: courseModule.title, href: modulePath(courseModule.id) }]} />
      <main id="main" className={`theme t-${courseModule.id} r0`}>
        <section className="hero">
          <div className="wrap">
            <p className="kicker">{courseModule.subtitle}</p>
            <h1>{courseModule.title}</h1>
            <p>{courseModule.blurb}</p>
          </div>
          <TrackScene trackId={courseModule.id} />
        </section>
        <TrackSection courseModule={courseModule} linkTitle={false} />
      </main>
    </>
  );
}
