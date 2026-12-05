"""The parts of each request that change from turn to turn."""
from typing import Any

from ..labels.model import Passage

INDICATION_CHARACTERS_PER_PRODUCT = 2500
CHARACTERS_KEPT_PER_EARLIER_TURN = 1200
EARLIER_TURNS_SHOWN_TO_TRIAGE = 6
CASE_NAMES = {"adverse_event": "Adverse event case", "mi_request": "Medical Information request",
              "product_complaint": "Product quality complaint"}


def catalog_text(documents: list[dict[str, Any]]) -> str:
    """Each loaded product with its approved indications, for recognising off-label questions."""
    if not documents:
        return "Product catalog: (no labels are loaded yet)"
    lines = ["Product catalog (approved labeling currently loaded):"]
    for document in documents:
        name = f"{document['brand']} ({document['generic']})" if document["generic"] else document["brand"]
        indications = " ".join(document["indications"].split())[:INDICATION_CHARACTERS_PER_PRODUCT]
        indications = indications or "(indications section not detected)"
        lines.append(f'\n<product name="{name}">\nApproved indications: {indications}\n</product>')
    return "\n".join(lines)


def triage_request(history: list[dict[str, str]], message: str) -> str:
    """The conversation as a transcript, so the classifier judges the last message in context."""
    earlier = "\n".join(f"{turn['role']}: {turn['content'][:CHARACTERS_KEPT_PER_EARLIER_TURN]}"
                        for turn in history[-EARLIER_TURNS_SHOWN_TO_TRIAGE:])
    return (f"<conversation_so_far>\n{earlier or '(none)'}\n</conversation_so_far>\n\n"
            f"<latest_message>\n{message}\n</latest_message>")


def turn_note(audience: str, triage: dict[str, Any], cases: list[dict[str, Any]],
              brands: list[str], excerpt_count: int) -> str:
    """What the intake step found, told to the answering model as a short system note."""
    adverse_event = triage["adverse_event"]
    lines = [
        f"Audience: {'healthcare professional' if audience == 'hcp' else 'patient or caregiver'}",
        f"Labels loaded: {', '.join(brands) or 'none'}",
        f"Intake result: intent={triage['intent']}; adverse_event={adverse_event['detected']}; "
        f"emergency={triage['emergency']}; product_quality_complaint={triage['product_quality_complaint']}",
        f"Label excerpts attached to this turn: {excerpt_count}",
    ]
    for case in cases:
        lines.append(f"{CASE_NAMES[case['kind']]} opened: {case['id']}")
        missing = case["payload"].get("missing")
        if missing:
            lines.append(f"Minimum reporting details still missing: {', '.join(missing)}")
    if triage["intent"] == "off_label" and triage["off_label_reason"]:
        lines.append(f"Why it is off-label: {triage['off_label_reason']}")
    return "\n".join(lines)


def document_block(passage: Passage) -> dict[str, Any]:
    """A label passage as a citable document. Its text is sent untouched, so the character
    positions Claude cites are positions in the stored passage."""
    section = f"Section {passage.section_number} {passage.section_title}".strip()
    return {
        "type": "document",
        "source": {"type": "text", "media_type": "text/plain", "data": passage.text},
        "title": f"{passage.product_name} - {section if passage.section_number else 'Document'}"
                 f" (page {passage.first_page})",
        "context": f"Excerpt from the FDA-approved labeling for {passage.product_name}.",
        "citations": {"enabled": True},
    }
