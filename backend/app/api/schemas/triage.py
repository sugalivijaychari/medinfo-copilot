"""The triage result as the API reports it: the model's own fields, each one described.

The descriptions live here and not on `assistant.triage.Triage`, because that model is also the
output format sent to Claude, where adding a description would change the prompt.
"""
from typing import Any

from pydantic import BaseModel, Field, create_model

from ...assistant.triage import AdverseEvent, Triage


def described(model: type[BaseModel], name: str, summary: str, descriptions: dict[str, str],
              **replaced: Any) -> type[BaseModel]:
    """A copy of `model` under a new name in which every field carries a description.

    A field with no entry in `descriptions` is an error, so a field added to the original cannot
    reach the API reference undocumented. `replaced` swaps a field's type, for a nested model.
    """
    fields: dict[str, Any] = {
        field: (replaced.get(field, info.annotation), Field(description=descriptions[field]))
        for field, info in model.model_fields.items()
    }
    return create_model(name, __doc__=summary, **fields)


AdverseEventReport = described(
    AdverseEvent, "AdverseEventReport",
    "What triage extracted about a described side effect. Text is empty, and lists are empty, "
    "for anything the message did not state.",
    {
        "detected": "True when the message describes something that happened to a specific person who "
                    "took a product. A general question about side effects is not an adverse event.",
        "suspect_product": "The product the person was taking, as the message names it.",
        "event_description": "What happened, in the message's own terms.",
        "event_terms": "A short clinical term for each event.",
        "patient_identifiable": "True when the message gives any descriptor of a specific patient: an age, "
                                "a sex, initials, a relationship such as \"my father\", or \"I\".",
        "patient_details": "The descriptors of the patient that were given.",
        "reporter_type": "Who is reporting.",
        "reporter_identifiable": "True when it is known who is reporting.",
        "seriousness": "`serious` when the event led to death, was life-threatening, needed or prolonged a "
                       "hospital stay, caused lasting disability or a congenital anomaly, or is otherwise "
                       "medically important.",
        "seriousness_criteria": "Which of those criteria apply.",
        "onset": "When the event started, if stated.",
        "outcome": "How the event turned out, if stated.",
    })

TriageResult = described(
    Triage, "TriageResult",
    "How one message was classified before anything was answered. Routing in code acts on these "
    "fields; the answering model does not decide them.",
    {
        "intent": "`label_question`: answerable from approved labeling. `off_label`: about a use outside "
                  "the approved indications, so it goes to Medical Information. `out_of_scope`: about a "
                  "product that is not in the library, a personal treatment decision, or something "
                  "unrelated. `chitchat`: a greeting, thanks, or a question about the assistant itself.",
        "products": "Brand names from the label library that the message concerns.",
        "search_query": "The standalone query used to search the labels, with follow-up references "
                        "resolved from the conversation.",
        "off_label_reason": "Why the question falls outside the approved labeling; empty unless the "
                            "intent is `off_label`.",
        "adverse_event": "Safety information extracted from the message.",
        "product_quality_complaint": "True when the message reports a defect in the product itself, "
                                     "such as damaged packaging.",
        "emergency": "True when the message suggests someone may be in immediate danger. The answer then "
                     "starts by telling the person to get emergency help.",
        "rationale": "One sentence a compliance reviewer can read to understand the classification.",
    },
    adverse_event=AdverseEventReport)
