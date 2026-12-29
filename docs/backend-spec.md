# Repairly Backend

FastAPI service for household repair assessments. It validates repair requests and optional photos, asks Google Gemma for an assessment, applies local safety rules, and returns a structured repair guide.

## Requirements

- Python 3.10 or newer
- A Google AI Studio API key for live Gemma requests
- Supabase project credentials only when database persistence is implemented

## Setup

Run these commands in PowerShell from the project root:

```powershell
cd "C:\Users\hp\OneDrive\Desktop\repairly backend"
.\.venv\Scripts\Activate.ps1
python -m pip install -r .\backend\requirements.txt
Copy-Item .\backend\.env.example .\backend\.env
```

Edit `backend/.env` and set the Google API key:

```env
GEMINI_API_KEY=your_google_ai_studio_api_key
GEMMA_MODEL=gemma-4-26b-a4b-it
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

Keep real keys private. Do not commit `backend/.env`, put the service role key in a client app, or paste credentials into issue reports.

## Run the API

From the project root:

```powershell
cd .\backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

The local API listens at `http://localhost:8000`.

- Health check: `GET http://localhost:8000/api/health`
- Interactive API docs: `http://localhost:8000/docs`
- Repair assessment: `POST http://localhost:8000/api/v1/repairs`

## Repair endpoint

`POST /api/v1/repairs` accepts `multipart/form-data`:

| Field | Required | Details |
| --- | --- | --- |
| `session_id` | Yes | 8–128 letters, numbers, hyphens, or underscores |
| `description` | Yes | 10–1000 characters |
| `image` | No | JPEG, PNG, or WebP, up to 5 MiB |
| `language` | No | A language name or code; omitted/blank means match the description language |

A successful response follows the `RepairResult` schema in `app/schemas/repair.py`. Uploaded images are checked by their contents and decoded before use. Safety scoring, tool selection, cost bounds, and final safety enforcement are handled in backend code.

## Gemma integration

The service uses the Google GenAI Python SDK and the fixed model ID `gemma-4-26b-a4b-it`. The request flow has two stages:

1. Send the description and optional image with the three allowlisted local tools for safety scoring, a tool checklist, and a cost estimate.
2. Request structured JSON matching `RepairResult`, then merge authoritative local tool outputs and enforce safety rules.

A blank `GEMINI_API_KEY` causes repair requests to return HTTP 503 with a configuration error. Google API errors are returned as 502, except upstream 503 errors, which remain 503. The health check confirms the API process is running; it does not verify Google credentials or make a live Gemma request.

## Database status

Supabase is **not connected yet**. The dependency and configuration fields are present, but the backend currently has no Supabase client, database schema/migrations, or read/write calls. Repair requests are not persisted. `session_id` is validated but is not currently saved or used for lookup.

To add persistence, define the records to store, create the Supabase tables and access policies, then implement a backend-only Supabase client and explicit save/read operations. Keep the service role key server-side.

## Troubleshooting

- **503: `GEMINI_API_KEY is not configured`** — Put a valid key in `backend/.env`, then restart Uvicorn.
- **502 from Google GenAI** — Check the API response status in the server logs, confirm the key/project can access the configured model, and retry after transient provider errors.
- **400 from request validation** — Check the required multipart fields, description length, session ID format, image type/size, and language value.
- **API imports but no database records appear** — This version does not persist data to Supabase yet.

