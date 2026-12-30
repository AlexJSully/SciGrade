//= ================================ SciGrade ==================================
//
// Purpose: General script for SciGrade
//
//= ============================================================================

let selection_inMode = "practice";

let possible_gene = "eBFP";
let current_gene = "empty";

/** Purpose of this is to assign the current gene and check for errors */
function select_Gene() {
	// Valid only when a non-empty gene is selected AND it exists in the loaded
	// background data (the dropdown is populated from gene_backgroundInfo.gene_list,
	// so that is the authoritative source of valid genes).
	if (possible_gene && gene_backgroundInfo?.gene_list?.[possible_gene]) {
		current_gene = possible_gene;
		loadWork();
		checkAnswers_executed = false;
	} else {
		current_gene = "empty";
		alert("Error code sG34-42 occurred. Please report this on our GitHub issue tracker.");
	}
}

let gene_backgroundInfo;
let benchling_gRNA_outputs;
/**
 * Loads both JSON data files in parallel. Does nothing once both are loaded, so returning to the gene
 * selection does not download and parse them again. Both are kept or neither is, so a failed load leaves
 * both unset and the next call retries.
 * @throws {Error} When either request fails, responds with a non-OK status, or returns a body that is not JSON
 */
async function loadCRISPRJSON_Files() {
	if (benchling_gRNA_outputs && gene_backgroundInfo) {
		return;
	}

	[benchling_gRNA_outputs, gene_backgroundInfo] = await Promise.all(
		["./data/Benchling_gRNA_Outputs.json", "data/Background_info/gene_background_info.json"].map(async (url) => {
			const response = await fetch(url);
			if (!response.ok) {
				throw new Error(`${url} returned HTTP ${response.status}`);
			}

			return response.json();
		}),
	);
}

/**
 * Fill in and create a list of genes
 */
function fillGeneList() {
	if (gene_backgroundInfo?.gene_list) {
		const dropdown = $("#gene_dropdown_selection");
		const genes = Object.keys(gene_backgroundInfo.gene_list);
		dropdown.empty();
		$("#gene_loading").remove();

		for (const gene of genes) {
			dropdown.append($("<option></option>").attr("value", gene).text(gene));
		}
		dropdown.prop("disabled", genes.length === 0);

		// Gene data is loaded and the dropdown is populated, so it is now safe to
		// load a gene. Enabling the button here (rather than at render time) prevents
		// a click before the async JSON load finishes, which would otherwise hit the
		// "Error code sG34-42" dead-end and never build the work form.
		$("#load_gene_button").prop("disabled", genes.length === 0);
	}
}

let loadedMode = "practice";
/**
 * Builds the static markup for the gene background and work form.
 * @returns {string} Markup appended to the work container
 */
