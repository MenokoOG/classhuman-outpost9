import type { Metadata } from "next";
import Link from "next/link";
import { CodeBox } from "@/components/code-box";
import { SiteHeader } from "@/components/site-header";
import { loadCourse } from "@/content/load-course";
import { FILE_FORMAT_ANCHOR, progressPath } from "@/lib/routes";
import { buildExampleProgressFile } from "@/progress-file/example-progress-file";
import { FILE_FORMAT_VERSION, HEADER_KEYS, MAX_FILE_BYTES, RESULT_FIELDS } from "@/progress-file/progress-file-format";
import packageJson from "../../../package.json";

const PAGE_TITLE = "How this site works";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: "What the course holds, where your progress is kept, the progress file, and how the site works offline.",
};

const count = (number: number, one: string, many: string): string => `${number} ${number === 1 ? one : many}`;
const inOrder = (words: readonly string[]): string => `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;

/** The explainer: what the course holds and why it has so much code, where progress lives, the progress file and its format, offline use and privacy. */
export default async function HowItWorksPage() {
  const course = loadCourse();
  const lessons = course.modules.flatMap((courseModule) => courseModule.lessons);
  const questions = course.modules.flatMap((courseModule) => courseModule.quizzes).flatMap((quiz) => quiz.questions);
  const exams = course.modules.filter((courseModule) => courseModule.exam !== null);
  const example = await buildExampleProgressFile(course, packageJson.version);
  const megabytes = MAX_FILE_BYTES / (1024 * 1024);

  return (
    <>
      <SiteHeader onHowItWorksPage />
      <main id="main" className="theme t-pcep r0">
        <section className="band" aria-labelledby="page-title">
          <div className="wrap stack">
            <h1 id="page-title">{PAGE_TITLE}</h1>
            <p>What the course holds, where your progress is kept, and how the site works with no connection.</p>
          </div>
        </section>

        <section className="band band-f2" aria-labelledby="course">
          <div className="wrap stack">
            <h2 id="course">What the course is</h2>
            <p>
              The course has {count(course.modules.length, "track", "tracks")} and {count(lessons.length, "lesson", "lessons")}. Each lesson has
              the big idea, what you need to know, a mission, pro tips, a list called When it breaks and a short check called Check yourself.
              Each lesson also has trainer notes. They show when the Trainer notes switch in the top bar is on. The checks hold{" "}
              {count(questions.length, "question", "questions")} in all.
            </p>
            <p>
              {count(exams.length, "track ends", "tracks end")} with a practice exam. It asks every question from that track&apos;s lesson checks
              again, against a clock you can turn off.
            </p>
            <p>The site does not run Python. You type and run the code on your own computer.</p>
            <h3 id="why-code">Why so much code?</h3>
            <p>Because software is code. It&apos;s that simple.</p>
            <p>
              Our founder&apos;s father was a mainframe programmer and analyst. Our founder is a full stack agentic developer. The machines
              changed between them, and the work is still code.
            </p>
            <p>
              Every system ever created is code, and so is every system that will be. That includes artificial intelligence: code trains the
              model, and code runs it. An agent can write code for you. You still have to read it and know if it&apos;s right.
            </p>
            <p>We believe in awesome, trustworthy, safe and secure code.</p>
          </div>
        </section>

        <section className="band band-f3" aria-labelledby="saving">
          <div className="wrap stack">
            <h2 id="saving">How your progress is saved</h2>
            <p>Your progress is kept in this browser only, in its local storage. There is no account, and nothing is sent anywhere.</p>
            <ul className="plain-list">
              <li>Saved: the lessons you marked done.</li>
              <li>Saved: for each practice exam you finish, your latest score, your best percent, your answers and the time.</li>
              <li>Not saved: your Check yourself answers. They clear when you leave the lesson.</li>
            </ul>
            <p>Whether trainer notes are on is kept in the same storage, apart from your progress.</p>
            <p>
              Other sites published under the same github.io address by the same account share this storage. A script on one of them could read
              or change the progress saved here. The course checks saved progress each time it reads it. If it cannot be read, the course starts
              fresh and says so.
            </p>
            <p>
              Clearing the browser&apos;s site data removes your progress. If the browser cannot save, a message at the top says so, and your
              progress lasts until you close the tab. A progress file is how you keep your progress or move it to another browser.
            </p>
          </div>
        </section>

        <section className="band" aria-labelledby="progress-file">
          <div className="wrap stack">
            <h2 id="progress-file">The progress file</h2>
            <p>
              You make and use the file on the <Link href={progressPath()}>Progress page</Link>.
            </p>
            <h3>Download it</h3>
            <p>
              Download progress file saves a text file named <code>outpost9-progress-YYYY-MM-DD.md</code>. The date in the name is the
              day you made it, by your device&apos;s clock.
            </p>
            <h3>Bring it back</h3>
            <p>
              Choose the file. The course shows what it holds and the date it was made. That date is in UTC, taken from the exportedAt line,
              so it can be one day off from the date in the file name. Nothing changes until you press Replace my progress. The file then
              replaces the progress in the browser. The two are not merged.
            </p>
            <h3>When a file is refused</h3>
            <p>A refused file changes nothing. The page gives the reason. A file is refused when:</p>
            <ul className="plain-list">
              <li>It is larger than {megabytes} MB, or it is not text.</li>
              <li>It is in another format, another format version or for another course. This course reads version {FILE_FORMAT_VERSION} only.</li>
              <li>The header is missing or damaged, a line is not in the format, a section is missing, or a value is out of range.</li>
              <li>Its data does not match its checksum. That means it was edited or damaged after the download.</li>
              <li>It names a lesson, practice exam or question this course does not have. The message lists each one.</li>
            </ul>
            <h3>Start over</h3>
            <p>
              Reset progress removes all progress from this browser, after you confirm. It cannot be undone, so download a progress file first.
            </p>

            <h3 id={FILE_FORMAT_ANCHOR}>The file format</h3>
            <p>
              The file is Markdown in UTF-8. The text you read is the data, and there is no hidden copy. This example has one lesson done and
              one practice exam scored with two questions answered.
            </p>
            <CodeBox label={example.fileName} code={example.text} language="text" />
            <ul className="plain-list">
              <li>
                The header is {HEADER_KEYS.length} lines between two <code>---</code> lines, in this order: {inOrder(HEADER_KEYS)}.
              </li>
              <li>
                A note line starts with <code>&gt;</code> and a space, and sits between the title and the Completed lessons section. Notes
                are for people. The course skips them.
              </li>
              <li>Completed lessons has one lesson ID per line. The course ignores the title after the colon.</li>
              <li>
                Quiz results has one heading per practice exam, then {inOrder(RESULT_FIELDS)} in that order, then one answer line per question
                you answered. An answer is the option&apos;s position in the course content, counted from 0, so it stays the same when the page
                shuffles the options.
              </li>
              <li>Numbers are whole, with no leading zeros. Below the header, blank lines are skipped. Line endings may be LF or CRLF.</li>
              <li>
                The checksum is SHA-256 over the progress itself. It leaves out appVersion, exportedAt, the lesson titles and the notes. It
                catches damage and hand edits. It does not prove who made the file, so a progress file is a self-report.
              </li>
            </ul>
          </div>
        </section>

        <section className="band band-f2" aria-labelledby="offline">
          <div className="wrap stack">
            <h2 id="offline">Working offline</h2>
            <p>
              On your first visit the site saves a copy of every page on this device. That first visit must finish online. The line at the
              bottom of the page reads &quot;Ready to use offline.&quot; when the copy is complete.
            </p>
            <p>After that, every lesson and practice exam opens with no connection, and your progress still saves.</p>
            <p>
              This needs a browser with service worker support. Without it the course works only while you are online, and the line at the
              bottom says so.
            </p>
            <p>
              Some browsers offer to install the site as an app, from the address bar or the browser menu. Installing is optional. The course
              works the same in a browser tab.
            </p>
            <h3>Updates</h3>
            <p>
              When a new version is published, the site fetches it in the background on your next online visit. A message then offers a Reload
              to update button. The new version waits until you press the button, or until every tab of the course is closed. If the course
              is open in more than one tab, close the others before you press the button. Pressing it moves every open tab to the new
              version, and only the tab you pressed it in reloads. Your saved progress stays. An exam in progress starts over.
            </p>
          </div>
        </section>

        <section className="band band-f3" aria-labelledby="privacy">
          <div className="wrap stack">
            <h2 id="privacy">Privacy</h2>
            <p>The site has no tracking, no analytics, no ads and no cookies.</p>
            <p>
              Your browser asks only for the site&apos;s own files: pages, styles, scripts, fonts and images. Nothing loads from another
              address. Your progress and your answers are never part of a request.
            </p>
            <p>The site is served by GitHub Pages. Like any web host, GitHub receives the requests that load those files.</p>
          </div>
        </section>
      </main>
    </>
  );
}
