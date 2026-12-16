(function () {
    "use strict";

    function helpSide() {
        var html = '<div class="side-box"><div class="side-head">Разделы справки</div>' +
            '<div class="side-body flush"><ul class="side-links">' +
            '<li><a href="#" class="js-goto" data-target="h-about">О библиотеке</a></li>' +
            '<li><a href="#" class="js-goto" data-target="h-features">Возможности</a></li>' +
            '<li><a href="#" class="js-goto" data-target="h-search">Поиск</a></li>' +
            '<li><a href="#" class="js-goto" data-target="h-keys">Клавиши</a></li>' +
            '<li><a href="#" class="js-goto" data-target="h-map">Карта базы</a></li>' +
            '<li><a href="#" class="js-goto" data-target="h-backup">Резервная копия</a></li>' +
            "</ul></div></div>";
        html += '<div class="side-box"><div class="side-head">Быстрые ссылки</div><div class="side-body flush">' +
            '<ul class="side-links">' +
            '<li><a href="#/quran">Коран</a></li>' +
            '<li><a href="#/hadith">Хадисы</a></li>' +
            '<li><a href="#/namaz">Намаз</a></li>' +
            '<li><a href="#/db">Обозреватель базы</a></li>' +
            "</ul></div></div>";
        return html;
    }

    function bindSide() {
        var side = App.$("side");
        if (!side) {
            return;
        }
        var links = side.getElementsByTagName("a");
        for (var i = 0; i < links.length; i++) {
            if (links[i].className === "js-goto") {
                links[i].onclick = (function (target) {
                    return function (e) {
                        e.preventDefault();
                        var el = App.$(target);
                        if (el) {
                            el.scrollIntoView(true);
                        }
                        return false;
                    };
                })(links[i].getAttribute("data-target"));
            }
        }
    }

    function renderHelp() {
        var meta = App.meta || {};

        var html = "<h1>Справка</h1>";
        html += '<p class="page-intro">Как устроена библиотека и как пользоваться её возможностями.</p>';

        html += '<div class="panel" id="h-about"><div class="panel-head">О библиотеке</div>' +
            '<div class="panel-body"><p><b>«Мактаба»</b> — библиотека для чтения и поиска Корана, ' +
            "хадисов, тафсира и раздела о намазе.</p>" +
            "<p>Все разделы — «Коран», «Хадисы», «Намаз», «Поиск» и «Обозреватель базы» — " +
            "доступны из верхнего меню.</p></div></div>";

        html += '<div class="panel" id="h-features"><div class="panel-head">Возможности</div>' +
            '<div class="panel-body"><ul>' +
            "<li><b>Коран:</b> 114 сур, арабский текст, транслитерация, переводы Кулиева и Абу Аделя, " +
            "тафсир Ибн Касира и ас-Саади.</li>" +
            "<li><b>Хадисы:</b> девять сборников, русский и арабский текст, книги и номера, " +
            "оценки достоверности, переходы между соседними хадисами.</li>" +
            "<li><b>Намаз:</b> шесть молитв по шагам, полные тексты, омовение, формулы, короткие суры, " +
            "позы, статьи и служебные тексты.</li>" +
            "<li><b>Поиск:</b> по всей библиотеке — ищет часть слова, " +
            "арабский без огласовок, с фильтром по разделу.</li>" +
            "<li><b>Обозреватель базы:</b> все таблицы библиотеки, фильтры, сортировка, " +
            "просмотр длинных значений, схема и экспорт CSV.</li>" +
            "</ul></div></div>";

        html += '<div class="panel" id="h-search"><div class="panel-head">Как искать</div>' +
            '<div class="panel-body"><p>Поиск идёт по Корану (оригинал, транслитерация и два перевода), ' +
            "тафсиру, русскому и арабскому тексту хадисов и всему разделу намаза.</p><ul>" +
            "<li><b>Часть слова</b> — основной режим: «милосерд» найдёт «милосердный», " +
            "«милосердие», «Милосердного».</li>" +
            "<li><b>Целые слова</b> — точные словоформы; несколько слов через пробел " +
            "объединяются условием «И».</li>" +
            "<li><b>Арабский</b> — набирайте без огласовок, например <span dir=\"rtl\">الرحمن</span>.</li>" +
            "<li>Фильтр слева ограничивает область: Коран, хадисы, тафсир, намаз.</li>" +
            "</ul></div></div>";

        html += '<div class="panel" id="h-keys"><div class="panel-head">Горячие клавиши</div>' +
            '<div class="panel-body flush"><table class="tbl">' +
            "<tr><th style=\"width:180px\">Клавиши</th><th>Действие</th></tr>" +
            "<tr><td class=\"mono\">Enter</td><td>Поиск из поля ввода; переход по номеру аята; отправка формы</td></tr>" +
            "<tr><td class=\"mono\">Esc</td><td>Закрыть диалоговое окно</td></tr>" +
            "<tr><td class=\"mono\">Ctrl + F</td><td>Поиск по тексту страницы</td></tr>" +
            "<tr><td class=\"mono\">F5</td><td>Перезагрузить приложение</td></tr>" +
            "</table></div></div>";

        html += '<div class="panel" id="h-map"><div class="panel-head">Карта базы</div>' +
            '<div class="panel-body flush"><table class="tbl">' +
            '<tr><th style="width:90px">Раздел</th><th style="width:190px">Объект</th>' +
            '<th class="num" style="width:70px">Строк</th><th>Назначение</th></tr>';
        var info = (meta.db_info) ? meta.db_info : [];
        for (var i = 0; i < info.length; i++) {
            var row = info[i];
            html += "<tr><td>" + App.esc(row.section) + "</td>" +
                '<td class="row-title"><a href="#/db/table/' + encodeURIComponent(row.table_name) + '">' +
                App.esc(row.table_name) + "</a></td>" +
                '<td class="num">' + App.fmt(row.rows_count) + "</td>" +
                "<td>" + App.esc(row.about) + "</td></tr>";
        }
        html += "</table></div></div>";

        html += '<div class="panel" id="h-backup"><div class="panel-head">Резервная копия</div>' +
            '<div class="panel-body"><p>Все данные библиотеки хранятся в одном месте. Чтобы сделать копию, ' +
            "остановите программу и сохраните папку с библиотекой.</p>" +
            "<p>«Обозреватель базы» работает только на чтение.</p></div></div>";

        App.setCrumbs('<a href="#/">Главная</a><span class="sep">»</span>Справка');
        App.setSide(helpSide());
        App.content(html);
        bindSide();
        App.addRecent("Справка", "/help");
    }

    App.route(/^\/help$/, renderHelp);
})();