function buildWorkMarkup() {
	let append_str;

	// Begin background information
	append_str = '<div class="work_background" style="margin-top:2%;">';

	// CRISPR header information
	append_str +=
		'<div id="crispr_header">\n<p>Please refer to your dry lab protocol for full instructions on how and what to do. Below is a brief reminder of what you are supposed to do with each gene: \n <b>Your objective is to find these mutations, design a gRNA and its corresponding F1/R1 primers</b></p> \n</div>\n';

	// Gene information, filled in as text after the markup is appended
	append_str += '<div id="gene_info"></div>';

	// End background information
	append_str += "</div>";

	// Begin gene work form
	append_str += '<div id="work_section">';

	// Gene work form inputs
	append_str +=
		"<p> Please input the following information for your gRNA for your selected gene. All fields are required before submitting.</p>\n";
	append_str += "<form novalidate>";

	// gRNA sequence
	append_str += '<div class="form-group">';
	append_str += '<label for="sequence_input">gRNA Sequence:</label>';
	append_str +=
		'<input class="form-control" id="sequence_input" aria-describedby="sequence_inputSmall" placeholder="CTCGTGACCACCCTGACCCA" maxlength="20" required>';
	append_str += '<div id="sequence_inputError" class="invalid-feedback"></div>';
	append_str +=
		'<small id="sequence_inputSmall" class="form-text text-muted">This would be your gRNA sequence 5\' to 3\'. NOTE: This is maxed out at 20 characters long</small>';
	append_str += "</div>";

	// PAM sequence
	append_str += '<div class="form-group">';
	append_str += '<label for="pam_input">PAM Sequence:</label>';
	append_str +=
		'<input class="form-control" id="pam_input" aria-describedby="pam_inputSmall" placeholder="CGG" maxlength="3" required>';
	append_str += '<div id="pam_inputError" class="invalid-feedback"></div>';
	append_str +=
		'<small id="pam_inputSmall" class="form-text text-muted">This would be your PAM sequence 5\' to 3\'. NOTE: This is maxed out at 3 characters long</small>';
	append_str += "</div>";

	// Position
	append_str += '<div class="form-group">';
	append_str += '<label for="position_input">Cut position:</label>';
	append_str +=
		'<input class="form-control" id="position_input" aria-describedby="position_inputSmall" placeholder="380" type="number" required>';
	append_str += '<div id="position_inputError" class="invalid-feedback"></div>';
	append_str +=
		'<small id="position_inputSmall" class="form-text text-muted">This would be your cut position for your gRNA. NOTE: This input only takes numbers</small>';
	append_str += "</div>";

	// Strand
	append_str += `
			<div class="form-group">
				<label for="strand_input">gRNA Strand:</label>

				<select
					class="form-control"
					id="strand_input"
					required
				>
					<option>Antisense (-)</option>
					<option>Sense (+)</option>
				</select>
			</div>
		`;

	// Off-target score
	append_str += '<div class="form-group">';
	append_str += '<label for="offtarget_input">Off-target score:</label>';
	append_str +=
		'<input class="form-control" id="offtarget_input" aria-describedby="offtarget_inputSmall" placeholder="60.7" step="0.01" type="number" required>';
	append_str += '<div id="offtarget_inputError" class="invalid-feedback"></div>';
	append_str +=
		'<small id="offtarget_inputSmall" class="form-text text-muted">This would be your off-target score for your gRNA. NOTE: This input only takes numbers</small>';
	append_str += "</div>";

	// F1 Primers
	append_str += '<div class="form-group">';
	append_str += '<label for="f1_input">F1 Primers:</label>';
	append_str +=
		'<input class="form-control" id="f1_input" aria-describedby="f1_inputSmall" placeholder="TAATACGACTCACTATAGCTCGTGACCACCCTGA" required>';
	append_str += '<div id="f1_inputError" class="invalid-feedback"></div>';
	append_str +=
		'<small id="f1_inputSmall" class="form-text text-muted">This would be your forward primer (F1) for your gRNA</small>';
	append_str += "</div>";

	// R1 Primers
	append_str += '<div class="form-group">';
	append_str += '<label for="r1_input">R1 Primers:</label>';
	append_str +=
		'<input class="form-control" id="r1_input" aria-describedby="r1_inputSmall" placeholder="TTCTAGCTCTAAAACTGGGTCAGGGTGGTCACGAG" required>';
	append_str += '<div id="r1_inputError" class="invalid-feedback"></div>';
	append_str +=
		'<small id="r1_inputSmall" class="form-text text-muted">This would be your reverse primer (R1) for your gRNA</small>';
	append_str += "</div>";

	// Buttons
	append_str += '<button type="button" class="btn btn-success" style="margin:1%;" hidden>Save</button>';
	append_str +=
		'<button id="assignmentSubmitButton" type="button" class="btn btn-primary" style="margin:1%;" onclick="submitAnswers();">Submit</button>';

	// End form
	append_str += "</form>";

	// End gene work form
	append_str += "</div>";

	return append_str;
}

/** Attaches the existing inline validation behavior to each work-form input. */
function bindWorkFormValidation() {
	for (const id of WORK_INPUT_IDS) {
		const input = document.getElementById(id);
		if (!input) {
			continue;
		}
		input.addEventListener("blur", () => validateFormField(input));
		input.addEventListener("input", () => {
			if (input.classList.contains("is-invalid")) {
				validateFormField(input);
			}
		});
	}
}

/** Renders the selected gene's background fields as text inside #gene_info. */
function renderGeneBackgroundInfo(work, gene) {
	work.find("#gene_info").append(
		$("<p></p>").text(`Here is some background information about your gene: ${gene.name} (${current_gene})`),
		$("<p></p>").text(`Background information: ${gene.Background}`),
		$("<p></p>").text(`Target site: ${gene["Target site"]}`),
		$('<p style="word-wrap:break-word;"></p>').text(`Modified genetic sequence: ${gene.Sequence}`),
	);
}

/** Dynamically creates the work page for SciGrade. */
function loadWork() {
	if (!gene_backgroundInfo?.gene_list?.[current_gene]) {
		alert("Error code lFS50-66 occurred. Please report this on our GitHub issue tracker.");
		return;
	}

	const work = $("#work");
	work.empty();
	loadedMode = selection_inMode;
	checkAnswers_executed = false;
	work.append(buildWorkMarkup());
	bindWorkFormValidation();

	const gene = gene_backgroundInfo.gene_list[current_gene];
	renderGeneBackgroundInfo(work, gene);
}

// Global marking variables:
let MARgRNAseq = false;
let MARgRNAseq_degree = 0; // 0 wrong, 1 correct, 2 partial of <20bp, 3 technically correct of <30bp
let MARPAMseq = false;
let MARCutPos = false;
let MARstrand = false;
let MAROffTarget = false;
let MAROffTarget_degree = 0; // 0 wrong, 1 optimal or >=35 with max < 80, 2 >=35 with max >= 80, 3 only option
let MAROffTarget_aboveOpt = false;
let MAROffTarget_above35 = false;
let MAROffTarget_onlyOption = false;
let MARF1primers = false;
let MARR1primers = false;

