"""Search over the stored passages."""
from app.retrieval.index import index
from app.retrieval.tokens import tokenize
from app.store import documents


def test_tokens_drop_stopwords_and_split_joined_words():
    assert tokenize("What is the dose with a CYP3A4-inhibitor?") == [
        "dose", "cyp3a4-inhibitor", "cyp3a4", "inhibitor"]


def test_search_finds_the_section_that_answers(sample_document):
    best = index.search("ketoconazole interaction")[0]
    assert best.passage.section_number == "7" and best.lexical_rank == 1


def test_search_can_be_limited_to_a_section_or_label(sample_document):
    indications = index.search("indications and usage", major_section="1", limit=4)
    assert indications and {ranked.passage.section_number for ranked in indications} == {"1"}
    assert index.search("ketoconazole", document_ids=["no-such-label"]) == []


def test_the_index_reloads_only_when_another_copy_changed_the_library(sample_document, monkeypatch):
    index.reload()
    reloads = []
    monkeypatch.setattr(index, "reload", lambda: reloads.append("reloaded"))
    index.refresh()
    assert reloads == []  # nothing changed since this copy read the library
    monkeypatch.setattr(documents, "library_version", lambda: (99, "a label added elsewhere"))
    index.refresh()
    assert reloads == ["reloaded"]
