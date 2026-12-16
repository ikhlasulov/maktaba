(function () {
    "use strict";

    var SECTION_LINKS = [
        ["overview", "/namaz", "Обзор"],
        ["wudu", "/namaz/wudu", "Омовение (вуду)"],
        ["prep", "/namaz/prep", "Подготовка и кибла"],
        ["texts", "/namaz/texts", "Формулы"],
        ["surahs", "/namaz/surahs", "Короткие суры"],
        ["positions", "/namaz/positions", "Позы"],
        ["articles", "/namaz/articles", "Статьи"],
        ["ui", "/namaz/ui", "Все тексты"]
    ];

    function namazSide(active) {
        var prayers = App.getPrayers();
        var html = '<div class="side-box"><div class="side-head">Молитвы</div>' +
            '<div class="side-body flush"><ul class="side-list">';
        for (var i = 0; i < prayers.length; i++) {
            var p = prayers[i];
            html += '<li><a href="#/namaz/prayer/' + p.code + '"' +
                (active === p.code ? ' class="active"' : "") + ">" + App.esc(p.name) +
                '<span class="num">' + App.esc(p.start_time || "") + "</span></a></li>";
        }
        html += "</ul></div></div>";

        html += '<div class="side-box"><div class="side-head">Разделы</div>' +
            '<div class="side-body flush"><ul class="side-links">';
        for (var j = 0; j < SECTION_LINKS.length; j++) {
            var s = SECTION_LINKS[j];
            html += '<li><a href="#' + s[1] + '"' + (active === s[0] ? ' class="active"' : "") +
                ">" + App.esc(s[2]) + "</a></li>";
        }
        html += "</ul></div></div>";

        html += '<div class="side-box"><div class="side-head">Ещё</div><div class="side-body flush">' +
            '<ul class="side-links">' +
            '<li><a href="#/search?src=namaz">Поиск по намазу</a></li>' +
            '<li><a href="#/db/table/namaz_prayers">Таблица молитв</a></li>' +
            "</ul></div></div>";
        return html;
    }

    function crumbs(parts) {
        var html = '<a href="#/">Главная</a><span class="sep">»</span>' +
            '<a href="#/namaz">Намаз</a>';
        for (var i = 0; i < parts.length; i++) {
            html += '<span class="sep">»</span>' + parts[i];
        }
        App.setCrumbs(html);
    }

    var NOT_PRAYER_QUOTES = {
        "сана": true,
        "Субханака": true,
        "Аль-Фатиха": true,
        "Аль-Фатихи": true,
        "Аль-Каусар": true,
        "Аль-Ихляс": true,
        "Аль-Кафирун": true
    };

    function formatPrayerText(value) {
        if (!value) {
            return "";
        }
        return String(value).split(/(«[^»]*»)/).map(function (part) {
            if (part.length > 2 && part.charAt(0) === "«" &&
                    part.charAt(part.length - 1) === "»") {
                var inner = part.slice(1, -1).replace(/^\s+|\s+$/g, "");
                if (NOT_PRAYER_QUOTES[inner]) {
                    return App.esc(part);
                }
                return '<strong class="prayer-text">' + App.esc(part) + "</strong>";
            }
            return App.esc(part);
        }).join("");
    }

    function objects(data) {
        var out = [];
        if (!data || !data.columns) {
            return out;
        }
        for (var i = 0; i < data.rows.length; i++) {
            var obj = {};
            for (var j = 0; j < data.columns.length; j++) {
                obj[data.columns[j]] = data.rows[i][j];
            }
            out.push(obj);
        }
        return out;
    }

    function renderOverview() {
        var prayers = App.getPrayers();
        var counts = (App.meta && App.meta.counts) ? App.meta.counts : {};
        var html = "<h1>Намаз</h1>";
        html += '<p class="page-intro">Шесть молитв по шагам, полные тексты, омовение, произносимые формулы, ' +
            "короткие суры, позиции тела и статьи.</p>";

        html += '<div class="panel"><div class="panel-head">Молитвы</div><div class="panel-body flush">' +
            '<table class="tbl"><tr><th style="width:110px">Молитва</th><th>Вид</th>' +
            '<th class="num" style="width:80px">Ракааты</th><th style="width:80px">Время</th>' +
            '<th style="width:110px">Длительность</th><th class="num" style="width:60px">Шагов</th>' +
            '<th style="width:70px">Читать</th></tr>';
        for (var i = 0; i < prayers.length; i++) {
            var p = prayers[i];
            html += '<tr><td class="row-title"><a href="#/namaz/prayer/' + p.code + '">' +
                App.esc(p.name) + "</a></td>" +
                "<td>" + App.esc(p.kind || "") + "</td>" +
                '<td class="num">' + App.esc(p.rakaats) + "</td>" +
                "<td>" + App.esc(p.start_time || "") + "</td>" +
                "<td>" + App.esc(p.duration || "") + "</td>" +
                '<td class="num">' + App.esc(p.steps_count) + "</td>" +
                '<td><a href="#/namaz/prayer/' + p.code + '">открыть</a></td></tr>';
        }
        html += "</table></div></div>";

        html += '<div class="panel"><div class="panel-head">Разделы</div><div class="panel-body tight">' +
            '<table class="quick-grid"><tr>' +
            '<td><a href="#/namaz/wudu">Омовение (вуду)</a><div class="q-desc">Девять шагов от намерения ' +
            "до мытья ног.</div></td>" +
            '<td><a href="#/namaz/prep">Подготовка и кибла</a><div class="q-desc">Что нужно сделать до намаза ' +
            "и как определить направление.</div></td>" +
            '<td><a href="#/namaz/texts">Формулы</a><div class="q-desc">Такбир, сана, ташаххуд, салават, дуа — ' +
            "19 текстов.</div></td>" +
            "</tr><tr>" +
            '<td><a href="#/namaz/surahs">Короткие суры</a><div class="q-desc">Аль-Фатиха, Аль-Каусар, ' +
            "Аль-Ихляс, Аль-Кафирун в транслитерации.</div></td>" +
            '<td><a href="#/namaz/positions">Позы намаза</a><div class="q-desc">Девять позиций тела ' +
            "с пояснениями.</div></td>" +
            '<td><a href="#/namaz/articles">Статьи</a><div class="q-desc">Шесть статей: что такое намаз, ' +
            "кто обязан, условия, нарушения.</div></td>" +
            "</tr></table></div></div>";

        html += '<div class="panel"><div class="panel-head">В цифрах</div><div class="panel-body">' +
            "Молитв: <b>" + App.fmt(counts.prayers) + "</b> · страниц шагов: <b>" +
            App.fmt(counts.prayer_steps) + "</b> · статей: <b>" + App.fmt(counts.articles) +
            "</b>. Полный текст каждой молитвы можно открыть одной кнопкой и распечатать.</div></div>";

        crumbs([]);
        App.setSide(namazSide("overview"));
        App.content(html);
    }

    function renderPrayer(code) {
        var seq = App.navSeq;
        App.loading("Загрузка молитвы");
        App.loadPrayers(function (err) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить молитвы: " + err);
                return;
            }
            App.get("/api/namaz/prayer", { code: code }, function (err2, data) {
                if (!App.isCurrent(seq)) {
                    return;
                }
                if (err2) {
                    App.errorBox("Не удалось загрузить молитву: " + err2);
                    return;
                }
                var p = data.prayer;
                var title = p.name;
                App.addRecent("Намаз · " + title, "/namaz/prayer/" + p.code);
                App.setLastRead("Намаз · " + title, "/namaz/prayer/" + p.code);
                crumbs([App.esc(title)]);
                App.setSide(namazSide(p.code));

                var html = '<div class="prayer-head">' +
                    "<h1>" + App.esc(title) + "</h1>" +
                    '<div class="muted">' + App.esc(p.subtitle || "") + "</div>" +
                    '<table class="prayer-facts">' +
                    '<tr><td class="k">Вид</td><td>' + App.esc(p.kind || "") + "</td></tr>" +
                    '<tr><td class="k">Ракааты</td><td>' + App.esc(p.rakaats) +
                    (p.rakaats_formula ? " (" + App.esc(p.rakaats_formula) + ")" : "") + "</td></tr>" +
                    '<tr><td class="k">Время</td><td>' + App.esc(p.start_time || "") + "</td></tr>" +
                    '<tr><td class="k">Длительность</td><td>' + App.esc(p.duration || "") + "</td></tr>" +
                    '<tr><td class="k">Структура</td><td>' + App.esc(p.instruction || "") + "</td></tr>" +
                    '<tr><td class="k">Шагов</td><td>' + App.esc(p.steps_count) + "</td></tr>" +
                    "</table></div>";

                if (p.description) {
                    html += '<div class="panel"><div class="panel-head">Описание</div><div class="panel-body">' +
                        '<div class="pre">' + App.esc(p.description) + "</div></div></div>";
                }

                var notes = [];
                if (p.surah_note) {
                    notes.push(["О чтении сур", p.surah_note]);
                }
                if (p.recite_early) {
                    notes.push(["Что читать в начале", p.recite_early]);
                }
                if (p.recite_late) {
                    notes.push(["Что читать в конце", p.recite_late]);
                }
                for (var n = 0; n < notes.length; n++) {
                    html += '<div class="panel"><div class="panel-head">' + App.esc(notes[n][0]) +
                        '</div><div class="panel-body"><div class="pre">' +
                        App.esc(notes[n][1]) + "</div></div></div>";
                }

                if (data.page && data.page.full_text) {
                    html += '<div class="btn-group"><button type="button" class="btn btn-blue" id="fullBtn">' +
                        "Показать полный текст молитвы</button>" +
                        '<button type="button" class="btn" id="prayerPrint">Печать</button></div>';
                    html += '<div class="panel" id="fullPanel" style="display:none">' +
                        '<div class="panel-head">Полный текст: ' + App.esc(title) + "</div>" +
                        '<div class="panel-body"><div class="pre">' +
                        formatPrayerText(data.page.full_text) + "</div></div></div>";
                } else {
                    html += '<div class="btn-group">' +
                        '<button type="button" class="btn" id="prayerPrint">Печать</button></div>';
                }

                html += '<div class="panel"><div class="panel-head">По шагам</div><div class="panel-body flush">';
                for (var i = 0; i < data.steps.length; i++) {
                    var st = data.steps[i];
                    html += '<div class="step"><div class="step-head">' +
                        '<span class="step-no">' + st.step_no + "</span>" + App.esc(st.step_title) +
                        '<span class="step-rakaat">ракаат ' + st.rakaat +
                        (st.surah_name ? " · " + App.esc(st.surah_name) : "") + "</span></div>" +
                        '<div class="step-body">' + formatPrayerText(st.page_text) + "</div></div>";
                }
                html += "</div></div>";

                var prayers = App.getPrayers();
                var idx = 0;
                for (var k = 0; k < prayers.length; k++) {
                    if (prayers[k].code === p.code) {
                        idx = k;
                    }
                }
                html += '<div class="btn-group">';
                if (idx > 0) {
                    html += '<a class="btn" href="#/namaz/prayer/' + prayers[idx - 1].code + '">‹ ' +
                        App.esc(prayers[idx - 1].name) + "</a>";
                }
                html += '<a class="btn" href="#/namaz">К обзору</a>';
                if (idx < prayers.length - 1) {
                    html += '<a class="btn" href="#/namaz/prayer/' + prayers[idx + 1].code + '">' +
                        App.esc(prayers[idx + 1].name) + " ›</a>";
                }
                html += "</div>";

                App.content(html);

                var fullBtn = App.$("fullBtn");
                if (fullBtn) {
                    fullBtn.onclick = function () {
                        var panel = App.$("fullPanel");
                        var show = panel.style.display === "none";
                        panel.style.display = show ? "block" : "none";
                        fullBtn.innerHTML = show ? "Скрыть полный текст" : "Показать полный текст молитвы";
                    };
                }
                App.$("prayerPrint").onclick = function () {
                    window.print();
                };
            });
        });
    }

    function simpleHeader(title, subtitle) {
        return "<h1>" + App.esc(title) + "</h1>" +
            (subtitle ? '<p class="page-intro">' + App.esc(subtitle) + "</p>" : "");
    }

    function renderWudu() {
        var seq = App.navSeq;
        App.loading("Загрузка омовения");
        App.get("/api/namaz/wudu", null, function (err, data) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить омовение: " + err);
                return;
            }
            var rows = objects(data);
            crumbs(["Омовение"]);
            App.setSide(namazSide("wudu"));
            App.addRecent("Намаз · Омовение", "/namaz/wudu");
            var html = simpleHeader("Омовение (вуду)", "Девять шагов малого омовения перед намазом.");
            html += '<div class="btn-group">' +
                '<button type="button" class="btn" id="wuduPrint">Печать</button></div>';
            for (var i = 0; i < rows.length; i++) {
                var r = rows[i];
                html += '<div class="step"><div class="step-head">' +
                    '<span class="step-no">' + App.esc(r.step_no) + "</span>" + App.esc(r.name || "") +
                    '<span class="step-rakaat">' + App.esc(r.title || "") + "</span></div>" +
                    '<div class="step-body">' + formatPrayerText(r.text || "") + "</div></div>";
            }
            App.content(html);
            App.$("wuduPrint").onclick = function () {
                window.print();
            };
        });
    }

    function renderTexts() {
        var seq = App.navSeq;
        App.loading("Загрузка формул");
        App.get("/api/namaz/texts", null, function (err, data) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить формулы: " + err);
                return;
            }
            var rows = objects(data);
            crumbs(["Формулы"]);
            App.setSide(namazSide("texts"));
            App.addRecent("Намаз · Формулы", "/namaz/texts");
            var html = simpleHeader("Произносимые формулы", "Такбир, сана, ташаххуд, салават и дуа в одном месте.");
            html += '<div class="btn-group"><button type="button" class="btn" id="textsPrint">Печать</button></div>';
            html += '<div class="panel"><div class="panel-body">';
            for (var i = 0; i < rows.length; i++) {
                html += '<div class="formula"><div class="formula-name">' +
                    App.esc(rows[i].name || rows[i].code) + '</div><div class="formula-text prayer-text">' +
                    App.esc(rows[i].text || "") + "</div></div>";
            }
            html += "</div></div>";
            App.content(html);
            App.$("textsPrint").onclick = function () {
                window.print();
            };
        });
    }

    function renderSurahs() {
        var seq = App.navSeq;
        App.loading("Загрузка сур");
        App.get("/api/namaz/surahs", null, function (err, data) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить суры: " + err);
                return;
            }
            var rows = objects(data);
            crumbs(["Короткие суры"]);
            App.setSide(namazSide("surahs"));
            App.addRecent("Намаз · Короткие суры", "/namaz/surahs");
            var html = simpleHeader("Короткие суры для намаза", "Транслитерация четырёх сур.");
            for (var i = 0; i < rows.length; i++) {
                html += '<div class="panel"><div class="panel-head">' + App.esc(rows[i].name) +
                    '</div><div class="panel-body"><div class="formula-text prayer-text pre">' +
                    App.esc(rows[i].text) + "</div></div></div>";
            }
            App.content(html);
        });
    }

    function renderPositions() {
        var seq = App.navSeq;
        App.loading("Загрузка позиций");
        App.get("/api/namaz/positions", null, function (err, data) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить позиции: " + err);
                return;
            }
            var rows = objects(data);
            crumbs(["Позы"]);
            App.setSide(namazSide("positions"));
            App.addRecent("Намаз · Позы", "/namaz/positions");
            var html = simpleHeader("Позы намаза", "Девять позиций тела с пояснениями.");
            html += '<div class="panel"><div class="panel-body flush"><table class="tbl">' +
                '<tr><th style="width:50px" class="num">№</th><th style="width:150px">Позиция</th>' +
                "<th>Описание</th></tr>";
            for (var i = 0; i < rows.length; i++) {
                html += '<tr><td class="num">' + App.esc(rows[i].id) + "</td>" +
                    '<td class="row-title">' + App.esc(rows[i].name || rows[i].code) + "</td>" +
                    "<td>" + App.esc(rows[i].description || "") + "</td></tr>";
            }
            html += "</table></div></div>";
            App.content(html);
        });
    }

    function renderArticles() {
        var seq = App.navSeq;
        App.loading("Загрузка статей");
        App.get("/api/namaz/articles", null, function (err, data) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить статьи: " + err);
                return;
            }
            var rows = objects(data);
            crumbs(["Статьи"]);
            App.setSide(namazSide("articles"));
            App.addRecent("Намаз · Статьи", "/namaz/articles");
            var html = simpleHeader("Статьи о намазе", "Шесть материалов: смысл, обязанность, условия, нарушения.");
            html += '<div class="panel"><div class="panel-body flush"><table class="tbl">' +
                '<tr><th class="num" style="width:50px">№</th><th>Статья</th><th>О чём</th>' +
                '<th style="width:70px">Читать</th></tr>';
            for (var i = 0; i < rows.length; i++) {
                html += '<tr><td class="num">' + App.esc(rows[i].order_no) + "</td>" +
                    '<td class="row-title"><a href="#/namaz/article/' + rows[i].id + '">' +
                    App.esc(rows[i].title) + "</a></td>" +
                    "<td>" + App.esc(rows[i].subtitle || "") + "</td>" +
                    '<td><a href="#/namaz/article/' + rows[i].id + '">открыть</a></td></tr>';
            }
            html += "</table></div></div>";
            App.content(html);
        });
    }

    function renderArticle(aid) {
        var seq = App.navSeq;
        App.loading("Загрузка статьи");
        App.get("/api/namaz/articles", null, function (err, listData) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить статьи: " + err);
                return;
            }
            var articles = objects(listData);
            App.get("/api/namaz/article", { id: aid }, function (err2, data) {
                if (!App.isCurrent(seq)) {
                    return;
                }
                if (err2) {
                    App.errorBox("Не удалось загрузить статью: " + err2);
                    return;
                }
                var a = data.article;
                var blocks = data.blocks;
                crumbs(['<a href="#/namaz/articles">Статьи</a>', App.esc(a.title)]);
                App.setSide(namazSide("articles"));
                App.addRecent("Намаз · " + a.title, "/namaz/article/" + a.id);

                var html = simpleHeader(a.title, a.subtitle);
                html += '<div class="btn-group"><button type="button" class="btn" id="articlePrint">Печать</button>' +
                    '<a class="btn" href="#/namaz/articles">К статьям</a></div>';
                html += '<div class="panel"><div class="panel-body">';
                var inList = false;
                for (var i = 0; i < blocks.length; i++) {
                    var b = blocks[i];
                    if (b.type === "пункт") {
                        if (!inList) {
                            html += '<ul class="article-list">';
                            inList = true;
                        }
                        html += "<li>" + App.esc(b.text || "") + "</li>";
                        continue;
                    }
                    if (inList) {
                        html += "</ul>";
                        inList = false;
                    }
                    if (b.type === "блок") {
                        html += '<div class="article-block"><div class="block-title">' +
                            App.esc(b.title || "") + "</div>" +
                            (b.subtitle ? '<div class="block-sub">' + App.esc(b.subtitle) + "</div>" : "") +
                            (b.text ? '<div class="pre">' + App.esc(b.text) + "</div>" : "") + "</div>";
                    } else if (b.type === "цитата") {
                        html += '<div class="article-block quote">' + App.esc(b.text || "") + "</div>";
                    } else if (b.type === "абзац") {
                        html += '<p class="article-block">' + App.esc(b.text || "") + "</p>";
                    } else if (b.type === "список") {
                        
                    } else if (b.text) {
                        html += '<p class="article-block">' + App.esc(b.text) + "</p>";
                    }
                }
                if (inList) {
                    html += "</ul>";
                }
                html += "</div></div>";

                var idx = -1;
                for (var k = 0; k < articles.length; k++) {
                    if (String(articles[k].id) === String(a.id)) {
                        idx = k;
                    }
                }
                html += '<div class="btn-group">';
                if (idx > 0) {
                    html += '<a class="btn" href="#/namaz/article/' + articles[idx - 1].id + '">‹ ' +
                        App.esc(articles[idx - 1].title) + "</a>";
                }
                if (idx >= 0 && idx < articles.length - 1) {
                    html += '<a class="btn" href="#/namaz/article/' + articles[idx + 1].id + '">' +
                        App.esc(articles[idx + 1].title) + " ›</a>";
                }
                html += "</div>";

                App.content(html);
                App.$("articlePrint").onclick = function () {
                    window.print();
                };
            });
        });
    }

    function renderPrep() {
        var seq = App.navSeq;
        App.loading("Загрузка подготовки");
        App.get("/api/namaz/ui", null, function (err, data) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить тексты: " + err);
                return;
            }
            var rows = objects(data);
            var selected = [];
            for (var i = 0; i < rows.length; i++) {
                if (rows[i].section === "подготовка") {
                    selected.push(rows[i]);
                }
            }
            crumbs(["Подготовка и кибла"]);
            App.setSide(namazSide("prep"));
            App.addRecent("Намаз · Подготовка", "/namaz/prep");
            var html = simpleHeader("Подготовка к намазу", "Омовение, направление киблы и порядок действий.");
            html += '<div class="panel"><div class="panel-body">';
            for (var j = 0; j < selected.length; j++) {
                html += '<div class="formula"><div class="formula-name">' +
                    App.esc(prepLabel(selected[j].key)) + "</div>" +
                    '<div class="pre">' + App.esc(selected[j].text) + "</div></div>";
            }
            html += "</div></div>";
            html += '<div class="panel"><div class="panel-head">Связанные разделы</div><div class="panel-body">' +
                '<a class="btn" href="#/namaz/wudu">Омовение по шагам</a> ' +
                '<a class="btn" href="#/namaz/positions">Позы намаза</a></div></div>';
            App.content(html);
        });
    }

    function prepLabel(key) {
        var labels = {
            header_label: "Подготовка к намазу",
            header_desc: "Зачем нужна подготовка",
            header_check_1: "Проверка: омовение",
            header_check_2: "Проверка: кибла",
            header_button: "Начать подготовку",
            step_1_title: "Шаг 1. Омовение",
            step_1_button: "Начать омовение",
            taharat_title: "Омовение (вуду)",
            taharat_p1: "Омовение",
            taharat_p2: "Важность омовения",
            taharat_p3: "Сосредоточенность",
            taharat_p4: "Омовение шаг за шагом",
            step_2_title: "Шаг 2. Кибла",
            qiblah_title: "Направление киблы",
            qiblah_p1: "Кибла",
            qiblah_p2: "Название направления",
            qiblah_p3: "Компас",
            step_2_button: "Определить киблу",
            step_2_finish: "Закончить подготовку"
        };
        return labels[key] || key;
    }

    function renderUi() {
        var seq = App.navSeq;
        App.loading("Загрузка текстов");
        App.get("/api/namaz/ui", null, function (err, data) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить тексты: " + err);
                return;
            }
            var rows = objects(data);
            crumbs(["Все тексты"]);
            App.setSide(namazSide("ui"));
            App.addRecent("Намаз · Все тексты", "/namaz/ui");
            var html = simpleHeader("Все тексты интерфейса", "Служебные подписи, сообщения и подсказки раздела.");
            html += '<div class="panel"><div class="panel-body flush"><table class="tbl">' +
                '<tr><th style="width:130px">Раздел</th><th style="width:230px">Ключ</th><th>Текст</th></tr>';
            for (var i = 0; i < rows.length; i++) {
                html += "<tr><td>" + App.esc(rows[i].section) + "</td>" +
                    '<td class="mono tiny">' + App.esc(rows[i].key) + "</td>" +
                    '<td class="pre">' + App.esc(rows[i].text) + "</td></tr>";
            }
            html += "</table></div></div>";
            App.content(html);
        });
    }

    App.route(/^\/namaz$/, function () {
        var seq = App.navSeq;
        App.loading();
        App.loadPrayers(function (err) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить молитвы: " + err);
                return;
            }
            renderOverview();
        });
    });

    App.route(/^\/namaz\/prayer\/([a-z]+)$/, function (m) {
        renderPrayer(m[1]);
    });
    App.route(/^\/namaz\/wudu$/, renderWudu);
    App.route(/^\/namaz\/texts$/, renderTexts);
    App.route(/^\/namaz\/surahs$/, renderSurahs);
    App.route(/^\/namaz\/positions$/, renderPositions);
    App.route(/^\/namaz\/articles$/, renderArticles);
    App.route(/^\/namaz\/article\/(\d+)$/, function (m) {
        renderArticle(parseInt(m[1], 10));
    });
    App.route(/^\/namaz\/prep$/, renderPrep);
    App.route(/^\/namaz\/ui$/, renderUi);
})();
