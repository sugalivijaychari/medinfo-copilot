"""Parsing a label into sections, and finding a citation on the page."""
from app.labels import locate
from app.labels.headings import join_split_headings, major_heading, subsection_heading
from app.labels.model import Passage
from app.labels.parse import parse_label


def test_label_is_parsed_into_sections(sample_pdf):
    label = parse_label(sample_pdf, sample_pdf.name)
    assert (label.brand, label.generic, label.revised, label.structured) == (
        "ZENTRAVIA", "examplinib", "11/2026", True)
    by_number = {chunk.section_number: chunk for chunk in label.chunks}
    assert {"BW", "1", "2.2", "4", "5.1", "6.1", "7", "8.4", "12.3", "MG"} <= set(by_number)
    assert by_number["5.1"].section_title == "Warnings and Precautions › Hepatotoxicity"
    assert "rheumatoid arthritis" in label.indications


def test_highlights_and_contents_are_not_indexed(sample_pdf):
    label = parse_label(sample_pdf, sample_pdf.name)
    assert not any("These highlights do not include" in chunk.text for chunk in label.chunks)


def test_table_rows_and_sentences_are_not_headings():
    assert major_heading("4 CONTRAINDICATIONS", 3).number == "4"
    assert major_heading("10 MG TABLETS", 3) is None
    assert major_heading("2 DOSAGE AND ADMINISTRATION", 5) is None  # sections only move forward
    assert subsection_heading("5.2 Bleeding", 5).title == "Warnings and Precautions › Bleeding"
    assert subsection_heading("2.5 mg twice daily", 2) is None
    assert subsection_heading("2.5 Take with food.", 2) is None


def test_a_heading_split_over_lines_is_rejoined():
    lines = ["2.1", "Recommended Testing Prior to Initiation and During", "Treatment", "Body."]
    assert join_split_headings(lines) == [
        "2.1 Recommended Testing Prior to Initiation and During Treatment", "Body."]
    assert join_split_headings(["12", "tablets were counted"]) == ["12", "tablets were counted"]


def test_citation_range_maps_to_page_and_rectangles(sample_pdf):
    label = parse_label(sample_pdf, sample_pdf.name)
    chunk = next(chunk for chunk in label.chunks if chunk.section_number == "2.2")
    passage = Passage(1, label.document_id, label.brand, label.generic, chunk.section_number,
                      chunk.section_title, chunk.first_page, chunk.last_page, chunk.text, chunk.spans)
    start = chunk.text.index("7.5 mg once daily")
    page, rectangles = locate.citation_location(passage, start, start + 17)
    assert page == chunk.first_page and len(rectangles) == 1
    highlight = locate.find_quote(sample_pdf, page, chunk.text[:120])
    assert highlight.rectangles and highlight.width == 612 and not highlight.partial


def test_a_number_in_its_own_block_is_given_back_to_its_title():
    from app.labels.blocks import attach_stray_numbers
    from app.labels.model import TextBlock

    # As one real label emits it: the number, then the boxed warning from higher up the
    # page, then the title that shares the number's line.
    page = [
        TextBlock(2, (36, 237, 42, 247), ["1"]),
        TextBlock(2, (46, 56, 560, 200), ["WARNING: SEVERE EXACERBATIONS", "Text of the warning."]),
        TextBlock(2, (36, 237, 290, 284), ["INDICATIONS AND USAGE", "The product is indicated for an example."]),
    ]
    joined = attach_stray_numbers(page)
    assert [block.lines[0] for block in joined] == ["WARNING: SEVERE EXACERBATIONS", "1 INDICATIONS AND USAGE"]
    assert joined[1].lines[1] == "The product is indicated for an example."


def test_a_page_number_is_not_glued_to_the_text_beside_it():
    from app.labels.blocks import attach_stray_numbers
    from app.labels.model import TextBlock

    page = [
        TextBlock(5, (300, 750, 310, 760), ["12"]),
        TextBlock(5, (36, 750, 200, 760), ["EXAMPLE (examplinib) tablets"]),
        TextBlock(5, (36, 400, 60, 410), ["2.1"]),
        TextBlock(5, (70, 400, 300, 410), ["Timing of Administration"]),
    ]
    joined = attach_stray_numbers(page)
    assert [block.lines for block in joined] == [
        ["12"], ["EXAMPLE (examplinib) tablets"], ["2.1 Timing of Administration"]]


def test_a_subsection_number_with_spaces_around_its_dot_is_a_heading():
    lines = join_split_headings(["2 . 1", "Recommended Dosage", "Take 2 . 5 mg once daily."])
    assert lines == ["2.1 Recommended Dosage", "Take 2 . 5 mg once daily."]
    assert subsection_heading(lines[0], 2).number == "2.1"
