import Link from "next/link";
import { CodeBox } from "@/components/code-box";
import { InlineHtml, Prose } from "@/components/rich-text";
import { SiteHeader } from "@/components/site-header";
import { TrackScene } from "@/components/track-scene";
import { TrackSection } from "@/components/track-section";
import { loadCourse } from "@/content/load-course";
import { renderInline, renderText } from "@/content/render-markdown";
import { lessonPath } from "@/lib/routes";
import { SITE_NAME } from "@/lib/site-config";

export default function HomePage() {
  const course = loadCourse();
  const first = course.modules[0]?.lessons[0];
  return (
    <>
      <SiteHeader />
      <main id="main">
        <section className="hero theme t-pcep r0">
          <div className="wrap">
            <h1>{SITE_NAME}</h1>
            <Prose html={renderText(course.pitch)} />
            {first ? (
              <Link className="btn" href={lessonPath(first.moduleId, first.id)}>
                Start: {first.title}
              </Link>
            ) : null}
          </div>
          <TrackScene trackId="pcep" />
        </section>

        <section className="band band-f2 t-pcap r0">
          <div className="wrap two-col">
            <div>
              <h2>How it works</h2>
              <ul className="plain-list">
                {course.howItWorks.map((item) => (
                  <li key={item}>
                    <InlineHtml html={renderInline(item)} />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Set up once</h2>
              {course.setup.map((block, index) =>
                block.kind === "text" ? (
                  <Prose key={index} html={renderText(block.markdown)} />
                ) : (
                  <CodeBox key={index} label={block.label ?? "terminal"} code={block.code} language={block.language} output={block.output} />
                ),
              )}
            </div>
          </div>
        </section>

        {course.modules.map((courseModule, index) => (
          <TrackSection key={courseModule.id} courseModule={courseModule} alt={index % 2 === 1} />
        ))}

        <section className="band band-f1 t-pcei r0">
          <div className="wrap">
            <h2>About the exams</h2>
            <Prose html={renderText(course.aboutExams)} />
          </div>
        </section>
      </main>
    </>
  );
}
