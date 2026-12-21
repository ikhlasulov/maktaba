<p align="center">
  <img src="README/logo.png" alt="Maktaba" width="160"/>
</p>

<h1 align="center">Maktaba</h1>

<p align="center">
  Portable Islamic library for reading and searching the Quran, hadiths and prayer guide.<br>
  Python web server + SQLite + JSON source materials.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPLv3-blue.svg" alt="License: GPL v3"/></a>
  <a href="https://www.python.org/"><img src="https://img.shields.io/badge/Python-3.8%2B-3776AB?logo=python&amp;logoColor=white" alt="Python 3.8+"/></a>
  <a href="https://www.sqlite.org/"><img src="https://img.shields.io/badge/SQLite-database-003B57?logo=sqlite&amp;logoColor=white" alt="SQLite"/></a>
  <a href="https://developer.mozilla.org/docs/Web/JavaScript"><img src="https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&amp;logoColor=black" alt="Vanilla JavaScript"/></a>
  <a href="https://github.com/ikhlasulov/maktaba"><img src="https://img.shields.io/badge/offline-ready-2E7D32" alt="Offline ready"/></a>
</p>

## Overview

**Maktaba** is a self-contained, offline Islamic library that runs locally in
the browser. It combines the Quran with Russian translations and tafsir, nine
hadith collections with Russian and Arabic texts, and a step-by-step prayer
section with ablution, formulas, short surahs, positions and articles.

The server uses only the Python standard library and serves a single SQLite
database built from human-readable JSON materials. The interface is a small
vanilla JavaScript application with no external dependencies, no telemetry and
no network access required.

## Features

- **Quran**: 114 surahs, 6,236 ayahs, Arabic text, transliteration, translations
  by Kuliev and Abu Adel, and unified tafsir by Ibn Kathir and as-Saadi.
- **Basmala**: calligraphic basmala image and Russian translation before every
  surah except Al-Fatihah and At-Tawbah.
- **Hadiths**: 16,386 hadiths from nine collections — Bukhari, Muslim, Abu Dawud,
  Tirmidhi, an-Nasa'i, Ibn Majah, Malik, an-Nawawi and Qudsi — with Russian and
  Arabic texts, book references, search and navigation.
- **Prayer guide**: six prayers with steps and full texts, ablution steps,
  recitation formulas, short surahs, body positions and articles.
- **Full-text search**: substring and exact-word modes, Arabic search without
  diacritics, and filtering by section.
- **Database browser**: inspect every table with filters, sorting, long-value
  viewing, schema display and CSV export.
- **Themes**: light and dark color schemes with a header toggle; the selected
  theme is saved in the browser and works in Internet Explorer 11.
- **Local and portable**: fixed-width classic interface, works fully offline,
  stores reading progress and preferences in the browser.
- **Clean source data**: every text is kept in readable UTF-8 JSON files that can
  be edited or extended independently of the application.

## Requirements

- Python 3.8 or newer (standard library only)
- Internet Explorer 11 or newer (any modern browser)

SQLite is included with Python; no database server or Python packages are
required.

## Quick start

Build the database from the JSON materials:

```bash
python3 build_db.py
```

Run the server:

```bash
python3 app.py --port 8765
```

Open <http://127.0.0.1:8765/> in your browser.

On Linux, run `./start.sh` after building `maktaba.db`; an optional port can
be passed as the first argument, for example `./start.sh 8766`.

On Windows, run `start.bat` after building `maktaba.db`. The server listens on
`127.0.0.1` only and opens the database in read-only mode.

## Project structure

```text
app.py                local HTTP server and JSON API
build_db.py           builds maktaba.db from data/*.json
start.sh              Linux launcher
start.bat             Windows launcher
data/
  quran/              surahs, ayahs, translations and tafsir
  hadith/             collections and hadith texts
  namaz/              prayers, steps, articles, formulas and ablution
static/
  index.html          application shell
  css/app.css         interface styles
  js/                 vanilla JavaScript modules
  img/                basmala calligraphy
  icons/              site icons
README/logo.png       256x256 project logo
LICENSE               GNU GPL v3
```

