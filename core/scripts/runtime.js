//= ================================ SciGrade ==================================
//
// Purpose: Runtime flow helpers for the practice experience
//
//= ============================================================================

/** Alert text shown when the runtime page cannot load its scripts or data. */
const RELOAD_PAGE_MESSAGE = "SciGrade could not finish loading. Please reload the page.";

/**
 * Load the content fill section for a gene.
 * @example <caption>Use this function to call and load the gene in the gene dropdown</caption>
 * loadGeneContent()
 * // returns null (does not return anything but loads the gene content on the web app)
 */
function loadGeneContent() {
	checkAnswers_executed = false;
	possible_gene = document.getElementById("gene_dropdown_selection").value;
	select_Gene();
}

/**
 * Disposes the Bootstrap collapse instances inside #mainContainer. Bootstrap keeps each instance in a map
 * keyed by its element, so removing the element alone leaves it and its detached DOM subtree in memory.
 * A card that is mid-animation carries "collapsing" in place of "collapse", and its transition callback still
 * reads the instance, so that instance is disposed by the shown or hidden event that ends the callback.
 */
function disposeCollapses() {
	if (typeof bootstrap === "undefined") {
		return;
	}

	for (const element of document.querySelectorAll("#mainContainer .collapse, #mainContainer .collapsing")) {
		const instance = bootstrap.Collapse.getInstance(element);
		if (!instance) {
			continue;
		}

		if (!element.classList.contains("collapsing")) {
			instance.dispose();
			continue;
		}

		for (const eventName of ["shown.bs.collapse", "hidden.bs.collapse"]) {
			element.addEventListener(eventName, () => instance.dispose(), { once: true });
		}
	}
}

/** Builds the selection UI and loads the reference data for the runtime page. */
async function redirectCRISPR() {
	disposeCollapses();
	$("#mainContainer").empty();
	let append_str;
	append_str = `
		<div id='content_body'>
			<div id='selection_process'>
				<div id='gene_selection'>
					<label for='gene_dropdown_selection'>Please select your gene:</label>
					<div class='btn-group'>
						<select
							class='form-select'
							id='gene_dropdown_selection'
							onchange='possible_gene=(document.getElementById("gene_dropdown_selection").value);'
						>
							<option selected disabled>Loading genes…</option>
						</select>
					</div>
					<div id='gene_loading' class='visually-hidden' role='status'></div>
				</div>

				<div id='load_button'>
					<button
						type='button'
						id='load_gene_button'
						class='btn btn-success'
						style='margin-top: 2%;'
						onClick='loadGeneContent()'
						disabled
					>
						Load Gene
					</button>
				</div>
			</div>

			<div id='work'>
			</div>
		</div>
	`;

	$("#mainContainer").append(append_str);

	// Screen readers skip the initial content of a newly inserted live region, so fill it after it is in the DOM.
	setTimeout(() => {
		const loadingStatus = document.getElementById("gene_loading");
		if (loadingStatus) {
			loadingStatus.textContent = "Loading genes…";
		}
	}, 100);

	// Both functions live in crispr_scripts.min.js; if that script failed to load,
	// calling them would reject this async function with an unhandled ReferenceError.
	if (typeof loadCRISPRJSON_Files !== "function" || typeof fillGeneList !== "function") {
		showLoadError(RELOAD_PAGE_MESSAGE, "SciGrade could not load crispr_scripts.min.js; gene data is unavailable.");
		return;
	}

	try {
		await loadCRISPRJSON_Files();
	} catch (err) {
		showLoadError(RELOAD_PAGE_MESSAGE, "SciGrade could not load the gene data files.", err);
		return;
	}

	fillGeneList();

	// A missing or empty gene list would otherwise leave the user with a blank selector and a disabled button.
	if (!gene_backgroundInfo?.gene_list || Object.keys(gene_backgroundInfo.gene_list).length === 0) {
		showLoadError(
			"No genes are currently available. Please reload the page and try again.",
			"SciGrade could not load a non-empty gene list.",
		);
	}
}

/**
 * Rebuilds the gene selection from the feedback view and moves focus to the gene dropdown, because the button
 * that called it is removed with the feedback. The dropdown exists once redirectCRISPR's synchronous part returns.
 * @returns {Promise<void>} Settles when redirectCRISPR has loaded the gene data, and rejects with its error
 */
async function returnToGeneSelection() {
	const loaded = redirectCRISPR();
	// The dropdown is missing only when redirectCRISPR failed before building it; awaiting it reports that error
	document.getElementById("gene_dropdown_selection")?.focus();
	await loaded;
}

/**
 * Replaces the loading state with an error alert for the user and logs the technical cause.
 * @param {string} userMessage - Text shown in the alert.
 * @param {...*} details - Values logged with console.error: a message, then the error that caused it, if any.
 */
function showLoadError(userMessage, ...details) {
	console.error(...details);
	$("#gene_loading").remove();
	$("#gene_dropdown_selection").empty().prop("disabled", true);
	$("#selection_process").append(`<div class='alert alert-danger' role='alert' id='load_error'>${userMessage}</div>`);
}

// Export for testing
if (typeof module !== "undefined" && module.exports) {
	module.exports = { loadGeneContent, redirectCRISPR, returnToGeneSelection };
}
