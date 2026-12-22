from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.languages import normalize_code

Provider = Literal["google", "mymemory"]


class Language(BaseModel):
    code: str
    name: str
    native_name: str


class TranslationRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    text: str = Field(min_length=1)
    source_language: str = "auto"
    target_language: str = Field(min_length=2, max_length=10)

    @field_validator("text")
    @classmethod
    def require_non_whitespace_text(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Please enter some text to translate.")
        return value

    @field_validator("source_language")
    @classmethod
    def normalize_source(cls, value: str) -> str:
        if value.strip().lower() == "auto":
            return "auto"
        code = normalize_code(value)
        if code is None:
            raise ValueError("The selected source language is not supported.")
        return code

    @field_validator("target_language")
    @classmethod
    def normalize_target(cls, value: str) -> str:
        code = normalize_code(value)
        if code is None:
            raise ValueError("The selected target language is not supported.")
        return code

    @model_validator(mode="after")
    def languages_must_differ(self) -> "TranslationRequest":
        if self.source_language == self.target_language:
            raise ValueError("Source and target languages must be different.")
        return self


class TranslationResponse(BaseModel):
    translated_text: str
    detected_source_language: str | None = None
    provider: Provider


class HealthResponse(BaseModel):
    status: Literal["ok"]
    provider: Provider
    max_text_length: int
