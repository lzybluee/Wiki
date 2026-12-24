// ==UserScript==
// @name         Kiwix
// @namespace    https://github.com/lzybluee/Wiki
// @version      2026.12.24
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
    const [, zim, entry] = url.pathname.match(/^\/content\/(.*?)\/(.*)$/) ?? [];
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

    if (window.self === top_window && zim) {
        if (refresh) document.title = decodeURIComponent(entry).replaceAll('_', ' ');

        const redirect_url = `${url.origin}/viewer#${zim}/${entry}${url.hash}`;
        console.log('Redirect url:', redirect_url);
        url.replace(redirect_url);
    } else if (is_frame && zim && refresh) {
        const refresh_url = refresh.getAttribute('content').match(/^\d+;URL='(.*)'$/)[1];
        console.log('Refresh url:', refresh_url);
        url.replace(refresh_url);
    } else if (is_frame && zim && performance.getEntriesByType('navigation')[0]?.responseStatus === 404) {
        document.title = 'Search: ' + decodeURIComponent(entry);
        source_ele.style.display = 'none';

        const search_url = `${url.origin}/search?books.name=${zim}&pattern=${encodeURIComponent(decodeURIComponent(entry))}`;
        console.log('Search url:', search_url);
        url.replace(search_url);
    } else if (is_frame && zim) {
        const anchor = decodeURIComponent(url.hash.slice(1)).replaceAll('_', ' ');
        if (anchor) document.title += ` - ${anchor}`;

        const source_url = document.querySelector('link[rel="canonical"]')?.href;
        source_ele.style.display = source_url ? '' : 'none';
        if (source_url) source_ele.href = source_url + url.hash;

        if (decodeURIComponent(entry).startsWith('Category:')) {
            const observer = new MutationObserver(() => {
                for (const a of document.querySelectorAll('.mw-category-group a[target="_parent"]')) {
                    a.href = a.href.replace('/content/', '/viewer#');
                }
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        }

        document.querySelectorAll('.mw-collapsed').forEach(ele => {
            const collapsible = window.jQuery?.(ele).data('mw-collapsible');
            if (collapsible) {
                collapsible.expand();
            } else {
                ele.classList.remove('mw-collapsed');
            }
        });
    } else if (is_frame && url.pathname === '/search') {
        document.title = 'Search: ' + new URLSearchParams(url.search).get('pattern');
        source_ele.style.display = 'none';
    }
})();
