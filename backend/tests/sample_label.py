"""A FICTIONAL prescribing-information PDF in the FDA layout, written for the tests.

"ZENTRAVIA (examplinib)" does not exist. The file lets parsing, retrieval and citation
highlighting be tested without any real product or network access. It is never loaded into
the application's library.
"""
from pathlib import Path

import pymupdf

PAGE_MARGIN = 54  # points

FULL_PRESCRIBING_INFORMATION = [
    ("WARNING: HEPATOTOXICITY", None, [
        "ZENTRAVIA can cause severe hepatotoxicity. Obtain liver function tests before starting "
        "ZENTRAVIA, every 2 weeks for the first 3 months, and monthly thereafter. Interrupt, reduce "
        "the dose, or permanently discontinue ZENTRAVIA based on severity [see Dosage and "
        "Administration (2.3) and Warnings and Precautions (5.1)].",
    ]),
    ("1 INDICATIONS AND USAGE", None, [
        "ZENTRAVIA is a kinase inhibitor indicated for the treatment of adult patients with "
        "moderately to severely active rheumatoid arthritis who have had an inadequate response or "
        "intolerance to one or more TNF blockers.",
        "Limitations of Use: Use of ZENTRAVIA in combination with other kinase inhibitors, biologic "
        "DMARDs, or with potent immunosuppressants such as azathioprine and cyclosporine is not "
        "recommended.",
    ]),
    ("2 DOSAGE AND ADMINISTRATION", None, []),
    (None, "2.1 Recommended Dosage", [
        "The recommended dosage of ZENTRAVIA is 15 mg taken orally once daily, with or without food. "
        "Swallow tablets whole. Do not split, crush, or chew.",
        "If a dose is missed, take it as soon as possible on the same day. Do not take two doses on "
        "the same day to make up for a missed dose.",
    ]),
    (None, "2.2 Dosage in Renal Impairment", [
        "In patients with severe renal impairment (creatinine clearance 15 to less than 30 mL/min), "
        "the recommended dosage of ZENTRAVIA is 7.5 mg once daily. ZENTRAVIA has not been studied in "
        "patients with end-stage renal disease and its use is not recommended in these patients.",
    ]),
    (None, "2.3 Dosage Modifications for Adverse Reactions", [
        "Interrupt ZENTRAVIA if ALT or AST rises above 3 times the upper limit of normal (ULN). "
        "Resume at 7.5 mg once daily when ALT and AST return to less than 1.5 times ULN. Permanently "
        "discontinue ZENTRAVIA if ALT or AST exceeds 8 times ULN, or exceeds 3 times ULN with total "
        "bilirubin above 2 times ULN.",
        "Interrupt ZENTRAVIA if the absolute neutrophil count falls below 1000 cells/mm3 or if a "
        "serious infection develops, until the infection is controlled.",
    ]),
    ("3 DOSAGE FORMS AND STRENGTHS", None, [
        "Tablets: 7.5 mg, yellow, round, film-coated, debossed with ZV 7 on one side. Tablets: 15 mg, "
        "blue, oval, film-coated, debossed with ZV 15 on one side.",
    ]),
    ("4 CONTRAINDICATIONS", None, [
        "ZENTRAVIA is contraindicated in patients with severe hepatic impairment (Child-Pugh C) and "
        "in patients with a history of serious hypersensitivity to examplinib or any component of "
        "ZENTRAVIA. Concomitant use with strong CYP3A4 inducers such as rifampin is contraindicated.",
    ]),
    ("5 WARNINGS AND PRECAUTIONS", None, []),
    (None, "5.1 Hepatotoxicity", [
        "In clinical trials, ALT elevations greater than 3 times ULN occurred in 6.2% of patients "
        "treated with ZENTRAVIA 15 mg compared with 1.1% of patients who received placebo. Two cases "
        "of drug-induced liver injury meeting Hy's law criteria were reported. Monitor liver function "
        "tests at baseline, every 2 weeks for the first 3 months, and monthly thereafter.",
    ]),
    (None, "5.2 Serious Infections", [
        "Serious and sometimes fatal infections, including pneumonia, herpes zoster and urinary tract "
        "infection, have been reported in patients receiving ZENTRAVIA. Avoid use in patients with an "
        "active, serious infection. Test for latent tuberculosis before starting ZENTRAVIA.",
    ]),
    (None, "5.3 Embryo-Fetal Toxicity", [
        "Based on findings in animal studies, ZENTRAVIA may cause fetal harm when administered to a "
        "pregnant woman. Advise females of reproductive potential to use effective contraception "
        "during treatment and for 4 weeks after the final dose.",
    ]),
    ("6 ADVERSE REACTIONS", None, []),
    (None, "6.1 Clinical Trials Experience", [
        "The most common adverse reactions (incidence at least 5% and greater than placebo) were "
        "upper respiratory tract infection (14%), nausea (11%), headache (9%), increased ALT (8%), "
        "diarrhea (7%) and rash (5%).",
        "Serious adverse reactions occurred in 4.8% of patients; the most frequent were pneumonia "
        "(1.2%) and herpes zoster (0.9%).",
    ]),
    ("7 DRUG INTERACTIONS", None, [
        "Strong CYP3A4 inhibitors (for example ketoconazole, clarithromycin) increase examplinib "
        "exposure approximately 2-fold. Reduce the ZENTRAVIA dosage to 7.5 mg once daily when used "
        "with a strong CYP3A4 inhibitor. Strong CYP3A4 inducers decrease examplinib exposure by 70% "
        "and concomitant use is contraindicated.",
    ]),
    ("8 USE IN SPECIFIC POPULATIONS", None, []),
    (None, "8.1 Pregnancy", [
        "There are no adequate data on ZENTRAVIA use in pregnant women. In animal reproduction "
        "studies, oral administration of examplinib to pregnant rats caused skeletal malformations "
        "at exposures 3 times the human exposure at the recommended dose.",
    ]),
    (None, "8.4 Pediatric Use", [
        "The safety and effectiveness of ZENTRAVIA in pediatric patients have not been established.",
    ]),
    (None, "8.5 Geriatric Use", [
        "Of the 1,840 patients in clinical studies of ZENTRAVIA, 22% were 65 years of age and older. "
        "A higher frequency of serious infections was observed in patients 65 years and older.",
    ]),
    ("10 OVERDOSAGE", None, [
        "There is no specific antidote for overdose with ZENTRAVIA. In case of overdose, monitor the "
        "patient for signs and symptoms of adverse reactions and provide supportive treatment. "
        "Examplinib is not expected to be removed by hemodialysis.",
    ]),
    ("12 CLINICAL PHARMACOLOGY", None, []),
    (None, "12.3 Pharmacokinetics", [
        "Peak plasma concentrations are reached approximately 2 hours after oral dosing. The mean "
        "terminal elimination half-life is 11 hours. Examplinib is metabolized primarily by CYP3A4.",
    ]),
    ("14 CLINICAL STUDIES", None, [
        "In Study RA-1, a 24-week randomized, double-blind, placebo-controlled trial in 612 patients, "
        "ACR20 response at Week 12 was achieved by 64% of patients receiving ZENTRAVIA 15 mg once "
        "daily compared with 31% of patients receiving placebo.",
    ]),
    ("16 HOW SUPPLIED/STORAGE AND HANDLING", None, [
        "ZENTRAVIA 15 mg tablets are supplied in bottles of 30. Store at 20 C to 25 C (68 F to 77 F); "
        "excursions permitted between 15 C and 30 C. Keep the bottle tightly closed and protect from "
        "moisture.",
    ]),
    ("17 PATIENT COUNSELING INFORMATION", None, [
        "Advise the patient to read the FDA-approved patient labeling (Medication Guide). Inform "
        "patients of the risk of liver problems and the need for regular blood tests.",
    ]),
]

