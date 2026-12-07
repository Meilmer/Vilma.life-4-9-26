/* Case study v4: before/after slider + prototype video controls */
(function () {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Before / after ----------
    document.querySelectorAll('.ba').forEach(function (ba) {
        var frame = ba.querySelector('.ba-frame');
        var range = ba.querySelector('.ba-range');
        function set(v) {
            v = Math.max(0, Math.min(100, v));
            ba.style.setProperty('--ba', v + '%');
            range.value = Math.round(v);
            range.setAttribute('aria-valuetext', v < 15 ? 'Showing the sketch' : v > 85 ? 'Showing the final design' : Math.round(100 - v) + '% final design');
        }
        set(+range.value || 50);
        range.addEventListener('input', function () { ba.classList.remove('is-teasing'); set(+range.value); });
        // Pointer dragging anywhere on the frame
        var dragging = false;
        function fromEvent(e) { var r = frame.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; }
        frame.addEventListener('pointerdown', function (e) {
            dragging = true; ba.classList.add('is-dragging'); ba.classList.remove('is-teasing');
            frame.setPointerCapture(e.pointerId); set(fromEvent(e));
        });
        frame.addEventListener('pointermove', function (e) { if (dragging) set(fromEvent(e)); });
        function stop() { dragging = false; ba.classList.remove('is-dragging'); }
        frame.addEventListener('pointerup', stop);
        frame.addEventListener('pointercancel', stop);
        // A one-time nudge so people see it moves
        if (!reduce && 'IntersectionObserver' in window) {
            var io = new IntersectionObserver(function (es) {
                if (!es[0].isIntersecting) return;
                io.disconnect();
                ba.classList.add('is-teasing');
                var steps = [[350, 22], [1300, 78], [2250, 50]];
                steps.forEach(function (s) { setTimeout(function () { if (ba.classList.contains('is-teasing')) set(s[1]); }, s[0]); });
                setTimeout(function () { ba.classList.remove('is-teasing'); }, 3300);
            }, { threshold: 0.6 });
            io.observe(ba);
        }
    });

    // ---------- Prototype video: plays while on screen, always pausable ----------
    document.querySelectorAll('.v4-video').forEach(function (box) {
        var v = box.querySelector('video');
        var btn = box.querySelector('.v4-video-ctrl');
        if (!v || !btn) return;
        var userPaused = reduce;  // reduced motion: start paused
        function label() {
            var playing = !v.paused;
            btn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
            btn.querySelector('.v4-ctrl-text').textContent = playing ? 'Pause' : 'Play';
            btn.querySelector('.i-pause').style.display = playing ? '' : 'none';
            btn.querySelector('.i-play').style.display = playing ? 'none' : '';
        }
        btn.addEventListener('click', function () {
            if (v.paused) { userPaused = false; v.play(); } else { userPaused = true; v.pause(); }
        });
        v.addEventListener('play', label); v.addEventListener('pause', label);
        label();
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es) {
                es.forEach(function (e) {
                    if (e.isIntersecting && !userPaused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
                    else if (!e.isIntersecting) v.pause();
                });
            }, { threshold: 0.4 }).observe(box);
        }
    });
})();
/* Side-by-side screen sets (marked data-mcar) also get a carousel copy; CSS shows the carousel on phones only */
(function () {
    var PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    var NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    document.querySelectorAll('[data-mcar]').forEach(function (set) {
        var figs = Array.prototype.slice.call(set.children).map(function (f) { return f.cloneNode(true); }), n = figs.length;
        var car = document.createElement('div');
        car.className = 'v4-car is-bare is-mphone';
        car.style.setProperty('--car-ratio', set.getAttribute('data-mcar'));
        car.setAttribute('role', 'region'); car.setAttribute('aria-roledescription', 'carousel');
        car.setAttribute('aria-label', set.getAttribute('aria-label') || 'Screens');
        var track = document.createElement('div'); track.className = 'v4-car-track'; track.tabIndex = 0;
        figs.forEach(function (f, i) { f.classList.add('v4-car-slide'); f.setAttribute('role', 'group'); f.setAttribute('aria-roledescription', 'slide'); f.setAttribute('aria-label', (i + 1) + ' of ' + n); track.appendChild(f); });
        var bar = document.createElement('div'); bar.className = 'v4-car-bar';
        bar.innerHTML = '<button type="button" class="v4-car-btn" data-dir="-1" aria-label="Previous">' + PREV + '</button><span class="v4-car-count" aria-live="polite">1 / ' + n + '</span><button type="button" class="v4-car-btn" data-dir="1" aria-label="Next">' + NEXT + '</button>';
        car.appendChild(track); car.appendChild(bar);
        set.after(car);
    });
})();

