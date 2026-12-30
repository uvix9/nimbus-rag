from io import BytesIO

import math
import re
from collections import Counter
from pydantic import BaseModel, Field

from fastapi import FastAPI, HTTPException
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from pypdf import PdfReader

app = FastAPI(title="Nimbus RAG API")

SCOPES = ["https://www.googleapis.com/auth/drive.readonly"]
FOLDER_ID = "1LLl_Z4Tc9YnM5wOJ7hWoBKKuNqwh0vJG"
GOOGLE_DOC = "application/vnd.google-apps.document"
GOOGLE_FOLDER = "application/vnd.google-apps.folder"

indexed_documents = []

class QueryRequest(BaseModel):
    question: str = Field(min_length=3)
    top_k: int = Field(default=3, ge=1, le=10)


def tokenize(text):
    return re.findall(r"[a-z0-9]+", text.lower())


def make_chunks(doc, size=120, overlap=25):
    words = doc["text"].split()
    step = size - overlap
    for start in range(0, len(words), step):
        chunk_words = words[start:start + size]
        if chunk_words:
            yield {
                "path": doc["path"],
                "text": " ".join(chunk_words),
                "tokens": tokenize(" ".join(chunk_words)),
            }

def get_drive_service():
    creds = Credentials.from_authorized_user_file("token.json", SCOPES)
    if creds.expired and creds.refresh_token:
        creds.refresh(Request())
    return build("drive", "v3", credentials=creds)


def list_drive_files(drive, folder_id, path=""):
    files = []
    page_token = None

    while True:
        result = drive.files().list(
            q=f"'{folder_id}' in parents and trashed = false",
            pageSize=100,
            pageToken=page_token,
            fields="nextPageToken, files(id, name, mimeType)",
        ).execute()

        for item in result.get("files", []):
            item_path = f"{path}/{item['name']}"
            if item["mimeType"] == GOOGLE_FOLDER:
                files.extend(list_drive_files(drive, item["id"], item_path))
            else:
                files.append({**item, "path": item_path})

        page_token = result.get("nextPageToken")
        if not page_token:
            return files


def extract_text(drive, item):
    mime_type = item["mimeType"]

    if mime_type == GOOGLE_DOC:
        content = drive.files().export_media(
            fileId=item["id"], mimeType="text/plain"
        ).execute()
        return content.decode("utf-8", errors="replace")

    content = drive.files().get_media(fileId=item["id"]).execute()

    if mime_type == "text/plain":
        return content.decode("utf-8", errors="replace")

    if mime_type == "application/pdf":
        reader = PdfReader(BytesIO(content))
        if reader.is_encrypted:
            raise ValueError("PDF is password-protected")
        return "\n".join(page.extract_text() or "" for page in reader.pages)

    raise ValueError(f"Unsupported file type: {mime_type}")


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/sync-drive")
def sync_drive():
    global indexed_documents

    try:
        drive = get_drive_service()
        files = list_drive_files(drive, FOLDER_ID)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Drive sync failed: {exc}")

    new_documents = []
    skipped = []

    for item in files:
        try:
            text = extract_text(drive, item).strip()
            if not text:
                skipped.append({"file": item["path"], "reason": "No extractable text"})
                continue

            new_documents.append({
                "file_id": item["id"],
                "path": item["path"],
                "text": text,
            })
        except Exception as exc:
            skipped.append({"file": item["path"], "reason": str(exc)})

    indexed_documents = new_documents
    return {
        "status": "ok",
        "indexed_count": len(new_documents),
        "skipped_count": len(skipped),
        "indexed_files": [doc["path"] for doc in new_documents],
        "skipped_files": skipped,
    }

@app.post("/query")
def query_documents(request: QueryRequest):
    if not indexed_documents:
        raise HTTPException(
            status_code=409,
            detail="No documents indexed yet. Call POST /sync-drive first.",
        )

    query_terms = set(tokenize(request.question))
    chunks = [
        chunk
        for doc in indexed_documents
        for chunk in make_chunks(doc)
    ]

    if not chunks or not query_terms:
        return {"question": request.question, "results": []}

    doc_freq = Counter(
        term
        for chunk in chunks
        for term in set(chunk["tokens"])
    )
    avg_length = sum(len(c["tokens"]) for c in chunks) / len(chunks)
    ranked = []

    for chunk in chunks:
        counts = Counter(chunk["tokens"])
        length = len(chunk["tokens"])
        score = 0.0

        for term in query_terms:
            frequency = counts[term]
            if frequency:
                inverse_frequency = math.log(
                    1 + (len(chunks) - doc_freq[term] + 0.5)
                    / (doc_freq[term] + 0.5)
                )
                score += inverse_frequency * (
                    frequency * 2.2
                    / (frequency + 1.2 * (0.25 + 0.75 * length / avg_length))
                )

        if score > 0:
            ranked.append({
                "source": chunk["path"],
                "score": round(score, 3),
                "excerpt": chunk["text"],
            })

    ranked.sort(key=lambda result: result["score"], reverse=True)
    return {
        "question": request.question,
        "results": ranked[:request.top_k],
    }