"""Route a single user-selected credential. No automatic cross-provider retries."""
import httpx
from fastapi import Header, HTTPException
from langchain_core.messages import AIMessage
from langchain_core.runnables import RunnableLambda
from app.services.gemini import GeminiError, gemini_chat, request

OPENROUTER = "https://openrouter.ai/api/v1"


def selected_key(openrouter: str | None = Header(None, alias="x-openrouter-api-key"),
                 gemini: str | None = Header(None, alias="x-gemini-api-key")) -> str | None:
    if openrouter and gemini:
        raise HTTPException(400, "Choose a single AI provider.")
    if openrouter and not openrouter.startswith("sk-or-"):
        raise HTTPException(422, "Enter an OpenRouter API key.")
    if gemini and gemini.startswith("sk-"):
        raise HTTPException(422, "Choose OpenRouter for an OpenRouter key.")
    return openrouter or gemini


def router_error(status):
    messages = {
        401: "OpenRouter rejected this key. Check it in Settings.",
        402: "OpenRouter declined the request. Check your account limits or use the sample.",
        403: "OpenRouter denied access. Check key and privacy settings.",
        404: "No compatible free model is available. Try later or use the sample.",
        429: "OpenRouter free usage limit reached. Retry later or use the sample.",
    }
    return GeminiError(status, messages.get(status, "OpenRouter could not complete the request. Retry later."))


async def router_request(key, payload=None):
    headers = {"Authorization": "Bearer " + key}
    try:
        async with httpx.AsyncClient(timeout=43 if payload else 12) as client:
            if payload is None:
                response = await client.get(OPENROUTER + "/key", headers=headers)
            else:
                response = await client.post(OPENROUTER + "/chat/completions", headers=headers,
                                             json={**payload, "model": "openrouter/free"})
        if not response.is_success:
            raise router_error(response.status_code)
        data = response.json()
        if data.get("error"):
            raise router_error(data["error"].get("code", 502))
        return data
    except (httpx.RequestError, ValueError):
        raise router_error(503) from None


async def verify_provider(key):
    if key and key.startswith("sk-or-"):
        result = await router_request(key)
        return isinstance(result.get("data"), dict)
    model = await request(key)
    return "generateContent" in model.get("supportedGenerationMethods", [])


def strict_schema(schema):
    if schema["type"] == "object":
        return {**schema, "additionalProperties": False,
                "properties": {k: strict_schema(v) for k, v in schema["properties"].items()}}
    if schema["type"] == "array":
        return {"type": "array", "items": strict_schema(schema["items"])}
    return schema


def ai_chat(key, *, json_output=True, schema=None, limit=8192):
    if not key or not key.startswith("sk-or-"):
        return gemini_chat(key, json_output=json_output, schema=schema, limit=limit)

    async def generate(prompt):
        text = prompt if isinstance(prompt, str) else prompt.to_string()
        payload = {"messages": [{"role": "user", "content": text}], "max_tokens": min(limit, 8192)}
        if schema:
            payload["response_format"] = {"type": "json_schema", "json_schema": {
                "name": "roadmap", "strict": True, "schema": strict_schema(schema)}}
        elif json_output:
            payload["response_format"] = {"type": "json_object"}
        try:
            data = await router_request(key, payload)
        except GeminiError as exc:
            if not schema or exc.status_code not in (400, 404, 422):
                raise
            # Some free models only support JSON mode. Keep the same free router.
            payload["response_format"] = {"type": "json_object"}
            data = await router_request(key, payload)
        choice = (data.get("choices") or [{}])[0]
        content = (choice.get("message") or {}).get("content")
        if not isinstance(content, str) or not content.strip() or choice.get("finish_reason") != "stop":
            raise GeminiError(502, "The free model returned an incomplete answer. Retry or view the sample.")
        return AIMessage(content=content)
    return RunnableLambda(generate)