/* Carousels */
(function () {
    document.querySelectorAll('.v4-car').forEach(function (car) {
        var track = car.querySelector('.v4-car-track'), slides = track.children, n = slides.length;
        var prev = car.querySelector('[data-dir="-1"]'), next = car.querySelector('[data-dir="1"]'), count = car.querySelector('.v4-car-count');
        function idx() { return Math.round(track.scrollLeft / (slides[0].getBoundingClientRect().width + 16)); }
        function update() { var i = Math.max(0, Math.min(n - 1, idx())); count.textContent = (i + 1) + ' / ' + n; prev.disabled = i === 0; next.disabled = i === n - 1; }
        function go(d) { var i = Math.max(0, Math.min(n - 1, idx() + d)); track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft }); }
        prev.addEventListener('click', function () { go(-1); });
        next.addEventListener('click', function () { go(1); });
        track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { go(1); e.preventDefault(); } if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); } });
        var t; track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(update, 60); }, { passive: true });
        update();
    });
})();

/* Carousels advance on their own every 4 s while visible; stop for good once someone uses them */
(function () {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.v4-car').forEach(function (car) {
        var track = car.querySelector('.v4-car-track'), n = track.children.length, bar = car.querySelector('.v4-car-bar');
        var next = car.querySelector('[data-dir="1"]');
        var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'v4-car-btn v4-car-toggle';
        var P = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>';
        var G = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>';
        bar.appendChild(btn);
        var playing = !reduce, visible = false, hover = false, timer;
        function label() { btn.innerHTML = playing ? P : G; btn.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow'); }
        function tick() {
            if (!playing || !visible || hover) return;
            var w = track.children[0].getBoundingClientRect().width + 16, i = Math.round(track.scrollLeft / w);
            track.scrollTo({ left: i >= n - 1 ? 0 : (i + 1) * w });
        }
        function start() { clearInterval(timer); timer = setInterval(tick, 4000); }
        btn.addEventListener('click', function () { playing = !playing; label(); });
        car.querySelectorAll('[data-dir]').forEach(function (b) { b.addEventListener('click', function () { playing = false; label(); }); });
        track.addEventListener('pointerdown', function () { playing = false; label(); });
        track.addEventListener('keydown', function () { playing = false; label(); });
        car.addEventListener('mouseenter', function () { hover = true; });
        car.addEventListener('mouseleave', function () { hover = false; });
        car.addEventListener('focusin', function () { hover = true; });
        car.addEventListener('focusout', function () { hover = false; });
        if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.5 }).observe(car);
        label(); start();
    });
})();

/* "Email me" buttons: a mailto link does nothing when no email app is set up,
   so also copy the address and say so on the button. */
(function () {
    document.querySelectorAll('.v4-cta a[href^="mailto:"]').forEach(function (a) {
        var addr = a.getAttribute('href').replace(/^mailto:/, '').split('?')[0];
        var label = a.innerHTML;
        var live = document.createElement('span');
        live.className = 'v4-sr'; live.setAttribute('aria-live', 'polite');
        a.after(live);
        a.addEventListener('click', function () {
            var done = function () {
                a.innerHTML = 'Copied: ' + addr;
                live.textContent = 'Email address ' + addr + ' copied to clipboard.';
                clearTimeout(a._t);
                a._t = setTimeout(function () { a.innerHTML = label; live.textContent = ''; }, 3500);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(addr).then(done, function () {});
            }
        });
    });
})();

/* Phones: wide desktop demos get a full-screen button so they can be watched sideways */
(function () {
    if (!matchMedia('(max-width: 640px)').matches) return;
    document.querySelectorAll('.v4-video.is-desktop').forEach(function (box) {
        var v = box.querySelector('video'), frame = box.querySelector('.v4-video-frame');
        var b = document.createElement('button'); b.type = 'button'; b.className = 'v4-video-full';
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>Full screen</span>';
        b.addEventListener('click', function () {
            if (v.requestFullscreen) v.requestFullscreen().then(function () { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); }).catch(function () {});
            else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
            v.play();
        });
        frame.appendChild(b);
    });
})();
