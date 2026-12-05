"""Compliance routing: what the triage result obliges us to open for human review.

This is ordinary code on purpose. An adverse event is captured because a rule says so, not
because a model chose to, and the decision can be tested and audited.
"""
from typing import Any

from .assistant.triage import AdverseEvent, Triage
from .labels.model import Passage
from .store import cases

# The four things a report needs before it counts as a valid adverse event case.
MINIMUM_CRITERIA = {
    "patient": "an identifiable patient",
    "reporter": "an identifiable reporter",
    "suspect_product": "the suspect product",
    "event": "a description of the event",
}
# Label parts that describe known risks: Boxed Warning, Warnings and Precautions, Adverse Reactions.
SECTIONS_THAT_LIST_KNOWN_EVENTS = {"BW", "5", "6"}
SHORTEST_TERM_MATCHED = 4  # characters; shorter terms match inside unrelated words
SECTIONS_SHOWN_PER_TERM = 4
SERIOUS_NOTE = ("Serious: candidate for 15-calendar-day expedited reporting if unexpected "
                "(21 CFR 314.80 / 600.80). Medical review required.")
NOT_SERIOUS_NOTE = "Not flagged serious by intake. Medical review required to confirm."


def criteria_met(adverse_event: AdverseEvent, products: list[str]) -> dict[str, bool]:
    return {
        "patient": adverse_event.patient_identifiable,
        "reporter": adverse_event.reporter_identifiable,
        "suspect_product": bool(adverse_event.suspect_product or products),
        "event": bool(adverse_event.event_description or adverse_event.event_terms),
    }


def label_mentions(terms: list[str], passages: list[Passage]) -> list[dict[str, Any]]:
    """For each event term, the risk sections of the label whose text contains it.

    A first, automated look at whether the event is already described in the label. It is a
    plain text match, shown to the reviewer as such; a person decides expectedness.
    """
    risk_passages = [p for p in passages if p.major_section in SECTIONS_THAT_LIST_KNOWN_EVENTS]
    mentions = []
    for term in terms:
        wanted = term.lower().strip()
        if len(wanted) < SHORTEST_TERM_MATCHED:
            continue
        sections: list[str] = []
        for passage in risk_passages:
            name = f"{passage.brand} §{passage.section_number} {passage.section_title}"
            if wanted in passage.text.lower() and name not in sections:
                sections.append(name)
        mentions.append({"term": term, "sections": sections[:SECTIONS_SHOWN_PER_TERM]})
    return mentions


def adverse_event_payload(triage: Triage, product_passages: list[Passage]) -> dict[str, Any]:
    """Everything a safety reviewer sees on an adverse event case."""
    adverse_event = triage.adverse_event
    criteria = criteria_met(adverse_event, triage.products)
    missing = [MINIMUM_CRITERIA[name] for name, met in criteria.items() if not met]
    return {
        **adverse_event.model_dump(),
        "criteria": criteria,
        "valid_case": not missing,
        "missing": missing,
        "emergency": triage.emergency,
        "label_mentions": label_mentions(adverse_event.event_terms, product_passages),
        "reporting_note": SERIOUS_NOTE if adverse_event.seriousness == "serious" else NOT_SERIOUS_NOTE,
    }


def open_cases(triage: Triage, message: str, audience: str, conversation_id: str,
               product_passages: list[Passage]) -> list[dict[str, Any]]:
    """Open one case for each obligation the message creates, and return them."""
    products = ", ".join(triage.products)
    opened = []
    if triage.adverse_event.detected:
        opened.append(cases.create_case(
            "adverse_event", triage.adverse_event.suspect_product or products, audience,
            conversation_id, message, adverse_event_payload(triage, product_passages)))
    if triage.intent == "off_label":
        opened.append(cases.create_case(
            "mi_request", products, audience, conversation_id, message,
            {"question": message, "reason": triage.off_label_reason}))
    if triage.product_quality_complaint:
        opened.append(cases.create_case(
            "product_complaint", products, audience, conversation_id, message, {"description": message}))
    return opened
