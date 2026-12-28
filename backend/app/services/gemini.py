"""Gemini REST client. Never put credentials in URLs, response details or logs."""
import os
import httpx
from langchain_core.runnables import RunnableLambda
from langchain_core.messages import AIMessage

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")
URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}"


class GeminiError(Exception):
    def __init__(self, status, detail):
        self.status_code = status
        super().__init__(detail)


def denial_message(response):
    """Only show allowlisted explanations. Never forward Google's raw body."""
    try:
        error = response.json()["error"]
        message = str(error.get("message", "")).lower()
        reasons = {str(item.get("reason", "")) for item in error.get("details", []) if isinstance(item, dict)}
    except (ValueError, KeyError, TypeError, AttributeError):
        message, reasons = "", set()
    if "FREE_TIER_VERIFICATION_REQUIRED" in reasons or "verification needed" in message or "verify your account" in message:
        return "Google requires account verification. Complete verification in Google AI Studio."
    if "leaked" in message:
        return "Google flagged this key as leaked. Revoke it and create a replacement in AI Studio."
    if "free tier" in message and any(word in message for word in ("not available", "unavailable", "not eligible", "restricted")):
        return "Google reports that this project cannot use the Gemini free tier. Check its status in AI Studio."
    if "SERVICE_DISABLED" in reasons:
        return "The Generative Language API is disabled for this Google Cloud project."
    if "API_KEY_HTTP_REFERRER_BLOCKED" in reasons:
        return "The key restricts browser referrers. PrepForge calls Gemini from its Render server."
    if "API_KEY_IP_ADDRESS_BLOCKED" in reasons:
        return "The key’s IP restrictions block this Render server."
    if "API_KEY_SERVICE_BLOCKED" in reasons or "API_KEY_METHOD_BLOCKED" in reasons:
        return "Check the key’s API restrictions for Generative Language API access in Google Cloud."
    if "billing" in message or "payment" in message:
        return "Google reports a billing issue. Review the project status in AI Studio."
    return "Google denied access (403). Check project status in AI Studio and key permissions in Google Cloud."


async def request(key, payload=None):
    key = (key or "").strip()
    if not key or not key.isascii() or key.startswith("gsk_") or any(not 33 <= ord(c) <= 126 for c in key):
        raise GeminiError(400, "Enter a Google AI Studio Gemini key in Settings.")
    try:
        async with httpx.AsyncClient(timeout=42 if payload else 12) as client:
            headers = {"x-goog-api-key": key}
            if payload is None:
                response = await client.get(URL, headers=headers)
            else:
                response = await client.post(URL + ":generateContent", headers=headers, json=payload)
    except httpx.RequestError:
        raise GeminiError(503, "Gemini did not respond. Retry shortly.") from None
    if not response.is_success:
        if response.status_code == 403:
            raise GeminiError(403, denial_message(response))
        messages = {
            400: "Gemini rejected the request. Check your API key and request settings.",
            401: "Gemini rejected the key. Replace it in Settings.",
            404: "Gemini model unavailable. Check model access.",
            429: "Gemini quota reached. Check your project limits or try again later.",
        }
        if "API_KEY_INVALID" in response.text:
            raise GeminiError(401, messages[401])
        raise GeminiError(response.status_code, messages.get(response.status_code, "Gemini is unavailable. Retry later."))
    return response.json()


def gemini_chat(key, *, json_output=True, schema=None, limit=8192):
    async def generate(prompt):
        config = {"maxOutputTokens": limit}
        if json_output:
            config["responseMimeType"] = "application/json"
        if schema:
            config["responseJsonSchema"] = schema
        data = await request(key, {
            "contents": [{"role": "user", "parts": [{"text": prompt if isinstance(prompt, str) else prompt.to_string()}]}],
            "generationConfig": config,
        })
        candidate = (data.get("candidates") or [{}])[0]
        if candidate.get("finishReason") == "MAX_TOKENS":
            raise GeminiError(422, "Gemini hit the output limit. Try fewer focus areas.")
        content = "".join(p.get("text", "") for p in candidate.get("content", {}).get("parts", []) if not p.get("thought"))
        if not content or candidate.get("finishReason") != "STOP":
            raise GeminiError(422, "Gemini did not complete the response. Try rephrasing your input.")
        return AIMessage(content=content)
    return RunnableLambda(generate)


def record(**fields):
    return {"type": "object", "properties": fields, "required": list(fields)}


def array(item):
    return {"type": "array", "items": item, "minItems": 1}


string = {"type": "string"}
resource = record(title=string, url=string)
skill = record(id=string, name=string, description=string, status=string, resources=array(resource))
track = record(category=string, skills=array(skill))
level = record(name=string, description=string, tracks=array(track))
ROADMAP = record(title=string, description=string, levels=array(level))