let possible_comparable_answers = [];
let correctNucleotideIncluded = false;
let true_counts = 0; // This exists for the instance that there is more than one match for inputtedSeq

let checkAnswers_executed = false;

/**
 * Clears the answer-check flags, counters, and primer candidate lists that {@link checkAnswers} fills,
 * so an attempt starts with no marks.
 */
function resetMarkingState() {
	MARgRNAseq = false;
	MARgRNAseq_degree = 0;
	MARPAMseq = false;
	MARCutPos = false;
	MARstrand = false;
	MAROffTarget = false;
	MAROffTarget_degree = 0;
	MAROffTarget_aboveOpt = false;
	MAROffTarget_above35 = false;
	MAROffTarget_onlyOption = false;
	MARF1primers = false;
	MARR1primers = false;
	possible_F1_primers = [];
	possible_R1_primers = [];
	correctNucleotideIncluded = false;
	true_counts = 0;
}

/**
 * Checks the answer in the submission form and determines if they are correct or not
 */
function checkAnswers() {
	// Reset answers:
	resetMarkingState();

	// Verify answers
	const correctNucleotidePosition = gene_backgroundInfo.gene_list[current_gene]["Target position"] - 1;

	// Check gRNA Sequence:
	const inputtedSeq = document?.getElementById("sequence_input")?.value?.trim() || undefined;
	// Check if gRNA sequence is in against listed
	possible_comparable_answers = [];
	if (inputtedSeq) {
		for (const answer of benchling_gRNA_outputs.gene_list[current_gene]) {
			if (answer.Sequence === inputtedSeq) {
				possible_comparable_answers.push(answer);
			}
		}
	}

	// Mark each matching entry from a clean state and keep the entry worth the most marks,
	// so results from two entries never combine into one mark.
	let bestAnswer;
	let bestMark = -1;
	for (const possibleAnswer of possible_comparable_answers) {
		resetMarkingState();
		checkCandidateAnswer(possibleAnswer, correctNucleotidePosition);

		const candidateMark = calculateMark();
		if (candidateMark > bestMark) {
			bestMark = candidateMark;
			bestAnswer = possibleAnswer;
		}
	}

	// The loop leaves the last entry's results in place, so an earlier best entry is checked again
	if (bestAnswer && bestAnswer !== possible_comparable_answers[possible_comparable_answers.length - 1]) {
		resetMarkingState();
		checkCandidateAnswer(bestAnswer, correctNucleotidePosition);
	}

	checkAnswers_executed = true;
}

/**
 * Marks one reference gRNA entry against the submitted answers.
 * @param {CandidateGuideAnswer} possibleAnswer - Benchling gRNA output entry whose sequence matches the submitted gRNA
 * @param {number} correctNucleotidePosition - Zero-based position of the gene's target nucleotide
 */
function checkCandidateAnswer(possibleAnswer, correctNucleotidePosition) {
	if (isTargetNucleotideInCandidateWindow(possibleAnswer, correctNucleotidePosition)) {
		correctNucleotideIncluded = true;
	}
	if (!correctNucleotideIncluded) {
		return;
	}

	checkCandidateStrand(possibleAnswer);
	MARgRNAseq_degree = getCandidateGuidePositionDegree(possibleAnswer, correctNucleotidePosition);
	MARgRNAseq = MARgRNAseq_degree > 0;

	if (MARgRNAseq) {
		true_counts += 1;
		checkCandidateCutPositionAndPam(possibleAnswer);
		checkCandidateOffTargetAndPrimers(possibleAnswer);
	}
}

/**
 * Checks whether the target coordinate falls inside the candidate's strand-specific window.
 * @param {CandidateGuideAnswer} possibleAnswer - Candidate Benchling gRNA output entry
 * @param {number} correctNucleotidePosition - Zero-based position of the gene's target nucleotide
 * @returns {boolean} Whether the target coordinate is inside the candidate's window
 */
function isTargetNucleotideInCandidateWindow(possibleAnswer, correctNucleotidePosition) {
	const position = possibleAnswer.Position - 1;
	if (possibleAnswer.Strand === 1) {
		return correctNucleotidePosition >= position - 17 && correctNucleotidePosition <= position + 2;
	}
	if (possibleAnswer.Strand === -1) {
		return correctNucleotidePosition >= position - 3 && correctNucleotidePosition <= position + 17;
	}

	return false;
}

/**
 * Calculates the candidate's gRNA position degree from the target coordinate.
 * For sense candidates, coordinates in the PAM interval receive degree 0.
 * @param {CandidateGuideAnswer} possibleAnswer - Candidate Benchling gRNA output entry
 * @param {number} correctNucleotidePosition - Zero-based position of the gene's target nucleotide
 * @returns {number} The candidate's position degree from 0 to 3
 */
