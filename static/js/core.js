var App = (function () {
    "use strict";

    var api = {};
    api.navSeq = 0;
    var routes = [];
    var surasCache = null;
    var prayersCache = null;
    var collectionsCache = null;
    var dialogKeyHandler = null;
    var noticeTimer = null;
    var themeKey = "maktaba.theme";
    var currentTheme = "light";

    

    api.$ = function (id) {
        return document.getElementById(id);
    };

    api.esc = function (value) {
        if (value === null || value === undefined) {
            return "";
        }
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    };

    api.attr = api.esc;

    api.fmt = function (value) {
        if (value === null || value === undefined || value === "") {
            return "";
        }
        return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    };

    api.trunc = function (text, limit) {
        if (!text) {
            return "";
        }
        text = String(text);
        if (text.length <= limit) {
            return text;
        }
        return text.substring(0, limit) + "…";
    };

    api.hl = function (text, query) {
        if (!text) {
            return "";
        }
        if (!query) {
            return api.esc(text);
        }
        var lower = String(text).toLowerCase();
        var needle = String(query).toLowerCase();
        if (!needle) {
            return api.esc(text);
        }
        var out = "";
        var pos = 0;
        var found;
        while ((found = lower.indexOf(needle, pos)) >= 0) {
            out += api.esc(text.substring(pos, found));
            out += "<mark>" + api.esc(text.substring(found, found + needle.length)) + "</mark>";
            pos = found + needle.length;
        }
        out += api.esc(text.substring(pos));
        return out;
    };

    api.snippet = function (text, query, limit) {
        if (!text) {
            return "";
        }
        text = String(text);
        limit = limit || 420;
        var pos = query ? text.toLowerCase().indexOf(String(query).toLowerCase()) : -1;
        if (pos < 0) {
            return api.trunc(text, limit);
        }
        var start = Math.max(0, pos - Math.floor(limit / 3));
        var end = Math.min(text.length, start + limit);
        return (start > 0 ? "…" : "") + text.substring(start, end) + (end < text.length ? "…" : "");
    };

    api.qs = function (obj) {
        var parts = [];
        var key;
        var value;
        for (key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                value = obj[key];
                if (value === null || value === undefined || value === "") {
                    continue;
                }
                parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(value)));
            }
        }
        return parts.join("&");
    };

    api.parseHash = function () {
        var raw = window.location.hash || "#/";
        if (raw.charAt(0) === "#") {
            raw = raw.substring(1);
        }
        if (!raw) {
            raw = "/";
        }
        var qi = raw.indexOf("?");
        var path = qi >= 0 ? raw.substring(0, qi) : raw;
        var query = {};
        if (qi >= 0) {
            var pairs = raw.substring(qi + 1).split("&");
            for (var i = 0; i < pairs.length; i++) {
                if (!pairs[i]) {
                    continue;
                }
                var eq = pairs[i].indexOf("=");
                var key = eq >= 0 ? pairs[i].substring(0, eq) : pairs[i];
                var val = eq >= 0 ? pairs[i].substring(eq + 1) : "";
                try {
                    key = decodeURIComponent(key.replace(/\+/g, " "));
                    val = decodeURIComponent(val.replace(/\+/g, " "));
                } catch (e) {
                    
                }
                query[key] = val;
            }
        }
        if (path.charAt(0) !== "/") {
            path = "/" + path;
        }
        if (path.length > 1 && path.charAt(path.length - 1) === "/") {
            path = path.substring(0, path.length - 1);
        }
        return { path: path, query: query };
    };

    api.go = function (path) {
        var hash = "#" + path;
        if (window.location.hash === hash) {
            api.dispatch();
        } else {
            window.location.hash = hash;
        }
    };

    api.pageHref = function (base, query, page) {
        var obj = {};
        var key;
        for (key in query) {
            if (Object.prototype.hasOwnProperty.call(query, key) && key !== "page") {
                obj[key] = query[key];
            }
        }
        if (page && page !== 1) {
            obj.page = page;
        }
        var qs = api.qs(obj);
        return "#" + base + (qs ? "?" + qs : "");
    };

    api.pager = function (total, page, pages, href) {
        if (!total || total <= 0) {
            return "";
        }
        var out = '<div class="pager"><span class="muted">Всего: ' + api.fmt(total) +
            " · страница " + page + " из " + pages + "</span>";
        if (page > 1) {
            out += '<a href="' + href(1) + '">« Первая</a>';
            out += '<a href="' + href(page - 1) + '">‹ Назад</a>';
        } else {
            out += '<span class="off">« Первая</span><span class="off">‹ Назад</span>';
        }
        var start = Math.max(1, page - 3);
        var end = Math.min(pages, page + 3);
        if (start > 1) {
            out += '<span class="off">…</span>';
        }
        for (var i = start; i <= end; i++) {
            if (i === page) {
                out += '<span class="cur">' + i + "</span>";
            } else {
                out += '<a href="' + href(i) + '">' + i + "</a>";
            }
        }
        if (end < pages) {
            out += '<span class="off">…</span>';
        }
        if (page < pages) {
            out += '<a href="' + href(page + 1) + '">Вперёд ›</a>';
            out += '<a href="' + href(pages) + '">Последняя »</a>';
        } else {
            out += '<span class="off">Вперёд ›</span><span class="off">Последняя »</span>';
        }
        return out + "</div>";
    };

    api.on = function (root, selector, event, fn) {
        if (!root) {
            return;
        }
        var elements = root.querySelectorAll(selector);
        for (var i = 0; i < elements.length; i++) {
            elements[i].addEventListener(event, fn, false);
        }
    };

    function matches(el, selector) {
        var fn = el.matches || el.msMatchesSelector || el.webkitMatchesSelector;
        return fn ? fn.call(el, selector) : false;
    }

    api.closest = function (el, selector) {
        while (el && el.nodeType === 1) {
            if (matches(el, selector)) {
                return el;
            }
            el = el.parentNode;
        }
        return null;
    };

    api.delegate = function (root, selector, event, fn) {
        if (!root) {
            return;
        }
        root.addEventListener(event, function (e) {
            var target = e.target || e.srcElement;
            var el = api.closest(target, selector);
            if (el && root.contains(el)) {
                fn(e, el);
            }
        }, false);
    };

    api.enter = function (input, fn) {
        if (!input) {
            return;
        }
        input.onkeydown = function (e) {
            e = e || window.event;
            if (e.keyCode === 13) {
                fn(e);
                return false;
            }
            return true;
        };
    };

    api.debounce = function (fn, wait) {
        var timer = null;
        return function () {
            var context = this;
            var args = arguments;
            if (timer) {
                clearTimeout(timer);
            }
            timer = setTimeout(function () {
                timer = null;
                fn.apply(context, args);
            }, wait || 250);
        };
    };

    api.storage = {
        get: function (key, fallback) {
            try {
                var raw = window.localStorage.getItem("maktaba." + key);
                return raw === null ? fallback : JSON.parse(raw);
            } catch (e) {
                return fallback;
            }
        },
        set: function (key, value) {
            try {
                window.localStorage.setItem("maktaba." + key, JSON.stringify(value));
            } catch (e) {
                
            }
        }
    };

    function readTheme() {
        try {
            return window.localStorage.getItem(themeKey) === "dark" ? "dark" : "light";
        } catch (e) {
            return "light";
        }
    }

    function writeTheme(theme) {
        try {
            window.localStorage.setItem(themeKey, theme);
        } catch (e) {
            
        }
    }

    api.getTheme = function () {
        return currentTheme;
    };

    api.applyTheme = function (theme) {
        currentTheme = theme === "dark" ? "dark" : "light";
        document.documentElement.className = "theme-" + currentTheme;
        var button = api.$("themeToggle");
        if (button) {
            if (currentTheme === "dark") {
                button.innerHTML = "Светлая тема";
                button.title = "Включить светлую тему";
            } else {
                button.innerHTML = "Тёмная тема";
                button.title = "Включить тёмную тему";
            }
        }
    };

    api.toggleTheme = function () {
        var next = currentTheme === "dark" ? "light" : "dark";
        writeTheme(next);
        api.applyTheme(next);
    };

    

    api.api = function (method, path, data, cb) {
        var xhr = new XMLHttpRequest();
        var done = false;

        function finish(err, obj) {
            if (done) {
                return;
            }
            done = true;
            cb(err, obj);
        }

        try {
            xhr.open(method, path, true);
        } catch (e) {
            finish(e.message || String(e));
            return;
        }
        xhr.setRequestHeader("Accept", "application/json");
        if (data) {
            xhr.setRequestHeader("Content-Type", "application/json; charset=utf-8");
        }
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) {
                return;
            }
            if (xhr.status >= 200 && xhr.status < 300) {
                var obj = {};
                if (xhr.responseText) {
                    try {
                        obj = JSON.parse(xhr.responseText);
                    } catch (e) {
                        finish("Некорректный ответ сервера");
                        return;
                    }
                }
                finish(null, obj);
            } else {
                var message = "HTTP " + xhr.status;
                try {
                    var errObj = JSON.parse(xhr.responseText);
                    if (errObj && errObj.error) {
                        message = errObj.error;
                    }
                } catch (e) {
                    
                }
                finish(message);
            }
        };
        xhr.onerror = function () {
            finish("Ошибка сети. Сервер запущен?");
        };
        xhr.ontimeout = function () {
            finish("Превышено время ожидания ответа");
        };
        xhr.timeout = 60000;
        try {
            xhr.send(data ? JSON.stringify(data) : null);
        } catch (e) {
            finish(e.message || String(e));
        }
    };

    api.get = function (path, params, cb) {
        var query = api.qs(params || {});
        var url = path + (path.indexOf("?") >= 0 ? "&" : "?") + (query ? query + "&" : "") +
            "_=" + (new Date()).getTime();
        api.api("GET", url, null, cb);
    };

    api.post = function (path, data, cb) {
        api.api("POST", path, data, cb);
    };

    api.put = function (path, data, cb) {
        api.api("PUT", path, data, cb);
    };

    api.del = function (path, data, cb) {
        api.api("DELETE", path, data, cb);
    };

    

    api.setCrumbs = function (html) {
        var el = api.$("crumbs");
        if (el) {
            el.innerHTML = html || "";
        }
    };

    api.setSide = function (html) {
        var side = api.$("side");
        var layout = api.$("layout");
        if (!side || !layout) {
            return;
        }
        if (html === null || html === undefined) {
            side.style.display = "none";
            layout.className = "wide";
            side.innerHTML = "";
        } else {
            side.style.display = "";
            layout.className = "";
            side.innerHTML = html;
        }
    };

    api.content = function (html) {
        var el = api.$("content");
        if (el) {
            el.innerHTML = html || "";
        }
    };

    api.loading = function (text) {
        api.content(
            '<div class="loading">' + api.esc(text || "Загрузка") +
            ' <span class="dot"></span><span class="dot d2"></span><span class="dot d3"></span></div>'
        );
    };

    api.errorBox = function (message) {
        api.content('<div class="panel-warn"><b>Ошибка.</b> ' + api.esc(message) + "</div>");
    };

    api.notFound = function () {
        api.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>Страница не найдена');
        api.setSide(null);
        api.content(
            '<div class="panel"><div class="panel-head">Страница не найдена</div>' +
            '<div class="panel-body"><p>Такой страницы нет. Возможно, ссылка устарела.</p>' +
            '<p><a href="#/" class="btn">На главную</a></p></div></div>'
        );
    };

    api.notice = function (message, type) {
        var el = api.$("notice");
        if (!el) {
            el = document.createElement("div");
            el.id = "notice";
            document.body.appendChild(el);
        }
        el.className = type || "";
        el.innerHTML = api.esc(message);
        el.style.display = "block";
        if (noticeTimer) {
            clearTimeout(noticeTimer);
        }
        noticeTimer = setTimeout(function () {
            el.style.display = "none";
        }, 3200);
    };

    

    api.dialog = function (opts) {
        opts = opts || {};
        var overlay = api.$("overlay");
        var dialog = api.$("dialog");
        if (!overlay || !dialog) {
            return null;
        }
        var width = opts.width || 580;
        dialog.style.width = width + "px";
        dialog.style.marginLeft = (-width / 2) + "px";
        dialog.innerHTML =
            '<div class="dlg-title">' + api.esc(opts.title || "") +
            '<span class="dlg-x" id="dlgClose">×</span></div>' +
            '<div class="dlg-body" id="dlgBody">' + (opts.html || "") + "</div>" +
            '<div class="dlg-foot" id="dlgFoot"></div>';
        overlay.style.display = "block";

        function close() {
            overlay.style.display = "none";
            dialog.innerHTML = "";
            if (dialogKeyHandler) {
                document.removeEventListener("keydown", dialogKeyHandler, false);
                dialogKeyHandler = null;
            }
            if (opts.onClose) {
                opts.onClose();
            }
        }

        function addButton(button) {
            var el = document.createElement("button");
            el.type = "button";
            el.className = "btn" + (button.cls ? " " + button.cls : "");
            el.innerHTML = api.esc(button.label || "OK");
            el.onclick = function () {
                var result = button.onclick ? button.onclick() : true;
                if (result !== false) {
                    close();
                }
            };
            api.$("dlgFoot").appendChild(el);
        }

        var buttons = opts.buttons || [{ label: "Закрыть" }];
        for (var i = 0; i < buttons.length; i++) {
            addButton(buttons[i]);
        }

        api.$("dlgClose").onclick = close;
        overlay.onclick = function (e) {
            e = e || window.event;
            if ((e.target || e.srcElement) === overlay) {
                close();
            }
        };

        dialogKeyHandler = function (e) {
            e = e || window.event;
            if (e.keyCode === 27) {
                close();
            }
        };
        document.addEventListener("keydown", dialogKeyHandler, false);

        if (opts.onOpen) {
            opts.onOpen(close);
        } else {
            setTimeout(function () {
                var focus = dialog.querySelector("textarea, input, select");
                if (focus) {
                    focus.focus();
                }
            }, 30);
        }
        return { close: close, dialog: dialog, body: api.$("dlgBody") };
    };

    api.confirm = function (message, onOk) {
        var d = api.dialog({
            title: "Подтверждение",
            html: "<p>" + message + "</p>",
            width: 440,
            buttons: [
                { label: "Отмена" },
                {
                    label: "OK",
                    cls: "btn-blue",
                    onclick: function () {
                        onOk();
                    }
                }
            ]
        });
        return d;
    };

    api.copy = function (text) {
        try {
            if (window.clipboardData && window.clipboardData.setData) {
                window.clipboardData.setData("Text", text);
                api.notice("Скопировано в буфер обмена", "ok");
                return;
            }
        } catch (e) {
            
        }
        var area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.left = "-2000px";
        area.style.top = "0";
        document.body.appendChild(area);
        area.select();
        try {
            document.execCommand("copy");
            api.notice("Скопировано в буфер обмена", "ok");
        } catch (e2) {
            api.notice("Не удалось скопировать", "err");
        }
        document.body.removeChild(area);
    };

    api.csv = function (columns, rows) {
        function cell(value) {
            if (value === null || value === undefined) {
                return "";
            }
            value = String(value);
            if (/[";\r\n]/.test(value)) {
                return '"' + value.replace(/"/g, '""') + '"';
            }
            return value;
        }
        var out = [];
        var i;
        var line = [];
        for (i = 0; i < columns.length; i++) {
            line.push(cell(columns[i]));
        }
        out.push(line.join(";"));
        for (i = 0; i < rows.length; i++) {
            line = [];
            for (var j = 0; j < rows[i].length; j++) {
                line.push(cell(rows[i][j]));
            }
            out.push(line.join(";"));
        }
        return out.join("\r\n");
    };

    api.download = function (filename, text, mime) {
        var blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
        if (navigator.msSaveBlob) {
            navigator.msSaveBlob(blob, filename);
            return;
        }
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        setTimeout(function () {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }, 500);
    };

    api.downloadCsv = function (filename, columns, rows) {
        api.download(filename, "\ufeff" + api.csv(columns, rows), "text/csv;charset=utf-8");
    };

    

    api.loadSuras = function (cb) {
        if (surasCache) {
            cb(null, surasCache);
            return;
        }
        api.get("/api/quran/suras", null, function (err, data) {
            if (!err && data) {
                surasCache = data.suras;
            }
            cb(err, surasCache);
        });
    };

    api.loadPrayers = function (cb) {
        if (prayersCache) {
            cb(null, prayersCache);
            return;
        }
        api.get("/api/namaz/prayers", null, function (err, data) {
            if (!err && data) {
                prayersCache = data.prayers;
            }
            cb(err, prayersCache);
        });
    };

    api.loadCollections = function (cb) {
        if (collectionsCache) {
            cb(null, collectionsCache);
            return;
        }
        api.get("/api/hadith/collections", null, function (err, data) {
            if (!err && data) {
                collectionsCache = data.collections;
            }
            cb(err, collectionsCache);
        });
    };

    api.addRecent = function (title, path) {
        var list = api.storage.get("recent", []);
        var out = [{ title: title, path: path }];
        for (var i = 0; i < list.length; i++) {
            if (list[i] && list[i].path !== path) {
                out.push(list[i]);
            }
        }
        api.storage.set("recent", out.slice(0, 12));
    };

    api.setLastRead = function (title, path) {
        api.storage.set("lastRead", { title: title, path: path });
    };

    api.getSuras = function () {
        return surasCache || [];
    };

    api.getPrayers = function () {
        return prayersCache || [];
    };

    api.getCollections = function () {
        return collectionsCache || [];
    };

    api.findSura = function (n) {
        if (!surasCache) {
            return null;
        }
        for (var i = 0; i < surasCache.length; i++) {
            if (surasCache[i].n === n) {
                return surasCache[i];
            }
        }
        return null;
    };

    

    api.route = function (pattern, handler) {
        routes.push({ re: pattern, fn: handler });
    };

    api.isCurrent = function (seq) {
        return seq === api.navSeq;
    };

    api.setActiveNav = function (path) {
        var segment = path.split("/")[1] || "home";
        var nav = api.$("mainnav");
        if (!nav) {
            return;
        }
        var links = nav.getElementsByTagName("a");
        for (var i = 0; i < links.length; i++) {
            var name = links[i].getAttribute("data-nav");
            links[i].className = name === segment ? "active" : "";
        }
    };

    api.dispatch = function () {
        var loc = api.parseHash();
        api.navSeq += 1;
        api.current = loc;
        api.setActiveNav(loc.path);
        api.setCrumbs("");
        window.scrollTo(0, 0);
        for (var i = 0; i < routes.length; i++) {
            var match = loc.path.match(routes[i].re);
            if (match) {
                try {
                    routes[i].fn(match, loc.query);
                } catch (e) {
                    if (window.console && window.console.error) {
                        window.console.error(e);
                    }
                    api.errorBox("Не удалось открыть страницу: " + (e.message || e));
                }
                return;
            }
        }
        api.notFound();
    };

    api.renderFooter = function () {
        var el = api.$("footStats");
        if (!el || !api.meta || !api.meta.counts) {
            return;
        }
        var c = api.meta.counts;
        el.innerHTML =
            "В библиотеке: <b>" + api.fmt(c.suras) + "</b> сур · <b>" + api.fmt(c.ayats) +
            "</b> аятов · <b>" + api.fmt(c.hadiths) + "</b> хадисов · <b>" +
            api.fmt(c.tafsir) + "</b> толкований";
    };

    api.init = function () {
        api.applyTheme(readTheme());
        var themeToggle = api.$("themeToggle");
        if (themeToggle) {
            themeToggle.onclick = function () {
                api.toggleTheme();
            };
        }
        var form = api.$("topSearch");
        if (form) {
            form.onsubmit = function () {
                var q = api.$("topQ").value.replace(/^\s+|\s+$/g, "");
                if (!q) {
                    api.go("/search");
                } else {
                    api.go("/search?q=" + encodeURIComponent(q) + "&src=all");
                }
                return false;
            };
        }
        window.addEventListener("hashchange", api.dispatch, false);
        api.get("/api/meta", null, function (err, data) {
            if (err) {
                api.notice("Не удалось загрузить сведения о библиотеке: " + err, "err");
            } else {
                api.meta = data;
                api.renderFooter();
            }
            api.dispatch();
        });
    };

    if (document.readyState === "complete") {
        setTimeout(api.init, 0);
    } else {
        window.onload = api.init;
    }

    return api;
})();
