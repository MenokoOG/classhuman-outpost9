import { describe, expect, it } from "vitest";
import { loadCourse } from "@/content/load-course";
import { SCENE_TRACKS, sceneMarkup } from "@/design/scene-markup";

describe("sceneMarkup", () => {
  it("has a scene for every module in the course", () => {
    expect([...SCENE_TRACKS].sort()).toEqual(loadCourse().modules.map((courseModule) => courseModule.id).sort());
  });

  it.each(SCENE_TRACKS.map((id) => [id]))("draws %s with palette variables only", (id) => {
    const markup = sceneMarkup(id, 0);
    expect(markup).toContain('fill="var(--f3)"');
    expect(markup).toContain('fill="var(--bg)"');
    expect(markup).not.toMatch(/undefined|NaN|<script|style=/);
    expect(markup.match(/<(circle|path|rect|g)\b/g)?.length).toBeGreaterThan(3);
  });

  it("moves the sun with the variant and keeps its radius positive", () => {
    expect(sceneMarkup("pcep", 0)).toContain('<circle cx="430" cy="90" r="44"');
    expect(sceneMarkup("pcep", 2)).toContain('<circle cx="510" cy="134" r="40"');
    expect(sceneMarkup("pcep", 40)).toContain('r="12"');
    expect(sceneMarkup("pcep", -3)).toContain('<circle cx="430" cy="90" r="44"');
  });

  it("rejects an unknown track", () => {
    expect(() => sceneMarkup("nope", 0)).toThrow(RangeError);
  });
});
