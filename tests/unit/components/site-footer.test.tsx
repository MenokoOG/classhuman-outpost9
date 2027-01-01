// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { OfflineProvider } from "@/components/offline-provider";
import { SiteFooter } from "@/components/site-footer";
import { cleanup, render } from "../../helpers/render";

afterEach(cleanup);

describe("SiteFooter", () => {
  const footer = () => render(<OfflineProvider><SiteFooter /></OfflineProvider>).querySelector("footer");

  it("shows the copyright and license lines", () => {
    const lines = [...(footer()?.querySelectorAll("p") ?? [])].map((line) => line.textContent);
    expect(lines).toContain("Copyright 2026 classHuman AI LLC.");
    expect(lines).toContain("Code and course content are licensed under the Apache License, Version 2.0.");
  });

  it("names the license the repository carries", () => {
    const { license } = JSON.parse(readFileSync("package.json", "utf8")) as { license: string };
    expect(license).toBe("Apache-2.0");
  });

  it("links to the explainer and keeps the offline status", () => {
    const element = footer();
    expect(element?.querySelector("a")?.getAttribute("href")).toContain("/how-it-works");
    expect(element?.querySelector('[role="status"]')).not.toBeNull();
  });
});