function getCandidateGuidePositionDegree(possibleAnswer, correctNucleotidePosition) {
	const position = possibleAnswer.Position - 1;
	let pamFirst;
	let pamSecond;
	if (possibleAnswer.Strand === 1) {
		pamFirst = position + 2;
		pamSecond = position + 4;
	} else if (possibleAnswer.Strand === -1) {
		pamFirst = position - 2;
		pamSecond = position - 4;
	}

	if (correctNucleotidePosition >= pamFirst && correctNucleotidePosition <= pamSecond) {
		return 0;
	}
	if (
		(correctNucleotidePosition >= position + 1 && correctNucleotidePosition <= position + 10) ||
		(correctNucleotidePosition <= position - 1 && correctNucleotidePosition >= position - 10)
	) {
		return 1;
	}
	if (
		(correctNucleotidePosition >= position && correctNucleotidePosition <= position + 20) ||
		(correctNucleotidePosition <= position && correctNucleotidePosition >= position - 20)
	) {
		return 2;
	}
	if (
		(correctNucleotidePosition >= position && correctNucleotidePosition <= position + 30) ||
		(correctNucleotidePosition <= position && correctNucleotidePosition >= position - 30)
	) {
		return 3;
	}
	return 0;
}

/**
 * Marks the strand answer when it matches the candidate's strand.
 * @param {CandidateGuideAnswer} possibleAnswer - Candidate Benchling gRNA output entry
 */
function checkCandidateStrand(possibleAnswer) {
	const expectedStrand =
		possibleAnswer.Strand === 1 ? "Sense (+)" : possibleAnswer.Strand === -1 ? "Antisense (-)" : undefined;

	if (expectedStrand && document.getElementById("strand_input").value === expectedStrand) {
		MARstrand = true;
		true_counts += 1;
	}
}

/**
 * Marks matching cut-position and PAM answers for the candidate.
 * @param {CandidateGuideAnswer} possibleAnswer - Candidate Benchling gRNA output entry
 */
function checkCandidateCutPositionAndPam(possibleAnswer) {
	if (
		possibleAnswer.Position &&
		parseInt(possibleAnswer.Position, 10) === parseInt(document.getElementById("position_input").value, 10)
	) {
		MARCutPos = true;
		true_counts += 1;
	} else if (possibleAnswer.Position === null || possibleAnswer.Position === undefined) {
		alert(
			"Error code cA302-307: the reference data has no 'Position' value for this gRNA. Please report this on our GitHub issue tracker.",
		);
	}

	if (possibleAnswer.PAM && possibleAnswer.PAM === document.getElementById("pam_input").value.trim()) {
		MARPAMseq = true;
		true_counts += 1;
	} else if (possibleAnswer.PAM === null || possibleAnswer.PAM === undefined) {
		alert(
			"Error code cA311-317: the reference data has no 'PAM' value for this gRNA. Please report this on our GitHub issue tracker.",
		);
	}
}

/**
 * Checks the off-target score and primer answers for the candidate.
 * @param {CandidateGuideAnswer} possibleAnswer - Candidate Benchling gRNA output entry
 */
function checkCandidateOffTargetAndPrimers(possibleAnswer) {
	if (possibleAnswer["Specificity Score"]) {
		checkOffTarget(possibleAnswer["Specificity Score"]);
	} else if (possibleAnswer["Specificity Score"] === null || possibleAnswer["Specificity Score"] === undefined) {
		alert(
			"Error code cA342-348: the reference data has no 'Specificity Score' value for this gRNA. Please report this on our GitHub issue tracker.",
		);
	}

	const sequence = document?.getElementById("sequence_input")?.value?.trim() || "";

	checkF1Primers(sequence);
	checkR1Primers(sequence);
}

/**
 * Checks whether the submitted off-target score matches the reference scoring rules.
 * @param {number} score - Reference specificity score from the matched gRNA entry
 */
function checkOffTarget(score) {
	// Reset variables:
	MAROffTarget = false;
	MAROffTarget_degree = 0; // 0 wrong, 1 optimal or >=35 with max < 80, 2 >=35 with max >= 80, 3 only option
	MAROffTarget_aboveOpt = false;
	MAROffTarget_above35 = false;
	MAROffTarget_onlyOption = false;
	// Create off-target variables
	const OffTargetValue_down = Math.floor(score);
	const OffTargetValue_up = Math.ceil(score);
	const InputOffTargetValue = parseInt(document.getElementById("offtarget_input").value, 10);
	// See if off-target value matches input value
	if (correctNucleotideIncluded && MARgRNAseq) {
		if (InputOffTargetValue >= OffTargetValue_down && InputOffTargetValue <= OffTargetValue_up) {
			MAROffTarget = true;
			true_counts += 1;
		}
	}
	// Determine how write it is based on its range
	if (MAROffTarget) {
		// Check for last-resort regions:
		const cutPosition = parseInt(document.getElementById("position_input").value, 10);
		const offtarget_List = benchling_gRNA_outputs.gene_list[current_gene]
			.filter((entry) => Math.abs(entry.Position - cutPosition) <= 35 && entry["Specificity Score"])
			.map((entry) => entry["Specificity Score"]);
		const Max_range = Math.max(...offtarget_List);

		// Is it within the optimal range?
		const optimalValue = getOffTargetOptimalValue(Max_range);
		// Determine if off-target is optimal or not
		if (InputOffTargetValue >= optimalValue) {
			MAROffTarget_aboveOpt = true;
			MAROffTarget_above35 = true;
			MAROffTarget_degree = 1;
		} else if (InputOffTargetValue >= 35) {
			MAROffTarget_above35 = true;
			MAROffTarget_degree = Max_range < 80 ? 1 : 2;
		} else if (Max_range < 35) {
			// An empty window gives a Max_range of -Infinity, so it lands here
			MAROffTarget_onlyOption = true;
			MAROffTarget_degree = 3;
		}
	}
}

