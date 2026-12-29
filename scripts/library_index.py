#!/usr/bin/env python3
"""Index of the words of every library book, for the search across all books (assets/library-search.js).

  python3 scripts/library_index.py <folder of the mohammedkk/books clone>      (needs: pip install pymupdf)

Run it after books are added, replaced or removed. It writes <folder>/search/: meta.json (books, their pages and
chapters) one JSON file for each two first letters, and all.json with all of
them together for use with no internet. Commit them in mohammedkk/books. No book text is stored,
only which words are on which page.
Posting string: base-64 variable-length numbers (5 bits each, 6th = more), page gaps * 2 + (1 when the word is on the page 3+ times).
"""
import collections, hashlib, json, os, re, shutil, sys, unicodedata
from multiprocessing import Pool
from pathlib import Path

A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
STOP = set("the and of to in is for that are we be this with as by on it an at or from can if which have has not will its was you your our but then than these those there their they he she his her so do does did also may into such when where what how why all any each more most other some only no one two three us let see use used using been being were would should could about between both same given shown show thus hence since because while over under after before just like very much many must i.e e.g et al case chapter example equation figure fig find first following form note number problem result term through value section page".split())
MAXDF = 40000   # a word on more pages than this says nothing about where to look


def norm(w):
    """One word as the index keeps it. assets/library-search.js norm() must do the same."""
    w = unicodedata.normalize("NFKC", w).lower()
    if re.search(r"[\u0600-\u06ff]", w):
        w = re.sub(r"[\u064b-\u0652\u0640\u0670]", "", w); w = re.sub("[أإآٱ]", "ا", w).replace("ة", "ه").replace("ى", "ي")
        x = re.sub("[ال]", "", w)
        return x if len(x) >= 3 else w
    if len(w) > 4 and w.endswith("ies"): return w[:-3] + "y"
    if len(w) > 3 and w.endswith("s") and w[-2] not in "sui": return w[:-1]
    return w


def words(t):
    t = unicodedata.normalize("NFKC", t); t = re.sub(r"(?<=[a-z])[-\u00ad]\n(?=[a-z])", "", t)
    return re.findall(r"[A-Za-z][A-Za-z0-9]*|[\u0621-\u0652]+", t)


def read(p):
    import pymupdf
    pymupdf.TOOLS.mupdf_display_errors(False)
    d = pymupdf.open(p); return Path(p).stem, [words(pg.get_text()) for pg in d], [[re.sub(r"\s+", " ", t).strip()[:90], q] for l, t, q in d.get_toc() if q > 0 and l <= 2]


def enc(ns):
    s = ""
    for n in ns:
        while n > 31: s += A[(n & 31) | 32]; n >>= 5
        s += A[n]
    return s


def main(folder):
    folder = Path(folder); own = json.loads((Path(__file__).resolve().parent.parent / "assets" / "library-toc.json").read_text(encoding="utf-8"))
    with Pool() as P: books = P.map(read, sorted(str(p) for p in folder.glob("*.pdf")), chunksize=1)
    raw = collections.Counter(w.lower() for _, pages, _ in books for pg in pages for w in set(pg))
    post = collections.defaultdict(list); meta = []; base = 0
    for name, pages, toc in books:
        t = [[x[0], x[2]] for x in own[name]] if name in own else toc
        meta.append([name, base, len(pages), [x for i, x in enumerate(sorted(t, key=lambda x: x[1])) if x[0]][:400]])
        for i, ws in enumerate(pages):
            c = collections.Counter(); lw = [w.lower() for w in ws]
            for j, w in enumerate(lw):
                c[norm(w)] += 1
                for k in (2, 3):      # words that old PDFs store in pieces: «Intro duction»
                    if j + k <= len(lw):
                        parts = lw[j:j + k]; b = "".join(parts)
                        if len(b) > 5 and min(raw[x] for x in parts) < raw[b] and raw[b] >= 15 and not all(raw[x] > 400 and len(x) > 3 for x in parts): c[norm(b)] += 1
            for w, n in c.items():
                if len(w) > 1 and len(w) < 31 and w not in STOP: post[w].append((base + i, n > 2))
        base += len(pages)
    out = folder / "search"; shutil.rmtree(out, ignore_errors=True); out.mkdir(); shards = collections.defaultdict(dict)
    for w, ps in post.items():
        if len(ps) < 2 or len(ps) > MAXDF: continue
        prev = -1; ns = []
        for p, m in ps: ns.append((p - prev) * 2 + m); prev = p
        shards["".join("%x" % ord(c) for c in w[:1]) + "_" + "".join("%x" % ord(c) for c in w[1:2])][w] = enc(ns)
    h = hashlib.sha256()
    for k, v in sorted(shards.items()):
        s = json.dumps(dict(sorted(v.items())), ensure_ascii=False, separators=(",", ":")); h.update(s.encode()); (out / (k + ".json")).write_text(s, encoding="utf-8")
    # everything in one file, for searching with no internet
    (out / "all.json").write_text(json.dumps({k: json.loads((out / (k + ".json")).read_text(encoding="utf-8")) for k in sorted(shards)}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    s = json.dumps({"books": meta, "shards": sorted(shards)}, ensure_ascii=False, separators=(",", ":")); h.update(s.encode())
    (out / "meta.json").write_text(s, encoding="utf-8")
    print(len(meta), "books,", base, "pages,", sum(map(len, shards.values())), "words,", len(shards), "files,", sum(f.stat().st_size for f in out.iterdir()) // 1024, "KB, version", h.hexdigest()[:10])
    print("common words left out:", sorted(w for w, p in post.items() if len(p) > MAXDF))
    (Path(__file__).resolve().parent / "library_index.json").write_text(json.dumps({"v": h.hexdigest()[:10], "all": (out / "all.json").stat().st_size, "pages": {m[0]: m[2] for m in meta}}) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1])
