#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Maktaba — локальный веб-сервер для библиотеки maktaba.db.

Запуск:
    python app.py --port 8765
"""

import argparse
import csv
import io
import json
import os
import re
import sqlite3
import sys
import time
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urlparse

APP_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(APP_DIR, "static")

MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".ico": "image/x-icon",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
}

HADITH_COLLECTIONS = {
    "Сахих аль-Бухари": "bukhari",
    "Сахих Муслим": "muslim",
    "Сунан Абу Дауда": "abudawud",
    "Джами ат-Тирмизи": "tirmidhi",
    "Сунан ан-Насаи": "nasai",
    "Сунан Ибн Маджи": "ibnmajah",
    "Муватта Малика": "malik",
    "Сорок хадисов ан-Навави": "nawawi",
    "Сорок кудси хадисов": "qudsi",
}

PRAYER_CODES = {
    "Фаджр": "fajr",
    "Зухр": "dhuhr",
    "Аср": "asr",
    "Магриб": "maghrib",
    "Иша": "isha",
    "Витр": "vitir",
}

SEARCH_SOURCES = ("all", "quran", "hadith", "tafsir", "namaz")

COLUMN_LABELS = {
    "about": "Описание",
    "abuadel": "Абу Адель",
    "arabic_num": "Арабский номер",
    "article_id": "Статья",
    "author": "Автор",
    "author_ar": "Автор (араб.)",
    "author_ru": "Автор",
    "ayat": "Аят",
    "ayats_count": "Аятов",
    "book": "Книга",
    "book_hadith": "Хадис в книге",
    "code": "Код",
    "collection": "Сборник (код)",
    "collection_name": "Сборник",
    "created_at": "Создано",
    "description": "Описание",
    "duration": "Длительность",
    "engine": "Движок",
    "full_text": "Полный текст",
    "grades_ar": "Оценка (араб.)",
    "grades_ru": "Оценка",
    "hadiths_count": "Хадисов",
    "id": "ID",
    "images": "Изображения",
    "instruction": "Структура",
    "item_no": "Пункт",
    "key": "Ключ",
    "kind": "Вид",
    "kind_gen": "Вид (грам.)",
    "kuliev": "Кулиев",
    "msg_no": "Сообщение",
    "n": "№ суры",
    "name": "Название",
    "name_ar": "Название (араб.)",
    "name_en": "Название (англ.)",
    "name_lat": "Название (латиница)",
    "name_ru": "Название",
    "num": "Номер",
    "order_no": "Порядок",
    "page_text": "Текст страницы",
    "parent_no": "Родительский пункт",
    "prayer": "Молитва",
    "prayer_id": "Молитва (ID)",
    "query": "Запрос",
    "rakaat": "Ракаат",
    "rakaats": "Ракааты",
    "rakaats_formula": "Формула ракаатов",
    "recite_early": "Чтение в начале",
    "recite_late": "Чтение в конце",
    "ref": "Ссылка",
    "rows_count": "Строк",
    "section": "Раздел",
    "sections_count": "Книг",
    "source": "Источник",
    "start_time": "Время",
    "step_code": "Код шага",
    "step_no": "Шаг",
    "step_title": "Название шага",
    "steps_count": "Шагов",
    "subtitle": "Подзаголовок",
    "sura": "Сура",
    "sura_name": "Сура",
    "surah_code": "Сура (код)",
    "surah_name": "Сура",
    "surah_note": "О сурах",
    "table_name": "Таблица",
    "text": "Текст",
    "text_ar": "Текст (араб.)",
    "text_len": "Длина текста",
    "text_ru": "Текст (рус.)",
    "title": "Заголовок",
    "translit": "Транслитерация",
    "type": "Тип",
    "type_ru": "Тип (рус.)",
}


TABLE_INFO = [
    ("Коран", "quran_suras", "114 сур: арабское и русское название, латиница, число аятов, мекканская или мединская."),
    ("Коран", "quran_ayats", "6236 аятов: арабский текст и транслитерация. Переводы — в таблице quran_translations."),
    ("Коран", "quran_translations", "Переводы Корана: строка = аят + автор (Кулиев, Абу Адель)."),
    ("Коран", "quran_tafsir", "Тафсир Корана: полные толкования аятов, автор (Ибн Касир, ас-Саади)."),
    ("Хадисы", "hadith_collections", "9 сборников хадисов: названия, авторы, число хадисов и книг."),
    ("Хадисы", "hadiths", "16386 хадисов: русский и арабский текст, номер, книга, оценка достоверности, источник."),
    ("Намаз", "namaz_prayers", "6 молитв суток: вид, число ракаатов, время, структура, описание."),
    ("Намаз", "namaz_step_pages", "Шаги молитв: строка = шаг со всеми текстами шага."),
    ("Намаз", "namaz_prayer_pages", "Полный текст каждой молитвы одной строкой."),
    ("Намаз", "namaz_articles", "6 статей раздела «Намаз»."),
    ("Намаз", "namaz_article_blocks", "Блоки статей в порядке чтения: абзацы, списки, врезки, цитаты."),
    ("Намаз", "namaz_texts", "Произносимые формулы намаза с названиями."),
    ("Намаз", "namaz_surahs", "4 короткие суры для намаза в транслитерации."),
    ("Намаз", "namaz_positions", "9 позиций тела в молитве с описаниями."),
    ("Намаз", "namaz_wudu_steps", "Омовение (вуду): 9 шагов от намерения до мытья ног."),
    ("Намаз", "namaz_ui", "Служебные тексты раздела «Намаз»: подготовка, кибла, подписи."),
]

def table_meta(name):
    for section, table, about in TABLE_INFO:
        if table == name:
            return section, about
    return "", ""


def column_label(name):
    return COLUMN_LABELS.get(name, name)


def clamp(value, low, high, default):
    try:
        value = int(value)
    except (TypeError, ValueError):
        return default
    return max(low, min(high, value))


def qident(name):
    return '"' + str(name).replace('"', '""') + '"'


def like_escape(text):
    return str(text).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


ARABIC_RE = re.compile(r"[\u0600-\u06FF]")
ARABIC_DIACRITICS_RE = re.compile(r"[\u064B-\u065F\u0670\u0640]")
ARABIC_FOLD = str.maketrans({
    "\u0623": "\u0627",  # أ
    "\u0625": "\u0627",  # إ
    "\u0622": "\u0627",  # آ
    "\u0671": "\u0627",  # ٱ
    "\u0649": "\u064A",  # ى
    "\u0629": "\u0647",  # ة
    "\u0624": "\u0648",  # ؤ
    "\u0626": "\u064A",  # ئ
})


def normalize_arabic(value):
    return ARABIC_DIACRITICS_RE.sub("", value).translate(ARABIC_FOLD)


def search_fold(value, arabic=False):
    text = str(value or "").casefold().replace("ё", "е")
    if arabic:
        text = normalize_arabic(text)
    return text


def format_hadith_num(value):
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


def row_value(value):
    if isinstance(value, bytes):
        return "[BLOB %d байт]" % len(value)
    return value


def fetch_rows(cur):
    columns = [d[0] for d in cur.description] if cur.description else []
    rows = [[row_value(v) for v in row] for row in cur.fetchall()]
    return columns, rows


def search_target(source, ref, hadith_ids):
    """Куда вести результат поиска внутри сайта."""
    if source.startswith("Коран") or source.startswith("Тафсир"):
        m = re.search(r"(\d+):(\d+)", ref or "")
        if m:
            return "/quran/%s/%s" % (m.group(1), m.group(2))
        return "/quran"
    if source.startswith("Хадисы"):
        collection = None
        for name, cid in HADITH_COLLECTIONS.items():
            if name in source:
                collection = cid
                break
        m = re.search(r"№\s*([0-9]+(?:\.[0-9]+)?)", ref or "")
        if collection and m:
            raw = m.group(1)
            key = (collection, float(raw) if "." in raw else int(raw))
            if key in hadith_ids:
                return "/hadith/item/%s" % hadith_ids[key]
            return "/hadith/%s?num=%s" % (collection, raw)
        return "/hadith"
    if source.startswith("Намаз"):
        if "статья" in source:
            m = re.search(r"ст\.\s*(\d+)", ref or "")
            return "/namaz/article/%s" % m.group(1) if m else "/namaz/articles"
        if "молитва" in source:
            for name, code in PRAYER_CODES.items():
                if (ref or "").startswith(name):
                    return "/namaz/prayer/%s" % code
            return "/namaz"
        if "страница шага" in source:
            for name, code in PRAYER_CODES.items():
                if (ref or "").startswith(name):
                    return "/namaz/prayer/%s" % code
            return "/namaz"
        if "формула" in source:
            return "/namaz/texts"
        if "омовение" in source:
            return "/namaz/wudu"
        if "сура" in source:
            return "/namaz/surahs"
        if "позиция" in source:
            return "/namaz/positions"
        return "/namaz"
    return "/"


def search_collect(conn, text, src, mode):
    """Поиск по обычным таблицам базы, без полнотекстовых индексов."""
    arabic = bool(ARABIC_RE.search(text))
    query = search_fold(text, arabic)
    terms = [t for t in re.split(r"\s+", query) if t]

    if mode == "words" and terms:
        patterns = [
            re.compile(r"(?<!\w)" + re.escape(term) + r"(?!\w)")
            for term in terms
        ]

        def matches(value):
            folded = search_fold(value, arabic)
            return all(pattern.search(folded) for pattern in patterns)
    elif terms:
        def matches(value):
            folded = search_fold(value, arabic)
            return all(term in folded for term in terms)
    else:
        def matches(value):
            return False

    rows = []

    def add(source, ref, value):
        if value and matches(value):
            rows.append({"source": source, "ref": ref, "text": value})

    want_all = src == "all"
    want_quran = want_all or src == "quran"
    want_tafsir = want_all or src == "tafsir"
    want_hadith = want_all or src == "hadith"
    want_namaz = want_all or src == "namaz"

    if want_quran:
        for r in conn.execute(
            "SELECT a.sura, a.ayat, a.text_ar, a.translit, s.name_ru "
            "FROM quran_ayats a JOIN quran_suras s ON s.n = a.sura "
            "ORDER BY a.sura, a.ayat"
        ):
            ref = "%s:%s (%s)" % (r["sura"], r["ayat"], r["name_ru"])
            add("Коран · арабский оригинал", ref, r["text_ar"])
            add("Коран · транслитерация", ref, r["translit"])

        labels = {
            "Кулиев": "Коран · перевод Кулиева",
            "Абу Адель": "Коран · перевод Абу Аделя",
        }
        for r in conn.execute(
            "SELECT t.sura, t.ayat, t.author, t.text, s.name_ru "
            "FROM quran_translations t JOIN quran_suras s ON s.n = t.sura "
            "ORDER BY t.sura, t.ayat, t.author"
        ):
            ref = "%s:%s (%s)" % (r["sura"], r["ayat"], r["name_ru"])
            add(labels.get(r["author"], "Коран · перевод " + r["author"]), ref, r["text"])

    if want_tafsir:
        tafsir_labels = {
            "Ибн Касир": "Тафсир Ибн Касира",
            "ас-Саади": "Тафсир ас-Саади",
        }
        for r in conn.execute(
            "SELECT t.sura, t.ayat, t.author, t.text, s.name_ru "
            "FROM quran_tafsir t JOIN quran_suras s ON s.n = t.sura "
            "ORDER BY t.sura, t.ayat, t.author"
        ):
            ref = "%s:%s (%s)" % (r["sura"], r["ayat"], r["name_ru"])
            add(tafsir_labels.get(r["author"], "Тафсир · " + r["author"]), ref, r["text"])

    if want_hadith:
        for r in conn.execute(
            "SELECT h.collection, c.name_ru, h.num, h.book, h.text_ru, h.text_ar "
            "FROM hadiths h JOIN hadith_collections c ON c.id = h.collection "
            "ORDER BY h.id"
        ):
            ref = "№ %s · книга %s" % (format_hadith_num(r["num"]), r["book"])
            add("Хадисы · %s (русский)" % r["name_ru"], ref, r["text_ru"])
            add("Хадисы · %s (арабский)" % r["name_ru"], ref, r["text_ar"])

    if want_namaz:
        for r in conn.execute(
            "SELECT name, kind, rakaats, rakaats_formula, duration, start_time, "
            "subtitle, instruction, description, surah_note, recite_early, recite_late "
            "FROM namaz_prayers ORDER BY id"
        ):
            for field in (
                "name", "kind", "rakaats", "rakaats_formula", "duration", "start_time",
                "subtitle", "instruction", "description", "surah_note",
                "recite_early", "recite_late",
            ):
                add("Намаз · молитва", r["name"], r[field])

        for r in conn.execute(
            "SELECT p.name AS prayer, s.step_no, s.step_title, s.page_text "
            "FROM namaz_step_pages s JOIN namaz_prayers p ON p.id = s.prayer_id "
            "ORDER BY s.id"
        ):
            ref = "%s · шаг %s" % (r["prayer"], r["step_no"])
            add("Намаз · страница шага", ref, r["step_title"])
            add("Намаз · страница шага", ref, r["page_text"])

        for r in conn.execute(
            "SELECT step_no, name, title, text FROM namaz_wudu_steps ORDER BY step_no, id"
        ):
            ref = "шаг %s · %s" % (r["step_no"], r["name"])
            add("Намаз · омовение", ref, r["name"])
            add("Намаз · омовение", ref, r["title"])
            add("Намаз · омовение", ref, r["text"])

        for r in conn.execute("SELECT code, name, text FROM namaz_texts ORDER BY code"):
            add("Намаз · формула", r["code"], r["name"])
            add("Намаз · формула", r["code"], r["text"])

        for r in conn.execute("SELECT code, name, text FROM namaz_surahs ORDER BY code"):
            add("Намаз · сура", r["name"], r["text"])

        for r in conn.execute("SELECT name, description FROM namaz_positions ORDER BY id"):
            add("Намаз · позиция", r["name"], r["name"])
            add("Намаз · позиция", r["name"], r["description"])

        for r in conn.execute(
            "SELECT id, order_no, title, subtitle FROM namaz_articles ORDER BY order_no"
        ):
            ref = "ст. %s" % r["order_no"]
            add("Намаз · статья", ref, r["title"])
            add("Намаз · статья", ref, r["subtitle"])

        for r in conn.execute(
            "SELECT article_id, order_no, type, title, subtitle, text "
            "FROM namaz_article_blocks ORDER BY article_id, order_no"
        ):
            ref = "ст. %s · блок %s" % (r["article_id"], r["order_no"])
            add("Намаз · статья", ref, r["title"])
            add("Намаз · статья", ref, r["subtitle"])
            add("Намаз · статья", ref, r["text"])

        for r in conn.execute("SELECT key, section, text FROM namaz_ui ORDER BY section, key"):
            add("Намаз · интерфейс", r["key"], r["text"])

    return rows


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "Maktaba/1.0"

    def log_message(self, fmt, *args):
        if self.path.startswith("/api/"):
            sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def send_bytes(self, body, content_type, status=200, extra=None):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.send_header("X-UA-Compatible", "IE=edge")
        if extra:
            for key, value in extra.items():
                self.send_header(key, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def send_json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False, default=str).encode("utf-8")
        self.send_bytes(body, "application/json; charset=utf-8", status)

    def send_api_error(self, message, status=400):
        self.send_json({"error": str(message)}, status)

    def read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length > 8 * 1024 * 1024:
            raise ValueError("Слишком большой запрос")
        raw = self.rfile.read(length) if length else b""
        if not raw:
            return {}
        return json.loads(raw.decode("utf-8"))

    def connect(self, readonly=True):
        uri = Path(self.server.db_path).resolve().as_uri() + "?mode=ro"
        conn = sqlite3.connect(uri, uri=True, timeout=20)
        conn.row_factory = sqlite3.Row
        return conn

    def do_GET(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        try:
            if path.startswith("/api/"):
                self.api_get(path, parse_qs(parsed.query, keep_blank_values=True))
            else:
                self.serve_static(path)
        except BrokenPipeError:
            pass
        except Exception as exc:
            traceback.print_exc()
            try:
                self.send_api_error(str(exc), 500)
            except Exception:
                pass

    def do_HEAD(self):
        self.do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        try:
            data = self.read_json()
            self.api_write(unquote(parsed.path), data, "POST")
        except BrokenPipeError:
            pass
        except Exception as exc:
            traceback.print_exc()
            try:
                self.send_api_error(str(exc), 500)
            except Exception:
                pass

    def do_PUT(self):
        parsed = urlparse(self.path)
        try:
            data = self.read_json()
            self.api_write(unquote(parsed.path), data, "PUT")
        except BrokenPipeError:
            pass
        except Exception as exc:
            traceback.print_exc()
            try:
                self.send_api_error(str(exc), 500)
            except Exception:
                pass

    def do_DELETE(self):
        parsed = urlparse(self.path)
        try:
            data = self.read_json()
            self.api_write(unquote(parsed.path), data, "DELETE")
        except BrokenPipeError:
            pass
        except Exception as exc:
            traceback.print_exc()
            try:
                self.send_api_error(str(exc), 500)
            except Exception:
                pass

    def serve_static(self, path):
        if path in ("", "/"):
            path = "/index.html"
        rel = path.lstrip("/")
        target = os.path.realpath(os.path.join(STATIC_DIR, rel))
        root = os.path.realpath(STATIC_DIR)
        if not (target == root or target.startswith(root + os.sep)):
            self.send_bytes(b"Not found", "text/plain; charset=utf-8", 404)
            return
        if not os.path.isfile(target):
            self.send_bytes(b"Not found", "text/plain; charset=utf-8", 404)
            return
        ext = os.path.splitext(target)[1].lower()
        ctype = MIME.get(ext, "application/octet-stream")
        with open(target, "rb") as fh:
            body = fh.read()
        self.send_bytes(body, ctype)

    def api_get(self, path, q):
        if path == "/api/meta":
            return self.api_meta()
        if path == "/api/quran/suras":
            return self.api_suras()
        if path == "/api/quran/sura":
            return self.api_sura(q)
        if path == "/api/quran/ayat":
            return self.api_ayat(q)
        if path == "/api/quran/random":
            return self.api_quran_random()
        if path == "/api/hadith/collections":
            return self.api_collections()
        if path == "/api/hadith/list":
            return self.api_hadith_list(q)
        if path == "/api/hadith/item":
            return self.api_hadith_item(q)
        if path == "/api/hadith/random":
            return self.api_hadith_random()
        if path == "/api/namaz/prayers":
            return self.api_prayers()
        if path == "/api/namaz/prayer":
            return self.api_prayer(q)
        if path == "/api/namaz/wudu":
            return self.api_simple_table("SELECT * FROM namaz_wudu_steps ORDER BY step_no")
        if path == "/api/namaz/texts":
            return self.api_simple_table("SELECT * FROM namaz_texts ORDER BY code")
        if path == "/api/namaz/surahs":
            return self.api_simple_table("SELECT * FROM namaz_surahs ORDER BY code")
        if path == "/api/namaz/positions":
            return self.api_simple_table("SELECT * FROM namaz_positions ORDER BY id")
        if path == "/api/namaz/articles":
            return self.api_simple_table("SELECT * FROM namaz_articles ORDER BY order_no")
        if path == "/api/namaz/article":
            return self.api_article(q)
        if path == "/api/namaz/ui":
            return self.api_simple_table("SELECT * FROM namaz_ui ORDER BY section, key")
        if path == "/api/search":
            return self.api_search(q)
        if path == "/api/db/tables":
            return self.api_db_tables()
        if path == "/api/db/table":
            return self.api_db_table(q)
        if path == "/api/db/export":
            return self.api_db_export(q)
        if path == "/api/dbinfo":
            return self.api_dbinfo()
        self.send_api_error("Неизвестный метод API: " + path, 404)

    def db_info_rows(self, conn):
        rows = []
        for section, table, about in TABLE_INFO:
            count = conn.execute("SELECT count(*) FROM " + qident(table)).fetchone()[0]
            rows.append({
                "section": section,
                "table_name": table,
                "rows_count": count,
                "about": about,
            })
        return rows

    def api_meta(self):
        conn = self.connect(readonly=True)
        try:
            counts = {}
            for key, sql in (
                ("suras", "SELECT count(*) FROM quran_suras"),
                ("ayats", "SELECT count(*) FROM quran_ayats"),
                ("tafsir", "SELECT count(*) FROM quran_tafsir"),
                ("hadiths", "SELECT count(*) FROM hadiths"),
                ("collections", "SELECT count(*) FROM hadith_collections"),
                ("prayers", "SELECT count(*) FROM namaz_prayers"),
                ("prayer_steps", "SELECT count(*) FROM namaz_step_pages"),
                ("articles", "SELECT count(*) FROM namaz_articles"),
            ):
                counts[key] = conn.execute(sql).fetchone()[0]
            info = self.db_info_rows(conn)
            sections = {}
            for row in info:
                sections.setdefault(row["section"], []).append(row)
            self.send_json(
                {
                    "counts": counts,
                    "db_info": info,
                    "sections": sections,
                }
            )
        finally:
            conn.close()

    def api_suras(self):
        conn = self.connect(readonly=True)
        try:
            rows = [dict(r) for r in conn.execute("SELECT * FROM quran_suras ORDER BY n")]
            self.send_json({"suras": rows})
        finally:
            conn.close()

    def api_sura(self, q):
        n = clamp(q.get("n", ["1"])[0], 1, 114, 1)
        conn = self.connect(readonly=True)
        try:
            sura = conn.execute("SELECT * FROM quran_suras WHERE n=?", (n,)).fetchone()
            if not sura:
                return self.send_api_error("Сура не найдена", 404)
            translations = {}
            for r in conn.execute(
                "SELECT ayat, author, text FROM quran_translations WHERE sura=?", (n,)
            ):
                translations.setdefault(r["ayat"], {})[r["author"]] = r["text"]
            tafsir_ayats = {
                r["ayat"]
                for r in conn.execute(
                    "SELECT DISTINCT ayat FROM quran_tafsir WHERE sura=?", (n,)
                )
            }
            ayats = []
            for r in conn.execute(
                "SELECT sura, ayat, text_ar, translit FROM quran_ayats "
                "WHERE sura=? ORDER BY ayat", (n,)
            ):
                item = dict(r)
                tr = translations.get(r["ayat"], {})
                item["kuliev"] = tr.get("Кулиев", "")
                item["abuadel"] = tr.get("Абу Адель", "")
                item["has_tafsir"] = r["ayat"] in tafsir_ayats
                ayats.append(item)
            self.send_json({"sura": dict(sura), "ayats": ayats})
        finally:
            conn.close()

    def api_ayat(self, q):
        sura = clamp(q.get("sura", ["1"])[0], 1, 114, 1)
        ayat = clamp(q.get("ayat", ["1"])[0], 1, 300, 1)
        conn = self.connect(readonly=True)
        try:
            row = conn.execute(
                "SELECT sura, ayat, text_ar, translit FROM quran_ayats WHERE sura=? AND ayat=?",
                (sura, ayat),
            ).fetchone()
            if not row:
                return self.send_api_error("Аят не найден", 404)
            translations = [
                dict(r)
                for r in conn.execute(
                    "SELECT author, text FROM quran_translations "
                    "WHERE sura=? AND ayat=? ORDER BY author",
                    (sura, ayat),
                )
            ]
            tafsir = [
                dict(r)
                for r in conn.execute(
                    "SELECT author, text FROM quran_tafsir WHERE sura=? AND ayat=? "
                    "ORDER BY CASE author WHEN 'Ибн Касир' THEN 0 "
                    "WHEN 'ас-Саади' THEN 1 ELSE 2 END, author",
                    (sura, ayat),
                )
            ]
            self.send_json(
                {
                    "ayat": dict(row),
                    "translations": translations,
                    "tafsir": tafsir,
                }
            )
        finally:
            conn.close()

    def api_quran_random(self):
        conn = self.connect(readonly=True)
        try:
            row = conn.execute(
                "SELECT a.sura, s.name_ru AS sura_name, a.ayat, a.text_ar, a.translit, "
                "(SELECT text FROM quran_translations t WHERE t.sura=a.sura AND t.ayat=a.ayat "
                " AND t.author='Кулиев') AS kuliev, "
                "(SELECT text FROM quran_translations t WHERE t.sura=a.sura AND t.ayat=a.ayat "
                " AND t.author='Абу Адель') AS abuadel "
                "FROM quran_ayats a JOIN quran_suras s ON s.n=a.sura "
                "ORDER BY RANDOM() LIMIT 1"
            ).fetchone()
            self.send_json({"ayat": dict(row)})
        finally:
            conn.close()

    def api_collections(self):
        conn = self.connect(readonly=True)
        try:
            rows = [dict(r) for r in conn.execute("SELECT * FROM hadith_collections ORDER BY id")]
            self.send_json({"collections": rows})
        finally:
            conn.close()

    def api_hadith_list(self, q):
        collection = q.get("collection", ["bukhari"])[0]
        page = clamp(q.get("page", ["1"])[0], 1, 100000, 1)
        per = clamp(q.get("per", ["25"])[0], 5, 100, 25)
        book = q.get("book", [""])[0]
        text = q.get("q", [""])[0].strip()
        grade = q.get("grade", [""])[0].strip()
        num = q.get("num", [""])[0].strip()
        sort = q.get("sort", ["num"])[0]
        direction = q.get("dir", ["asc"])[0].lower()
        if sort not in ("num", "id", "book", "book_hadith"):
            sort = "num"
        if direction not in ("asc", "desc"):
            direction = "asc"

        conn = self.connect(readonly=True)
        try:
            coll = conn.execute(
                "SELECT * FROM hadith_collections WHERE id=?", (collection,)
            ).fetchone()
            if not coll:
                return self.send_api_error("Сборник не найден", 404)
            where = ["collection=?"]
            params = [collection]
            if book:
                try:
                    book_value = int(book)
                except ValueError:
                    book_value = None
                if book_value is not None:
                    where.append("book=?")
                    params.append(book_value)
            if num:
                try:
                    num_value = int(num)
                except ValueError:
                    num_value = None
                if num_value is not None:
                    where.append("num=?")
                    params.append(num_value)
            if text:
                like = "%" + like_escape(text) + "%"
                where.append(
                    "(text_ru LIKE ? ESCAPE '\\' OR text_ar LIKE ? ESCAPE '\\' OR grades_ru LIKE ? ESCAPE '\\')"
                )
                params.extend([like, like, like])
            if grade:
                where.append("grades_ru LIKE ? ESCAPE '\\'")
                params.append("%" + like_escape(grade) + "%")
            where_sql = " WHERE " + " AND ".join(where)
            total = conn.execute("SELECT count(*) FROM hadiths" + where_sql, params).fetchone()[0]
            pages = max(1, (total + per - 1) // per)
            page = min(page, pages)
            rows = [
                dict(r)
                for r in conn.execute(
                    "SELECT id, num, book, book_hadith, text_ru, grades_ru, source FROM hadiths"
                    + where_sql
                    + " ORDER BY " + sort + " " + direction
                    + " LIMIT ? OFFSET ?",
                    params + [per, (page - 1) * per],
                )
            ]
            books = [
                dict(r)
                for r in conn.execute(
                    "SELECT book, count(*) AS cnt, min(num) AS first_num, max(num) AS last_num "
                    "FROM hadiths WHERE collection=? GROUP BY book ORDER BY book",
                    (collection,),
                )
            ]
            self.send_json(
                {
                    "collection": dict(coll),
                    "total": total,
                    "page": page,
                    "pages": pages,
                    "per": per,
                    "rows": rows,
                    "books": books,
                }
            )
        finally:
            conn.close()

    def api_hadith_item(self, q):
        hid = clamp(q.get("id", ["0"])[0], 1, 10**9, 0)
        conn = self.connect(readonly=True)
        try:
            row = conn.execute("SELECT * FROM hadiths WHERE id=?", (hid,)).fetchone()
            if not row:
                return self.send_api_error("Хадис не найден", 404)
            coll = conn.execute(
                "SELECT * FROM hadith_collections WHERE id=?", (row["collection"],)
            ).fetchone()
            prev_row = conn.execute(
                "SELECT id, num FROM hadiths WHERE collection=? AND num<? ORDER BY num DESC LIMIT 1",
                (row["collection"], row["num"]),
            ).fetchone()
            next_row = conn.execute(
                "SELECT id, num FROM hadiths WHERE collection=? AND num>? ORDER BY num ASC LIMIT 1",
                (row["collection"], row["num"]),
            ).fetchone()
            self.send_json(
                {
                    "hadith": dict(row),
                    "collection": dict(coll) if coll else None,
                    "prev": dict(prev_row) if prev_row else None,
                    "next": dict(next_row) if next_row else None,
                }
            )
        finally:
            conn.close()

    def api_hadith_random(self):
        conn = self.connect(readonly=True)
        try:
            row = conn.execute(
                "SELECT h.id, h.collection, c.name_ru AS collection_name, h.num, "
                "h.text_ru, h.grades_ru "
                "FROM hadiths h JOIN hadith_collections c ON c.id=h.collection "
                "ORDER BY RANDOM() LIMIT 1"
            ).fetchone()
            self.send_json({"hadith": dict(row)})
        finally:
            conn.close()

    def api_prayers(self):
        conn = self.connect(readonly=True)
        try:
            rows = [dict(r) for r in conn.execute("SELECT * FROM namaz_prayers ORDER BY id")]
            self.send_json({"prayers": rows})
        finally:
            conn.close()

    def api_prayer(self, q):
        code = q.get("code", ["fajr"])[0]
        conn = self.connect(readonly=True)
        try:
            prayer = conn.execute("SELECT * FROM namaz_prayers WHERE code=?", (code,)).fetchone()
            if not prayer:
                return self.send_api_error("Молитва не найдена", 404)
            steps = [
                dict(r)
                for r in conn.execute(
                    "SELECT * FROM namaz_step_pages WHERE prayer_id=? ORDER BY step_no",
                    (prayer["id"],),
                )
            ]
            page = conn.execute(
                "SELECT * FROM namaz_prayer_pages WHERE prayer_id=?", (prayer["id"],)
            ).fetchone()
            self.send_json(
                {
                    "prayer": dict(prayer),
                    "steps": steps,
                    "page": dict(page) if page else None,
                }
            )
        finally:
            conn.close()

    def api_simple_table(self, sql):
        conn = self.connect(readonly=True)
        try:
            columns, rows = fetch_rows(conn.execute(sql))
            self.send_json({"columns": columns, "rows": rows})
        finally:
            conn.close()

    def api_article(self, q):
        aid = clamp(q.get("id", ["1"])[0], 1, 10**6, 1)
        conn = self.connect(readonly=True)
        try:
            article = conn.execute("SELECT * FROM namaz_articles WHERE id=?", (aid,)).fetchone()
            if not article:
                return self.send_api_error("Статья не найдена", 404)
            blocks = [
                dict(r)
                for r in conn.execute(
                    "SELECT * FROM namaz_article_blocks WHERE article_id=? ORDER BY order_no",
                    (aid,),
                )
            ]
            self.send_json({"article": dict(article), "blocks": blocks})
        finally:
            conn.close()

    def api_search(self, q):
        started = time.time()
        text = q.get("q", [""])[0].strip()
        src = q.get("src", ["all"])[0]
        mode = q.get("mode", ["substr"])[0]
        page = clamp(q.get("page", ["1"])[0], 1, 10000, 1)
        per = clamp(q.get("per", ["25"])[0], 5, 100, 25)
        if src not in SEARCH_SOURCES:
            src = "all"
        if mode not in ("substr", "words"):
            mode = "substr"
        if not text:
            return self.send_json(
                {"q": "", "src": src, "mode": mode, "total": 0, "page": 1,
                 "pages": 0, "per": per, "rows": [], "ms": 0}
            )

        conn = self.connect(readonly=True)
        try:
            matched = search_collect(conn, text, src, mode)
            total = len(matched)
            pages = max(1, (total + per - 1) // per)
            page = min(page, pages)
            rows = matched[(page - 1) * per: page * per]

            pairs = set()
            for row in rows:
                if row["source"].startswith("Хадисы"):
                    collection = None
                    for name, cid in HADITH_COLLECTIONS.items():
                        if name in row["source"]:
                            collection = cid
                            break
                    m = re.search(r"№\s*([0-9]+(?:\.[0-9]+)?)", row["ref"] or "")
                    if collection and m:
                        num = m.group(1)
                        num = float(num) if "." in num else int(num)
                        pairs.add((collection, num))
            hadith_ids = {}
            if pairs:
                clauses = " OR ".join("(collection=? AND num=?)" for _ in pairs)
                flat = []
                for pair in pairs:
                    flat.extend(pair)
                for r in conn.execute(
                    "SELECT id, collection, num FROM hadiths WHERE " + clauses, flat
                ):
                    hadith_ids[(r["collection"], r["num"])] = r["id"]
            for row in rows:
                row["target"] = search_target(row["source"], row["ref"], hadith_ids)

            self.send_json(
                {
                    "q": text,
                    "src": src,
                    "mode": mode,
                    "total": total,
                    "page": page,
                    "pages": pages,
                    "per": per,
                    "rows": rows,
                    "ms": int((time.time() - started) * 1000),
                }
            )
        finally:
            conn.close()

    def api_db_tables(self):
        conn = self.connect(readonly=True)
        try:
            rows = []
            for r in conn.execute(
                "SELECT name, type, sql FROM sqlite_master "
                "WHERE type IN ('table','view') AND sql IS NOT NULL "
                "AND name NOT LIKE 'sqlite_%' "
                "ORDER BY type DESC, name"
            ):
                section, about = table_meta(r["name"])
                try:
                    count = conn.execute(
                        "SELECT count(*) FROM " + qident(r["name"])
                    ).fetchone()[0]
                except sqlite3.Error:
                    count = None
                rows.append(
                    {
                        "name": r["name"],
                        "type": r["type"],
                        "section": section,
                        "rows": count,
                        "about": about,
                    }
                )
            self.send_json({"tables": rows})
        finally:
            conn.close()

    def table_filter_sql(self, columns, filt, col):
        if not filt:
            return "", []
        like = "%" + like_escape(filt) + "%"
        if col and col in columns:
            return " WHERE CAST(%s AS TEXT) LIKE ? ESCAPE '\\'" % qident(col), [like]
        parts = ["CAST(%s AS TEXT) LIKE ? ESCAPE '\\'" % qident(c) for c in columns]
        return " WHERE (" + " OR ".join(parts) + ")", [like] * len(columns)

    def api_db_table(self, q):
        name = q.get("name", [""])[0]
        page = clamp(q.get("page", ["1"])[0], 1, 1000000, 1)
        per = clamp(q.get("per", ["50"])[0], 5, 200, 50)
        filt = q.get("filter", [""])[0].strip()
        col = q.get("col", [""])[0]
        sort = q.get("sort", [""])[0]
        direction = q.get("dir", ["asc"])[0].lower()
        if direction not in ("asc", "desc"):
            direction = "asc"
        conn = self.connect(readonly=True)
        try:
            meta = conn.execute(
                "SELECT name, type, sql FROM sqlite_master WHERE name=? AND type IN ('table','view')",
                (name,),
            ).fetchone()
            if not meta:
                return self.send_api_error("Таблица не найдена", 404)
            columns = [r[1] for r in conn.execute("PRAGMA table_info(%s)" % qident(name))]
            if not columns:
                return self.send_api_error("Не удалось прочитать столбцы", 400)
            if sort not in columns:
                sort = columns[0]
            where_sql, params = self.table_filter_sql(columns, filt, col)
            total = conn.execute(
                "SELECT count(*) FROM " + qident(name) + where_sql, params
            ).fetchone()[0]
            pages = max(1, (total + per - 1) // per)
            page = min(page, pages)
            cur = conn.execute(
                "SELECT * FROM " + qident(name) + where_sql
                + " ORDER BY " + qident(sort) + " " + direction
                + " LIMIT ? OFFSET ?",
                params + [per, (page - 1) * per],
            )
            result_columns, rows = fetch_rows(cur)
            section, about = table_meta(name)
            self.send_json(
                {
                    "name": name,
                    "type": meta["type"],
                    "schema": meta["sql"],
                    "section": section,
                    "about": about,
                    "columns": result_columns,
                    "labels": {c: column_label(c) for c in result_columns},
                    "all_columns": columns,
                    "all_labels": {c: column_label(c) for c in columns},
                    "rows": rows,
                    "total": total,
                    "page": page,
                    "pages": pages,
                    "per": per,
                    "sort": sort,
                    "dir": direction,
                    "filter": filt,
                    "col": col,
                }
            )
        finally:
            conn.close()

    def api_db_export(self, q):
        name = q.get("name", [""])[0]
        filt = q.get("filter", [""])[0].strip()
        col = q.get("col", [""])[0]
        sort = q.get("sort", [""])[0]
        direction = q.get("dir", ["asc"])[0].lower()
        if direction not in ("asc", "desc"):
            direction = "asc"
        conn = self.connect(readonly=True)
        try:
            meta = conn.execute(
                "SELECT name FROM sqlite_master WHERE name=? AND type IN ('table','view')", (name,)
            ).fetchone()
            if not meta:
                return self.send_api_error("Таблица не найдена", 404)
            columns = [r[1] for r in conn.execute("PRAGMA table_info(%s)" % qident(name))]
            if sort not in columns:
                sort = columns[0]
            where_sql, params = self.table_filter_sql(columns, filt, col)
            cur = conn.execute(
                "SELECT * FROM " + qident(name) + where_sql
                + " ORDER BY " + qident(sort) + " " + direction
            )
            out = io.StringIO()
            writer = csv.writer(out, delimiter=";", lineterminator="\r\n")
            writer.writerow(columns)
            count = 0
            for row in cur:
                writer.writerow(["" if v is None else row_value(v) for v in row])
                count += 1
            body = ("\ufeff" + out.getvalue()).encode("utf-8")
            safe = re.sub(r"[^A-Za-z0-9_.-]+", "_", name) or "table"
            self.send_bytes(
                body,
                "text/csv; charset=utf-8",
                extra={"Content-Disposition": 'attachment; filename="%s.csv"' % safe},
            )
        finally:
            conn.close()

    def api_dbinfo(self):
        conn = self.connect(readonly=True)
        try:
            self.send_json({"db_info": self.db_info_rows(conn)})
        finally:
            conn.close()

    def api_write(self, path, data, method):
        self.send_api_error("База доступна только для чтения.", 403)


def main():
    parser = argparse.ArgumentParser(description="Maktaba web server")
    parser.add_argument("--db", default=os.path.join(APP_DIR, "maktaba.db"))
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    db_path = os.path.abspath(args.db)
    if not os.path.isfile(db_path):
        sys.stderr.write("База не найдена: %s\n" % db_path)
        return 1
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    server.db_path = db_path
    server.daemon_threads = True
    print("Maktaba: http://%s:%d/" % (args.host, args.port))
    print("База: %s (%.1f МБ)" % (db_path, os.path.getsize(db_path) / 1048576.0))
    print("Остановка: Ctrl+C")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nОстановлено.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
