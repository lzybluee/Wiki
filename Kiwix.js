// ==UserScript==
// @name         Kiwix
// @namespace    https://github.com/lzybluee/Wiki
// @version      2026.12.29
// @description  1. Redirect content url to viewer url. 2. Redirect 404 page to search url. 3. Add source page button. 4. Auto-redirect http-equiv url (Firefox accessibility.blockautorefresh=true) 5. Fix url of multi-page categories 6. Auto-expand all collapsed items
// @author       Lzy
// @match        *://127.0.0.1:8080/*
// @exclude      *://127.0.0.1:8080/*/_assets_/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const top_window = window.top;
    const url = window.location;
    const is_frame = window.self !== top_window && window.parent === top_window;
    const [, book, entry] = url.pathname.match(/^\/content\/(.*?)\/(.*)$/) ?? [];
    const [, category, page] = entry?.match(/^_categories_partials_(.*)_((?:pages|subcats)_\d+)$/) ?? [];
    const refresh = document.querySelector('meta[http-equiv="refresh"]');
    let source_ele = null;

    if (is_frame) {
        source_ele = top_window.document.getElementById('source_page_button');
        const random_ele = top_window.document.getElementById('kiwix_serve_taskbar_random_button');
        if (!source_ele && random_ele) {
            source_ele = Object.assign(top_window.document.createElement('a'), {
                id: 'source_page_button',
                title: 'Go to source page',
                target: '_blank',
                style: 'margin-left: 20px',
                innerHTML: '<button>🌐</button>'
            });
            random_ele.after(source_ele);
        }
    }

    if (window.self === top_window && book) {
        if (refresh) document.title = decodeURIComponent(entry).replaceAll('_', ' ');

        const redirect_url = `${url.origin}/viewer#${book}/${entry}${url.hash}`;
        console.log('Redirect url:', redirect_url);
        url.replace(redirect_url);
    } else if (is_frame && book && refresh) {
        const refresh_url = refresh.getAttribute('content').match(/^\d+\s*;\s*url=['"]?(.*?)['"]?$/i)[1];
        console.log('Refresh url:', refresh_url);
        url.replace(refresh_url);
    } else if (is_frame && book && performance.getEntriesByType('navigation')[0]?.responseStatus === 404) {
        document.title = 'Search: ' + decodeURIComponent(entry);
        source_ele.style.display = 'none';

        const search_url = `${url.origin}/search?books.name=${book}&pattern=${encodeURIComponent(decodeURIComponent(entry))}`;
        console.log('Search url:', search_url);
        url.replace(search_url);
    } else if (is_frame && category) {
        const category_url = `/content/${book}/${category.replaceAll('%2F', '/')}#${page}`;
        console.log('Category url:', category_url);
        url.replace(category_url);
    } else if (is_frame && book) {
        const section = decodeURIComponent(url.hash.slice(1)).replaceAll('_', ' ');
        if (section) document.title += ` - ${section}`;

        const source_url = document.querySelector('link[rel="canonical"]')?.href;
        source_ele.style.display = source_url ? '' : 'none';
        if (source_url) source_ele.href = source_url + url.hash;

        if (document.querySelector('.mw-category-group')) {
            const observer = new MutationObserver(() => {
                for (const a of document.querySelectorAll('.mw-category-group a[target="_parent"]')) {
                    a.href = a.href.replace('/content/', '/viewer#');
                }
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });

            const [, kind] = url.hash.match(/^#(pages|subcats)_\d+$/) ?? [];
            if (kind) window.displayCategoryPartial?.(kind === 'pages' ? 'mw-pages' : 'mw-subcategories', `/content/${book}/_categories_partials_${entry}_${url.hash.slice(1)}`);
        }

        document.querySelectorAll('.mw-collapsed').forEach(ele => {
            const collapsible = window.jQuery?.(ele).data('mw-collapsible');
            if (collapsible) {
                collapsible.expand();
            } else {
                ele.classList.remove('mw-collapsed');
            }
        });

        [
            // English Wikipedia
            ['.autocollapse', 'autocollapse'],
            ['.innercollapse', 'innercollapse'],
            // Minecraft Wiki, Wikipedia for Schools
            ['.collapsible.collapsed', 'collapsed'],
            // Chinese Wiktionary
            ['.inflection-table-collapsed', 'inflection-table-collapsed']
        ].forEach(([query, name]) => {
            document.querySelectorAll(query).forEach(ele => ele.classList.remove(name));
        });

        [
            // English Wiktionary
            '.NavFrame .NavContent',
            '.ns-0 ol > li > ul',
            // wikiHow
            '.references.aidata',
            '#summary_wrapper'
        ].forEach(query => {
            document.querySelectorAll(query).forEach(ele => { ele.style.display = 'block'; });
        });
    } else if (is_frame && url.pathname === '/search') {
        document.title = 'Search: ' + new URLSearchParams(url.search).get('pattern');
        source_ele.style.display = 'none';
    }
})();