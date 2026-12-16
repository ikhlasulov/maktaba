(function () {
    "use strict";

    var extraCache = {};

    function readOptions() {
        var opts = App.storage.get("quranOptions", null);
        if (!opts) {
            opts = { arabic: true, translit: false, kuliev: true, abuadel: false };
        }
        return opts;
    }

    function saveOptions(opts) {
        App.storage.set("quranOptions", opts);
    }

    function suraSide(activeN) {
        var html = '<div class="side-box"><div class="side-head">Суры Корана</div>' +
            '<div class="side-body"><input type="text" id="suraFilter" class="txt side-filter" ' +
            'placeholder="Фильтр: номер или название">' +
            '<div class="form-hint" id="suraFilterCount"></div></div>' +
            '<ul class="side-list" id="suraList">';
        var suras = App.getSuras();
        for (var i = 0; i < suras.length; i++) {
            var s = suras[i];
            var search = (s.n + " " + s.name_ru + " " + s.name_lat).toLowerCase();
            html += '<li data-search="' + App.esc(search) + '"><a href="#/quran/' + s.n + '"' +
                (s.n === activeN ? ' class="active"' : "") + ">" + s.n + ". " + App.esc(s.name_ru) +
                '<span class="num">' + s.ayats_count + "</span></a></li>";
        }
        html += "</ul></div>";
        html += '<div class="side-box"><div class="side-head">Быстрый переход</div><div class="side-body">' +
            '<div class="form-row"><input type="text" id="sideAyahSura" class="txt" style="width:52px" ' +
            'placeholder="сура"> : <input type="text" id="sideAyahNum" class="txt" style="width:52px" ' +
            'placeholder="аят"> <button type="button" class="btn btn-small" id="sideAyahGo">Открыть</button></div>' +
            '<div class="form-hint">Например: 2 : 255</div></div></div>';
        html += '<div class="side-box"><div class="side-head">Ещё</div><div class="side-body flush">' +
            '<ul class="side-links">' +
            '<li><a href="#/quran">Все суры</a></li>' +
            '<li><a href="#" id="sideRandomAyah">Случайный аят</a></li>' +
            '<li><a href="#/search?src=quran">Поиск по Корану</a></li>' +
            "</ul></div></div>";
        return html;
    }

    function filterSuraList(value) {
        var list = App.$("suraList");
        if (!list) {
            return;
        }
        var needle = (value || "").toLowerCase().replace(/^\s+|\s+$/g, "");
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
        var counter = App.$("suraFilterCount");
        if (counter) {
            counter.innerHTML = "Показано: " + visible + " из " + items.length;
        }
    }

    function initSuraSide(activeN) {
        var filter = App.$("suraFilter");
        if (filter) {
            filter.onkeyup = function () {
                filterSuraList(this.value);
            };
            filterSuraList("");
        }
        var go = App.$("sideAyahGo");
        if (go) {
            go.onclick = function () {
                var s = parseInt(App.$("sideAyahSura").value, 10);
                var a = parseInt(App.$("sideAyahNum").value, 10);
                if (!s) {
                    App.notice("Укажите номер суры", "err");
                    return;
                }
                if (a) {
                    App.go("/quran/" + s + "/" + a);
                } else {
                    App.go("/quran/" + s);
                }
            };
        }
        var random = App.$("sideRandomAyah");
        if (random) {
            random.onclick = function (e) {
                e.preventDefault();
                App.get("/api/quran/random", null, function (err, data) {
                    if (err) {
                        App.notice(err, "err");
                        return;
                    }
                    App.go("/quran/" + data.ayat.sura + "/" + data.ayat.ayat);
                });
            };
        }
        if (activeN) {
            var list = App.$("suraList");
            var active = list ? list.querySelector("a.active") : null;
            if (list && active) {
                list.scrollTop = Math.max(0, active.offsetTop - list.offsetTop - 80);
            }
        }
    }

    function crumbsSura(n, name) {
        App.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>' +
            '<a href="#/quran">Коран</a><span class="sep">»</span>Сура ' + n + ". " + App.esc(name));
    }

    function renderIndex() {
        var suras = App.getSuras();
        var counts = (App.meta && App.meta.counts) ? App.meta.counts : {};
        var html = "<h1>Коран</h1>";
        html += '<p class="page-intro">114 сур, ' + App.fmt(counts.ayats || 6236) +
            " аятов. Арабский текст, транслитерация, переводы Кулиева и Абу Аделя и тафсир Ибн Касира и ас-Саади.</p>";

        html += '<div class="panel"><div class="panel-head">Все суры <span class="right">' +
            '<input type="text" id="suraIndexFilter" class="txt" style="width:220px" ' +
            'placeholder="Фильтр: номер или название"></span></div>' +
            '<div class="panel-body flush"><table class="tbl" id="suraIndexTable">' +
            '<tr><th class="num" style="width:44px">№</th><th>Сура</th><th>Латиница</th>' +
            '<th class="num" style="width:64px">Аятов</th><th style="width:100px">Тип</th>' +
            '<th style="width:66px">Читать</th></tr>';
        for (var i = 0; i < suras.length; i++) {
            var s = suras[i];
            var search = (s.n + " " + s.name_ru + " " + s.name_lat).toLowerCase();
            html += '<tr data-search="' + App.esc(search) + '">' +
                '<td class="num">' + s.n + "</td>" +
                '<td class="row-title"><a href="#/quran/' + s.n + '">' + App.esc(s.name_ru) + "</a></td>" +
                "<td>" + App.esc(s.name_lat) + "</td>" +
                '<td class="num">' + s.ayats_count + "</td>" +
                "<td>" + App.esc(s.type_ru) + "</td>" +
                '<td><a href="#/quran/' + s.n + '">открыть</a></td></tr>';
        }
        html += "</table></div></div>";

        App.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>Коран');
        App.setSide(suraSide(0));
        App.content(html);
        initSuraSide(0);

        var filter = App.$("suraIndexFilter");
        if (filter) {
            filter.onkeyup = function () {
                var needle = this.value.toLowerCase().replace(/^\s+|\s+$/g, "");
                var table = App.$("suraIndexTable");
                var rows = table.getElementsByTagName("tr");
                for (var r = 1; r < rows.length; r++) {
                    var text = rows[r].getAttribute("data-search") || "";
                    rows[r].style.display = (!needle || text.indexOf(needle) >= 0) ? "" : "none";
                }
            };
        }
    }

    function renderSura(n, targetAyat) {
        var sura = App.findSura(n);
        if (!sura) {
            App.errorBox("Сура не найдена");
            return;
        }
        App.loading("Загрузка суры " + n);
        App.get("/api/quran/sura", { n: n }, function (err, data) {
            if (err) {
                App.errorBox("Не удалось загрузить суру: " + err);
                return;
            }
            var sura = data.sura;
            var ayats = data.ayats;
            var title = "Сура " + sura.n + ". " + sura.name_ru;

            App.addRecent(title, "/quran/" + sura.n);
            App.setLastRead(title, "/quran/" + sura.n + (targetAyat ? "/" + targetAyat : ""));

            crumbsSura(sura.n, sura.name_ru);
            App.setSide(suraSide(sura.n));
            initSuraSide(sura.n);

            var html = '<div class="sura-head">' +
                '<div class="sura-ar" dir="rtl">' + App.esc(sura.name_ar) + "</div>" +
                "<h1>" + App.esc(title) + "</h1>" +
                '<div class="sura-meta">' + App.esc(sura.name_lat) + " · " + sura.ayats_count +
                " аятов · " + App.esc(sura.type_ru) + "</div></div>";

            html += '<div class="sura-nav">';
            html += '<span class="left">';
            if (sura.n > 1) {
                html += '<a class="btn" href="#/quran/' + (sura.n - 1) + '">‹ Сура ' + (sura.n - 1) + "</a> ";
            }
            html += '<a class="btn" href="#/quran">Все суры</a>';
            html += "</span>";
            html += '<span class="right">';
            if (sura.n < 114) {
                html += '<a class="btn" href="#/quran/' + (sura.n + 1) + '">Сура ' + (sura.n + 1) + " ›</a> ";
            }
            html += '<a class="btn" href="#" id="suraPrint">Печать</a>';
            html += "</span></div>";

            var opts = readOptions();
            html += '<div class="read-options">' +
                "<b>Показывать:</b> " +
                '<label class="check"><input type="checkbox" id="optAr"' + (opts.arabic ? " checked" : "") +
                "> арабский</label>" +
                '<label class="check"><input type="checkbox" id="optTr"' + (opts.translit ? " checked" : "") +
                "> транслитерация</label>" +
                '<label class="check"><input type="checkbox" id="optKul"' + (opts.kuliev ? " checked" : "") +
                "> Кулиев</label>" +
                '<label class="check"><input type="checkbox" id="optAbu"' + (opts.abuadel ? " checked" : "") +
                "> Абу Адель</label>" +
                '<span class="jump">Аят: <input type="text" id="jumpAyat" class="txt" style="width:56px"> ' +
                '<button type="button" class="btn btn-small" id="jumpGo">Перейти</button></span>' +
                "</div>";

            html += '<div id="ayahList"></div>';
            html += '<div class="sura-nav" style="margin-top:4px"><span class="left">';
            if (sura.n > 1) {
                html += '<a class="btn" href="#/quran/' + (sura.n - 1) + '">‹ Предыдущая сура</a> ';
            }
            html += '<a class="btn" href="#/quran">К списку сур</a></span><span class="right">';
            if (sura.n < 114) {
                html += '<a class="btn" href="#/quran/' + (sura.n + 1) + '">Следующая сура ›</a>';
            }
            html += "</span></div>";

            App.content(html);
            renderAyats(ayats, sura, opts);

            function updateOptions() {
                opts = {
                    arabic: App.$("optAr").checked,
                    translit: App.$("optTr").checked,
                    kuliev: App.$("optKul").checked,
                    abuadel: App.$("optAbu").checked
                };
                saveOptions(opts);
                renderAyats(ayats, sura, opts);
            }

            App.$("optAr").onclick = updateOptions;
            App.$("optTr").onclick = updateOptions;
            App.$("optKul").onclick = updateOptions;
            App.$("optAbu").onclick = updateOptions;

            App.$("jumpGo").onclick = function () {
                var a = parseInt(App.$("jumpAyat").value, 10);
                if (!a || a < 1 || a > sura.ayats_count) {
                    App.notice("Аят должен быть от 1 до " + sura.ayats_count, "err");
                    return;
                }
                App.go("/quran/" + sura.n + "/" + a);
            };
            App.enter(App.$("jumpAyat"), function () {
                App.$("jumpGo").onclick();
            });

            var printBtn = App.$("suraPrint");
            if (printBtn) {
                printBtn.onclick = function (e) {
                    e.preventDefault();
                    window.print();
                };
            }

            if (targetAyat) {
                setTimeout(function () {
                    var el = App.$("a-" + targetAyat);
                    if (el) {
                        el.className += " target";
                        el.scrollIntoView(true);
                    }
                }, 80);
            }
        });
    }

    function renderAyats(ayats, sura, opts) {
        var list = App.$("ayahList");
        if (!list) {
            return;
        }
        var html = "";
        if (sura.n !== 1 && sura.n !== 9) {
            html += '<div class="ayah basmala">' +
                '<img class="basmala-light" src="img/basmala.png" alt="Бисмиллахир-Рахманир-Рахим" width="420" height="59">' +
                '<img class="basmala-dark" src="img/basmala-dark.png" alt="Бисмиллахир-Рахманир-Рахим" width="420" height="59">' +
                '<div class="basmala-ru">С именем Аллаха, Милостивого, Милосердного!</div></div>';
        }
        for (var i = 0; i < ayats.length; i++) {
            var a = ayats[i];
            var ref = sura.n + ":" + a.ayat;
            html += '<div class="ayah" id="a-' + a.ayat + '">';
            html += '<div class="ayah-head"><span class="ayah-num">' + ref + "</span>" +
                '<span class="ayah-actions">';
            if (a.has_tafsir) {
                html += '<a href="#" class="js-extra" data-sura="' + sura.n + '" data-ayat="' + a.ayat +
                    '" data-mode="tafsir">Тафсир</a>';
            }
            html += '<a href="#" class="js-copy" data-sura="' + sura.n + '" data-ayat="' + a.ayat +
                '">Копировать</a>';
            html += "</span></div>";

            if (opts.arabic) {
                html += '<div class="ayah-ar" dir="rtl">' + App.esc(a.text_ar) + "</div>";
            }
            if (opts.translit) {
                html += '<div class="ayah-tr ayah-translit"><span class="lbl">Транслитерация</span>' +
                    App.esc(a.translit) + "</div>";
            }
            if (opts.kuliev) {
                html += '<div class="ayah-tr"><span class="lbl">Кулиев</span>' + App.esc(a.kuliev) + "</div>";
            }
            if (opts.abuadel) {
                html += '<div class="ayah-tr"><span class="lbl">Абу Адель</span>' + App.esc(a.abuadel) + "</div>";
            }
            html += '<div class="ayah-extra" id="x-' + sura.n + "-" + a.ayat + '"></div>';
            html += "</div>";
        }
        list.innerHTML = html;
        bindAyahActions(ayats, sura, opts);
    }

    function bindAyahActions(ayats, sura, opts) {
        var list = App.$("ayahList");
        if (!list) {
            return;
        }
        App.delegate(list, "a.js-extra", "click", function (e, el) {
            e.preventDefault();
            var ayat = parseInt(el.getAttribute("data-ayat"), 10);
            var mode = el.getAttribute("data-mode");
            loadExtra(sura.n, ayat, mode, opts);
        });
        App.delegate(list, "a.js-copy", "click", function (e, el) {
            e.preventDefault();
            var ayat = parseInt(el.getAttribute("data-ayat"), 10);
            var a = null;
            for (var i = 0; i < ayats.length; i++) {
                if (ayats[i].ayat === ayat) {
                    a = ayats[i];
                    break;
                }
            }
            if (!a) {
                return;
            }
            var text = "Коран, " + sura.n + ":" + a.ayat + " (" + sura.name_ru + ")\n\n";
            if (opts.arabic) {
                text += a.text_ar + "\n\n";
            }
            if (opts.translit) {
                text += "Транслитерация: " + a.translit + "\n\n";
            }
            if (opts.kuliev) {
                text += "Кулиев: " + a.kuliev + "\n\n";
            }
            if (opts.abuadel) {
                text += "Абу Адель: " + a.abuadel + "\n\n";
            }
            App.copy(text.replace(/\s+$/, ""));
        });
    }

    function loadExtra(sura, ayat, mode, opts) {
        var box = App.$("x-" + sura + "-" + ayat);
        if (!box) {
            return;
        }
        var key = sura + ":" + ayat + ":" + mode;
        if (box.getAttribute("data-mode") === mode) {
            if (box.getAttribute("data-open") === "1") {
                box.innerHTML = "";
                box.setAttribute("data-open", "0");
            } else {
                box.innerHTML = extraCache[key] || "";
                box.setAttribute("data-open", "1");
            }
            return;
        }
        box.setAttribute("data-mode", mode);
        box.setAttribute("data-open", "1");
        if (extraCache[key]) {
            box.innerHTML = extraCache[key];
            return;
        }
        box.innerHTML = '<div class="muted">Загрузка…</div>';
        App.get("/api/quran/ayat", { sura: sura, ayat: ayat }, function (err, data) {
            var current = App.$("x-" + sura + "-" + ayat);
            if (!current) {
                return;
            }
            if (err) {
                current.innerHTML = '<div class="error-text">' + App.esc(err) + "</div>";
                return;
            }
            var html = '<div class="extra-title">Тафсир</div>';
            if (!data.tafsir.length) {
                html += '<div class="muted">Тафсир к этому аяту отсутствует.</div>';
            } else {
                for (var i = 0; i < data.tafsir.length; i++) {
                    var title = data.tafsir[i].author === "Ибн Касир" ? "Тафсир Ибн Касира" :
                        data.tafsir[i].author === "ас-Саади" ? "Тафсир ас-Саади" :
                        "Тафсир · " + data.tafsir[i].author;
                    html += '<div class="tafsir-piece"><div class="tafsir-author">' +
                        App.esc(title) + '</div><div class="pre">' +
                        App.esc(data.tafsir[i].text) + "</div></div>";
                }
            }
            extraCache[key] = html;
            current.innerHTML = html;
        });
    }

    App.route(/^\/quran$/, function () {
        var seq = App.navSeq;
        App.loading();
        App.loadSuras(function (err) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить список сур: " + err);
                return;
            }
            renderIndex();
        });
    });

    App.route(/^\/quran\/(\d+)(?:\/(\d+))?$/, function (m) {
        var seq = App.navSeq;
        var n = parseInt(m[1], 10);
        var target = m[2] ? parseInt(m[2], 10) : 0;
        App.loading();
        App.loadSuras(function (err) {
            if (!App.isCurrent(seq)) {
                return;
            }
            if (err) {
                App.errorBox("Не удалось загрузить список сур: " + err);
                return;
            }
            if (!App.findSura(n)) {
                App.errorBox("Сура " + n + " не найдена (всего 114 сур).");
                return;
            }
            renderSura(n, target);
        });
    });
})();