/**
 * Determine the default optimal off-target threshold for practice mode.
 * @param {number} maxRange Maximum specificity score in the local window
 */
function getOffTargetOptimalValue(maxRange) {
	const minOptimal = maxRange - maxRange * 0.2;
	if (minOptimal > 80 || minOptimal < 35) {
		return 80;
	}
	return minOptimal;
}

let possible_F1_primers = [];
/**
 * Checks whether the F1 primer matches one of the generated candidates.
 * @param {string} seq - The gRNA sequence
 */
function checkF1Primers(seq) {
	// Reset variables:
	MARF1primers = false;
	// Verify primers:
	possible_F1_primers = [];
	const begin_F1 = "TAATACGACTCACTATAG";
	let count_First = true;
	if (seq[0] === "G") {
		count_First = false;
	}
	for (let i = 16; i <= 20; i += 1) {
		possible_F1_primers.push(begin_F1 + seq.slice(0, i));
	}
	if (!count_First) {
		for (let i = 16; i <= 20; i += 1) {
			possible_F1_primers.push(begin_F1 + seq.slice(1, i));
		}
	}
	if (possible_F1_primers.includes(document.getElementById("f1_input").value.trim())) {
		MARF1primers = true;
	}
}

let possible_R1_primers = [];
const complementary_nt_dict = {
	A: "T",
	T: "A",
	C: "G",
	G: "C",
};
/**
 * Checks whether the R1 primer matches one of the generated candidates.
 * @param {string} seq - The gRNA sequence
 */
function checkR1Primers(seq) {
	// Reset variables:
	MARR1primers = false;
	// Verify primers:
	possible_R1_primers = [];
	const begin_R1 = "TTCTAGCTCTAAAAC";
	const complementary_seq = createComplementarySeq(seq);
	for (let i = 19; i <= 20; i += 1) {
		possible_R1_primers.push(begin_R1 + complementary_seq.slice(0, i));
	}
	if (possible_R1_primers.includes(document.getElementById("r1_input").value.trim())) {
		MARR1primers = true;
	}
}

/**
 * Builds the reverse complement of the provided nucleotide sequence.
 * Each nucleotide is complemented and prepended, so the result reads in the
 * reverse direction relative to the input.
 * @param {string} seq - Nucleotide sequence to reverse-complement
 * @returns {string} The reverse-complement sequence
 */
function createComplementarySeq(seq) {
	let comp_seq = "";
	for (const element of seq) {
		comp_seq = complementary_nt_dict[element] + comp_seq;
	}
	return comp_seq;
}

let studentMark = 0;
let studentMarkPercentage = 0;
const markTotal = 10;

/**
 * Returns the marks out of {@link markTotal} that the current marking flags are worth.
 * @returns {number} The mark, from 0 to 10 in steps of 0.5
 */
function calculateMark() {
	let mark = 0;
	if (MARgRNAseq) {
		if (MARgRNAseq_degree === 1) {
			mark += 2;
		} else if (MARgRNAseq_degree === 2) {
			mark += 1;
		} else if (MARgRNAseq_degree === 3) {
			mark += 0.5;
		}
	}
	if (MARPAMseq) {
		mark += 2;
	}
	if (MAROffTarget) {
		if (MAROffTarget_degree === 1) {
			mark += 2;
		} else if (MAROffTarget_degree === 2) {
			mark += 1;
		} else if (MAROffTarget_degree === 3) {
			mark += 0.5;
		}
	}
	if (MARF1primers) {
		mark += 2;
	}
	if (MARR1primers) {
		mark += 2;
	}

	return mark;
}

/**
 * Calculates the student's mark and percentage based on the current marking state.
 */
function markAnswers() {
	studentMark = 0;
	if (!checkAnswers_executed) {
		checkAnswers();
	}
	if (checkAnswers_executed) {
		studentMark = calculateMark();
		studentMarkPercentage = ((studentMark / markTotal) * 100).toFixed(2);
		if (studentMarkPercentage > 100) {
			studentMarkPercentage = 100;
		} else if (studentMarkPercentage < 0) {
			studentMarkPercentage = 0;
		}
	}
}