Generated files such as `maktaba.db` and Python caches are ignored by Git.

## Database

`build_db.py` creates a temporary SQLite file, checks integrity and foreign
keys, and atomically replaces `maktaba.db`. Use `--out PATH` to write the
database elsewhere.

The main tables:

- `quran_suras` — 114 surahs.
- `quran_ayats` — Arabic text and transliteration.
- `quran_translations` — Kuliev and Abu Adel translations.
- `quran_tafsir` — Ibn Kathir and as-Saadi tafsir.
- `hadith_collections` — nine hadith collections.
- `hadiths` — 16,386 hadiths with Russian and Arabic texts, numbers, books,
  gradings and sources.
- `namaz_prayers`, `namaz_step_pages`, `namaz_prayer_pages` — prayers and steps.
- `namaz_articles`, `namaz_article_blocks` — prayer articles.
- `namaz_texts`, `namaz_surahs`, `namaz_positions`, `namaz_wudu_steps`,
  `namaz_ui` — formulas, short surahs, positions, ablution and interface texts.

## Search

Search covers Quran text, transliteration, translations, tafsir, Russian and
Arabic hadith texts, and all prayer materials.

- Use part of a word to match inflected forms: `милосерд` finds `милосердный`
  and `милосердие`.
- Several words are combined with AND.
- Arabic queries are normalized without diacritics.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/meta` | Statistics and table descriptions |
| GET | `/api/quran/suras` | List of surahs |
| GET | `/api/quran/sura?n=2` | Surah with ayahs, translations and tafsir flags |
| GET | `/api/quran/ayat?sura=2&ayat=255` | Single ayah, translations and tafsir |
| GET | `/api/quran/random` | Random ayah |
| GET | `/api/hadith/collections` | Hadith collections |
| GET | `/api/hadith/list?collection=bukhari&page=1` | Hadith list |
| GET | `/api/hadith/item?id=1` | Hadith and adjacent items |
| GET | `/api/hadith/random` | Random hadith |
| GET | `/api/namaz/prayers` | Prayers |
| GET | `/api/namaz/prayer?code=fajr` | Prayer with steps |
| GET | `/api/namaz/wudu`, `/texts`, `/surahs`, `/positions`, `/articles`, `/ui` | Prayer sections |
| GET | `/api/search?q=...&src=all&mode=substr&page=1` | Full-text search |
| GET | `/api/db/tables` | Database tables |
| GET | `/api/db/table?name=hadiths&page=1` | Table rows |
| GET | `/api/db/export?name=hadiths` | CSV export |

Write requests are rejected with HTTP 403; the library is read-only.

## Credits

The library brings together classical Islamic texts and Russian translations
for offline reading. Rights to translations, tafsir and hadith collections
belong to their respective authors and rights holders.

- **Quran translations**: Elmir Kuliev, Abu Adel.
- **Tafsir**: Ibn Kathir, as-Saadi.
- **Hadith collections**: Bukhari, Muslim, Abu Dawud, Tirmidhi, an-Nasa'i, Ibn
  Majah, Malik, an-Nawawi and the forty Qudsi hadiths.
- **Icons**: based on the [Tango icon theme](https://commons.wikimedia.org/wiki/Tango_icons) (Tango Desktop Project).
- **Basmala calligraphy**: project artwork.

The source materials are provided for personal study and reading. Please respect
the rights of the original authors and publishers when reusing them.

## License

Copyright (C) 2026 Ikhlasulov.

The application code is free software: you can redistribute it and/or modify it
under the terms of the **GNU General Public License, version 3 or later**. See
[LICENSE](LICENSE) for the full text.

Texts, translations, tafsir and hadith collections remain the property of their
respective rights holders and are not relicensed by the GPL.

## Author

**Ikhlasulov** — [github.com/ikhlasulov](https://github.com/ikhlasulov)
