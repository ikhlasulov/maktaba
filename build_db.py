#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Сборка простой базы maktaba.db из понятных JSON-материалов в папке data/."""

import argparse
import json
import os
import sqlite3
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent
DATA_DIR = APP_DIR / "data"
DEFAULT_DB = APP_DIR / "maktaba.db"

SCHEMA = """
CREATE TABLE quran_suras (
    n            INTEGER PRIMARY KEY,
    name_ar      TEXT NOT NULL,
    name_ru      TEXT NOT NULL,
    name_lat     TEXT NOT NULL,
    ayats_count  INTEGER NOT NULL,
    type_ru      TEXT NOT NULL
);

CREATE TABLE quran_ayats (
    sura     INTEGER NOT NULL REFERENCES quran_suras(n),
    ayat     INTEGER NOT NULL,
    text_ar  TEXT NOT NULL,
    translit TEXT NOT NULL,
    PRIMARY KEY (sura, ayat)
);

CREATE TABLE quran_translations (
    sura   INTEGER NOT NULL,
    ayat   INTEGER NOT NULL,
    author TEXT NOT NULL,
    text   TEXT NOT NULL,
    PRIMARY KEY (sura, ayat, author)
);

CREATE TABLE quran_tafsir (
    sura   INTEGER NOT NULL,
    ayat   INTEGER NOT NULL,
    author TEXT NOT NULL,
    text   TEXT NOT NULL,
    PRIMARY KEY (sura, ayat, author),
    FOREIGN KEY (sura, ayat) REFERENCES quran_ayats(sura, ayat)
);

CREATE TABLE hadith_collections (
    id             TEXT PRIMARY KEY,
    name_en        TEXT,
    name_ru        TEXT NOT NULL,
    name_ar        TEXT,
    author_ru      TEXT NOT NULL,
    author_ar      TEXT,
    hadiths_count  INTEGER NOT NULL,
    sections_count INTEGER NOT NULL
);

CREATE TABLE hadiths (
    id         INTEGER PRIMARY KEY,
    collection TEXT NOT NULL REFERENCES hadith_collections(id),
    num        NUMERIC NOT NULL,
    arabic_num NUMERIC,
    book       INTEGER,
    book_hadith INTEGER,
    text_ru    TEXT NOT NULL CHECK (trim(text_ru) <> ''),
    text_ar    TEXT NOT NULL CHECK (trim(text_ar) <> ''),
    grades_ru  TEXT,
    grades_ar  TEXT,
    source     TEXT
);

CREATE TABLE namaz_prayers (
    id              INTEGER PRIMARY KEY,
    code            TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    kind            TEXT,
    rakaats         INTEGER,
    rakaats_formula TEXT,
    duration        TEXT,
    start_time      TEXT,
    subtitle        TEXT,
    instruction     TEXT,
    description     TEXT,
    surah_note      TEXT,
    recite_early    TEXT,
    recite_late     TEXT,
    steps_count     INTEGER
);

CREATE TABLE namaz_step_pages (
    id          INTEGER PRIMARY KEY,
    prayer_id   INTEGER NOT NULL REFERENCES namaz_prayers(id),
    step_no     INTEGER NOT NULL,
    rakaat      INTEGER,
    step_title  TEXT NOT NULL,
    surah_name  TEXT,
    page_text   TEXT NOT NULL
);

CREATE TABLE namaz_prayer_pages (
    prayer_id INTEGER PRIMARY KEY REFERENCES namaz_prayers(id),
    full_text TEXT NOT NULL
);

CREATE TABLE namaz_articles (
    id       INTEGER PRIMARY KEY,
    order_no INTEGER NOT NULL,
    title    TEXT NOT NULL,
    subtitle TEXT
);

CREATE TABLE namaz_article_blocks (
    id         INTEGER PRIMARY KEY,
    article_id INTEGER NOT NULL REFERENCES namaz_articles(id),
    order_no   INTEGER NOT NULL,
    parent_no  INTEGER,
    type       TEXT NOT NULL,
    title      TEXT,
    subtitle   TEXT,
    text       TEXT,
    item_no    INTEGER
);

CREATE TABLE namaz_texts (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    text TEXT NOT NULL
);

CREATE TABLE namaz_surahs (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    text TEXT NOT NULL
);

CREATE TABLE namaz_positions (
    id          INTEGER PRIMARY KEY,
    code        TEXT,
    name        TEXT NOT NULL,
    description TEXT
);

CREATE TABLE namaz_wudu_steps (
    id      INTEGER PRIMARY KEY,
    step_no INTEGER NOT NULL,
    name    TEXT NOT NULL,
    title   TEXT,
    text    TEXT NOT NULL
);

CREATE TABLE namaz_ui (
    key     TEXT PRIMARY KEY,
    section TEXT NOT NULL,
    text    TEXT NOT NULL
);

CREATE INDEX idx_hadiths_collection ON hadiths(collection, num);
CREATE INDEX idx_hadiths_book ON hadiths(collection, book, book_hadith);
CREATE INDEX idx_namaz_step_pages ON namaz_step_pages(prayer_id, step_no);
CREATE INDEX idx_namaz_article_blocks ON namaz_article_blocks(article_id, order_no);
"""

