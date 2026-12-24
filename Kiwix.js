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
    const matcher = url.pathname.match(/^\/content\/(.*?)\/(.*)$/);
    const refresh = document.querySelector(`meta[http-equiv='refresh']`);
    let source_ele = null;

    if (is_frame) {
        source_ele = top_window.document.getElementById('source_page_button');
        const random_ele = top_window.document.getElementById('kiwix_serve_taskbar_random_button');
        if (!source_ele && random_ele) {
            source_ele = top_window.document.createElement('a');
            source_ele.id = 'source_page_button';
            source_ele.title = 'Go to source page';
            source_ele.target = '_blank';
            source_ele.style.marginLeft = '20px';
            const source_btn = top_window.document.createElement('button');
            source_btn.textContent = '🌐';
            source_ele.appendChild(source_btn);
            random_ele.after(source_ele);
        }
    }

    if (window.self === top_window && matcher) {
        if (refresh) top_window.document.title = decodeURIComponent(matcher[2]).replaceAll('_', ' ');

        const redirect_url = url.origin + '/viewer#' + matcher[1] + '/' + matcher[2] + url.hash;
        console.log('Redirect url:', redirect_url);
        url.replace(redirect_url);
    } else if (is_frame && matcher && refresh) {
        const refresh_url = refresh.getAttribute('content').match(/^\d+;URL='(.*)'$/)[1];
        console.log('Refresh url:', refresh_url);
        url.replace(refresh_url);
    } else if (is_frame && matcher && performance.getEntriesByType('navigation')[0]?.responseStatus === 404) {
        top_window.document.title = 'Search: ' + decodeURIComponent(matcher[2]);
        source_ele.style.display = 'none';

        const search_url = url.origin + '/search?books.name=' + matcher[1] + "&pattern=" + encodeURIComponent(decodeURIComponent(matcher[2]));
        console.log('Search url:', search_url);
        url.replace(search_url);
    } else if (is_frame && matcher) {
        top_window.document.title = document.title + (url.hash ? (' - ' + decodeURIComponent(url.hash.slice(1)).replaceAll('_', ' ')) : '');

        const source_url = document.querySelector(`link[rel='canonical']`)?.href;
        if (source_url) {
            source_ele.style.display = '';
            source_ele.href = source_url + url.hash;
        } else {
            source_ele.style.display = 'none';
        }

        if(decodeURIComponent(matcher[2]).startsWith('Category:')) {
            const observer = new MutationObserver(() => {
                document.querySelectorAll('.mw-category-group').forEach(group => {
                    group.querySelectorAll(`a[target='_parent']`).forEach(a => {
                        a.href = a.href.replace('/content/', '/viewer#');
                    });
                });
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
        top_window.document.title = 'Search: ' + new URLSearchParams(url.search).get('pattern');
        source_ele.style.display = 'none';
    }
})();