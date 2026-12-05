"""Recognising the headings of a US prescribing information document.

FDA's "PLR" format fixes the 17 numbered sections of the Full Prescribing Information, so a
heading can be told apart from a table row or a sentence that happens to start with a number.
"""
import re
from dataclasses import dataclass

from .model import Section
from .text import normalize

PLR_SECTIONS = {
    1: "Indications and Usage",
    2: "Dosage and Administration",
    3: "Dosage Forms and Strengths",
    4: "Contraindications",
    5: "Warnings and Precautions",
    6: "Adverse Reactions",
    7: "Drug Interactions",
    8: "Use in Specific Populations",
    9: "Drug Abuse and Dependence",
    10: "Overdosage",
    11: "Description",
    12: "Clinical Pharmacology",
    13: "Nonclinical Toxicology",
    14: "Clinical Studies",
    15: "References",
    16: "How Supplied/Storage and Handling",
    17: "Patient Counseling Information",
}
# Patient leaflets that follow section 17, by their heading line.
PATIENT_PARTS = {
    "MEDICATION GUIDE": Section(99, "MG", "Medication Guide"),
    "PATIENT INFORMATION": Section(99, "PPI", "Patient Information"),
    "INSTRUCTIONS FOR USE": Section(99, "IFU", "Instructions for Use"),
}
BOXED_WARNING = Section(0, "BW", "Boxed Warning")
BODY_MARKER = "FULL PRESCRIBING INFORMATION"
CONTENTS_MARKER = "FULL PRESCRIBING INFORMATION: CONTENTS"

# "5 WARNINGS AND PRECAUTIONS": a section number, then a title in capitals.
MAJOR_HEADING = re.compile(r"^(\d{1,2})\s+([A-Z][A-Z0-9 ,/&\-():']{3,})$")
# "5.2 Bleeding": major.minor, then a title that starts with a capital.
SUBSECTION_HEADING = re.compile(r"^(\d{1,2})\.(\d{1,2})\s+([A-Z].{2,140})$")
# A line that is only a section number: "2" or "2.1".
SECTION_NUMBER_ALONE = re.compile(r"^\d{1,2}(\.\d{1,2})?$")
# Some labels typeset a subsection number with thin spaces around the dot, which read as
# "2 . 1" once whitespace is normalised. Only at the start of a line, where headings are.
SPACED_SECTION_NUMBER = re.compile(r"^(\d{1,2}) \. (\d{1,2})(?= |$)")

LETTERS_THAT_MUST_MATCH_THE_REAL_TITLE = 6
LONGEST_SUBSECTION_TITLE_IN_WORDS = 18
# A title ending in one of these words continues on the next line.
WORDS_THAT_CANNOT_END_A_TITLE = {"and", "or", "of", "with", "in", "for", "to", "the", "during",
                                 "a", "an", "on", "from", "by"}


@dataclass(frozen=True)
class Heading:
    section: Section
    is_also_text: bool = False  # the boxed warning's title line is part of the warning


def major_heading(line: str, current_major: int) -> Section | None:
    """The section a line such as "4 CONTRAINDICATIONS" opens, if it is a real heading."""
    match = MAJOR_HEADING.match(line)
    if not match:
        return None
    number = int(match.group(1))
    real_title = PLR_SECTIONS.get(number)
    if not real_title or number <= current_major:
        return None
    # "10 MG TABLETS" is a table row, not section 10: the title must start like the real one.
    compared = LETTERS_THAT_MUST_MATCH_THE_REAL_TITLE
    if normalize(match.group(2)).upper()[:compared] != real_title.upper()[:compared]:
        return None
    return Section(number, str(number), real_title)


def subsection_heading(line: str, current_major: int) -> Section | None:
    """The subsection a line such as "5.2 Bleeding" opens. "2.5 mg twice daily." is not one."""
    match = SUBSECTION_HEADING.match(line)
    if not match or int(match.group(1)) != current_major:
        return None
    title = normalize(match.group(3))
    if title.endswith(".") or len(title.split()) > LONGEST_SUBSECTION_TITLE_IN_WORDS:
        return None
    number = f"{match.group(1)}.{match.group(2)}"
    return Section(current_major, number, f"{PLR_SECTIONS[current_major]} › {title}")


def heading_at(line: str, current: Section) -> Heading | None:
    """The heading this line is, given the section we are in, or None for ordinary text."""
    upper = line.upper()
    if current.major == 0 and current.number != "BW" and upper.startswith("WARNING:"):
        return Heading(BOXED_WARNING, is_also_text=True)
    major = major_heading(line, current.major)
    if major:
        return Heading(major)
    if 0 < current.major <= 17:
        subsection = subsection_heading(line, current.major)
        if subsection:
            return Heading(subsection)
    if 16 <= current.major <= 17 and upper in PATIENT_PARTS:
        return Heading(PATIENT_PARTS[upper])
    return None


def close_up_section_number(line: str) -> str:
    """A subsection number written with spaces around its dot, written without them.

    >>> close_up_section_number("2 . 1 Recommended Dosage")
    '2.1 Recommended Dosage'
    >>> close_up_section_number("Take 2 . 5 mg")
    'Take 2 . 5 mg'
    """
    return SPACED_SECTION_NUMBER.sub(r"\1.\2", line)


def is_title_for(number: str, first_line: str) -> bool:
    """Whether a line could be the title that belongs to a section number standing alone.

    A whole-number section must be followed by its real title, which keeps a page number
    from being glued onto whatever text shares its line. A subsection title only has to
    start with a capital letter.
    """
    if "." in number:
        return first_line[:1].isupper()
    return major_heading(f"{number} {first_line}", 0) is not None


def join_split_headings(lines: list[str]) -> list[str]:
    """Rejoin headings typeset as number, tab, title, which read as separate lines.

    >>> join_split_headings(["2.1", "Recommended Dosage", "Take one tablet."])
    ['2.1 Recommended Dosage', 'Take one tablet.']
    >>> join_split_headings(["2 . 1", "Recommended Dosage"])
    ['2.1 Recommended Dosage']
    """
    lines = [close_up_section_number(line) for line in lines]
    joined: list[str] = []
    position = 0
    while position < len(lines):
        line = lines[position]
        has_title_next = position + 1 < len(lines) and lines[position + 1][:1].isupper()
        if SECTION_NUMBER_ALONE.match(line) and has_title_next:
            is_subsection = "." in line
            line = f"{line} {lines[position + 1]}"
            position += 1
            title_continues = line.split()[-1].lower() in WORDS_THAT_CANNOT_END_A_TITLE
            if is_subsection and title_continues and position + 1 < len(lines):
                line = f"{line} {lines[position + 1]}"
                position += 1
        joined.append(line)
        position += 1
    return joined
