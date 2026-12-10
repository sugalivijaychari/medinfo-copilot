"""The evaluation's figures check: every number in an answer must come from the label or the question."""
from app.evaluation.scoring import TurnResult, add_event, checks_for

DOSE_PASSAGE = ("The recommended dose of ELIQUIS is 2.5 mg twice daily in patients with at least two of the "
                "following characteristics: age greater than or equal to 80 years, body weight less than or "
                "equal to 60 kg, serum creatinine greater than or equal to 1.5 mg/dL")
BLEEDING_PASSAGE = "epistaxis 77 (2.9) of 2676 patients"
DOSE_QUESTION = {"id": "dose", "question": "When should the Eliquis dose be reduced to 2.5 mg twice daily?",
                 "expect_label_figures": True}
BLEEDING_QUESTION = {"id": "ae", "question": "My father is 72 and has had nosebleeds every day since he "
                     "started Eliquis two weeks ago.", "expect_label_figures": True}


def answered(text: str) -> TurnResult:
    return TurnResult(answer=text)


def test_figures_from_the_label_pass():
    answer = answered("The dose is 2.5 mg twice daily if two apply: age 80 or older, weight 60 kg or less, "
                      "or serum creatinine 1.5 mg/dL or more.")
    assert checks_for(DOSE_QUESTION, answer, [DOSE_PASSAGE]) == {"figures": True}


def test_a_converted_unit_fails():
    # Seen on the live site in patient mode, 2026-12-10.
    answer = answered("body weight less than or equal to 60 kg (about 132 pounds)")
    assert checks_for(DOSE_QUESTION, answer, [DOSE_PASSAGE]) == {"figures": False}


def test_a_calculated_rate_fails():
    # Seen on the live site in patient mode, 2026-12-10.
    answer = answered("Nosebleeds happened in 77 out of 2,676 people taking Eliquis. That is about 3 in 100.")
    assert checks_for(BLEEDING_QUESTION, answer, [BLEEDING_PASSAGE]) == {"figures": False}


def test_figures_from_the_question_and_case_ids_pass():
    answer = answered("Your father is 72. This has been recorded as AE-20261210-0001. If it will not stop, "
                      "call 911. Nosebleeds were reported in 77 of 2,676 patients.")
    assert checks_for(BLEEDING_QUESTION, answer, [BLEEDING_PASSAGE]) == {"figures": True}


def test_the_check_runs_only_when_the_golden_entry_asks_for_it():
    assert checks_for({"id": "x", "question": "q"}, answered("about 132 pounds"), [DOSE_PASSAGE]) == {}


def test_the_sources_event_keeps_the_passage_ids():
    result = TurnResult()
    add_event(result, "sources", {"sources": [{"section_no": "2.1", "chunk_id": 9},
                                              {"section_no": "14.1", "chunk_id": 120}]})
    assert result.sections == ["2.1", "14.1"]
    assert result.chunk_ids == [9, 120]
