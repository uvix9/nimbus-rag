# Nimbus RAG

An AI-powered document retrieval system that connects to Google Drive, extracts document content, and retrieves relevant information using a BM25-based search algorithm.

## 🎥 Project Demo

[▶️ Watch Nimbus RAG Demo](https://drive.google.com/file/d/1HnV8D5jYGec9uLpmGOjPXpvOX-r_-xtL/view?usp=sharing)

## ✨ Features

- Google Drive integration
- Automatic document synchronization
- Text extraction from PDFs, Google Docs, and TXT files
- Document chunking with overlapping text
- BM25-based relevance ranking
- Search results with source documents and relevant excerpts
- Handles unsupported, empty, and password-protected files
- React-based frontend
- FastAPI backend

## 🛠️ Tech Stack

- Python
- FastAPI
- React
- Vite
- Google Drive API
- BM25 Information Retrieval

## 📁 Project Structure

```text
nimbus-rag/
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── main.py
├── requirements.txt
├── drive_auth_check.py
└── README.md
```

## ⚙️ Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/uvix9/nimbus-rag.git
cd nimbus-rag
```

### 2. Set up Python environment

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 3. Configure Google Drive API

Set up Google Drive API credentials and place your OAuth files (`credentials.json` and `token.json`) in the project root.

Do not upload these credential files to GitHub.

Configure the Google Drive folder ID in `main.py`.

### 4. Start the backend

```bash
uvicorn main:app --reload --port 8000
```

### 5. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## 🔍 API Endpoints

| Method | Endpoint      | Description                 |
| ------ | ------------- | --------------------------- |
| GET    | `/health`     | Check API status            |
| POST   | `/sync-drive` | Sync Google Drive documents |
| POST   | `/query`      | Search indexed documents    |

## 🚀 Future Improvements

- LLM-based answer generation
- Semantic search using embeddings
- Source citations in generated answers
- Support for additional document formats

---

**Built as a document retrieval and RAG project.**
