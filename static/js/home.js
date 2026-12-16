(function () {
    "use strict";

    function statCell(number, label) {
        return '<td><span class="n">' + App.fmt(number) + '</span><span class="l">' +
            App.esc(label) + "</span></td>";
    }

    function renderHome() {
        var meta = App.meta;
        var counts = (meta && meta.counts) ? meta.counts : {};

        var recent = App.storage.get("recent", []);
        var lastRead = App.storage.get("lastRead", null);

        var html = "";
        html += "<h1>Исламская библиотека «Мактаба»</h1>";
        html += '<p class="page-intro">Коран с переводами и тафсиром, девять сборников хадисов, ' +
            "намаз по шагам, поиск по библиотеке и обозреватель базы.</p>";

        html += '<div class="panel"><div class="panel-head">Содержимое библиотеки</div><div class="panel-body">';
        html += '<table class="stats"><tr>';
        html += statCell(counts.suras, "сур");
        html += statCell(counts.ayats, "аятов");
        html += statCell(counts.hadiths, "хадисов");
        html += statCell(counts.collections, "сборников");
        html += statCell(counts.tafsir, "толкований");
        html += "</tr></table>";
        html += "</div></div>";

        if (lastRead && lastRead.path) {
            html += '<div class="panel"><div class="panel-head">Продолжить чтение</div><div class="panel-body">' +
                '<a class="btn btn-blue" href="#' + App.esc(lastRead.path) + '">' +
                App.esc(lastRead.title || "Открыть") + "</a>" +
                ' <a class="btn" href="#/quran">К списку сур</a></div></div>';
        }

        html += '<div class="panel"><div class="panel-head">С чего начать</div><div class="panel-body tight">';
        html += '<table class="quick-grid">';
        html += "<tr>";
        html += '<td><a href="#/quran">Коран</a><div class="q-desc">114 сур, арабский текст, транслитерация, ' +
            "переводы Кулиева и Абу Аделя, тафсир Ибн Касира и ас-Саади.</div></td>";
        html += '<td><a href="#/hadith">Хадисы</a><div class="q-desc">Бухари, Муслим, Абу Дауд, Тирмизи, ' +
            "Насаи, Ибн Маджа, Малик, ан-Навави и кудси. Поиск по тексту и оценкам.</div></td>";
        html += '<td><a href="#/namaz">Намаз</a><div class="q-desc">Шесть молитв по шагам, полные тексты, ' +
            "омовение, формулы, короткие суры, позиции и статьи.</div></td>";
        html += "</tr><tr>";
        html += '<td><a href="#/search">Полнотекстовый поиск</a><div class="q-desc">Ищет часть слова по всей ' +
            "библиотеке: Коран, тафсир, хадисы и намаз.</div></td>";
        html += '<td><a href="#/db">Обозреватель базы</a><div class="q-desc">Все таблицы библиотеки, ' +
            "фильтры, сортировка, просмотр ячеек и экспорт в CSV.</div></td>";
        html += "</tr></table>";
        html += "</div></div>";

        html += '<div class="panel"><div class="panel-head">Аят дня <span class="right">' +
            '<a href="#" id="homeNewAyah">другой аят</a></span></div>' +
            '<div class="panel-body" id="homeAyah"><div class="muted">Загрузка…</div></div></div>';

        if (recent && recent.length) {
            html += '<div class="panel"><div class="panel-head">Недавно открывали</div><div class="panel-body tight">' +
                '<table class="tbl tbl-compact"><tr><th>Страница</th><th style="width:80px">Открыть</th></tr>';
            for (var i = 0; i < recent.length && i < 8; i++) {
                if (!recent[i] || !recent[i].path) {
                    continue;
                }
                html += "<tr><td>" + App.esc(recent[i].title || recent[i].path) + "</td>" +
                    '<td><a href="#' + App.esc(recent[i].path) + '">открыть</a></td></tr>';
            }
            html += "</table></div></div>";
        }

        if (meta && meta.sections) {
            html += '<div class="panel"><div class="panel-head">Разделы библиотеки</div>' +
                '<div class="panel-body flush"><table class="tbl section-map">' +
                "<tr><th>Раздел</th><th class=\"num\">Таблиц</th><th class=\"num\">Строк</th><th>Что внутри</th></tr>";
            var sectionNames = ["Коран", "Хадисы", "Намаз", "Поиск", "Справка"];
            for (var s = 0; s < sectionNames.length; s++) {
                var name = sectionNames[s];
                var rows = meta.sections[name];
                if (!rows) {
                    continue;
                }
                var total = 0;
                var cells = [];
                for (var r = 0; r < rows.length; r++) {
                    total += rows[r].rows_count || 0;
                    var about = rows[r].about || "";
                    var label = about ? App.trunc(about, 110) : App.esc(rows[r].table_name);
                    var link = '<a href="#/db/table/' + encodeURIComponent(rows[r].table_name) + '">' + label + '</a>';
                    cells.push(link);
                }
                html += '<tr><td class="s-name">' + App.esc(name) + "</td>" +
                    '<td class="num">' + rows.length + "</td>" +
                    '<td class="num">' + App.fmt(total) + "</td>" +
                    "<td>" + cells.join(" · ") + "</td></tr>";
            }
            html += "</table></div></div>";
        }

        var side = "";
        side += '<div class="side-box"><div class="side-head">Разделы</div><div class="side-body flush">' +
            '<ul class="side-links">' +
            '<li><a href="#/quran">Коран</a></li>' +
            '<li><a href="#/hadith">Хадисы</a></li>' +
            '<li><a href="#/namaz">Намаз</a></li>' +
            '<li><a href="#/search">Поиск</a></li>' +
            '<li><a href="#/db">Обозреватель базы</a></li>' +
            '<li><a href="#/help">Справка</a></li>' +
            "</ul></div></div>";
        side += '<div class="side-box"><div class="side-head">Статистика</div><div class="side-body">';
        side += '<div class="side-stat">Аятов <b>' + App.fmt(counts.ayats) + "</b></div>";
        side += '<div class="side-stat">Хадисов <b>' + App.fmt(counts.hadiths) + "</b></div>";
        side += '<div class="side-stat">Сборников <b>' + App.fmt(counts.collections) + "</b></div>";
        side += '<div class="side-stat">Шагов намаза <b>' + App.fmt(counts.prayer_steps) + "</b></div>";
        side += '<div class="side-stat">Толкований <b>' + App.fmt(counts.tafsir) + "</b></div>";
        side += "</div></div>";
        side += '<div class="side-box"><div class="side-head">Подсказка</div><div class="side-body small">' +
            "Поиск понимает часть слова: «милосерд» найдёт «милосердный» и «милосердие». " +
            "Арабский ищите без огласовок." +
            "</div></div>";

        App.setCrumbs('<a href="#/">Главная</a>');
        App.setSide(side);
        App.content(html);

        loadAyah();
        var again = App.$("homeNewAyah");
        if (again) {
            again.onclick = function (e) {
                e.preventDefault();
                loadAyah();
            };
        }
    }

    function loadAyah() {
        var box = App.$("homeAyah");
        if (!box) {
            return;
        }
        box.innerHTML = '<div class="muted">Загрузка…</div>';
        App.get("/api/quran/random", null, function (err, data) {
            box = App.$("homeAyah");
            if (!box) {
                return;
            }
            if (err) {
                box.innerHTML = '<div class="error-text">' + App.esc(err) + "</div>";
                return;
            }
            var a = data.ayat;
            var out = '<div class="ayah-ar" dir="rtl">' + App.esc(a.text_ar) + "</div>";
            out += '<div class="ayah-tr"><span class="lbl">Перевод Кулиева</span>' + App.esc(a.kuliev) + "</div>";
            out += '<div class="form-hint">Сура ' + a.sura + " «" + App.esc(a.sura_name) + "», аят " + a.ayat + "</div>";
            out += '<div class="btn-group" style="margin:8px 0 0">' +
                '<a class="btn" href="#/quran/' + a.sura + "/" + a.ayat + '">Открыть в суре</a>' +
                '<a class="btn" href="#/quran/' + a.sura + '">Читать суру</a></div>';
            box.innerHTML = out;
        });
    }

    App.route(/^\/$/, renderHome);
})();
