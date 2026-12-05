"""Which cases a triage result opens."""
from app import routing
from app.assistant.triage import AdverseEvent, Triage, brands_named
from app.retrieval.index import index
from app.store import cases

NO_EVENT = AdverseEvent(
    detected=False, suspect_product="", event_description="", event_terms=[],
    patient_identifiable=False, patient_details="", reporter_type="unknown",
    reporter_identifiable=False, seriousness="unknown", seriousness_criteria=[], onset="", outcome="")


def triage(**changes) -> Triage:
    base = Triage(intent="label_question", products=["ZENTRAVIA"], search_query="", off_label_reason="",
                  adverse_event=NO_EVENT, product_quality_complaint=False, emergency=False, rationale="")
    return base.model_copy(update=changes)


def test_a_plain_question_opens_nothing(sample_document):
    assert routing.open_cases(triage(), "What is the dose?", "hcp", "test", []) == []


def test_a_serious_event_opens_a_valid_case_with_a_label_check(sample_document):
    event = NO_EVENT.model_copy(update={
        "detected": True, "suspect_product": "ZENTRAVIA", "event_description": "rash",
        "event_terms": ["rash", "vertigo"], "patient_identifiable": True,
        "reporter_identifiable": True, "seriousness": "serious"})
    opened = routing.open_cases(triage(adverse_event=event), "My mother had a rash.", "patient",
                                "test", index.passages)
    assert [case["kind"] for case in opened] == ["adverse_event"] and opened[0]["id"].startswith("AE-")
    payload = opened[0]["payload"]
    assert payload["valid_case"] and "15-calendar-day" in payload["reporting_note"]
    mentions = {mention["term"]: mention["sections"] for mention in payload["label_mentions"]}
    assert mentions["rash"] and mentions["vertigo"] == []
    assert cases.update_case(opened[0]["id"], "submitted", "reviewed")["status"] == "submitted"


def test_missing_details_are_listed():
    event = NO_EVENT.model_copy(update={"detected": True, "event_terms": ["nausea"]})
    payload = routing.adverse_event_payload(triage(products=[], adverse_event=event), [])
    assert not payload["valid_case"]
    assert payload["missing"] == [
        "an identifiable patient", "an identifiable reporter", "the suspect product"]


def test_off_label_and_complaint_each_open_their_own_case(sample_document):
    result = triage(intent="off_label", off_label_reason="migraine is not an approved use",
                    product_quality_complaint=True)
    kinds = [case["kind"] for case in routing.open_cases(result, "question", "hcp", "test", [])]
    assert kinds == ["mi_request", "product_complaint"]


def test_generic_names_resolve_to_the_library_brand():
    library = [{"brand": "ELIQUIS", "generic": "apixaban"}, {"brand": "OPDIVO", "generic": "nivolumab"}]
    assert brands_named(["Apixaban"], library) == ["ELIQUIS"]
    assert brands_named(["aspirin"], library) == []
