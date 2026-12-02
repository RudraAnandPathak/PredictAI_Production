# Optional AI explanation provider

Default: **none**. The assistant needs no paid API and sends nothing anywhere.

- `PREDICTAI_AI_PROVIDER=ollama` enables a local Ollama server (`PREDICTAI_AI_BASE_URL`, default `http://127.0.0.1:11434`,
  `PREDICTAI_AI_MODEL`, `PREDICTAI_AI_TIMEOUT_SECONDS`). A non-local host is refused unless `PREDICTAI_AI_ALLOW_REMOTE_HOST=true`.
- Even when configured, the person must tick "reword with AI" for each request (`use_ai`). Only the question and the already
  verified figures are sent, never rows.
- The model's text is accepted only if every number in it is among the verified numbers and it contains no causal claim;
  otherwise the standard template answer is shown with the reason.
- Verified here with a fake provider only; a live Ollama was not available in the build environment.

## Gemini through the Brain (added Dec 2026)

The analyst's optional "reword with AI" now goes through the shared PredictAI Brain, so **Google Gemini** can explain answers without any Ollama server.

- **Setup (owner, once):** put the key in the server environment variable `PREDICTAI_AI_KEY_GEMINI` (never in the app or the repo), restart, then run the Brain's Gemini setup (Owner → Brain). Nothing else changes for the analyst.
- **Order:** Gemini (or whichever provider the owner enabled for the `summarize` task) is used when it can answer. If it cannot (not set up, the person's own "allow external AI" switch is off, the owner's daily or per-minute cap is used up, it failed), the Ollama server configured by `PREDICTAI_AI_PROVIDER=ollama` is tried, and otherwise the standard template answer is shown with the reason.
- **Guards kept:** the request must still opt in with `use_ai`; only the question and the computed figures are sent, never rows; the same checks discard any output with a number that is not among the verified figures or that implies causation. The person's default-on switch (off affects only that person), the project's narrowing, request caps, retries and the usage ledger all come from the Brain.
- **Limits:** tested only against a local stand-in for Gemini's OpenAI-compatible endpoint (`tests/test_analytics_gemini.py`); no live Google request was made. The model name must be one your key can list.
- Code: `BrainExplainer` in `app/modules/analytics/assistant/providers.py`; wired in `AssistantService._explainer_for` and `phase7.build_phase7`.
