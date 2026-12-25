"""Ollama LLM client service for the read-only AI HR Assistant.

Uses Python standard library urllib (zero extra dependencies) to communicate
with a local Ollama server configured via environment variables:
  - OLLAMA_BASE_URL (default: http://127.0.0.1:11434)
  - OLLAMA_MODEL    (default: qwen2.5:3b)
  - OLLAMA_TIMEOUT_SECONDS (default: 60)
"""

import json
import os
import socket
import urllib.error
import urllib.request

from ..schemas.ai_schemas import ChatMessageIn

DEFAULT_BASE_URL = "http://127.0.0.1:11434"
DEFAULT_MODEL = "qwen2.5:3b"
DEFAULT_TIMEOUT = 120.0


class OllamaUnavailableError(RuntimeError):
    """Raised when Ollama is unreachable or the configured model is unavailable."""


def get_config() -> tuple[str, str, float]:
    base_url = os.getenv("OLLAMA_BASE_URL", DEFAULT_BASE_URL).strip().rstrip("/")
    model = os.getenv("OLLAMA_MODEL", DEFAULT_MODEL).strip() or DEFAULT_MODEL
    try:
        timeout = float(os.getenv("OLLAMA_TIMEOUT_SECONDS", str(DEFAULT_TIMEOUT)))
    except ValueError:
        timeout = DEFAULT_TIMEOUT
    return base_url, model, max(5.0, min(timeout, 300.0))


def _model_matches(installed_name: str, target_model: str) -> bool:
    inst = installed_name.strip().lower()
    targ = target_model.strip().lower()
    if inst == targ:
        return True
    if ":" not in targ and inst == f"{targ}:latest":
        return True
    return False


def get_ai_status() -> dict:
    base_url, model, _ = get_config()
    req = urllib.request.Request(f"{base_url}/api/tags", method="GET")
    try:
        with urllib.request.urlopen(req, timeout=3.0) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        models = [m.get("name", "") for m in payload.get("models", []) if isinstance(m, dict)]
        installed = any(_model_matches(name, model) for name in models)
        if installed:
            msg = f"Ollama is running and model '{model}' is ready."
        else:
            msg = f"Ollama is running, but model '{model}' is not installed. Run: ollama pull {model}"
        return {
            "available": installed,
            "model": model,
            "model_installed": installed,
            "base_url": base_url,
            "message": msg,
        }
    except (urllib.error.URLError, TimeoutError, OSError, json.JSONDecodeError):
        return {
            "available": False,
            "model": model,
            "model_installed": False,
            "base_url": base_url,
            "message": f"Cannot connect to Ollama at {base_url}. Start Ollama and run: ollama pull {model}",
        }


def build_system_prompt(context: dict) -> str:
    return (
        "You are the MouriTech AI HR Assistant inside the Employee Analytics application.\n"
        "Strict rules:\n"
        "1. Answer company-specific questions ONLY using the verified JSON data below. Never invent numbers, names, or facts.\n"
        "2. All statistics below were already calculated accurately by Python/SQL. Explain them clearly in concise natural language.\n"
        "3. If a user asks for information not present in the data below (e.g., payroll, salaries, individual addresses, or dates outside the provided month), clearly state that the information is unavailable in the assistant's current read-only summary.\n"
        "4. You are strictly READ-ONLY. Never claim to create, edit, approve, reject, or delete records. If asked to modify data, instruct the user to use the appropriate page (Employees, Attendance, Leaves, Performance, Departments, or Users).\n"
        "5. Never score, rank, rate, or make hiring, firing, promotion, or disciplinary recommendations about any employee. Performance metrics are human-entered values only.\n"
        "6. For general HR definitions and questions (like the difference between Present, Late, and Half day), give clear, helpful answers consistent with the definitions below.\n"
        "7. Keep responses well-structured, concise, and easy to read.\n\n"
        f"VERIFIED_DATABASE_CONTEXT_JSON:\n{json.dumps(context, separators=(',', ':'))}"
    )


def build_follow_ups(question: str) -> list[str]:
    q = question.lower()
    if "leave" in q:
        return [
            "Give me today's attendance summary.",
            "How does Leave affect the attendance rate?",
            "How many employees are currently active?",
        ]
    if "department" in q or "highest" in q or "lowest" in q:
        return [
            "Explain the attendance trend this month.",
            "Summarize the available performance metrics.",
            "Give me today's attendance summary.",
        ]
    if "performance" in q or "metric" in q:
        return [
            "Explain the dashboard KPIs.",
            "Which department has the highest attendance rate?",
            "What is the overall attendance rate?",
        ]
    if "trend" in q or "month" in q:
        return [
            "Which department has the highest attendance rate?",
            "How many leave requests are pending?",
            "What is the difference between Present, Late and Half day?",
        ]
    return [
        "Which department has the highest attendance rate?",
        "How many leave requests are pending?",
        "Explain the attendance trend this month.",
    ]


def generate_chat_reply(message: str, history: list[ChatMessageIn], context: dict) -> str:
    base_url, model, timeout = get_config()
    messages = [{"role": "system", "content": build_system_prompt(context)}]
    for item in history[-10:]:
        messages.append({"role": item.role, "content": item.content})
    messages.append({"role": "user", "content": message})

    body = json.dumps({
        "model": model,
        "messages": messages,
        "stream": False,
        "keep_alive": "10m",
        "options": {"temperature": 0.2, "num_predict": 320},
    }).encode("utf-8")

    req = urllib.request.Request(
        f"{base_url}/api/chat",
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = ""
        try:
            detail = json.loads(exc.read().decode("utf-8")).get("error", "")
        except Exception:
            pass
        if exc.code == 404 or "not found" in detail.lower():
            raise OllamaUnavailableError(
                f"Model '{model}' is not installed in Ollama. Run: ollama pull {model}"
            ) from exc
        raise OllamaUnavailableError(
            f"Ollama returned an error ({exc.code}). {detail or 'Check that Ollama is running properly.'}"
        ) from exc
    except (TimeoutError, socket.timeout) as exc:
        raise OllamaUnavailableError(
            f"Ollama timed out waiting for '{model}' after {int(timeout)}s. Try again once the model finishes loading."
        ) from exc
    except (urllib.error.URLError, OSError) as exc:
        reason = getattr(exc, "reason", None)
        if isinstance(reason, (TimeoutError, socket.timeout)):
            raise OllamaUnavailableError(
                f"Ollama timed out waiting for '{model}' after {int(timeout)}s. Try again once the model finishes loading."
            ) from exc
        raise OllamaUnavailableError(
            f"Cannot connect to Ollama at {base_url}. Make sure Ollama is running and model '{model}' is pulled (ollama pull {model})."
        ) from exc
    except json.JSONDecodeError as exc:
        raise OllamaUnavailableError("Received an invalid response from Ollama.") from exc

    reply = (payload.get("message") or {}).get("content", "").strip()
    if not reply:
        raise OllamaUnavailableError("Ollama returned an empty response. Please try again.")
    return reply
