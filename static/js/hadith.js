(function () {
    "use strict";

    function hadithSide(activeId, books, activeBook) {
        var colls = App.getCollections();
        var html = '<div class="side-box"><div class="side-head">Сборники хадисов</div>' +
            '<div class="side-body flush"><ul class="side-list">';
        for (var i = 0; i < colls.length; i++) {
            var c = colls[i];
            html += '<li><a href="#/hadith/' + c.id + '"' +
                (c.id === activeId ? ' class="active"' : "") + ">" + App.esc(c.name_ru) +
                '<span class="num">' + App.fmt(c.hadiths_count) + "</span></a></li>";
        }
        html += "</ul></div></div>";

        if (books && books.length) {
            html += '<div class="side-box"><div class="side-head">Книги сборника</div>' +
                '<div class="side-body flush"><ul class="side-list" style="max-height:320px">';
            for (var b = 0; b < books.length; b++) {
                var book = books[b];
                var label = book.book === null || book.book === undefined || book.book === 0
                    ? "Без номера" : "Книга " + book.book;
                html += '<li><a href="#/hadith/' + activeId + "?book=" +
                    encodeURIComponent(book.book === null ? "" : book.book) + '"' +
                    (String(activeBook || "") === String(book.book === null ? "" : book.book) ? ' class="active"' : "") +
                    ">" + App.esc(label) + '<span class="num">' + App.fmt(book.cnt) + "</span></a></li>";
            }
            html += "</ul></div></div>";
        }

        html += '<div class="side-box"><div class="side-head">Ещё</div><div class="side-body flush">' +
            '<ul class="side-links">' +
            '<li><a href="#/search?src=hadith">Поиск по хадисам</a></li>' +
            '<li><a href="#/hadith/random">Случайный хадис</a></li>' +
            '<li><a href="#/db/table/hadiths">Таблица hadiths</a></li>' +
            "</ul></div></div>";
        return html;
    }

    function copyQuery(source) {
        var out = {};
        var key;
        for (key in source) {
            if (Object.prototype.hasOwnProperty.call(source, key)) {
                out[key] = source[key];
            }
        }
        return out;
    }

    function sortHeader(cid, query, field, label) {
        var q = copyQuery(query);
        q.sort = field;
        q.dir = (query.sort === field && query.dir === "asc") ? "desc" : "asc";
        delete q.page;
        var arrow = "";
        if (query.sort === field) {
            arrow = ' <span class="arrow">' + (query.dir === "asc" ? "▲" : "▼") + "</span>";
        }
        return '<a href="#/hadith/' + cid + "?" + App.qs(q) + '">' + label + "</a>" + arrow;
    }

    function renderIndex() {
        var colls = App.getCollections();
        var html = "<h1>Хадисы</h1>";
        html += '<p class="page-intro">Девять сборников, ' +
            App.fmt((App.meta && App.meta.counts) ? App.meta.counts.hadiths : 16386) +
            " хадисов. Русский и арабский текст, книги, номера и оценки достоверности.</p>";

        html += '<div class="panel"><div class="panel-head">Сборники</div><div class="panel-body flush">' +
            '<table class="tbl"><tr><th style="width:170px">Сборник</th><th>Автор</th>' +
            '<th class="num" style="width:90px">Хадисов</th><th class="num" style="width:80px">Книг</th>' +
            '<th style="width:70px">Читать</th></tr>';
        for (var i = 0; i < colls.length; i++) {
            var c = colls[i];
            html += '<tr><td class="row-title"><a href="#/hadith/' + c.id + '">' +
                App.esc(c.name_ru) + "</a></td>" +
                "<td>" + App.esc(c.author_ru) + "</td>" +
                '<td class="num">' + App.fmt(c.hadiths_count) + "</td>" +
                '<td class="num">' + App.fmt(c.sections_count) + "</td>" +
                '<td><a href="#/hadith/' + c.id + '">открыть</a></td></tr>';
        }
        html += "</table></div></div>";

        html += '<div class="panel"><div class="panel-head">Как читать</div><div class="panel-body">' +
            "<p>Выберите сборник, затем книгу или листайте подряд. В карточке хадиса есть русский и арабский " +
            "текст, оценки достоверности и переходы к соседним хадисам.</p>" +
            '<p><a class="btn btn-blue" href="#/hadith/bukhari">Начать с Сахиха аль-Бухари</a> ' +
            '<a class="btn" href="#/search?src=hadith">Искать по всем хадисам</a> ' +
            '<a class="btn" href="#/hadith/random">Случайный хадис</a></p></div></div>';

        App.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>Хадисы');
        App.setSide(hadithSide(""));
        App.content(html);
    }

    function renderCollection(cid, query) {
        var seq = App.navSeq;
        App.loading("Загрузка сборника");
        App.loadCollections(function (err) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить сборники: " + err);
                return;
            }
            var params = {
                collection: cid,
                page: query.page || 1,
                per: query.per || 25,
                q: query.q || "",
                book: query.book || "",
                grade: query.grade || "",
                num: query.num || "",
                sort: query.sort || "num",
                dir: query.dir || "asc"
            };
            App.get("/api/hadith/list", params, function (err2, data) {
                if (!App.isCurrent(seq)) {
                    return;
                }
                if (err2) {
                    App.errorBox("Не удалось загрузить хадисы: " + err2);
                    return;
                }
                var c = data.collection;
                var base = "/hadith/" + cid;
                var title = c.name_ru;
                var showGrades = cid !== "bukhari" && cid !== "muslim";

                App.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>' +
                    '<a href="#/hadith">Хадисы</a><span class="sep">»</span>' + App.esc(title));
                App.setSide(hadithSide(cid, data.books, query.book));
                App.addRecent("Хадисы · " + title, base);

                function href(page) {
                    return App.pageHref(base, query, page);
                }

                var html = "<h1>" + App.esc(title) + "</h1>";
                html += '<p class="page-intro">' + App.esc(c.author_ru || "") + " · " +
                    App.fmt(c.hadiths_count) + " хадисов · " + App.fmt(c.sections_count) +
                    " книг" + (c.name_en ? " · " + App.esc(c.name_en) : "") + "</p>";

                html += '<div class="filter-bar"><form id="hadithFilter" action="#" method="get">' +
                    '<input type="text" id="fq" class="txt" style="width:230px" value="' +
                    App.esc(query.q || "") + '" placeholder="' + (showGrades ? "Слово в тексте или оценке" : "Слово в тексте") + '"> ' +
                    '<input type="text" id="fnum" class="txt" style="width:62px" value="' +
                    App.esc(query.num || "") + '" placeholder="№"> ' +
                    '<select id="fbook"><option value="">Все книги</option>';
                for (var b = 0; b < data.books.length; b++) {
                    var book = data.books[b];
                    var bv = book.book === null ? "" : book.book;
                    var bl = book.book === null || book.book === 0 ? "Без номера" : "Книга " + book.book;
                    html += '<option value="' + App.esc(bv) + '"' +
                        (String(query.book || "") === String(bv) ? " selected" : "") + ">" +
                        App.esc(bl) + " (" + book.cnt + ")</option>";
                }
                html += "</select> ";
                if (showGrades) {
                    html += '<input type="text" id="fgrade" class="txt" style="width:150px" value="' +
                        App.esc(query.grade || "") + '" placeholder="Оценка содержит"> ';
                }
                html += '<select id="fper">' +
                    '<option value="25"' + (String(query.per || "25") === "25" ? " selected" : "") + ">25 на странице</option>" +
                    '<option value="50"' + (String(query.per) === "50" ? " selected" : "") + ">50 на странице</option>" +
                    '<option value="100"' + (String(query.per) === "100" ? " selected" : "") + ">100 на странице</option>" +
                    "</select> " +
                    '<button type="submit" class="btn btn-blue">Показать</button> ' +
                    '<a class="btn" href="#/hadith/' + cid + '">Сбросить</a>' +
                    "</form></div>";

                if (query.num) {
                    html += '<div class="panel-note">Показан хадис с номером <b>' + App.esc(query.num) +
                        '</b>. <a href="#/hadith/' + cid + '">Снять фильтр по номеру</a></div>';
                }
                if (query.q || query.grade || query.book) {
                    html += '<div class="form-hint" style="margin:-4px 0 8px">Найдено: <b>' +
                        App.fmt(data.total) + "</b></div>";
                }

                if (!data.rows.length) {
                    html += '<div class="panel"><div class="panel-body">Ничего не найдено. ' +
                        '<a href="#/hadith/' + cid + '">Сбросить условия</a></div></div>';
                } else {
                    html += '<div class="panel"><div class="panel-body flush"><table class="tbl" id="hadithListTable">' +
                        '<tr><th class="num" style="width:60px">' + sortHeader(cid, query, "num", "№") + "</th>" +
                        '<th style="width:72px">' + sortHeader(cid, query, "book", "Книга") + "</th><th>Текст хадиса</th>" +
                        (showGrades ? '<th style="width:160px">Оценка</th>' : '') +
                        '<th style="width:84px">Действия</th></tr>';
                    for (var i = 0; i < data.rows.length; i++) {
                        var h = data.rows[i];
                        var text = h.text_ru || h.text_ar || "";
                        var snippet = App.snippet(text, query.q || "", 540);
                        var bookLabel = (h.book === null || h.book === undefined) ? "—" : h.book;
                        if (h.book_hadith) {
                            bookLabel += "/" + h.book_hadith;
                        }
                        html += "<tr>" +
                            '<td class="num"><a href="#/hadith/item/' + h.id + '">' + App.fmt(h.num) + "</a></td>" +
                            '<td class="center">' + App.esc(bookLabel) + "</td>" +
                            '<td><div class="hadith-list-text">' + App.hl(snippet, query.q || "") + "</div></td>" +
                            (showGrades ? '<td class="grade">' + App.esc(App.trunc(h.grades_ru || "", 150)) + "</td>" : '') +
                            '<td class="actions"><a href="#/hadith/item/' + h.id + '">Читать</a></td></tr>';
                    }
                    html += "</table></div></div>";
                    html += App.pager(data.total, data.page, data.pages, href);
                }

                App.content(html);
                bindListActions();

                var form = App.$("hadithFilter");
                if (form) {
                    form.onsubmit = function () {
                        var q = {};
                        var text = App.$("fq").value.replace(/^\s+|\s+$/g, "");
                        var gradeEl = App.$("fgrade");
                        var grade = gradeEl ? gradeEl.value.replace(/^\s+|\s+$/g, "") : "";
                        var num = App.$("fnum").value.replace(/^\s+|\s+$/g, "");
                        var book = App.$("fbook").value;
                        var per = App.$("fper").value;
                        if (text) {
                            q.q = text;
                        }
                        if (num) {
                            q.num = num;
                        }
                        if (grade) {
                            q.grade = grade;
                        }
                        if (book) {
                            q.book = book;
                        }
                        if (per !== "25") {
                            q.per = per;
                        }
                        App.go(base + (App.qs(q) ? "?" + App.qs(q) : ""));
                        return false;
                    };
                }
            });
        });
    }

    function bindListActions() {
    }

    function renderItem(id) {
        var seq = App.navSeq;
        App.loading("Загрузка хадиса");
        App.loadCollections(function (err) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить сборники: " + err);
                return;
            }
            App.get("/api/hadith/item", { id: id }, function (err2, data) {
                if (!App.isCurrent(seq)) {
                    return;
                }
                if (err2) {
                    App.errorBox("Не удалось загрузить хадис: " + err2);
                    return;
                }
                var h = data.hadith;
                var c = data.collection || { name_ru: h.collection_name, id: h.collection };
                var title = "Хадис № " + h.num + " · " + c.name_ru;

                App.addRecent(title, "/hadith/item/" + h.id);
                App.setLastRead(title, "/hadith/item/" + h.id);
                App.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>' +
                    '<a href="#/hadith">Хадисы</a><span class="sep">»</span>' +
                    '<a href="#/hadith/' + c.id + '">' + App.esc(c.name_ru) + "</a>" +
                    '<span class="sep">»</span>№ ' + h.num);
                App.setSide(hadithSide(c.id));

                var html = "<h1>" + App.esc(title) + "</h1>";
                html += '<div class="hadith-meta">' +
                    "<b>Сборник:</b> " + App.esc(c.name_ru) +
                    (c.author_ru ? " · " + App.esc(c.author_ru) : "") +
                    "<br><b>Книга:</b> " + App.esc(h.book === null ? "—" : h.book) +
                    " · <b>Хадис в книге:</b> " + App.esc(h.book_hadith === null ? "—" : h.book_hadith) +
                    " · <b>Номер:</b> " + App.esc(h.num) +
                    (h.arabic_num !== null ? " · <b>Арабский номер:</b> " + App.esc(h.arabic_num) : "") +
                    (h.source ? "<br><b>Источник:</b> " + App.esc(h.source) : "") +
                    "</div>";

                html += '<div class="panel"><div class="panel-head">Русский текст</div>' +
                    '<div class="panel-body"><div class="hadith-text pre">' +
                    (h.text_ru ? App.esc(h.text_ru) : '<span class="muted">Русский текст отсутствует.</span>') +
                    "</div></div></div>";

                if (h.text_ar) {
                    html += '<div class="panel"><div class="panel-head">Арабский текст</div>' +
                        '<div class="panel-body"><div class="hadith-ar" dir="rtl">' +
                        App.esc(h.text_ar) + "</div></div></div>";
                }

                if (h.grades_ru || h.grades_ar) {
                    html += '<div class="panel"><div class="panel-head">Оценка достоверности</div>' +
                        '<div class="panel-body">' +
                        (h.grades_ru ? '<div class="grade pre">' + App.esc(h.grades_ru) + "</div>" : "") +
                        (h.grades_ar ? '<div class="grade pre" dir="rtl" style="margin-top:6px">' +
                            App.esc(h.grades_ar) + "</div>" : "") +
                        "</div></div>";
                }

                html += '<div class="btn-group">';
                if (data.prev) {
                    html += '<a class="btn" href="#/hadith/item/' + data.prev.id + '">‹ № ' +
                        App.esc(data.prev.num) + "</a>";
                }
                html += '<a class="btn" href="#/hadith/' + c.id + '">К сборнику</a>';
                if (data.next) {
                    html += '<a class="btn" href="#/hadith/item/' + data.next.id + '">№ ' +
                        App.esc(data.next.num) + " ›</a>";
                }
                html += '<button type="button" class="btn" id="itemCopy">Копировать</button>' +
                    '<button type="button" class="btn" id="itemPrint">Печать</button>' +
                    "</div>";

                App.content(html);

                App.$("itemCopy").onclick = function () {
                    var text = title + "\n\n" + (h.text_ru || "") +
                        (h.text_ar ? "\n\n" + h.text_ar : "") +
                        (h.grades_ru ? "\n\nОценка: " + h.grades_ru : "");
                    App.copy(text);
                };
                App.$("itemPrint").onclick = function () {
                    window.print();
                };
            });
        });
    }

    App.route(/^\/hadith$/, function () {
        var seq = App.navSeq;
        App.loading();
        App.loadCollections(function (err) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить сборники: " + err);
                return;
            }
            renderIndex();
        });
    });

    App.route(/^\/hadith\/random$/, function () {
        App.loading("Выбираем случайный хадис");
        App.get("/api/hadith/random", null, function (err, data) {
            if (err) {
                App.errorBox("Не удалось выбрать хадис: " + err);
                return;
            }
            window.location.replace("#/hadith/item/" + data.hadith.id);
        });
    });

    App.route(/^\/hadith\/item\/(\d+)$/, function (m) {
        renderItem(parseInt(m[1], 10));
    });

    App.route(/^\/hadith\/([a-z]+)$/, function (m, query) {
        renderCollection(m[1], query);
    });
})();
