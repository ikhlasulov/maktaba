(function () {
    "use strict";

    var tablesCache = null;

    function loadTables(cb) {
        if (tablesCache) {
            cb(null, tablesCache);
            return;
        }
        App.get("/api/db/tables", null, function (err, data) {
            if (!err && data) {
                tablesCache = data.tables;
            }
            cb(err, tablesCache);
        });
    }

    function dbSide(active, tables) {
        var html = '<div class="side-box"><div class="side-head">Таблицы</div>' +
            '<div class="side-body"><input type="text" id="dbTableFilter" class="txt side-filter" ' +
            'placeholder="Фильтр по имени">' +
            '<div class="form-hint" id="dbTableCount">' + tables.length + " объектов</div></div>" +
            '<ul class="side-list" id="dbTableList">';
        var sorted = tables.slice(0);
        sorted.sort(function (a, b) {
            return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;
        });
        for (var i = 0; i < sorted.length; i++) {
            var t = sorted[i];
            html += '<li data-search="' + App.esc((t.name + " " + (t.section || "") + " " + (t.about || "")).toLowerCase()) +
                '"><a href="#/db/table/' + encodeURIComponent(t.name) + '"' +
                (t.name === active ? ' class="active"' : "") +
                ' title="' + App.esc(t.about || t.section || t.name) + '">' + App.esc(t.name) +
                '<span class="num">' + (t.rows === null || t.rows === undefined ? "?" : App.fmt(t.rows)) +
                "</span></a></li>";
        }
        html += "</ul></div>";
        html += '<div class="side-box"><div class="side-head">Ещё</div><div class="side-body flush">' +
            '<ul class="side-links">' +
            '<li><a href="#/db">Все таблицы</a></li>' +
            '<li><a href="#/help">Карта базы</a></li>' +
            "</ul></div></div>";
        return html;
    }

    function initDbSide(active) {
        var input = App.$("dbTableFilter");
        if (input) {
            input.onkeyup = function () {
                var needle = this.value.toLowerCase().replace(/^\s+|\s+$/g, "");
                var list = App.$("dbTableList");
                var items = list.getElementsByTagName("li");
                var visible = 0;
                for (var i = 0; i < items.length; i++) {
                    var text = items[i].getAttribute("data-search") || "";
                    var show = !needle || text.indexOf(needle) >= 0;
                    items[i].style.display = show ? "" : "none";
                    if (show) {
                        visible += 1;
                    }
                }
                App.$("dbTableCount").innerHTML = "Показано: " + visible + " из " + items.length;
            };
        }
        if (active) {
            var list = App.$("dbTableList");
            var link = list ? list.querySelector("a.active") : null;
            if (list && link) {
                list.scrollTop = Math.max(0, link.offsetTop - list.offsetTop - 80);
            }
        }
    }

    function renderIndex() {
        var seq = App.navSeq;
        App.loading("Загрузка списка таблиц");
        loadTables(function (err, tables) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить таблицы: " + err);
                return;
            }
            App.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>Обозреватель базы');
            App.setSide(dbSide("", tables));
            initDbSide("");

            var html = "<h1>Обозреватель базы</h1>";
            html += '<p class="page-intro">Все таблицы библиотеки. Фильтры, сортировка, ' +
                "просмотр длинных значений и экспорт выбранной таблицы в CSV.</p>";

            html += '<div class="panel"><div class="panel-head">Объекты базы <span class="right">' +
                '<input type="text" id="dbIndexFilter" class="txt" style="width:220px" ' +
                'placeholder="Фильтр по имени или разделу"></span></div>' +
                '<div class="panel-body flush"><table class="tbl" id="dbIndexTable">' +
                '<tr><th style="width:150px">Раздел</th><th style="width:220px">Имя</th>' +
                '<th style="width:90px">Тип</th><th class="num" style="width:80px">Строк</th>' +
                "<th>Описание</th></tr>";
            for (var i = 0; i < tables.length; i++) {
                var t = tables[i];
                var search = (t.name + " " + (t.section || "") + " " + (t.about || "")).toLowerCase();
                html += '<tr data-search="' + App.esc(search) + '">' +
                    "<td>" + App.esc(t.section || "—") + "</td>" +
                    '<td class="row-title"><a href="#/db/table/' + encodeURIComponent(t.name) + '">' +
                    App.esc(t.name) + "</a></td>" +
                    "<td>таблица</td>" +
                    '<td class="num">' + (t.rows === null ? "?" : App.fmt(t.rows)) + "</td>" +
                    "<td>" + App.esc(App.trunc(t.about || "", 180)) + "</td></tr>";
            }
            html += "</table></div></div>";
            html += '<div class="panel-note">Данные доступны только для чтения.</div>';

            App.content(html);

            var filter = App.$("dbIndexFilter");
            if (filter) {
                filter.onkeyup = function () {
                    var needle = this.value.toLowerCase().replace(/^\s+|\s+$/g, "");
                    var table = App.$("dbIndexTable");
                    var rows = table.getElementsByTagName("tr");
                    for (var r = 1; r < rows.length; r++) {
                        var text = rows[r].getAttribute("data-search") || "";
                        rows[r].style.display = (!needle || text.indexOf(needle) >= 0) ? "" : "none";
                    }
                };
            }
        });
    }

    function renderTable(name, query) {
        var seq = App.navSeq;
        App.loading("Загрузка таблицы " + name);
        loadTables(function (err, tables) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить таблицы: " + err);
                return;
            }
            var params = {
                name: name,
                page: query.page || 1,
                per: query.per || 50,
                sort: query.sort || "",
                dir: query.dir || "asc",
                filter: query.filter || "",
                col: query.col || ""
            };
            App.get("/api/db/table", params, function (err2, data) {
                if (!App.isCurrent(seq)) {
                    return;
                }
                if (err2) {
                    App.errorBox("Не удалось загрузить таблицу: " + err2);
                    return;
                }
                var base = "/db/table/" + encodeURIComponent(name);
                App.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>' +
                    '<a href="#/db">База</a><span class="sep">»</span>' +
                    '<span class="mono">' + App.esc(name) + "</span>");
                App.setSide(dbSide(name, tables));
                initDbSide(name);
                App.addRecent("Таблица: " + name, base);

                function href(page) {
                    return App.pageHref(base, query, page);
                }

                var html = "<h1>" + App.esc(name) + "</h1>";
                html += '<p class="page-intro">' +
                    (data.about ? App.esc(data.about) + " · " : "") +
                    (data.type === "view" ? "Представление" : "Таблица") + " · всего строк: <b>" +
                    App.fmt(data.total) + "</b> · страница " + data.page + " из " + data.pages +
                    " · сортировка: " + App.esc(data.sort) + " " +
                    (data.dir === "asc" ? "по возрастанию" : "по убыванию") + "</p>";

                var exportParams = {
                    name: name,
                    sort: data.sort,
                    dir: data.dir,
                    filter: data.filter || "",
                    col: data.col || ""
                };
                html += '<div class="btn-group">' +
                    '<a class="btn" href="' + href(data.page) + '">Обновить</a>' +
                    '<a class="btn" href="/api/db/export?' + App.qs(exportParams) + '">Экспорт CSV</a>' +
                    '<button type="button" class="btn" id="schemaBtn">Схема</button>' +
                    "</div>";

                html += '<div class="schema-box" id="schemaBox" style="display:none">' +
                    App.esc(data.schema || "") + "</div>";

                html += '<div class="filter-bar"><form id="dbFilter" action="#" method="get">' +
                    '<input type="text" id="dbF" class="txt" style="width:240px" value="' +
                    App.esc(data.filter || "") + '" placeholder="Фильтр по значению"> ' +
                    '<select id="dbCol"><option value="">Все столбцы</option>';
                for (var c = 0; c < data.all_columns.length; c++) {
                    var colName = data.all_columns[c];
                    var colLabel = (data.all_labels && data.all_labels[colName]) || colName;
                    html += '<option value="' + App.esc(colName) + '"' +
                        (data.col === colName ? " selected" : "") + ">" +
                        App.esc(colLabel) + "</option>";
                }
                html += "</select> " +
                    '<select id="dbPer">' +
                    '<option value="50"' + (String(data.per) === "50" ? " selected" : "") + ">50 строк</option>" +
                    '<option value="100"' + (String(data.per) === "100" ? " selected" : "") + ">100 строк</option>" +
                    '<option value="200"' + (String(data.per) === "200" ? " selected" : "") + ">200 строк</option>" +
                    "</select> " +
                    '<button type="submit" class="btn">Показать</button> ' +
                    '<a class="btn" href="#' + base + '">Сбросить</a>' +
                    "</form></div>";

                html += '<div class="grid-wrap"><table class="grid" id="dbGrid"><tr>' +
                    '<th class="rownum">#</th>';
                for (var k = 0; k < data.columns.length; k++) {
                    var col = data.columns[k];
                    var q = {};
                    var key;
                    for (key in query) {
                        if (Object.prototype.hasOwnProperty.call(query, key)) {
                            q[key] = query[key];
                        }
                    }
                    q.sort = col;
                    q.dir = (data.sort === col && data.dir === "asc") ? "desc" : "asc";
                    delete q.page;
                    var arrow = data.sort === col ? (data.dir === "asc" ? " ▲" : " ▼") : "";
                    var label = (data.labels && data.labels[col]) || col;
                    html += '<th title="' + App.esc(col) + '"><a href="#' + base + "?" + App.qs(q) + '">' +
                        App.esc(label) + arrow + "</a></th>";
                }
                html += "</tr>";

                for (var r = 0; r < data.rows.length; r++) {
                    html += '<tr><td class="rownum">' + (data.total ? ((data.page - 1) * data.per + r + 1) : 0) + "</td>";
                    for (var v = 0; v < data.rows[r].length; v++) {
                        var value = data.rows[r][v];
                        var display;
                        var cls = "cell-link";
                        if (value === null || value === undefined) {
                            display = '<span class="null">NULL</span>';
                            cls = "";
                        } else {
                            display = App.esc(App.trunc(String(value).replace(/\s+/g, " "), 170));
                        }
                        html += '<td class="' + cls + '" data-r="' + r + '" data-c="' + v + '">' +
                            '<span class="clip">' + display + "</span></td>";
                    }
                    html += "</tr>";
                }
                if (!data.rows.length) {
                    html += '<tr><td colspan="' + (data.columns.length + 1) + '" class="muted">' +
                        "Нет строк по заданному фильтру.</td></tr>";
                }
                html += "</table></div>";
                html += App.pager(data.total, data.page, data.pages, href);
                html += '<div class="form-hint">Клик по ячейке открывает полное значение. ' +
                    "Столбцов: " + data.columns.length + ".</div>";

                App.content(html);

                var schemaBtn = App.$("schemaBtn");
                if (schemaBtn) {
                    schemaBtn.onclick = function () {
                        var box = App.$("schemaBox");
                        var show = box.style.display === "none";
                        box.style.display = show ? "block" : "none";
                        schemaBtn.innerHTML = show ? "Скрыть схему" : "Схема";
                    };
                }

                var form = App.$("dbFilter");
                if (form) {
                    form.onsubmit = function () {
                        var p = {};
                        var filter = App.$("dbF").value.replace(/^\s+|\s+$/g, "");
                        var col = App.$("dbCol").value;
                        var per = App.$("dbPer").value;
                        if (filter) {
                            p.filter = filter;
                        }
                        if (col) {
                            p.col = col;
                        }
                        if (per !== "50") {
                            p.per = per;
                        }
                        if (data.sort && data.sort !== data.all_columns[0]) {
                            p.sort = data.sort;
                        }
                        if (data.dir && data.dir !== "asc") {
                            p.dir = data.dir;
                        }
                        App.go(base + (App.qs(p) ? "?" + App.qs(p) : ""));
                        return false;
                    };
                }

                var grid = App.$("dbGrid");
                if (grid) {
                    App.delegate(grid, "td.cell-link", "click", function (e, td) {
                        var ri = parseInt(td.getAttribute("data-r"), 10);
                        var ci = parseInt(td.getAttribute("data-c"), 10);
                        if (isNaN(ri) || isNaN(ci)) {
                            return;
                        }
                        var value = data.rows[ri][ci];
                        if (value === null || value === undefined) {
                            return;
                        }
                        var cellLabel = (data.labels && data.labels[data.columns[ci]]) || data.columns[ci];
                        App.dialog({
                            title: "Значение: " + cellLabel,
                            width: 720,
                            html: '<div class="form-hint">Строка ' +
                                ((data.page - 1) * data.per + ri + 1) + " · столбец " +
                                App.esc(cellLabel) + ' <span class="mono">(' +
                                App.esc(data.columns[ci]) + ")</span></div>" +
                                '<div class="pre mono" style="margin-top:8px;max-height:50vh;overflow:auto">' +
                                App.esc(String(value)) + "</div>",
                            buttons: [
                                {
                                    label: "Копировать",
                                    onclick: function () {
                                        App.copy(String(value));
                                    }
                                },
                                { label: "Закрыть" }
                            ]
                        });
                    });
                }
            });
        });
    }

    App.route(/^\/db$/, function () {
        renderIndex();
    });

    App.route(/^\/db\/table\/(.+)$/, function (m, query) {
        var name;
        try {
            name = decodeURIComponent(m[1]);
        } catch (e) {
            name = m[1];
        }
        renderTable(name, query);
    });
})();
