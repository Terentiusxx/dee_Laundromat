# Pressly Laundry

Existing Next.js, FastAPI and PostgreSQL laundry platform. See [release and deployment instructions](PRESSLY_RELEASE.md) for the Pressly rebrand, configuration, remaining client decisions and validation.

- Frontend: `npm run build`, `npm run start`.
- API: install `backend/requirements.txt`, then `python -m uvicorn backend.main:app --port 8000`.
- Backend tests: `python -m unittest discover -s tests -v` (requires httpx for FastAPI TestClient).
- Production keeps the existing Railway web, API and PostgreSQL services. Never reset the database.
- Booking defaults to disabled; only confirmed Washing and Ironing services are offered. No live payment or automated WhatsApp integration is enabled.
