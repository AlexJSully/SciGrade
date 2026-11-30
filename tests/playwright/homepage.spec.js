import { test, expect } from "@playwright/test";
import { testAccessibility } from "./utils/accessibility.js";
import { selectGeneAndOpenForm } from "./utils/navigation.js";

test.describe("SciGrade Homepage", () => {
	test.afterEach(async ({ page }) => {
		// Test accessibility on every page after each test
		await testAccessibility(page);
	});

	test("should load and display the main title", async ({ page }) => {
		await page.goto("http://localhost:3000");
		await expect(page).toHaveTitle(/SciGrade/i);
		await expect(page.locator("body")).toContainText(/SciGrade|gRNA|Primer|bioinformatics/i);
	});

	test("shows a branded recovery page for missing URLs while preserving the 404 response", async ({ page }) => {
		const response = await page.goto("http://localhost:3000/core/this-page-does-not-exist.html");

		expect(response.status()).toBe(404);
		await expect(page).toHaveTitle(/Page not found \| SciGrade/i);
		await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
		await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
		await expect(
			page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Application" }),
		).not.toHaveAttribute("aria-current");
		await expect(page.getByRole("link", { name: "Return home" })).toHaveAttribute("href", "/");
		await page.getByRole("button", { name: "Try again" }).click();
		await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
		await expect(page).toHaveURL(/\/core\/this-page-does-not-exist\.html$/);
	});

	test("should not load jQuery or Bootstrap JavaScript, which only the application page uses", async ({ page }) => {
		const requested = [];
		page.on("request", (request) => requested.push(new URL(request.url()).pathname));

		await page.goto("http://localhost:3000/", { waitUntil: "load" });

		expect(requested.filter((path) => /\/(jquery|bootstrap)[^/]*\.js$/i.test(path))).toEqual([]);
		await expect(page.getByRole("link", { name: "Start" })).toBeVisible();
	});

	test("uses a distinct dark navbar hover color with the white home logo", async ({ page }) => {
		await page.goto("http://localhost:3000/core/systemrun.html");

		const navigation = page.locator(".navigationBar");
		const applicationLink = navigation.getByRole("link", { name: "Application" });
		await expect
			.poll(() => applicationLink.evaluate((link) => getComputedStyle(link).backgroundColor))
			.toBe("rgb(44, 99, 46)");

		await applicationLink.hover();
		await expect
			.poll(() => applicationLink.evaluate((link) => getComputedStyle(link).backgroundColor))
			.toBe("rgb(23, 79, 102)");

		const homeLink = navigation.locator("a").first();
		await homeLink.hover();
		await expect(homeLink.locator("img")).toHaveAttribute("src", "images/logo_transparent.svg");
		await expect
			.poll(() => homeLink.evaluate((link) => getComputedStyle(link).backgroundColor))
			.toBe("rgb(23, 79, 102)");
		await expect.poll(() => homeLink.evaluate((link) => getComputedStyle(link).color)).toBe("rgb(255, 255, 255)");
	});

	test("should display the gRNA sequence input page", async ({ page }) => {
		await page.goto("http://localhost:3000/");

		// Navigate through the initial UI steps
		await page.getByRole("link", { name: "Start" }).click();

		// Wait for the gene list to load, then load a gene and render the form.
		// (Waiting before clicking "Load Gene" is what fixes the historical flake.)
		await selectGeneAndOpenForm(page);

		// Ensure that the sequence input element is present
		await expect(page.locator("#sequence_input")).toHaveCount(1);
	});
});
