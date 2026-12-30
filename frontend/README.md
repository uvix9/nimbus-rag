# Nimbus frontend

A minimal React + Vite interface for the existing Nimbus FastAPI backend.

## Run it

1. Keep this `frontend` folder inside your existing `nimbus-rag` project.
2. Start the backend from the project root:

   ```bash
   uvicorn main:app --reload --port 8000
   ```

3. In a second terminal, enter the frontend folder and install dependencies:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Open http://localhost:5173

Vite proxies `/api/*` requests to `http://127.0.0.1:8000`, so no CORS setup is needed.

## Connected backend endpoints

- `GET /health` — backend connection status
- `POST /sync-drive` — syncs and indexes Google Drive files
- `POST /query` — searches indexed passages

The interface currently reflects the API that exists in `main.py`. It does not add document upload or delete functionality because those backend endpoints are not present yet.
