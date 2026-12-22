import asyncio

from fastapi.testclient import TestClient
import pytest

from app.config import Settings
from app.languages import normalize_code
from app.main import app
from app.schemas import TranslationRequest
from app.services.translator import TranslationServiceError, split_text, translate

client = TestClient(app)


class FakeResponse:
    def __init__(self, payload: dict, status_code: int = 200):
        self._payload = payload
        self.status_code = status_code

    def raise_for_status(self) -> None:
        return None

    def json(self) -> dict:
        return self._payload


def mymemory_ok(text: str, detected: str | None = None) -> dict:
    data = {"translatedText": text, "match": 1}
    if detected:
        data["detectedLanguage"] = detected
    return {"responseData": data, "responseStatus": 200, "quotaFinished": False}


def install_fake_client(monkeypatch, handler) -> list[dict]:
    """Replace httpx.AsyncClient with a fake; ``handler(params)`` returns a payload."""
    calls: list[dict] = []

    class FakeClient:
        def __init__(self, timeout: float):
            assert timeout > 0

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return None

        async def get(self, url: str, params: dict) -> FakeResponse:
            calls.append({"url": url, "params": params})
            return FakeResponse(handler(params))

        async def post(self, url: str, params: dict) -> FakeResponse:
            calls.append({"url": url, "params": params})
            return FakeResponse(handler(params))

    monkeypatch.setattr("app.services.translator.httpx.AsyncClient", FakeClient)
    return calls


@pytest.fixture(autouse=True)
def free_provider(monkeypatch) -> None:
    monkeypatch.setattr("app.main.settings", Settings(google_translate_api_key=""))


def test_health_reports_provider() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["provider"] == "mymemory"


def test_languages_include_common_options() -> None:
    response = client.get("/api/languages")
    assert response.status_code == 200
    codes = {language["code"] for language in response.json()}
    assert {"en", "es", "fr", "zh-CN", "hi"} <= codes
    assert len(codes) > 60


def test_mymemory_translation_with_auto_detect(monkeypatch) -> None:
    calls = install_fake_client(monkeypatch, lambda _p: mymemory_ok("Hola, mundo!", "en-US"))
    response = client.post(
        "/api/translate", json={"text": "Hello, world!", "target_language": "es"}
    )
    assert response.status_code == 200
    assert response.json() == {
        "translated_text": "Hola, mundo!",
        "detected_source_language": "en",
        "provider": "mymemory",
    }
    assert calls[0]["params"]["langpair"] == "autodetect|es"


def test_mymemory_explicit_source_and_html_entities(monkeypatch) -> None:
    calls = install_fake_client(monkeypatch, lambda _p: mymemory_ok("C&#39;est la vie"))
    response = client.post(
        "/api/translate",
        json={"text": "That's life", "source_language": "EN", "target_language": "fr"},
    )
    assert response.status_code == 200
    assert response.json()["translated_text"] == "C'est la vie"
    assert response.json()["detected_source_language"] is None
    assert calls[0]["params"]["langpair"] == "en|fr"


def test_mymemory_blank_top_result_falls_back_to_matches(monkeypatch) -> None:
    install_fake_client(
        monkeypatch,
        lambda _p: {
            "responseData": {"translatedText": "", "match": 0.99},
            "responseStatus": 200,
            "matches": [
                {"translation": "", "match": 0.99},
                {"translation": "बहुत धन्यवाद", "match": 0.98},
                {"translation": "धन्यवाद", "match": 0.5},
            ],
        },
    )
    response = client.post(
        "/api/translate",
        json={"text": "Thank you very much", "source_language": "en", "target_language": "hi"},
    )
    assert response.status_code == 200
    assert response.json()["translated_text"] == "बहुत धन्यवाद"


def test_mymemory_same_language_error_is_friendly(monkeypatch) -> None:
    install_fake_client(
        monkeypatch,
        lambda _p: {
            "responseData": {"translatedText": "PLEASE SELECT TWO DISTINCT LANGUAGES"},
            "responseDetails": "PLEASE SELECT TWO DISTINCT LANGUAGES",
            "responseStatus": "403",
        },
    )
    response = client.post("/api/translate", json={"text": "Hello", "target_language": "en"})
    assert response.status_code == 422
    assert "already appears to be in English" in response.json()["detail"]


