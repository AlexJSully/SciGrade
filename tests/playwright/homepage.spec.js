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
		const retryButton = page.getByRole("button", { name: "Try again" });
		await expect(retryButton).toBeVisible();
		await expect(retryButton).toHaveCSS("transition-property", "none");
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
		await expect(page.getByRole("link", { name: "Start practice", exact: true })).toBeVisible();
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
		await page.getByRole("link", { name: "Start practice", exact: true }).click();

		// Wait for the gene list to load, then load a gene and render the form.
		// (Waiting before clicking "Load Gene" is what fixes the historical flake.)
		await selectGeneAndOpenForm(page);

		// Ensure that the sequence input element is present
		await expect(page.locator("#sequence_input")).toHaveCount(1);
	});

	test("gives every logo explicit width and height attributes and avoids render-blocking scripts", async ({
		page,
	}) => {
		for (const url of [
			"http://localhost:3000/",
			"http://localhost:3000/core/systemrun.html",
			"http://localhost:3000/core/this-page-does-not-exist.html",
		]) {
			await page.goto(url);
			const logoMetrics = await page.locator("img").evaluateAll((images) =>
				images.map((img) => {
					const rect = img.getBoundingClientRect();
					return {
						widthAttr: img.getAttribute("width"),
						heightAttr: img.getAttribute("height"),
						renderedWidth: rect.width,
						renderedHeight: rect.height,
					};
				}),
			);

			expect(logoMetrics.length).toBeGreaterThan(0);
			for (const logo of logoMetrics) {
				const attrWidth = Number(logo.widthAttr);
				const attrHeight = Number(logo.heightAttr);
				expect(Number.isInteger(attrWidth) && attrWidth > 0).toBe(true);
				expect(Number.isInteger(attrHeight) && attrHeight > 0).toBe(true);
				expect(logo.renderedWidth).toBeGreaterThan(0);
				expect(logo.renderedHeight).toBeGreaterThan(0);
				const attrRatio = attrWidth / attrHeight;
				const renderedRatio = logo.renderedWidth / logo.renderedHeight;
				expect(Math.abs(attrRatio - renderedRatio) / attrRatio).toBeLessThan(0.03);
			}

			const blockingScripts = await page.evaluate(() =>
				[...document.querySelectorAll("head script[src]")]
					.filter((script) => !script.hasAttribute("defer") && !script.hasAttribute("async"))
					.map((script) => script.getAttribute("src")),
			);
			expect(blockingScripts).toEqual([]);
		}
	});

	test("keeps the home logo aspect ratio even if a cached stylesheet lacks height: auto", async ({ page }) => {
		await page.route("**/core/styling/style.min.css", async (route) => {
			const response = await route.fetch();
			const css = (await response.text()).replaceAll("height:auto;", "").replaceAll("height:auto", "");
			await route.fulfill({ response, body: css });
		});

		await page.goto("http://localhost:3000/");
		const rect = await page.locator("#logo img").evaluate((img) => img.getBoundingClientRect());
		expect(Math.abs(814 / 509 - rect.width / rect.height) / (814 / 509)).toBeLessThan(0.03);
	});
});
