import asyncio
import html
import logging
import re

import httpx

from app.config import Settings
from app.languages import LANGUAGES, language_name, normalize_code
from app.schemas import TranslationRequest, TranslationResponse

logger = logging.getLogger(__name__)

__all__ = ["LANGUAGES", "TranslationServiceError", "split_text", "translate"]

# MyMemory rejects queries over 500 bytes; stay safely below that.
MYMEMORY_CHUNK_BYTES = 450
MYMEMORY_CONCURRENCY = 3


class TranslationServiceError(Exception):
    def __init__(self, message: str, status_code: int = 502):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


# --------------------------------------------------------------------------- #
# Text chunking
# --------------------------------------------------------------------------- #

def _size(text: str) -> int:
    return len(text.encode("utf-8"))


def _hard_split(text: str, limit: int) -> list[str]:
    """Split a single over-long token by characters, respecting the byte limit."""
    pieces, current = [], ""
    for char in text:
        if _size(current + char) > limit:
            pieces.append(current)
            current = ""
        current += char
    if current:
        pieces.append(current)
    return pieces


def _pack(units: list[str], limit: int, fallback) -> list[str]:
    """Greedily join units into chunks of at most ``limit`` bytes."""
    chunks, current = [], ""
    for unit in units:
        if _size(current + unit) <= limit:
            current += unit
            continue
        if current:
            chunks.append(current)
            current = ""
        if _size(unit) <= limit:
            current = unit
        else:
            chunks.extend(fallback(unit, limit))
    if current:
        chunks.append(current)
    return chunks


def _split_words(text: str, limit: int) -> list[str]:
    words = [word for word in re.split(r"(?<=\s)", text) if word]
    return _pack(words, limit, _hard_split)


def _split_sentences(text: str, limit: int) -> list[str]:
    sentences = [s for s in re.split(r"(?<=[.!?。！？])", text) if s]
    return _pack(sentences, limit, _split_words)


def split_text(text: str, limit: int = MYMEMORY_CHUNK_BYTES) -> list[str]:
    """Split text into segments that each fit in one provider request.

    Joining the returned segments reproduces the input exactly. Line breaks are
    kept as their own segments so paragraph layout survives translation.
    """
    if _size(text) <= limit:
        return [text]
    segments: list[str] = []
    for part in re.split(r"(\n+)", text):
        if not part:
            continue
        if not part.strip() or _size(part) <= limit:
            segments.append(part)
        else:
            segments.extend(_split_sentences(part, limit))
    return segments


def _split_whitespace(segment: str) -> tuple[str, str, str]:
    match = re.match(r"^(\s*)(.*?)(\s*)$", segment, flags=re.DOTALL)
    assert match is not None  # the pattern matches any string
    return match.group(1), match.group(2), match.group(3)


# --------------------------------------------------------------------------- #
# MyMemory (free, no API key)
# --------------------------------------------------------------------------- #

def _mymemory_error(data: dict, target: str) -> TranslationServiceError:
    details = str(data.get("responseDetails") or "").upper()
    if "DISTINCT LANGUAGES" in details:
        return TranslationServiceError(
            f"This text already appears to be in {language_name(target)}. "
            "Choose a different target language.",
            422,
        )
    if "INVALID" in details and "LANGUAGE" in details:
        return TranslationServiceError(
            "The translation provider does not support this language pair.", 422
        )
    return TranslationServiceError(
        "The translation provider could not complete this request. Please try again."
    )


def _best_match(matches: object) -> str:
    if not isinstance(matches, list):
        return ""
    candidates = [
        m for m in matches
        if isinstance(m, dict) and str(m.get("translation") or "").strip()
    ]

    def score(match: dict) -> float:
        try:
            return float(match.get("match") or 0)
        except (TypeError, ValueError):
            return 0.0

    candidates.sort(key=score, reverse=True)
    return str(candidates[0]["translation"]) if candidates else ""


_QUOTA_MESSAGE = (
    "The free daily translation quota has been reached. Please try again later "
    "(the server admin can raise the limit by setting MYMEMORY_EMAIL)."
)


