import { expect, test } from "@playwright/test";

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: string;
}

const ICONS = "/classhuman-outpost9/icons/";

test("the manifest lists icons the built site serves as PNG files", async ({ page, request }) => {
  await page.goto("./");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBe("/classhuman-outpost9/manifest.webmanifest");
  const manifest = (await (await request.get(href ?? "")).json()) as { icons?: ManifestIcon[] };
  const icons = manifest.icons ?? [];
  expect(icons.map(({ sizes, purpose }) => `${sizes} ${purpose}`)).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
  for (const icon of icons) {
    expect(icon.src, icon.src).toContain(ICONS);
    const response = await request.get(icon.src);
    expect(response.status(), icon.src).toBe(200);
    expect(response.headers()["content-type"], icon.src).toBe("image/png");
  }
});

test("the browser decodes each manifest icon at the size the manifest states", async ({ page, request }) => {
  await page.goto("./");
  const manifest = (await (await request.get("./manifest.webmanifest")).json()) as { icons?: ManifestIcon[] };
  for (const icon of manifest.icons ?? []) {
    const size = await page.evaluate(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return `${image.naturalWidth}x${image.naturalHeight}`;
    }, icon.src);
    expect(size, icon.src).toBe(icon.sizes);
  }
});

test("every page links the Apple touch icon and a favicon, and both load", async ({ page, request }) => {
  for (const path of ["./", "./modules/pcep/lessons/pcep-1/", "./progress/", "./offline/"]) {
    await page.goto(path);
    const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
    expect(apple, path).toBe(`${ICONS}apple-touch-icon-180.png`);
    const favicons = await page.locator('link[rel="icon"]').evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
    expect(favicons, path).toEqual([`${ICONS}favicon-32.png`, `${ICONS}icon-192.png`]);
    for (const href of [apple ?? "", ...favicons]) {
      const response = await request.get(href);
      expect(response.status(), href).toBe(200);
      expect(response.headers()["content-type"], href).toBe("image/png");
    }
  }
});
