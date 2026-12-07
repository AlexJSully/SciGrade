# Setup and Development Guide

## System Requirements

- **Node.js**: 24 or later, the version continuous integration runs. Node 22.13 through 22.x also works; the 23.x line does not, because ESLint declares `^20.19.0 || ^22.13.0 || >=24`
- **Browser**: Chrome, Firefox, Edge, or Safari with ES6+ support

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/AlexJSully/SciGrade.git
cd SciGrade
```

### 2. Install Dependencies

```bash
npm ci
```

This installs exact dependency versions from [package-lock.json](../../package-lock.json) (generated from [package.json](../../package.json)).

### 3. Start Local Server

```bash
npm run start
```

The application will be available at `http://localhost:3000`

## Local Development

### Available Scripts

From [package.json](../../package.json):

```bash
# Code Quality
npm run eslint:check      # Check for linting errors
npm run eslint            # Fix linting errors automatically
npm run prettier:check    # Check code formatting
npm run prettier          # Format code automatically
npm run lint:markdown     # Lint markdown files

# Testing
npm run test              # Run jest unit tests
npm run test:jest         # Run jest unit tests only
npm run test:e2e:headless  # Run E2E tests headless
npm run test:e2e:ui        # Run E2E tests in UI mode

# Validation
npm run validate          # Run prettier, eslint, minify, workbox, jest, playwright, and markdown lint

# Build & Service Worker
npm run minify            # Minify runtime and marking scripts and the stylesheet
npm run workbox           # Generate service worker with workbox
```

## Project Structure

- [core/](../../core/) - Application assets and scripts
- [core/data/](../../core/data/) - JSON data files
- [core/data/Background_info/](../../core/data/Background_info/) - Gene background information
- [core/data/Benchling_gRNA_Outputs.json](../../core/data/Benchling_gRNA_Outputs.json) - guide RNA (gRNA) validation reference data
- [core/scripts/](../../core/scripts/) - Client-side scripts
- [core/scripts/APIandLibraries/](../../core/scripts/APIandLibraries/) - Third-party libraries (jQuery, Bootstrap)
- [sw.js](../../sw.js) - Service worker runtime (generated, at the site root)
- [core/scripts/crispr_scripts.js](../../core/scripts/crispr_scripts.js) - Main gRNA/primer validation logic
- [core/scripts/runtime.js](../../core/scripts/runtime.js) - Runtime practice flow helpers
- [core/styling/style.css](../../core/styling/style.css) - Application styles
- [core/images/](../../core/images/) - SVG and PNG assets
- [core/icon/](../../core/icon/) - PWA icons and manifest
- [index.html](../../index.html) - Landing page with Start practice link
- [core/systemrun.html](../../core/systemrun.html) - Application runtime entry
- [docs/](../) - Documentation directory
- [tests/](../../tests/) - Test suites
- `test-results/` - Playwright output, created on the first test run by the JSON reporter in [playwright.config.js](../../playwright.config.js)
- [package.json](../../package.json) - Dependencies and scripts
- [jest.config.mjs](../../jest.config.mjs) - Jest configuration
- [playwright.config.js](../../playwright.config.js) - Playwright configuration
- [eslint.config.js](../../eslint.config.js) - ESLint configuration
- [.prettierrc](../../.prettierrc) - Prettier configuration
- [.markdownlint.json](../../.markdownlint.json) - Markdown rule set
- [.markdownlint-cli2.jsonc](../../.markdownlint-cli2.jsonc) - Markdown lint file selection

## Configuration Files

### Data Files

The application loads data dynamically from JSON files:

#### Gene Background Information

[core/data/Background_info/gene_background_info.json](../../core/data/Background_info/gene_background_info.json)

Structure:

```json
{
	"gene_list": {
		"GENENAME": {
			"base_type": "practice",
			"name": "Full Gene Name",
			"Background": "Description of gene and mutation",
			"Target site": "Location and nature of target",
			"Target position": "Numeric position",
			"Sequence": "ACGT... full DNA sequence",
			"NCBI gene link": "https://..."
		}
	}
}
```

#### gRNA Validation Reference

[core/data/Benchling_gRNA_Outputs.json](../../core/data/Benchling_gRNA_Outputs.json)

Structure:

```json
{
  "gene_list": {
    "GENENAME": [
      {
        "Position": 123,
        "Strand": 1 | -1,
        "Sequence": "ACGTACGTACGTACGTACGT",
        "PAM": "NGG",
        "Specificity Score": 45.2,
        "Efficiency Score": 78.5
      }
    ]
  }
}
```

## Testing

### Jest Unit Tests

Test files:

- [core/scripts/crispr_scripts.test.js](../../core/scripts/crispr_scripts.test.js)
- [core/scripts/runtime.test.js](../../core/scripts/runtime.test.js)
- [tests/jest/setupTest.js](../../tests/jest/setupTest.js) - Loaded before every suite through `setupFilesAfterEnv` in [jest.config.mjs](../../jest.config.mjs), and supplies the global `fetch`, jQuery, and DOM mocks plus the `createMockElement` and `mockFetchResponse` helpers