async def _mymemory_request(
    client: httpx.AsyncClient,
    text: str,
    source: str,
    target: str,
    settings: Settings,
) -> tuple[str, str | None]:
    params = {
        "q": text,
        "langpair": f"{'autodetect' if source == 'auto' else source}|{target}",
    }
    if settings.mymemory_email.strip():
        params["de"] = settings.mymemory_email.strip()

    response = await client.get(settings.mymemory_endpoint, params=params)
    if response.status_code == 429:
        raise TranslationServiceError(_QUOTA_MESSAGE, 429)
    response.raise_for_status()
    data = response.json()

    # MyMemory reports most errors with HTTP 200 and a string/int responseStatus.
    try:
        status = int(data.get("responseStatus", 0))
    except (TypeError, ValueError):
        status = 0
    response_data = data.get("responseData") or {}
    translated = str(response_data.get("translatedText") or "")

    if status == 429 or data.get("quotaFinished") is True or "MYMEMORY WARNING" in translated:
        raise TranslationServiceError(_QUOTA_MESSAGE, 429)
    if status != 200:
        raise _mymemory_error(data, target)
    if not translated.strip():
        # The top crowd-sourced memory entry is occasionally blank; fall back to
        # the best-scoring non-empty match instead of failing.
        translated = _best_match(data.get("matches"))
    if not translated.strip():
        raise _mymemory_error(data, target)

    detected = normalize_code(response_data.get("detectedLanguage"))
    return html.unescape(translated), detected


async def _translate_mymemory(
    request: TranslationRequest, settings: Settings
) -> TranslationResponse:
    segments = split_text(request.text)
    results = list(segments)  # whitespace-only segments are passed through
    content_indexes = [i for i, segment in enumerate(segments) if segment.strip()]
    source = request.source_language
    detected: str | None = None

    async with httpx.AsyncClient(timeout=settings.request_timeout) as client:
        async def run(index: int, lang: str) -> None:
            lead, core, trail = _split_whitespace(segments[index])
            translated, _ = await _mymemory_request(
                client, core, lang, request.target_language, settings
            )
            results[index] = f"{lead}{translated}{trail}"

        # Translate the first segment alone so auto-detection can pick the
        # source language once and the rest of the text uses it consistently.
        first = content_indexes[0]
        lead, core, trail = _split_whitespace(segments[first])
        translated, detected = await _mymemory_request(
            client, core, source, request.target_language, settings
        )
        results[first] = f"{lead}{translated}{trail}"
        if source == "auto" and detected:
            source = detected

        semaphore = asyncio.Semaphore(MYMEMORY_CONCURRENCY)

        async def limited(index: int) -> None:
            async with semaphore:
                await run(index, source)

        await asyncio.gather(*(limited(i) for i in content_indexes[1:]))

    return TranslationResponse(
        translated_text="".join(results),
        detected_source_language=detected if request.source_language == "auto" else None,
        provider="mymemory",
    )


# --------------------------------------------------------------------------- #
# Google Cloud Translation v2 (optional, needs an API key)
# --------------------------------------------------------------------------- #

async def _translate_google(
    request: TranslationRequest, settings: Settings
) -> TranslationResponse:
    params = {
        "key": settings.google_translate_api_key.strip(),
        "q": request.text,
        "target": request.target_language,
        "format": "text",
    }
    if request.source_language != "auto":
        params["source"] = request.source_language

    async with httpx.AsyncClient(timeout=settings.request_timeout) as client:
        response = await client.post(settings.google_translate_endpoint, params=params)
    if response.status_code == 429:
        raise TranslationServiceError(
            "The translation provider rate limit was reached. Please try again shortly.", 429
        )
    if response.status_code in (400, 401, 403):
        logger.warning("Google Translation rejected the request: HTTP %s", response.status_code)
        raise TranslationServiceError(
            "Google Cloud Translation rejected the request. Check that "
            "GOOGLE_TRANSLATE_API_KEY is valid and the API is enabled."
        )
    response.raise_for_status()
    translated = response.json()["data"]["translations"][0]
    detected = translated.get("detectedSourceLanguage")
    return TranslationResponse(
        translated_text=translated["translatedText"],
        detected_source_language=normalize_code(detected) if detected else None,
        provider="google",
    )


# --------------------------------------------------------------------------- #
# Entry point
# --------------------------------------------------------------------------- #

async def translate(
    request: TranslationRequest, settings: Settings
) -> TranslationResponse:
    try:
        if settings.provider == "google":
            return await _translate_google(request, settings)
        return await _translate_mymemory(request, settings)
    except TranslationServiceError:
        raise
    except httpx.TimeoutException as exc:
        logger.warning("Translation request timed out")
        raise TranslationServiceError(
            "The translation provider took too long to respond. Please try again.", 504
        ) from exc
    except httpx.HTTPStatusError as exc:
        logger.warning("Translation provider returned HTTP %s", exc.response.status_code)
        raise TranslationServiceError(
            "The translation provider could not complete this request. Please try again."
        ) from exc
    except (httpx.RequestError, KeyError, IndexError, TypeError, ValueError) as exc:
        logger.warning("Translation request failed: %s", type(exc).__name__)
        raise TranslationServiceError(
            "Unable to reach the translation provider. Check the server's internet "
            "connection and try again."
        ) from exc