/**
 * Explains why a primer answer received no marks, listing the candidates generated from the submitted gRNA.
 * The list is empty only when {@link checkF1Primers} or {@link checkR1Primers} never ran, because
 * {@link checkAnswers} checks primers only for an accepted gRNA sequence.
 * @param {string} label - Primer name shown in the sentence, such as "F1"
 * @param {string[]} primers - Candidate primers generated from the submitted gRNA
 * @returns {string} The feedback sentence for an incorrect primer
 */
function explainIncorrectPrimer(label, primers) {
	if (primers.length === 0) {
		return `No ${label} primer candidates were generated because primers are only checked once your gRNA sequence is accepted.`;
	}

	return `Your ${label} primer sequence was incorrectly matched to one of the following sequences generated based on your gRNA sequence inputted: ${primers.join(", ")}.`;
}

/**
 * Appends one collapsible feedback card to #mainContainer. Every value is written as text,
 * so markup characters in a student's answer show literally instead of being parsed as HTML.
 * @param {object} card - The card's content
 * @param {string} card.id - Element-id prefix, so "gRNA" gives the ids gRNACard and gRNAOutput
 * @param {string} card.title - Field name shown in the header and in the answer sentence
 * @param {number} card.mark - Marks awarded out of 2
 * @param {string} card.answer - The student's submitted value
 * @param {string} card.explanation - Why the mark was given
 */
function appendFeedbackCard({ id, title, mark, answer, explanation }) {
	const headerId = `${id}Card`;
	const outputId = `${id}Output`;

	const toggle = $("<button class='btn btn-link' data-bs-toggle='collapse' aria-expanded='false'></button>")
		.attr({ "data-bs-target": `#${outputId}`, "aria-controls": outputId })
		.text(`${title}: ${mark}/2`);
	const header = $("<div class='card-header'></div>")
		.attr("id", headerId)
		.append($("<h3 class='h5 mb-0'></h3>").append(toggle));

	const body = $("<div class='card-body'></div>").append(
		$("<p></p>").text(` For ${title}, you put down "${answer}" which gave you the mark ${mark}.`),
		document.createTextNode(explanation),
	);
	const output = $("<div class='collapse'></div>").attr({ id: outputId, "aria-labelledby": headerId }).append(body);

	$("#mainContainer").append($("<div class='card about'></div>").append(header, output));
}

/**
 * Show feedback for students
 */
