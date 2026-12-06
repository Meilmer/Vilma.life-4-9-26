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
