from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

SCOPES = ["https://www.googleapis.com/auth/drive.readonly"]
FOLDER_ID = "1LLl_Z4Tc9YnM5wOJ7hWoBKKuNqwh0vJG"

creds = Credentials.from_authorized_user_file("token.json", SCOPES)
if creds.expired and creds.refresh_token:
    creds.refresh(Request())

drive = build("drive", "v3", credentials=creds)

def list_folder(folder_id, path=""):
    items = drive.files().list(
        q=f"'{folder_id}' in parents and trashed = false",
        pageSize=100,
        fields="files(id, name, mimeType)"
    ).execute().get("files", [])

    for item in items:
        item_path = f"{path}/{item['name']}"
        if item["mimeType"] == "application/vnd.google-apps.folder":
            list_folder(item["id"], item_path)
        else:
            print(f"{item_path} [{item['mimeType']}]")

list_folder(FOLDER_ID)