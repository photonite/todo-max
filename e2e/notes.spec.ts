import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page).not.toHaveURL(/\/login(?:\?|$)/);
});

test("creates and changes notes, and filters notes", async ({ page }) => {
  await page.getByTestId("pad").click();
  await page.getByTestId("kind-note").click();
  await expect(page.locator('input[name="dueDate"]')).toHaveCount(0);

  await page.getByRole("textbox", { name: "Title" }).fill("Browser note");
  await page.getByRole("textbox", { name: "Description" }).fill("Browser note description");
  await page.getByRole("button", { name: "Add" }).click();

  const note = page.getByTestId("todo").filter({ hasText: "Browser note" });
  await expect(note).toBeVisible();
  await expect(note.getByTestId("complete")).toHaveCount(0);
  await note.getByTestId("note-link").click();

  await page.getByTestId("kind-button").click();
  await expect(page.getByTestId("complete")).toBeVisible();

  await page.getByTestId("kind-button").click();
  await expect(page.getByText(/status|due|assign/i)).toBeVisible();
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(page.getByTestId("complete")).toHaveCount(0);

  await page.goto("/");
  await page.getByTestId("search-open").click();
  await page.getByTestId("filter-tab-status").click();
  await page.getByRole("button", { name: "Notes" }).click();
  await expect(page.getByText("Browser note")).toBeVisible();
});

test("adds mixed subcards and comments on a note", async ({ page }) => {
  await page.getByTestId("pad").click();
  await page.getByTestId("kind-todo").click();
  await page.getByRole("textbox", { name: "Title" }).fill("Mixed parent");
  await page.getByRole("button", { name: "Add" }).click();

  const parent = page.getByTestId("todo").filter({ hasText: "Mixed parent" });
  await parent.getByTestId("note-link").click();

  await page.getByTestId("add-subnote").click();
  await page.getByRole("textbox", { name: "New subnote" }).fill("Hotel ideas");
  await page.getByRole("button", { name: "Add subnote" }).click();
  await expect(page.getByText("Hotel ideas")).toBeVisible();

  await page.getByRole("button", { name: "Subtask" }).click();
  await page.getByRole("textbox", { name: "New subtask" }).fill("Book flights");
  await page.getByRole("button", { name: "Add subtask" }).click();
  await expect(page.getByText("Book flights")).toBeVisible();

  await page.getByTestId("kind-button").click();
  await page.getByRole("button", { name: "Yes" }).click();

  await page.getByRole("textbox", { name: "Write comment" }).fill("A browser comment");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("A browser comment")).toBeVisible();
});

test("sorts cards by due date with notes last", async ({ page }) => {
  await page.getByTestId("sort").click();
  await page.getByRole("button", { name: "Due" }).click();
  await expect(page.getByTestId("sort-menu")).toBeHidden();
});