Run tests:

```bash
npm run test:jest
```

### Playwright E2E Tests

Test files in [tests/playwright/](../../tests/playwright/):

- [homepage.spec.js](../../tests/playwright/homepage.spec.js) - Main UI tests
- [submission.spec.js](../../tests/playwright/submission.spec.js) - Submission flow tests
- [gene-form-race.spec.js](../../tests/playwright/gene-form-race.spec.js) - Delays the gene-data fetch to confirm the Load Gene button stays disabled until the dropdown fills
- [script-load-failure.spec.js](../../tests/playwright/script-load-failure.spec.js) - Returns HTTP 500 for `runtime.min.js`, `crispr_scripts.min.js`, or the gene data file and confirms the page shows a reload alert without a page error
- [service-worker.spec.js](../../tests/playwright/service-worker.spec.js) - Registration at the root scope, removal of the legacy worker, and failure tolerance when [sw.js](../../sw.js) cannot be fetched
- [accessibility.spec.js](../../tests/playwright/accessibility.spec.js) - axe scans of the home, selection, form, and feedback views, plus heading, landmark, focus, focus ring, form card layout, and reduced-motion checks
- [accessibility.js](../../tests/playwright/utils/accessibility.js) - Accessibility utilities
- [contrast.js](../../tests/playwright/utils/contrast.js) - `contrastRatio()` and `measureGlyphEdgeContrast()`, which measures the home heading's contrast against the photo from rendered pixels
- [navigation.js](../../tests/playwright/utils/navigation.js) - `selectGeneAndOpenForm()`, which waits for the dropdown to populate before selecting a gene and opening the work form

Run tests:

```bash
npm run test:e2e:headless  # CI mode
npm run test:e2e:ui         # Interactive mode
```

The `firefox` project in [playwright.config.js](../../playwright.config.js) sets `serviceWorkers: "block"`. Playwright's Firefox build does not finish navigating a page the service worker controls, so specs that need the worker opt back in with `test.use({ serviceWorkers: "allow" })` and skip the controlled-page tests in Firefox. The tests start their own server on port 3000 and reuse one already listening there outside CI, so stop any other server on that port first.

## Building for Production

### Service Worker Generation

Generate a service worker for offline support:

```bash
npm run workbox
```

This uses the configuration in [workbox-config.cjs](../../workbox-config.cjs) and writes [sw.js](../../sw.js) at the site root. Run it after changing any file under `core/`: a Jest test fails when a precache revision no longer matches its file.

### Code Minification

Generate minified scripts and styles with `npm run minify` from [package.json](../../package.json).
This command creates the following files used by the pages:

- [core/scripts/crispr_scripts.min.js](../../core/scripts/crispr_scripts.min.js)
- [core/scripts/runtime.min.js](../../core/scripts/runtime.min.js)
- [core/styling/style.min.css](../../core/styling/style.min.css), loaded by [index.html](../../index.html) and [core/systemrun.html](../../core/systemrun.html)

## Troubleshooting

### Port 3000 Already in Use

```bash
# Use a different port
http-server . -p 3001
```

### Dependencies Mismatch

```bash
# Clean reinstall
npm run regen-package-lock
```

A reinstall can resolve to an older version than the registry's newest. [.npmrc](../../.npmrc) sets `min-release-age=14`, which holds back any package version published within the last 14 days.

### Service Worker Conflicts

- Clear browser cache and service worker registration
- In DevTools: Application > Service Workers > Unregister

## Continuous integration

Three workflows run on pushes and pull requests against `master`. None of them invokes `npm run validate`, so that pipeline is a local convenience; `npm run minify` runs in no workflow at all.

- [code-qa-js.yaml](../../.github/workflows/code-qa-js.yaml) - Runs `prettier:check`, `eslint:check`, `test:jest`, and the Playwright suite on Node 24.x, triggered by changes to scripts, markup, styles, or `package*.json`
- [code-qa-markdown.yaml](../../.github/workflows/code-qa-markdown.yaml) - Runs `lint:markdown` on Node 24.x, triggered by changes to any Markdown file or to the markdown-lint configuration
- [codeql-analysis.yaml](../../.github/workflows/codeql-analysis.yaml) - Runs CodeQL analysis over the `javascript-typescript` and `actions` languages. Its `paths-ignore` entry stops the workflow from being triggered by changes confined to `core/scripts/APIandLibraries/`, but does not narrow what CodeQL scans once it runs

## Related Documentation

- Read [../architecture/index.md](../architecture/index.md) for system design
- Review [../guides/marking-algorithm.md](../guides/marking-algorithm.md) for validation logic
- Check [../api/index.md](../api/index.md) for function documentation
