# PrepForge AI

PrepForge AI helps job seekers plan their study time, practise interviews and review their progress from one dashboard.

## Features

- Build a learning roadmap around a target role, study period and skills to improve.
- Practise mock interviews and review feedback.
- Analyse a résumé or GitHub project to prepare for technical questions.
- Track progress and interview performance with interactive charts.

## Stack

React, Vite, Tailwind CSS and Recharts power the interface. FastAPI handles authentication and application requests. PyMongo connects to MongoDB, and LangChain integrates with OpenRouter and Gemini.

## Run locally

Use Python 3.12 and Node.js 22.12 or newer. From the repository root, open two terminals.

### Backend

Create a virtual environment and activate it. Generate a private signing key with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Create a local `backend/.env` with these values, replacing both placeholders.

```dotenv
MONGO_URI=<MongoDB Atlas connection string>
DB_NAME=roadmap_guide_db
SECRET_KEY=<generated signing key>
BACKEND_CORS_ORIGINS=["http://localhost:5173"]
```

```sh
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

### Frontend

```sh
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173 and register a test account to verify database access. In Settings, verify an [OpenRouter key](https://openrouter.ai/settings/keys) to use `openrouter/free`. Model availability and rate limits vary. Gemini is optional and uses your Google project billing settings. No automatic switching occurs. You can preview a sample roadmap without a key. The key is stored in browser session storage, so use a trusted device.

## Deployment

- Render — Set the root to `backend`, build with `pip install -r requirements.txt` and start with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set the backend variables above using the deployed frontend origin for CORS.
- Atlas — Allow the backend service's outbound IP ranges and grant its database user read/write access to the application database.
- Vercel — Set the root to `frontend` and set `VITE_API_BASE_URL` to the deployed backend URL ending in `/api/v1` before building. Keep database and signing credentials exclusively on the backend.
