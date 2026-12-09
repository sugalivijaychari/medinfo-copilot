"""Label PDFs and uploads on AWS, against a stand-in for the S3 bucket. No network."""
from pathlib import Path

import pytest
from botocore.exceptions import ClientError

from app import config
from app.store import files

BUCKET = "medinfo-labels-test"


class FakeBucket:
    """Answers the few S3 calls the store makes, keeping objects in memory."""

    def __init__(self) -> None:
        self.objects: dict[str, bytes] = {}
        self.forms: list[dict] = []
        self.downloads = 0

    def generate_presigned_post(self, bucket, key, Fields, Conditions, ExpiresIn):  # noqa: N803 (boto3)
        self.forms.append({"bucket": bucket, "key": key, "conditions": Conditions, "seconds": ExpiresIn})
        return {"url": f"https://{bucket}.s3.ap-south-1.amazonaws.com/",
                "fields": {**Fields, "key": key, "policy": "signed"}}

    def upload_file(self, filename, bucket, key, ExtraArgs):  # noqa: N803
        assert bucket == BUCKET and ExtraArgs == {"ContentType": "application/pdf"}
        self.objects[key] = Path(filename).read_bytes()

    def download_file(self, bucket, key, filename):
        if key not in self.objects:
            raise ClientError({"Error": {"Code": "404", "Message": "Not Found"}}, "HeadObject")
        self.downloads += 1
        Path(filename).write_bytes(self.objects[key])

    def delete_object(self, Bucket, Key):  # noqa: N803
        self.objects.pop(Key, None)


@pytest.fixture
def bucket(tmp_path, monkeypatch) -> FakeBucket:
    """The store as it runs on AWS, with an empty /tmp of its own."""
    fake = FakeBucket()
    monkeypatch.setattr(config, "LABEL_BUCKET", BUCKET)
    monkeypatch.setattr(config, "PDF_DIRECTORY", tmp_path)
    monkeypatch.setattr(files, "_bucket", lambda: fake)
    return fake


def test_a_signed_form_takes_one_pdf_within_the_limit_for_ten_minutes(bucket):
    target = files.new_upload()
    form = bucket.forms[-1]
    assert files.is_upload_id(target["upload_id"]) and target["url"].startswith(f"https://{BUCKET}.s3.")
    assert form["key"] == f"uploads/{target['upload_id']}.pdf" and form["seconds"] == 600
    assert ["content-length-range", 1, config.MAX_UPLOAD_MEGABYTES * 1024 * 1024] in form["conditions"]
    assert {"Content-Type": "application/pdf"} in form["conditions"]


def test_an_upload_is_taken_out_of_the_bucket_once(bucket):
    upload_id = files.new_upload()["upload_id"]
    assert files.take_upload(upload_id) is None  # nothing was sent yet
    bucket.objects[f"uploads/{upload_id}.pdf"] = b"%PDF-1.7 a label"
    taken = files.take_upload(upload_id)
    assert taken is not None and taken.read_bytes() == b"%PDF-1.7 a label"
    assert f"uploads/{upload_id}.pdf" not in bucket.objects


def test_a_label_pdf_is_kept_fetched_once_and_removed(bucket, tmp_path):
    source = tmp_path / "upload-source.pdf"
    source.write_bytes(b"%PDF-1.7 the label")
    files.keep_label_pdf(source, "9c1f04ab37de")
    assert bucket.objects["labels/9c1f04ab37de.pdf"] == b"%PDF-1.7 the label"
    (tmp_path / "9c1f04ab37de.pdf").unlink()  # as in a fresh copy of the function, whose /tmp is empty
    assert files.label_pdf("9c1f04ab37de").read_bytes() == b"%PDF-1.7 the label"
    assert files.label_pdf("9c1f04ab37de") and bucket.downloads == 1  # the second read uses the local copy
    files.delete_label_pdf("9c1f04ab37de")
    assert files.label_pdf("9c1f04ab37de") is None and not bucket.objects
    assert not list(tmp_path.glob("*.part")), "a download left a partial file behind"