MEDICATION_GUIDE = [
    "What is the most important information I should know about ZENTRAVIA? ZENTRAVIA can cause "
    "serious liver problems. Your healthcare provider will do blood tests to check your liver before "
    "you start and while you take ZENTRAVIA. Call your healthcare provider right away if you have "
    "yellowing of your skin or eyes, dark urine, or pain on the right side of your stomach area.",
    "How should I take ZENTRAVIA? Take ZENTRAVIA 1 time each day, with or without food. Swallow "
    "the tablet whole. If you miss a dose, take it as soon as you remember on the same day.",
    "What are the possible side effects of ZENTRAVIA? The most common side effects include cold "
    "symptoms, nausea, headache, diarrhea and rash. Tell your healthcare provider about any side "
    "effect that bothers you or does not go away.",
]


def build_html() -> str:
    css = ("<style>body{font-family:sans-serif;font-size:10pt;line-height:1.35}"
           "h1{font-size:12pt}h2{font-size:11pt;margin-top:10pt}h3{font-size:10pt;margin-top:8pt}"
           "p{margin:0 0 6pt 0}.pb{page-break-before:always}</style>")
    html = [css]
    html.append("<h1>HIGHLIGHTS OF PRESCRIBING INFORMATION</h1>")
    html.append("<p>These highlights do not include all the information needed to use ZENTRAVIA safely "
               "and effectively. See full prescribing information for ZENTRAVIA.</p>")
    html.append("<p>ZENTRAVIA (examplinib) tablets, for oral use</p>")
    html.append("<p>FICTIONAL SAMPLE LABEL FOR SOFTWARE TESTING. NOT A REAL MEDICINE.</p>")
    html.append("<p>Revised: 11/2026</p>")
    html.append("<h2 class='pb'>FULL PRESCRIBING INFORMATION: CONTENTS*</h2>")
    for major, subsection, _paragraphs in FULL_PRESCRIBING_INFORMATION:
        html.append(f"<p>{major or subsection}</p>")
    html.append("<h2 class='pb'>FULL PRESCRIBING INFORMATION</h2>")
    for major, subsection, paragraphs in FULL_PRESCRIBING_INFORMATION:
        html.append(f"<h2>{major}</h2>" if major else f"<h3>{subsection}</h3>")
        html.extend(f"<p>{paragraph}</p>" for paragraph in paragraphs)
    html.append("<h2 class='pb'>MEDICATION GUIDE</h2>")
    html.extend(f"<p>{paragraph}</p>" for paragraph in MEDICATION_GUIDE)
    return "".join(html)


def write_sample_label(path: Path) -> Path:
    """Lay the HTML out on Letter pages and save it as a PDF."""
    story = pymupdf.Story(html=build_html())
    writer = pymupdf.DocumentWriter(str(path))
    page = pymupdf.paper_rect("letter")
    printable = page + (PAGE_MARGIN, PAGE_MARGIN, -PAGE_MARGIN, -PAGE_MARGIN)
    more_to_place = 1
    while more_to_place:
        device = writer.begin_page(page)
        more_to_place, _filled = story.place(printable)
        story.draw(device)
        writer.end_page()
    writer.close()
    return path