def test_mymemory_quota_error(monkeypatch) -> None:
    install_fake_client(
        monkeypatch,
        lambda _p: {"responseData": {"translatedText": "x"}, "responseStatus": 429},
    )
    response = client.post("/api/translate", json={"text": "Hello", "target_language": "es"})
    assert response.status_code == 429
    assert "quota" in response.json()["detail"]


def test_long_text_is_chunked_and_reassembled(monkeypatch) -> None:
    sentence = "This is a fairly ordinary sentence for testing purposes. "
    text = (sentence * 12).strip() + "\n\n" + "Second paragraph."
    calls = install_fake_client(
        monkeypatch, lambda p: mymemory_ok(f"[{p['q']}]", "en" if "autodetect" in p["langpair"] else None)
    )
    result = asyncio.run(
        translate(TranslationRequest(text=text, target_language="de"), Settings())
    )
    assert len(calls) > 2
    assert all(len(call["params"]["q"].encode()) <= 450 for call in calls)
    # Only the first chunk auto-detects; the rest reuse the detected language.
    assert calls[0]["params"]["langpair"] == "autodetect|de"
    assert all(call["params"]["langpair"] == "en|de" for call in calls[1:])
    assert "\n\n[Second paragraph.]" in result.translated_text
    assert result.detected_source_language == "en"


def test_split_text_round_trips() -> None:
    text = ("Word " * 300) + "\n" + ("あ" * 400) + "\n\nEnd."
    segments = split_text(text)
    assert "".join(segments) == text
    assert all(len(segment.encode()) <= 450 for segment in segments)


def test_blank_input_is_rejected_with_readable_message() -> None:
    response = client.post(
        "/api/translate",
        json={"text": "   ", "source_language": "en", "target_language": "es"},
    )
    assert response.status_code == 422
    assert response.json()["detail"] == "Please enter some text to translate."


def test_same_source_and_target_are_rejected() -> None:
    response = client.post(
        "/api/translate",
        json={"text": "Hello", "source_language": "en", "target_language": "en"},
    )
    assert response.status_code == 422
    assert response.json()["detail"] == "Source and target languages must be different."


def test_unknown_language_is_rejected() -> None:
    response = client.post("/api/translate", json={"text": "Hello", "target_language": "xx"})
    assert response.status_code == 422
    assert "not supported" in response.json()["detail"]


def test_too_long_text_is_rejected() -> None:
    response = client.post("/api/translate", json={"text": "a" * 5001, "target_language": "es"})
    assert response.status_code == 413


def test_provider_failure_has_clear_http_error(monkeypatch) -> None:
    async def fail_translation(_request, _settings):
        raise TranslationServiceError("Provider unavailable", 502)

    monkeypatch.setattr("app.main.translate", fail_translation)
    response = client.post(
        "/api/translate",
        json={"text": "Hello", "source_language": "en", "target_language": "es"},
    )
    assert response.status_code == 502
    assert response.json()["detail"] == "Provider unavailable"


def test_google_provider_used_when_key_configured(monkeypatch) -> None:
    calls = install_fake_client(
        monkeypatch,
        lambda _p: {"data": {"translations": [{"translatedText": "Hola", "detectedSourceLanguage": "en"}]}},
    )
    result = asyncio.run(
        translate(
            TranslationRequest(text="Hello", target_language="es"),
            Settings(google_translate_api_key="test-key"),
        )
    )
    assert result.translated_text == "Hola"
    assert result.detected_source_language == "en"
    assert result.provider == "google"
    assert calls[0]["params"]["key"] == "test-key"
    assert "source" not in calls[0]["params"]


def test_normalize_code_handles_variants() -> None:
    assert normalize_code("fr-FR") == "fr"
    assert normalize_code("ZH-cn") == "zh-CN"
    assert normalize_code("zh") == "zh-CN"
    assert normalize_code("iw") == "he"
    assert normalize_code("xx") is None
