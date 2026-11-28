// Vilma portfolio, v3: small, quick, accessible interactions.
(function () {
    var nav = document.querySelector('.nav');
    var toggle = document.querySelector('.nav-toggle');
    var toggleLabel = toggle.querySelector('.nav-toggle-label');
    var menu = document.getElementById('nav-menu');
    var links = Array.prototype.slice.call(menu.querySelectorAll('a'));

    // ---------- Homepage title: weight wave on load, letters lift toward the pointer ----------
    var heroTitle = document.querySelector('.hero-title');
    var heroName = heroTitle && heroTitle.querySelector('.hero-name');
    if (heroName) {
        var motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var text = heroName.textContent, idx = 0;
        // Screen readers get the plain text; the letter-by-letter copy is hidden from them
        var sr = document.createElement('span'); sr.className = 'visually-hidden'; sr.textContent = text;
        var vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
        text.split(' ').forEach(function (word, wi, arr) {
            var w = document.createElement('span'); w.className = 'w';
            Array.prototype.forEach.call(word, function (c) {
                var ch = document.createElement('span'); ch.className = 'ch'; ch.textContent = c;
                ch.style.setProperty('--i', idx++); w.appendChild(ch);
            });
            vis.appendChild(w);
            if (wi < arr.length - 1) { vis.appendChild(document.createTextNode(' ')); idx++; }
        });
        heroName.textContent = ''; heroName.appendChild(sr); heroName.appendChild(vis);
        heroName.classList.add('is-split');
        if (motionOK) {
            heroTitle.classList.add('is-intro');
            var letters = vis.querySelectorAll('.ch');
            var lift = function (x) {
                var radius = parseFloat(getComputedStyle(heroName).fontSize) * 1.6;
                letters.forEach(function (c) {
                    var r = c.getBoundingClientRect();
                    var f = Math.max(0, 1 - Math.abs(x - (r.left + r.width / 2)) / radius);
                    c.style.transform = f ? 'translateY(' + (-f * 0.14).toFixed(3) + 'em)' : '';
                    c.style.color = f > 0.35 ? 'var(--walnut)' : '';
                });
            };
            var settle = function () { letters.forEach(function (c) { c.style.transform = ''; c.style.color = ''; }); };
            heroName.addEventListener('pointermove', function (e) { lift(e.clientX); });
            heroName.addEventListener('pointerleave', settle);
            heroName.addEventListener('pointerup', settle);
            heroName.addEventListener('pointercancel', settle);
        }
    }

    // ---------- Image viewer: zoomable popup for any image with a magnifier button ----------
    var zoomBtns = document.querySelectorAll('.zoom-btn');
    if (zoomBtns.length && window.HTMLDialogElement) {
        var lb, stage, pic, level, btnIn, btnOut, trigger;
        var scale = 1, tx = 0, ty = 0, MIN = 1, MAX = 6;
        var pointers = {}, lastDist = 0, dragStart = null, moved = false;

        function build() {
            lb = document.createElement('dialog');
            lb.className = 'lb';
            lb.setAttribute('aria-label', 'Image viewer');
            lb.innerHTML =
                '<p class="lb-hint">Scroll or pinch to zoom · drag to move · Esc to close</p>' +
                '<div class="lb-stage"><img class="lb-img" alt="" draggable="false"></div>' +
                '<div class="lb-bar" role="toolbar" aria-label="Zoom controls">' +
                '<button type="button" class="lb-out" aria-label="Zoom out">−</button>' +
                '<output class="lb-level" aria-live="polite">100%</output>' +
                '<button type="button" class="lb-in" aria-label="Zoom in">+</button>' +
                '<button type="button" class="lb-fit">Fit</button>' +
                '<button type="button" class="lb-close" aria-label="Close image viewer">×</button></div>';
            document.body.appendChild(lb);
            stage = lb.querySelector('.lb-stage'); pic = lb.querySelector('.lb-img');
            level = lb.querySelector('.lb-level'); btnIn = lb.querySelector('.lb-in'); btnOut = lb.querySelector('.lb-out');
            btnIn.addEventListener('click', function () { zoomAt(scale * 1.5); });
            btnOut.addEventListener('click', function () { zoomAt(scale / 1.5); });
            lb.querySelector('.lb-fit').addEventListener('click', reset);
            lb.querySelector('.lb-close').addEventListener('click', function () { lb.close(); });
            lb.addEventListener('close', function () {
                document.documentElement.style.overflow = '';
                if (trigger) trigger.focus();
            });
            stage.addEventListener('wheel', function (e) {
                e.preventDefault();
                zoomAt(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY);
            }, { passive: false });
            stage.addEventListener('dblclick', function (e) { zoomAt(scale > 1 ? 1 : 2.5, e.clientX, e.clientY); });
            stage.addEventListener('pointerdown', function (e) {
                stage.setPointerCapture(e.pointerId);
                pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
                moved = false;
                dragStart = { x: e.clientX - tx, y: e.clientY - ty };
                if (Object.keys(pointers).length === 2) lastDist = pinchDist();
            });
            stage.addEventListener('pointermove', function (e) {
                if (!pointers[e.pointerId]) return;
                pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
                var ids = Object.keys(pointers);
                if (ids.length === 2) {
                    var d = pinchDist(), a = pointers[ids[0]], b = pointers[ids[1]];
                    if (lastDist) zoomAt(scale * d / lastDist, (a.x + b.x) / 2, (a.y + b.y) / 2);
                    lastDist = d; moved = true;
                } else if (scale > 1 && dragStart) {
                    tx = e.clientX - dragStart.x; ty = e.clientY - dragStart.y;
                    moved = true; lb.classList.add('is-dragging'); apply();
                }
            });
            function end(e) {
                delete pointers[e.pointerId];
                if (Object.keys(pointers).length < 2) lastDist = 0;
                lb.classList.remove('is-dragging');
                // A plain click on the dark area (not the picture) closes the viewer
                if (e.type === 'pointerup' && !moved && e.target === stage) lb.close();
            }
            stage.addEventListener('pointerup', end);
            stage.addEventListener('pointercancel', end);
            lb.addEventListener('keydown', function (e) {
                if (e.key === '+' || e.key === '=') { zoomAt(scale * 1.5); e.preventDefault(); }
                else if (e.key === '-' || e.key === '_') { zoomAt(scale / 1.5); e.preventDefault(); }
                else if (e.key === '0') { reset(); e.preventDefault(); }
                else if (scale > 1 && /^Arrow/.test(e.key)) {
                    var step = 60;
                    if (e.key === 'ArrowLeft') tx += step; if (e.key === 'ArrowRight') tx -= step;
                    if (e.key === 'ArrowUp') ty += step; if (e.key === 'ArrowDown') ty -= step;
                    apply(); e.preventDefault();
                }
            });
        }
        function pinchDist() {
            var ids = Object.keys(pointers), a = pointers[ids[0]], b = pointers[ids[1]];
            return Math.hypot(a.x - b.x, a.y - b.y);
        }
        function apply() {
            if (scale <= 1) { tx = 0; ty = 0; }
            pic.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')';
            level.textContent = Math.round(scale * 100) + '%';
            btnOut.disabled = scale <= MIN; btnIn.disabled = scale >= MAX;
            lb.classList.toggle('is-zoomed', scale > 1);
        }
        // Zoom keeping the point under the cursor (or the centre) in place
        function zoomAt(next, cx, cy) {
            next = Math.min(MAX, Math.max(MIN, next));
            var r = pic.getBoundingClientRect();
            if (cx === undefined) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
            // the point under the cursor stays put: shift by (cursor offset) × (1 − new/old)
            tx += (cx - r.left) * (1 - next / scale);
            ty += (cy - r.top) * (1 - next / scale);
            scale = next; apply();
        }
        function reset() { scale = 1; tx = 0; ty = 0; apply(); }
        function open(btn) {
            if (!lb) build();
            trigger = btn;
            pic.src = btn.getAttribute('data-zoom-src');
            pic.alt = btn.getAttribute('data-zoom-alt') || '';
            reset();
            document.documentElement.style.overflow = 'hidden';
            lb.showModal();
            lb.querySelector('.lb-close').focus();
        }
        zoomBtns.forEach(function (btn) {
            btn.addEventListener('click', function () { open(btn); });
            var img = btn.closest('figure') && btn.closest('figure').querySelector('.cs-frame img');
            if (img) { img.setAttribute('data-zoomable', ''); img.addEventListener('click', function () { open(btn); }); }
        });
    }

    // ---------- Carousels: swipe/scroll-snap plus previous/next buttons ----------
    document.querySelectorAll('.carousel').forEach(function (car) {
        var track = car.querySelector('.carousel-track');
        var slides = track.children, n = slides.length;
        var prev = car.querySelector('.carousel-prev'), next = car.querySelector('.carousel-next');
        var status = car.querySelector('.carousel-status');
        var smooth = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
        var target = 0, settle;
        function clamp(i) { return Math.min(n - 1, Math.max(0, i)); }
        function current() { return clamp(Math.round(track.scrollLeft / track.clientWidth)); }
        function show(i) {
            status.textContent = (i + 1) + ' / ' + n;
            prev.disabled = i === 0; next.disabled = i === n - 1;
        }
        // Buttons step from the slide we are heading to, so quick repeated clicks never get lost mid-animation
        function go(i) { target = clamp(i); show(target); track.scrollTo({ left: target * track.clientWidth, behavior: smooth }); }
        prev.addEventListener('click', function () { go(target - 1); });
        next.addEventListener('click', function () { go(target + 1); });
        track.addEventListener('scroll', function () {
            clearTimeout(settle);
            // once scrolling stops (including swipes), sync to where the track actually is
            settle = setTimeout(function () { target = current(); show(target); }, 120);
        }, { passive: true });
        // Keyboard focus moving into a hidden slide brings that slide into view
        track.addEventListener('focusin', function (e) {
            var li = e.target.closest('.carousel-slide');
            if (li) go(Array.prototype.indexOf.call(slides, li));
        });
        show(0);
    });

    // ---------- Animation carousel: loops endlessly; centred slide plays, neighbours peek in paused ----------
    // The track is kept in an order where the active slide is always the second child, so there is
    // always one slide peeking on each side. Moving forward/back animates one step, then quietly
    // moves the end slide to the other end, so the loop never runs out.
    document.querySelectorAll('.anim-carousel').forEach(function (car) {
        var viewport = car.querySelector('.anim-viewport');
        var track = car.querySelector('.anim-track');
        var all = Array.prototype.slice.call(track.children);
        var n = all.length;
        var prev = car.querySelector('.anim-prev'), next = car.querySelector('.anim-next');
        var toggle = car.querySelector('.anim-toggle'), status = car.querySelector('.anim-status');
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var userPaused = reduce;          // reduced motion: nothing plays until asked
        var inView = false, busy = false;

        // Put the starting slide in the middle position
        var start = parseInt(car.getAttribute('data-start') || '0', 10);
        while (track.children[1] !== all[start]) { track.appendChild(track.children[0]); }

        function kids() { return Array.prototype.slice.call(track.children); }
        function offsetFor(el) { return viewport.clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2); }
        function place(el, animate) {
            track.style.transition = animate && !reduce ? '' : 'none';
            track.style.transform = 'translateX(' + offsetFor(el) + 'px)';
            if (!animate || reduce) { void track.offsetWidth; track.style.transition = ''; }
        }
        function setActive(el) {
            all.forEach(function (s) {
                var active = s === el, v = s.querySelector('video');
                s.classList.toggle('is-active', active);
                if (active && !userPaused && inView) {
                    if (v.preload !== 'auto') v.preload = 'auto';
                    var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
                } else {
                    v.pause();
                    if (!active) { try { v.currentTime = 0; } catch (e) {} }
                }
            });
            status.textContent = (parseInt(el.getAttribute('data-index'), 10) + 1) + ' / ' + n;
            toggle.textContent = userPaused ? 'Play animation' : 'Pause animation';
            toggle.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
        }
        function afterMove(fn) {
            if (reduce) { fn(); return; }
            var done = false;
            function finish() { if (done) return; done = true; track.removeEventListener('transitionend', finish); fn(); }
            track.addEventListener('transitionend', finish);
            setTimeout(finish, 600);
        }
        function step(dir) {
            if (busy) return;
            busy = true;
            if (dir > 0) {
                var target = kids()[2];
                setActive(target); place(target, true);
                afterMove(function () {
                    track.appendChild(track.children[0]);      // first goes to the end
                    place(kids()[1], false); busy = false;
                });
            } else {
                track.insertBefore(track.lastElementChild, track.firstElementChild);   // last comes to the front
                place(kids()[2], false);                        // keep the current view still
                var target2 = kids()[1];
                requestAnimationFrame(function () {
                    setActive(target2); place(target2, true);
                    afterMove(function () { busy = false; });
                });
            }
        }
        prev.addEventListener('click', function () { step(-1); });
        next.addEventListener('click', function () { step(1); });
        toggle.addEventListener('click', function () { userPaused = !userPaused; setActive(kids()[1]); });
        all.forEach(function (s) {
            s.addEventListener('click', function () {
                var i = kids().indexOf(s);
                if (i === 0) step(-1); else if (i === 2) step(1);
            });
        });
        car.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
            if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
        });
        // Swipe left / right on touch screens
        var startX = null;
        viewport.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') startX = e.clientX; });
        viewport.addEventListener('pointerup', function (e) {
            if (startX === null) return;
            var dx = e.clientX - startX; startX = null;
            if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
        });
        window.addEventListener('resize', function () { place(kids()[1], false); });
        // Only play while the carousel is on screen
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (en) { inView = en[0].isIntersecting; setActive(kids()[1]); }, { threshold: 0.35 }).observe(car);
        } else { inView = true; }
        place(kids()[1], false); setActive(kids()[1]);
    });

    // Footer year always shows the current year
    document.querySelectorAll('.js-year').forEach(function (el) { el.textContent = new Date().getFullYear(); });

    // Nav border once the page scrolls
    function onScroll() { nav.classList.toggle('is-scrolled', window.scrollY > 8); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // ---------- Mobile menu (disclosure pattern) ----------
    function setMenu(open, returnFocus) {
        menu.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggleLabel.textContent = open ? 'Close' : 'Menu';
        if (!open && returnFocus) toggle.focus();
    }
    toggle.addEventListener('click', function () {
        var open = toggle.getAttribute('aria-expanded') !== 'true';
        setMenu(open);
        if (open) links[0].focus();
    });
    links.forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    // Escape closes and returns focus to the button
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false, true);
    });
    // Tapping outside, or tabbing out of the menu, closes it
    document.addEventListener('click', function (e) {
        if (menu.classList.contains('is-open') && !nav.contains(e.target)) setMenu(false);
    });
    menu.addEventListener('focusout', function (e) {
        if (menu.classList.contains('is-open') && e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false);
    });
    // Reset if the window grows past the mobile breakpoint
    var desktop = window.matchMedia('(min-width: 861px)');
    (desktop.addEventListener ? desktop.addEventListener.bind(desktop, 'change') : desktop.addListener.bind(desktop))(function (mq) {
        if (mq.matches) setMenu(false);
    });

    // ---------- Show which section you're in (aria-current) ----------
    var sections = links.filter(function (a) { return a.getAttribute('href').charAt(0) === '#'; })
        .map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
    if (sections.length && 'IntersectionObserver' in window) {
        var visible = {};
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
            var current = null;
            for (var i = 0; i < sections.length; i++) { if (visible[sections[i].id]) { current = sections[i].id; break; } }
            links.forEach(function (a) {
                if (current && a.getAttribute('href') === '#' + current) a.setAttribute('aria-current', 'true');
                else a.removeAttribute('aria-current');
            });
        }, { rootMargin: '-30% 0px -60% 0px' });
        sections.forEach(function (s) { io.observe(s); });
    }

    // Skip link and in-page links: move keyboard focus to the target, not just the scroll position
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function () {
            if (a.getAttribute('href').length < 2) return;
            var target = document.querySelector(a.getAttribute('href'));
            if (!target) return;
            if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
            setTimeout(function () { target.focus({ preventScroll: true }); }, 0);
        });
    });

    // ---------- Experience: expand one role at a time ----------
    var roles = Array.prototype.slice.call(document.querySelectorAll('.role'));
    roles.forEach(function (role) {
        var btn = role.querySelector('.role-head');
        btn.addEventListener('click', function () {
            var opening = btn.getAttribute('aria-expanded') !== 'true';
            roles.forEach(function (r) {
                r.classList.remove('is-open');
                r.querySelector('.role-head').setAttribute('aria-expanded', 'false');
            });
            if (opening) {
                role.classList.add('is-open');
                btn.setAttribute('aria-expanded', 'true');
            }
        });
    });

    // ---------- Copy email (the address itself stays a normal mailto link) ----------
    var copyBtn = document.querySelector('.copy-btn');
    var status = document.getElementById('copy-status');
    var resetTimer;
    if (copyBtn) {
        if (!navigator.clipboard) { copyBtn.hidden = true; }
        copyBtn.addEventListener('click', function () {
            navigator.clipboard.writeText(copyBtn.getAttribute('data-copy')).then(function () {
                copyBtn.textContent = 'Copied';
                copyBtn.classList.add('is-done');
                status.textContent = 'Email address copied to clipboard.';
                clearTimeout(resetTimer);
                resetTimer = setTimeout(function () {
                    copyBtn.textContent = 'Copy email';
                    copyBtn.classList.remove('is-done');
                    status.textContent = '';
                }, 2500);
            }, function () {
                status.textContent = 'Couldn’t copy. The address is ' + copyBtn.getAttribute('data-copy') + '.';
            });
        });
    }

    // ---------- The frog: ribbits and hops when clicked ----------
    var frog = document.querySelector('.frog');
    var ribbit = null;
    // The frog waits below the footer edge and jumps up the first time the footer scrolls into view
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (frog && !reduceMotion && 'IntersectionObserver' in window) {
        frog.classList.add('is-hidden');
        new IntersectionObserver(function (entries, obs) {
            if (!entries[0].isIntersecting) return;
            obs.disconnect();
            frog.classList.remove('is-hidden');
            frog.classList.add('is-jumping');
            setTimeout(function () { frog.classList.remove('is-jumping'); }, 750);
        }, { threshold: 0.9 }).observe(frog.parentNode);
    }
    if (frog) frog.addEventListener('click', function () {
        // One short croak (1.6 s clip), loaded only when wanted. Clicking again restarts it rather than layering sounds.
        if (!ribbit) { ribbit = new Audio('audio-v3/frog-ribbit.mp3?v=13637667'); ribbit.volume = 0.4; }
        try { ribbit.pause(); ribbit.currentTime = 0; ribbit.play(); } catch (err) {}
        frog.classList.remove('is-hopping');
        void frog.offsetWidth;
        frog.classList.add('is-hopping');
        // Easter egg: after the hop, open the Hop Across mini game (its script loads only now)
        var img = frog.querySelector('img'), src = img ? img.currentSrc || img.src : '';
        setTimeout(function () {
            if (window.openFrogGame) { window.openFrogGame(src); return; }
            var s = document.createElement('script');
            s.src = 'frog-game.js?v=df6eb1c0';
            s.onload = function () { if (window.openFrogGame) window.openFrogGame(src); };
            document.head.appendChild(s);
        }, 450);
    });
})();
