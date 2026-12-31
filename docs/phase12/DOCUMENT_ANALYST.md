# Document analyst (Gemini)

Open a document in a project and use the **Ask** tab. API: `POST /api/v1/assets/{asset_id}/ask-document` with `{question, history, use_ai}`; `history` holds earlier questions only.

## How it works
1. The document's own search index picks up to 10 matching passages. A summary request uses up to 24 passages spread over the whole document.
2. The question and those passages (never the file) go through the Brain: Gemini first, under the person's "allow external AI" switch, the owner's request caps and the daily AI question limit.
3. Each sentence must cite a passage that was sent and be supported by it, numbers included. Sentences that fail are removed and counted.
4. If AI is off, blocked or fails, the person gets direct quotes and the reason.

## Setup
`PREDICTAI_AI_KEY_GEMINI` on the server, then Owner → Brain. No migration. `pypdf` is now in `requirements.txt`, because PDF uploads need it.

## Also changed
- The dataset analyst's HTTP routes and its provider check now include the Brain. Before this, Gemini could not be used from the live Ask tab.
- `gemini-*` models get `reasoning_effort: low`, extra token room for thinking, and no `temperature` (deprecated by Google). Other models are unchanged.
- An invalid key and an account problem now have their own codes: `PROVIDER_KEY_INVALID`, `PROVIDER_ACCOUNT`.

## Limitations
- Tested against a local stand-in for Google's endpoint; no live Google request was made.
- The chat is not saved.
- Answers in a different language from the document are likely to fail the support check and fall back to quotes.
- Scanned pages need OCR first. Charts and images are not read.
- The per-day and per-minute request caps are shared by all users of the site.

Code: `app/modules/docanalyst`, `app/api/v1/docanalyst.py`, `AskDocumentPanel.jsx`. Tests: `test_document_analyst.py`, `test_document_analyst_api.py`, `ask-document.test.js`.