function showFeedback() {
	$("#mainContainer").empty();
	let append_str =
		"<h2 id='feedback_heading' class='fs-6 fw-bold mb-3' tabindex='-1'>Here is the feedback for your practice attempt.</h2>";
	append_str +=
		"<p> Your attempt is marked out of 10 marks with 2 marks for each input excluding gRNA strand direction, cut position and target region range (these three values are used to calculate if you have the right answer or not which means they are still crucial that they are still correct).</p>";
	append_str += "<p> The following is the breakdown of your marks and why you received them: </p>";
	append_str += `<p style='font-weight:bold;'>Mark: ${all_marks[0]}/10 (${all_marks[1]})</p>`;

	// Calculate all conditions:
	/// gRNA:
	let MARgRNAseq_degree_display = 0;
	let MARgRNAseq_degree_explain =
		"Your gRNA sequence was wrong and not found in the Benchling gRNA outputs. Either you made a typo or this answer was not correct and did not contain the target cut site within an acceptable range.";
	if (MARgRNAseq) {
		if (MARgRNAseq_degree === 1) {
			MARgRNAseq_degree_display = 2;
			MARgRNAseq_degree_explain = "This means your answer was correct and you received full marks.";
		} else if (MARgRNAseq_degree === 2) {
			MARgRNAseq_degree_display = 1;
			MARgRNAseq_degree_explain =
				"This means your sequence was partially correct as it contains the target sequence within a 20bp range but was not optimal. One mark.";
		} else if (MARgRNAseq_degree === 3) {
			MARgRNAseq_degree_display = 0.5;
			MARgRNAseq_degree_explain =
				"This means your sequence was not wrong (therefore was still correct) but there were better options out there. I recommend you try this gene again. Still worth some marks though (half a mark).";
		}
	}
	/// PAM:
	let MARPAMseq_display = 0;
	let MARPAMseq_explain =
		"Your PAM sequence was wrong and not found relative to your gRNA sequence. Either you made a typo or this answer was not correct. Either it contained the cut site within the PAM site or it was not an NGG or NAG PAM site (SciGrade only accepts either of those two PAM sites).";
	if (MARPAMseq) {
		MARPAMseq_display = 2;
		MARPAMseq_explain = "This means your answer was correct and you received full marks.";
	}
	/// Off-target:
	let MAROffTarget_degree_display = 0;
	let MAROffTarget_degree_explain =
		"Your off-target score was wrong. Either it was not above/within the optimal range (or above 35) or the last-resort option.";
	if (MAROffTarget) {
		if (MAROffTarget_degree === 1) {
			MAROffTarget_degree_display = 2;
			MAROffTarget_degree_explain =
				"This means your answer was correct while above/within the optimal and you received full marks.";
		} else if (MAROffTarget_degree === 2) {
			MAROffTarget_degree_display = 1;
			MAROffTarget_degree_explain =
				"This means your answer was technically correct as its on-target value was above 35.";
		} else if (MAROffTarget_degree === 3) {
			MAROffTarget_degree_display = 0.5;
			MAROffTarget_degree_explain =
				"This means your answer was partially correct as it was found to be your only option is solely based on the target region range you selected.";
		}
	}
	/// F1 Primer:
	let MARF1primers_display = 0;
	let MARF1primers_explain = explainIncorrectPrimer("F1", possible_F1_primers);
	if (MARF1primers) {
		MARF1primers_display = 2;
		MARF1primers_explain = "This means your answer was correct and you received full marks.";
	}
	/// R1 Primer:
	let MARR1primers_display = 0;
	let MARR1primers_explain = explainIncorrectPrimer("R1", possible_R1_primers);
	if (MARR1primers) {
		MARR1primers_display = 2;
		MARR1primers_explain = "This means your answer was correct and you received full marks.";
	}

	$("#mainContainer").append(append_str);

	appendFeedbackCard({
		id: "gRNA",
		title: "gRNA Strand Sequence",
		mark: MARgRNAseq_degree_display,
		answer: all_answers[0],
		explanation: MARgRNAseq_degree_explain,
	});
	appendFeedbackCard({
		id: "PAM",
		title: "gRNA PAM Sequence",
		mark: MARPAMseq_display,
		answer: all_answers[1],
		explanation: MARPAMseq_explain,
	});
	appendFeedbackCard({
		id: "OffTarget",
		title: "Off-target Score",
		mark: MAROffTarget_degree_display,
		answer: all_answers[4],
		explanation: MAROffTarget_degree_explain,
	});
	appendFeedbackCard({
		id: "F1Primer",
		title: "F1 Primer",
		mark: MARF1primers_display,
		answer: all_answers[5],
		explanation: MARF1primers_explain,
	});
	appendFeedbackCard({
		id: "R1Primer",
		title: "R1 Primer",
		mark: MARR1primers_display,
		answer: all_answers[6],
		explanation: MARR1primers_explain,
	});

	append_str = "<br>";
	append_str +=
		'<p> <button type="button" class="btn btn-primary" onclick="returnToGeneSelection();"> Back to Gene Selection </button> </p>';

	$("#mainContainer").append(append_str);

	// The Submit button that had focus was removed with the form
	document.getElementById("feedback_heading").focus();
}

const WORK_INPUT_IDS = ["sequence_input", "pam_input", "position_input", "offtarget_input", "f1_input", "r1_input"];

/**
 * Validates a single work-form input and updates its inline error text, ARIA attributes, and invalid styling.
 * @param {HTMLInputElement} input - Input element to validate
 * @returns {boolean} True if the input is valid or does not require validation
 */
function validateFormField(input) {
	if (!input) {
		return true;
	}

	const hintId = `${input.id}Small`;
	const errorId = `${input.id}Error`;
	const errorEl = document.getElementById(errorId);
	const labelText =
		document.querySelector(`label[for="${input.id}"]`)?.textContent?.replace(/:$/, "").trim() || input.id;

	let errorMessage = "";
	if (input.validity?.badInput) {
		errorMessage = `${labelText} must be a number.`;
	} else if (input.required && !input.value.trim()) {
		errorMessage = `${labelText} is required.`;
	} else if (input.validity?.stepMismatch) {
		errorMessage =
			!input.step || input.step === "1"
				? `${labelText} must be a whole number.`
				: `${labelText} must be in increments of ${input.step}.`;
	}

	if (errorMessage) {
		input.classList.add("is-invalid");
		input.setAttribute("aria-invalid", "true");
		if (errorEl) {
			errorEl.textContent = errorMessage;
			input.setAttribute("aria-describedby", document.getElementById(hintId) ? `${hintId} ${errorId}` : errorId);
		}
		return false;
	}

	input.classList.remove("is-invalid");
	input.removeAttribute("aria-invalid");
	if (errorEl) {
		errorEl.textContent = "";
	}
	if (document.getElementById(hintId)) {
		input.setAttribute("aria-describedby", hintId);
	} else {
		input.removeAttribute("aria-describedby");
	}
	return true;
}

/**
 * Validates all work-form inputs in document order.
 * @returns {HTMLInputElement | null} The first invalid input, or null if all are valid
 */
