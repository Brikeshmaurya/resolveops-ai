import os
from pathlib import Path
import psycopg
from pgvector.psycopg import register_vector
from sentence_transformers import SentenceTransformer

RUNBOOKS = Path(__file__).resolve().parents[2] / "knowledge-base" / "runbooks"
model = SentenceTransformer("all-MiniLM-L6-v2")

def connect():
    conn = psycopg.connect(host="localhost", port=5433, dbname="resolveops",
                           user="resolveops",
                           password=os.getenv("DB_PASSWORD", "resolveops"),
                           autocommit=True)
    conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
    register_vector(conn)
    return conn

def ingest():
    with connect() as conn:
        conn.execute("CREATE TABLE IF NOT EXISTS runbooks "
                     "(name text PRIMARY KEY, content text, embedding vector(384))")
        for file in RUNBOOKS.glob("*.md"):
            text = file.read_text(encoding="utf-8")
            conn.execute("INSERT INTO runbooks VALUES (%s, %s, %s) "
                         "ON CONFLICT (name) DO UPDATE SET "
                         "content = EXCLUDED.content, embedding = EXCLUDED.embedding",
                         (file.name, text, model.encode(text)))
            print("Saved:", file.name)

def search(query: str):
    with connect() as conn:
        return conn.execute("SELECT name, content FROM runbooks "
                            "ORDER BY embedding <=> %s LIMIT 1",
                            (model.encode(query),)).fetchone()

if __name__ == "__main__":
    ingest()