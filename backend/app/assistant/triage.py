"""Intake triage: Claude classifies each message and extracts any safety information.

The result is structured output validated against the models below, so the routing code that
follows works with typed fields, not with free text.
"""
from typing import Any, Literal

from pydantic import BaseModel

from .. import config
from .claude import AssistantUnavailable, client
from .messages import catalog_text, triage_request
from .prompts import TRIAGE_SYSTEM

MAX_TOKENS = 16000


class AdverseEvent(BaseModel):
    detected: bool
    suspect_product: str
    event_description: str
    event_terms: list[str]
    patient_identifiable: bool
    patient_details: str
    reporter_type: Literal["patient", "caregiver", "healthcare_professional", "other", "unknown"]
    reporter_identifiable: bool
    seriousness: Literal["serious", "non_serious", "unknown"]
    seriousness_criteria: list[str]
    onset: str
    outcome: str


class Triage(BaseModel):
    intent: Literal["label_question", "off_label", "out_of_scope", "chitchat"]
    products: list[str]
    search_query: str
    off_label_reason: str
    adverse_event: AdverseEvent
    product_quality_complaint: bool
    emergency: bool
    rationale: str


def brands_named(names: list[str], documents: list[dict[str, Any]]) -> list[str]:
    """The library's brand names for whatever product names the model returned.

    >>> brands_named(["apixaban"], [{"brand": "ELIQUIS", "generic": "apixaban"}])
    ['ELIQUIS']
    """
    lowered = [name.lower() for name in names if name.strip()]
    brands: list[str] = []
    for document in documents:
        known = [document["brand"].lower(), document["generic"].lower()]
        if any(key and (key in name or name in key) for name in lowered for key in known):
            brands.append(document["brand"])
    return brands


async def triage_message(message: str, history: list[dict[str, str]],
                         documents: list[dict[str, Any]]) -> Triage:
    """Classify the latest message. The product catalog sits in the cached system prompt."""
    response = await client().messages.parse(
        model=config.MODEL,
        max_tokens=MAX_TOKENS,
        system=[{
            "type": "text",
            "text": TRIAGE_SYSTEM + "\n" + catalog_text(documents),
            "cache_control": {"type": "ephemeral"},
        }],
        messages=[{"role": "user", "content": triage_request(history, message)}],
        output_format=Triage,
        output_config={"effort": config.TRIAGE_EFFORT},
    )
    if response.stop_reason == "refusal" or response.parsed_output is None:
        raise AssistantUnavailable(
            "The model declined to screen this message, so it was not answered. "
            "Please contact Medical Information directly.")
    triage = response.parsed_output
    return triage.model_copy(update={"products": brands_named(triage.products, documents)})
