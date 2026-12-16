(function () {
    "use strict";

    var SOURCES = [
        ["all", "Вся библиотека"],
        ["quran", "Коран"],
        ["hadith", "Хадисы"],
        ["tafsir", "Тафсир"],
        ["namaz", "Намаз"]
    ];

    var EXAMPLES = ["милосерд", "намерение", "омовение", "الرحمن", "прощение", "терпение"];

    function sourceName(id) {
        for (var i = 0; i < SOURCES.length; i++) {
            if (SOURCES[i][0] === id) {
                return SOURCES[i][1];
            }
        }
        return "Вся библиотека";
    }

    function searchSide(query) {
        var q = query.q || "";
        var src = query.src || "all";
        var mode = query.mode || "substr";
        var html = "";

        html += '<div class="side-box"><div class="side-head">Где искать</div><div class="side-body flush">' +
            '<ul class="side-links">';
        for (var i = 0; i < SOURCES.length; i++) {
            var params = {};
            if (q) {
                params.q = q;
            }
            if (mode !== "substr") {
                params.mode = mode;
            }
            if (SOURCES[i][0] !== "all") {
                params.src = SOURCES[i][0];
            }
            var qs = App.qs(params);
            html += '<li><a href="#/search' + (qs ? "?" + qs : "") + '"' +
                (src === SOURCES[i][0] ? ' class="active"' : "") + ">" + SOURCES[i][1] + "</a></li>";
        }
        html += "</ul></div></div>";

        var history = App.storage.get("searchHistory", []);
        if (history && history.length) {
            html += '<div class="side-box"><div class="side-head">История поиска</div>' +
                '<div class="side-body"><div class="search-history">';
            for (var h = 0; h < history.length; h++) {
                var item = history[h];
                if (!item || !item.q) {
                    continue;
                }
                html += '<a href="#/search?q=' + encodeURIComponent(item.q) +
                    (item.src && item.src !== "all" ? "&src=" + encodeURIComponent(item.src) : "") +
                    '">' + App.esc(App.trunc(item.q, 32)) + "</a>";
            }
            html += '</div><div class="form-hint" style="margin-top:6px">' +
                '<a href="#" id="clearSearchHistory">очистить историю</a></div></div></div>';
        }

        html += '<div class="side-box"><div class="side-head">Как искать</div><div class="side-body small">' +
            "<p><b>Часть слова.</b> «милосерд» найдёт «милосердный», «милосердие», «Милосердного».</p>" +
            "<p><b>Целые слова.</b> Несколько слов через пробел — все должны встретиться.</p>" +
            "<p><b>Арабский.</b> Набирайте без огласовок: <span dir=\"rtl\">الرحمن</span>.</p>" +
            "<p>Поиск идёт по всей библиотеке: Коран, тафсир, хадисы и намаз.</p>" +
            "</div></div>";
        return html;
    }

    function initSearchSide() {
        var clear = App.$("clearSearchHistory");
        if (clear) {
            clear.onclick = function (e) {
                e.preventDefault();
                App.storage.set("searchHistory", []);
                App.go("/search");
            };
        }
    }

    function addHistory(q, src) {
        if (!q) {
            return;
        }
        var old = App.storage.get("searchHistory", []);
        var out = [{ q: q, src: src || "all" }];
        for (var i = 0; i < old.length; i++) {
            if (old[i] && old[i].q !== q) {
                out.push(old[i]);
            }
        }
        App.storage.set("searchHistory", out.slice(0, 10));
    }

    function formHtml(query) {
        var q = query.q || "";
        var src = query.src || "all";
        var mode = query.mode || "substr";
        var per = query.per || "25";
        var html = '<div class="search-big"><form id="searchForm" action="#" method="get">' +
            '<input type="text" id="sQ" class="txt" value="' + App.esc(q) + '" ' +
            'placeholder="Слово или часть слова…"> ' +
            '<button type="submit" class="btn btn-blue">Найти</button>' +
            '<div class="form-row" style="margin-top:8px">' +
            '<label for="sSrc">Где:</label> <select id="sSrc">';
        for (var i = 0; i < SOURCES.length; i++) {
            html += '<option value="' + SOURCES[i][0] + '"' +
                (src === SOURCES[i][0] ? " selected" : "") + ">" + SOURCES[i][1] + "</option>";
        }
        html += "</select> " +
            '<label for="sMode">Как:</label> <select id="sMode">' +
            '<option value="substr"' + (mode === "substr" ? " selected" : "") + ">часть слова</option>" +
            '<option value="words"' + (mode === "words" ? " selected" : "") + ">целые слова</option>" +
            "</select> " +
            '<label for="sPer">Показывать:</label> <select id="sPer">' +
            '<option value="25"' + (String(per) === "25" ? " selected" : "") + ">25</option>" +
            '<option value="50"' + (String(per) === "50" ? " selected" : "") + ">50</option>" +
            '<option value="100"' + (String(per) === "100" ? " selected" : "") + ">100</option>" +
            "</select> " +
            '<span class="form-hint">Совпадения подсвечиваются. Нажмите Enter для поиска.</span>' +
            "</div></form></div>";
        return html;
    }

    function bindForm(query) {
        var form = App.$("searchForm");
        if (!form) {
            return;
        }
        form.onsubmit = function () {
            var q = App.$("sQ").value.replace(/^\s+|\s+$/g, "");
            var src = App.$("sSrc").value;
            var mode = App.$("sMode").value;
            var per = App.$("sPer").value;
            if (!q) {
                App.go("/search");
                return false;
            }
            var params = { q: q };
            if (src !== "all") {
                params.src = src;
            }
            if (mode !== "substr") {
                params.mode = mode;
            }
            if (per !== "25") {
                params.per = per;
            }
            addHistory(q, src);
            App.go("/search?" + App.qs(params));
            return false;
        };
    }

    function renderSearch(query) {
        var seq = App.navSeq;
        var q = query.q || "";
        var src = query.src || "all";
        var mode = query.mode || "substr";

        if (!q) {
            var html = "<h1>Поиск по библиотеке</h1>";
            html += '<p class="page-intro">Ищет по Корану (арабский, транслитерация, переводы Кулиева и Абу Аделя), тафсиру, ' +
                "всем хадисам и разделу намаза. Понимает часть слова.</p>";
            html += formHtml(query);
            html += '<div class="panel"><div class="panel-head">Примеры запросов</div><div class="panel-body">' +
                '<div class="search-history">';
            for (var i = 0; i < EXAMPLES.length; i++) {
                html += '<a class="btn" href="#/search?q=' + encodeURIComponent(EXAMPLES[i]) +
                    '">' + App.esc(EXAMPLES[i]) + "</a> ";
            }
            html += "</div></div></div>";
            html += '<div class="panel"><div class="panel-head">Подсказки</div><div class="panel-body">' +
                "<ul>" +
                "<li><b>Часть слова</b> — самый полезный режим: «намерени» найдёт «намерение» и «намеревался».</li>" +
                "<li><b>Целые слова</b> — когда нужны точные словоформы; несколько слов объединяются по «И».</li>" +
                "<li>Ограничьте область поиска слева, если знаете, где искать.</li>" +
                "<li>Арабский текст ищите без огласовок — огласовки при поиске не учитываются.</li>" +
                "</ul></div></div>";
            App.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>Поиск');
            App.setSide(searchSide(query));
            initSearchSide();
            App.content(html);
            bindForm(query);
            return;
        }

        App.loading("Поиск: " + q);
        var params = { q: q, src: src, mode: mode, page: query.page || 1, per: query.per || 25 };
        App.get("/api/search", params, function (err, data) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Ошибка поиска: " + err);
                return;
            }
            addHistory(q, src);
            var title = "Поиск: " + q;
            App.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>' +
                '<a href="#/search">Поиск</a><span class="sep">»</span>' + App.esc(App.trunc(q, 40)));
            App.setSide(searchSide(query));
            initSearchSide();

            var html = "<h1>Поиск</h1>";
            html += formHtml(query);
            html += '<div class="panel"><div class="panel-head">Результаты: ' + App.fmt(data.total) +
                '<span class="right">' + App.esc(sourceName(data.src)) + " · " +
                (data.mode === "words" ? "целые слова" : "часть слова") + " · " +
                data.ms + " мс</span></div><div class=\"panel-body\">";

            if (!data.rows.length) {
                html += '<p>Ничего не найдено. Попробуйте более короткий запрос, другую область поиска ' +
                    "или режим «часть слова».</p>";
            } else {
                for (var r = 0; r < data.rows.length; r++) {
                    var row = data.rows[r];
                    var snippet = App.snippet(row.text, q, 460);
                    html += '<div class="res">' +
                        '<div class="res-src">' + App.esc(row.source) + "</div>" +
                        '<div><span class="res-ref">' + App.esc(row.ref) + "</span> · " +
                        '<a href="#' + App.esc(row.target || "/") + '">открыть</a></div>' +
                        '<div class="res-text">' + App.hl(snippet, q) + "</div>" +
                        '<div class="res-actions"><a href="#' + App.esc(row.target || "/") +
                        '">Перейти к источнику</a></div>' +
                        "</div>";
                }
            }
            html += "</div></div>";
            if (data.rows.length) {
                html += App.pager(data.total, data.page, data.pages, function (page) {
                    return App.pageHref("/search", query, page);
                });
            }
            html += '<div class="form-hint">Всего найдено: ' + App.fmt(data.total) +
                ". Показаны " + data.rows.length + " результатов на странице.</div>";

            App.content(html);
            bindForm(query);
        });
    }

    App.route(/^\/search$/, function (m, query) {
        renderSearch(query);
    });
})();