TABLES = [
    ("quran_suras", "quran/suras.json", ["n", "name_ar", "name_ru", "name_lat", "ayats_count", "type_ru"]),
    ("quran_ayats", "quran/ayats.json", ["sura", "ayat", "text_ar", "translit"]),
    ("quran_translations", "quran/translations.json", ["sura", "ayat", "author", "text"]),
    ("quran_tafsir", "quran/tafsir.json", ["sura", "ayat", "author", "text"]),
    ("hadith_collections", "hadith/collections.json", ["id", "name_en", "name_ru", "name_ar", "author_ru", "author_ar", "hadiths_count", "sections_count"]),
    ("namaz_prayers", "namaz/prayers.json", ["id", "code", "name", "kind", "rakaats", "rakaats_formula", "duration", "start_time", "subtitle", "instruction", "description", "surah_note", "recite_early", "recite_late", "steps_count"]),
    ("namaz_step_pages", "namaz/step_pages.json", ["id", "prayer_id", "step_no", "rakaat", "step_title", "surah_name", "page_text"]),
    ("namaz_prayer_pages", "namaz/prayer_pages.json", ["prayer_id", "full_text"]),
    ("namaz_articles", "namaz/articles.json", ["id", "order_no", "title", "subtitle"]),
    ("namaz_article_blocks", "namaz/article_blocks.json", ["id", "article_id", "order_no", "parent_no", "type", "title", "subtitle", "text", "item_no"]),
    ("namaz_texts", "namaz/texts.json", ["code", "name", "text"]),
    ("namaz_surahs", "namaz/surahs.json", ["code", "name", "text"]),
    ("namaz_positions", "namaz/positions.json", ["id", "code", "name", "description"]),
    ("namaz_wudu_steps", "namaz/wudu_steps.json", ["id", "step_no", "name", "title", "text"]),
    ("namaz_ui", "namaz/ui.json", ["key", "section", "text"]),
]


def load_json(path):
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def insert_rows(conn, table, columns, rows):
    placeholders = ", ".join("?" for _ in columns)
    sql = "INSERT INTO %s (%s) VALUES (%s)" % (table, ", ".join(columns), placeholders)
    conn.executemany(sql, ([row.get(col) for col in columns] for row in rows))


def build(data_dir, db_path):
    data_dir = Path(data_dir)
    db_path = Path(db_path)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = db_path.with_name(db_path.name + ".tmp")
    if tmp_path.exists():
        tmp_path.unlink()

    conn = sqlite3.connect(str(tmp_path))
    try:
        conn.execute("PRAGMA foreign_keys = ON")
        conn.executescript(SCHEMA)

        for table, rel, columns in TABLES:
            rows = load_json(data_dir / rel)
            insert_rows(conn, table, columns, rows)
            print("%-24s %6d" % (table, len(rows)))

        collections = load_json(data_dir / "hadith" / "collections.json")
        total_hadiths = 0
        for coll in collections:
            rows = load_json(data_dir / "hadith" / (coll["id"] + ".json"))
            insert_rows(
                conn,
                "hadiths",
                ["id", "collection", "num", "arabic_num", "book", "book_hadith",
                 "text_ru", "text_ar", "grades_ru", "grades_ar", "source"],
                [dict(row, collection=coll["id"]) for row in rows],
            )
            total_hadiths += len(rows)
            print("%-24s %6d" % ("hadiths/" + coll["id"], len(rows)))
        print("%-24s %6d" % ("hadiths (всего)", total_hadiths))

        conn.commit()
        conn.execute("VACUUM")
        integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
        if integrity != "ok":
            raise RuntimeError("integrity_check: " + integrity)
    finally:
        conn.close()

    os.replace(str(tmp_path), str(db_path))
    print("Готово: %s (%.1f МБ)" % (db_path, os.path.getsize(db_path) / 1048576.0))


def main():
    parser = argparse.ArgumentParser(description="Собрать maktaba.db из data/")
    parser.add_argument("--data", default=str(DATA_DIR), help="папка с JSON-материалами")
    parser.add_argument("--out", default=str(DEFAULT_DB), help="куда записать maktaba.db")
    args = parser.parse_args()
    build(args.data, args.out)


if __name__ == "__main__":
    main()
