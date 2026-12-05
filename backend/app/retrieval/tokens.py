"""Turning text into the words BM25 matches on."""
import re

from ..labels.model import Passage

# A word of letters and digits, optionally joined by ".", "-" or "/": "cyp2c19", "2.5", "mg/kg".
WORD = re.compile(r"[a-z0-9]+(?:[.\-/][a-z0-9]+)*")
JOINING_CHARACTER = re.compile(r"[.\-/]")
# Common words that say nothing about which passage answers a question.
STOPWORDS = frozenset(
    "a an and are as at be by can do does for from has have how i if in is it its me my of on or "
    "that the their there these this to was what when which who will with you your should would "
    "about any been than then they them were".split()
)


def tokenize(text: str) -> list[str]:
    """Lower-case words without stopwords; a joined word also counts as its parts.

    >>> tokenize("Is a CYP2C19-inhibitor safe?")
    ['cyp2c19-inhibitor', 'cyp2c19', 'inhibitor', 'safe']
    """
    tokens: list[str] = []
    for word in WORD.findall(text.lower()):
        if word in STOPWORDS:
            continue
        tokens.append(word)
        if JOINING_CHARACTER.search(word):
            tokens.extend(part for part in JOINING_CHARACTER.split(word) if part and part not in STOPWORDS)
    return tokens


def text_for_indexing(product_name: str, section_title: str, text: str) -> str:
    """The passage prefixed with its product and section.

    A bare paragraph such as "Reduce the dose to 2.5 mg" becomes findable by drug and topic.
    """
    return f"{product_name} - {section_title or 'document'}\n{text}"


def passage_for_indexing(passage: Passage) -> str:
    return text_for_indexing(passage.product_name, passage.section_title, passage.text)
