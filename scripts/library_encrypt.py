"""Encrypts fetched library books for the books repository (mohammedkk/books, served at /books/).

Each PDF in library/books/ becomes <name>.bin = 12-byte IV + AES-256-GCM ciphertext, with "library/<name>" as associated
data, the scheme assets/library-reader.js opens. The key comes from the LIBRARY_KEY environment variable (base64, as in
the owner's library.key.json, field "k") and is never written anywhere. The PDFs are deleted after encryption, and
scripts/library_hosted.json gets each book's size, so nothing readable is committed.

    LIBRARY_KEY=... python3 scripts/library_encrypt.py [output folder, default library/encrypted]
"""
import base64, json, os, secrets, sys
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ROOT = Path(__file__).resolve().parents[1]
SRC, OUT = ROOT / "library" / "books", Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "library" / "encrypted"
MAN = ROOT / "scripts" / "library_hosted.json"

def main():
    k = os.environ.get("LIBRARY_KEY", "").strip()
    if not k: sys.exit("LIBRARY_KEY is not set: nothing is encrypted, and no PDF may be committed.")
    g = AESGCM(base64.b64decode(k)); OUT.mkdir(parents=True, exist_ok=True)
    man = json.loads(MAN.read_text(encoding="utf-8")) if MAN.exists() else {"v": "", "books": {}}
    done = 0
    for f in sorted(SRC.glob("*.pdf")):
        n, data, iv = f.stem, f.read_bytes(), secrets.token_bytes(12)
        (OUT / (n + ".bin")).write_bytes(iv + g.encrypt(iv, data, ("library/" + n).encode()))
        man["books"][n] = len(data); f.unlink(); done += 1
        print("encrypted", n, len(data))
    MAN.write_text(json.dumps(man, ensure_ascii=False), encoding="utf-8")
    print(done, "book(s) encrypted into", OUT)

if __name__ == "__main__":
    main()