function validateWorkForm() {
	let firstInvalid = null;
	for (const id of WORK_INPUT_IDS) {
		const input = document.getElementById(id);
		if (!validateFormField(input) && !firstInvalid) {
			firstInvalid = input;
		}
	}
	return firstInvalid;
}

let all_answers = [];
let all_marks = [];
/**
 * Validates the work form, then collects the student's answers, calculates marks, and triggers feedback display.
 * Focuses the first invalid input and skips grading when validation fails.
 */
function submitAnswers() {
	const firstInvalid = validateWorkForm();
	if (firstInvalid) {
		firstInvalid.focus();
		return;
	}

	all_marks = [];
	// The answers are read in the same task as checkAnswers(), so the feedback shows the values that were graded
	all_answers = [
		document?.getElementById("sequence_input")?.value?.trim() || "",
		document.getElementById("pam_input").value.trim(),
		document.getElementById("position_input").value,
		document.getElementById("strand_input").value,
		document.getElementById("offtarget_input").value,
		document.getElementById("f1_input").value.trim(),
		document.getElementById("r1_input").value.trim(),
	];
	checkAnswers();
	setTimeout(() => {
		markAnswers();
		all_marks.push(studentMark, studentMarkPercentage);

		showFeedback();
	}, 750);
}

// Block submit calls on keypress
$(() => {
	$("form").submit(() => false);
});

// Export for testing
if (typeof module !== "undefined" && module.exports) {
	module.exports = {
		getOffTargetOptimalValue,
		createComplementarySeq,
		checkOffTarget,
		checkF1Primers,
		checkR1Primers,
		loadCRISPRJSON_Files,
		fillGeneList,
		select_Gene,
		loadWork,
		checkAnswers,
		/** Marks one matching reference gRNA entry against the submitted answers. */
		checkCandidateAnswer,
		/** Calculates the gRNA position degree for a reference entry and target coordinate. */
		getCandidateGuidePositionDegree,
		showFeedback,
		submitAnswers,
		// Export getters for testing
		get MAROffTarget() {
			return MAROffTarget;
		},
		get MAROffTarget_degree() {
			return MAROffTarget_degree;
		},
		/** Reports whether the target's gRNA position earned credit. */
		get MARgRNAseq() {
			return MARgRNAseq;
		},
		/** Returns the gRNA position degree from 0 to 3. */
		get MARgRNAseq_degree() {
			return MARgRNAseq_degree;
		},
		/** Reports whether the submitted PAM matches the reference PAM. */
		get MARPAMseq() {
			return MARPAMseq;
		},
		/** Reports whether the submitted cut position matches the reference position. */
		get MARCutPos() {
			return MARCutPos;
		},
		/** Reports whether the submitted strand matches the reference strand. */
		get MARstrand() {
			return MARstrand;
		},
		/** Reports whether the target coordinate is inside the candidate's strand-specific window. */
		get correctNucleotideIncluded() {
			return correctNucleotideIncluded;
		},
		get MARF1primers() {
			return MARF1primers;
		},
		get MARR1primers() {
			return MARR1primers;
		},
		get current_gene() {
			return current_gene;
		},
		get benchling_gRNA_outputs() {
			return benchling_gRNA_outputs;
		},
		get gene_backgroundInfo() {
			return gene_backgroundInfo;
		},
		get possible_F1_primers() {
			return possible_F1_primers;
		},
		get possible_R1_primers() {
			return possible_R1_primers;
		},
		// Export setters for test setup
		__setTestState(state = {}) {
			if (state.correctNucleotideIncluded !== undefined)
				correctNucleotideIncluded = state.correctNucleotideIncluded;
			if (state.MARgRNAseq !== undefined) MARgRNAseq = state.MARgRNAseq;
			if (state.benchling_gRNA_outputs !== undefined) benchling_gRNA_outputs = state.benchling_gRNA_outputs;
			if (state.current_gene !== undefined) current_gene = state.current_gene;
			if (state.gene_backgroundInfo !== undefined) gene_backgroundInfo = state.gene_backgroundInfo;
			if (state.possible_gene !== undefined) possible_gene = state.possible_gene;
			if (state.MAROffTarget !== undefined) MAROffTarget = state.MAROffTarget;
			if (state.MAROffTarget_degree !== undefined) MAROffTarget_degree = state.MAROffTarget_degree;
			if (state.MARF1primers !== undefined) MARF1primers = state.MARF1primers;
			if (state.MARR1primers !== undefined) MARR1primers = state.MARR1primers;
			if (state.possible_F1_primers !== undefined) possible_F1_primers = state.possible_F1_primers;
			if (state.possible_R1_primers !== undefined) possible_R1_primers = state.possible_R1_primers;
			if (state.all_answers !== undefined) all_answers = state.all_answers;
			if (state.all_marks !== undefined) all_marks = state.all_marks;
		},
		// Reset state for clean tests
		__resetState() {
			resetMarkingState();
			all_answers = [];
			all_marks = [];
		},
	};
}
