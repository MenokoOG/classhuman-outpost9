import { expect, test, type Page } from "@playwright/test";
import { chooseFile, downloadProgress, makeProgress, savedProgress } from "./progress";

const alert = (page: Page) => page.locator(".import-panel").getByRole("alert");

test("bad progress files are rejected with a clear message and change nothing (AT-3.1, AT-3.2, SC3)", async ({ page }) => {
  await makeProgress(page, 2);
  const before = await savedProgress(page);
  const { text } = await downloadProgress(page);
  const unchanged = async (): Promise<void> => {
    await expect(alert(page)).toContainText("Your progress in this browser is unchanged.");
    expect(await savedProgress(page)).toEqual(before);
    await expect(page.getByRole("heading", { name: "Replace the progress in this browser?" })).toHaveCount(0);
  };

  await test.step("one changed character", async () => {
    const edited = text.replace("- score: 2", "- score: 9");
    expect(edited).not.toBe(text);
    await chooseFile(page, "edited.md", edited);
    await expect(alert(page)).toContainText("edited.md was not used. This file was changed or damaged after it was downloaded.");
    await unchanged();
  });

  await test.step("a truncated file", async () => {
    await chooseFile(page, "cut.md", text.slice(0, Math.floor(text.length / 2)));
    await expect(alert(page)).toContainText(/cut\.md was not used\. (A section of this file is missing or damaged\.|Line \d+ of this file is not in the progress format\.)/);
    await unchanged();
    await chooseFile(page, "cut-header.md", text.slice(0, 60));
    await expect(alert(page)).toContainText("cut-header.md was not used. This file does not start with a progress header.");
    await unchanged();
  });

  await test.step("a file that is not text", async () => {
    await chooseFile(page, "photo.md", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0xd8, 0xff, 0xe0]));
    await expect(alert(page)).toContainText("photo.md was not used. This file is not text.");
    await unchanged();
  });

  await test.step("a file from another format version (edge case 2)", async () => {
    await chooseFile(page, "newer.md", text.replace("formatVersion: 1", "formatVersion: 2"));
    await expect(alert(page)).toContainText("This file uses progress format version 2. This course reads version 1 only.");
    await unchanged();
  });

  await test.step("a file over 1 MB", async () => {
    await chooseFile(page, "huge.md", Buffer.alloc(1_048_577, "a"));
    await expect(alert(page)).toContainText("This file is larger than 1 MB");
    await unchanged();
  });

  await test.step("markup in a file is shown as text", async () => {
    await chooseFile(page, "<b>x</b>.md", text.replace("format: outpost9-progress", "format: <img src=x onerror=alert(1)>"));
    await expect(alert(page)).toContainText('This file says its format is "<img src=x onerror=alert(1)>"');
    await expect(alert(page).locator("img, b")).toHaveCount(0);
    await unchanged();
  });

  await test.step("the untouched file is still accepted", async () => {
    await chooseFile(page, "good.md", text);
    await expect(page.getByRole("heading", { name: "Replace the progress in this browser?" })).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    expect(await savedProgress(page)).toEqual(before);
  });
});

test("the import confirm step can be done with the keyboard alone", async ({ page }) => {
  await makeProgress(page, 1);
  const { text } = await downloadProgress(page);
  await chooseFile(page, "good.md", text);
  await expect(page.locator(".import-panel")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Replace my progress" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Progress restored from the file.")).toBeVisible();
});
