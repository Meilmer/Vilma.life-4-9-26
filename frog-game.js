/* Hop Across: a small frog-crossing easter egg, opened by clicking the footer frog.
   Original game: cross the road, ride the logs and lily pads, and fill all five ponds.
   Loaded only when someone clicks the frog, so it costs nothing on a normal page view. */
(function () {
    if (window.openFrogGame) return;

    var COLS = 9, ROWS = 10, T = 40;                 // grid and tile size (canvas units)
    var W = COLS * T, H = ROWS * T;
    var HOMES = [0, 2, 4, 6, 8];                     // pond columns in the top row
    var C = {
        forest: '#34593D', deep: '#284530', walnut: '#8C735A', linen: '#E0D1B7', mist: '#A8BCC0',
        cream: '#F5F0E7', ink: '#2c3e50', grass: '#C9D6C2', grass2: '#BFCDB7', road: '#47524F',
        water: '#7E9FA6', water2: '#8DACB2', log: '#8C735A', logDark: '#76604B', pad: '#5E8A5C'
    };

    // Lanes: row, kind, speed (tiles per second, sign = direction), items [start x, length], colour
    function makeLanes(level) {
        var k = 1 + (level - 1) * 0.15;
        return [
            { row: 1, kind: 'log', v: 1.1 * k, items: [[0, 3], [4.5, 2], [7.5, 3]] },
            { row: 2, kind: 'pad', v: -1.4 * k, items: [[0, 2], [3.5, 2], [7, 2]] },
            { row: 3, kind: 'log', v: 1.7 * k, items: [[1, 4], [7, 3]] },
            { row: 4, kind: 'pad', v: -1.0 * k, items: [[0, 3], [5, 3]] },
            { row: 6, kind: 'car', v: -1.6 * k, items: [[1, 1], [4.5, 1], [7.5, 1]], color: C.walnut },
            { row: 7, kind: 'car', v: 1.2 * k, items: [[0, 2], [5, 2]], color: C.mist },
            { row: 8, kind: 'car', v: -2.1 * k, items: [[2, 1], [6.5, 1]], color: C.linen }
        ];
    }
    // Row 9 is the start bank, row 5 the middle bank, row 0 the ponds.
    // Cars live on rows 6–8 (three road lanes), water on rows 1–4.

    var dlg, canvas, ctx, scoreEl, livesEl, levelEl, statusEl, overlay, overlayTitle, overlayText, overlayBtn, pauseBtn;
    var frogImg = new Image(), raf = null, last = 0;
    var S;  // game state

    function reset(full) {
        if (full) S = { score: 0, lives: 3, level: 1, homes: [false, false, false, false, false], best: readBest() };
        S.lanes = makeLanes(S.level);
        S.fx = 4; S.fy = 9; S.maxRow = 9; S.dead = 0; S.ride = 0; S.hop = 0;
    }
    function readBest() { try { return +localStorage.getItem('hopAcrossBest') || 0; } catch (e) { return 0; } }
    function saveBest() { try { localStorage.setItem('hopAcrossBest', String(S.best)); } catch (e) {} }

    function build() {
        dlg = document.createElement('dialog');
        dlg.className = 'fg';
        dlg.setAttribute('aria-labelledby', 'fg-title');
        dlg.innerHTML =
            '<div class="fg-panel">' +
            '<div class="fg-head"><div><h2 id="fg-title">Hop Across</h2><p class="fg-sub">Get the frog home: cross the road, ride the logs and lily pads, and fill all five ponds.</p></div>' +
            '<button type="button" class="fg-close" aria-label="Close the game">✕</button></div>' +
            '<div class="fg-stats"><span>Score <b class="fg-score">0</b></span><span>Lives <b class="fg-lives">3</b></span><span>Level <b class="fg-level">1</b></span><button type="button" class="fg-pause" aria-pressed="false">Pause</button></div>' +
            '<div class="fg-stage"><canvas width="' + W + '" height="' + H + '" aria-label="Game board" role="img"></canvas>' +
            '<div class="fg-overlay"><p class="fg-o-title">Ready?</p><p class="fg-o-text">Use the arrow keys, swipe, or the buttons below.</p><button type="button" class="fg-o-btn">Start</button></div></div>' +
            '<div class="fg-pad" aria-label="Controls"><button type="button" data-d="up" aria-label="Hop up">▲</button><button type="button" data-d="left" aria-label="Hop left">◀</button><button type="button" data-d="down" aria-label="Hop down">▼</button><button type="button" data-d="right" aria-label="Hop right">▶</button></div>' +
            '<p class="fg-status visually-hidden" role="status" aria-live="polite"></p>' +
            '</div>';
        document.body.appendChild(dlg);
        canvas = dlg.querySelector('canvas'); ctx = canvas.getContext('2d');
        scoreEl = dlg.querySelector('.fg-score'); livesEl = dlg.querySelector('.fg-lives'); levelEl = dlg.querySelector('.fg-level');
        statusEl = dlg.querySelector('.fg-status'); overlay = dlg.querySelector('.fg-overlay');
        overlayTitle = dlg.querySelector('.fg-o-title'); overlayText = dlg.querySelector('.fg-o-text'); overlayBtn = dlg.querySelector('.fg-o-btn');
        pauseBtn = dlg.querySelector('.fg-pause');

        // Sharp on high-density screens
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        dlg.querySelector('.fg-close').addEventListener('click', close);
        dlg.addEventListener('close', stop);
        dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });   // click outside the panel
        overlayBtn.addEventListener('click', start);
        pauseBtn.addEventListener('click', function () { setPaused(!S.paused); });
        dlg.querySelectorAll('.fg-pad button').forEach(function (b) {
            b.addEventListener('click', function () { if (!S.running) start(); else move(b.dataset.d); });
        });
        dlg.addEventListener('keydown', function (e) {
            var map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
            if (map[e.key]) { e.preventDefault(); if (!S.running && !S.over) start(); else move(map[e.key]); }
            else if (e.key === 'p' || e.key === 'P') setPaused(!S.paused);
        });
        // Swipe on the board
        var sx = 0, sy = 0;
        canvas.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
        canvas.addEventListener('touchend', function (e) {
            var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
            if (!S.running) { if (!S.over) start(); return; }
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) { move('up'); return; }   // a tap hops forward
            move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
        });
        document.addEventListener('visibilitychange', function () { if (document.hidden && S && S.running) setPaused(true); });
    }

    function open(src) {
        if (!dlg) build();
        if (src) frogImg.src = src;
        reset(true); S.running = false; S.over = false; S.paused = false;
        showOverlay('Ready?', 'Use the arrow keys, swipe, or the buttons below.' + (S.best ? ' Best so far: ' + S.best + '.' : ''), 'Start');
        hud(); draw(0);
        dlg.showModal();
        overlayBtn.focus();
    }
    function close() { if (dlg.open) dlg.close(); }
    function stop() { cancelAnimationFrame(raf); raf = null; if (S) S.running = false; }

    function start() {
        if (S.over) reset(true);
        S.running = true; S.over = false; S.paused = false;
        overlay.hidden = true; pauseBtn.setAttribute('aria-pressed', 'false'); pauseBtn.textContent = 'Pause';
        canvas.setAttribute('tabindex', '-1'); canvas.focus({ preventScroll: true });
        last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
        announce('Game started. Level ' + S.level + '.');
    }
    function setPaused(p) {
        if (!S.running) return;
        S.paused = p;
        pauseBtn.setAttribute('aria-pressed', String(p)); pauseBtn.textContent = p ? 'Resume' : 'Pause';
        if (p) showOverlay('Paused', 'Take a breather.', 'Resume'), overlayBtn.onclick = function () { overlayBtn.onclick = null; setPaused(false); };
        else { overlay.hidden = true; last = performance.now(); canvas.focus({ preventScroll: true }); }
    }
    function showOverlay(title, text, btn) {
        overlayTitle.textContent = title; overlayText.textContent = text; overlayBtn.textContent = btn; overlay.hidden = false;
    }
    function announce(msg) { statusEl.textContent = ''; setTimeout(function () { statusEl.textContent = msg; }, 30); }
    function hud() { scoreEl.textContent = S.score; livesEl.textContent = S.lives; levelEl.textContent = S.level; }

    function move(d) {
        if (!S.running || S.paused || S.dead) return;
        var nx = S.fx, ny = S.fy;
        if (d === 'up') ny--; else if (d === 'down') ny++; else if (d === 'left') nx--; else if (d === 'right') nx++;
        if (ny > 9 || nx < -0.4 || nx > COLS - 0.6) return;
        var water = ny >= 1 && ny <= 4;
        S.fx = water ? nx : Math.min(COLS - 1, Math.max(0, Math.round(nx)));   // snap to the grid on land, keep drift on water
        S.fy = ny; S.hop = 1;
        if (ny < S.maxRow) { S.maxRow = ny; S.score += 10; hud(); }
        if (ny === 0) reachTop();
    }
    function reachTop() {
        var col = Math.round(S.fx), slot = HOMES.indexOf(col);
        if (slot === -1 || Math.abs(S.fx - col) > 0.45 || S.homes[slot]) { die('Missed the pond!'); return; }
        S.homes[slot] = true; S.score += 50; hud();
        if (S.homes.every(Boolean)) {
            S.level++; S.score += 200; S.homes = [false, false, false, false, false]; hud();
            announce('All five ponds filled! Level ' + S.level + '.');
        } else announce('Home safe! ' + S.homes.filter(Boolean).length + ' of 5 ponds filled.');
        var keepLevel = S.level; reset(false); S.level = keepLevel;
    }
    function die(why) {
        if (S.dead) return;
        S.dead = 0.8; S.lives--; hud(); S.deathAt = { x: S.fx, y: S.fy };
        if (S.lives <= 0) {
            S.running = false; S.over = true;
            if (S.score > S.best) { S.best = S.score; saveBest(); }
            setTimeout(function () {
                showOverlay('Game over', 'You scored ' + S.score + '. Best: ' + S.best + '.', 'Play again');
                overlayBtn.focus();
            }, 700);
            announce('Game over. You scored ' + S.score + '.');
        } else announce(why + ' ' + S.lives + (S.lives === 1 ? ' life' : ' lives') + ' left.');
    }

    function laneAt(row) { for (var i = 0; i < S.lanes.length; i++) if (S.lanes[i].row === row) return S.lanes[i]; return null; }
    function wrap(x, len) { var span = COLS + 4; x = ((x + 2) % span + span) % span - 2; return x; }

    function update(dt) {
        S.lanes.forEach(function (l) { l.items.forEach(function (it) { it[0] = wrap(it[0] + l.v * dt, it[1]); }); });
        if (S.hop) S.hop = Math.max(0, S.hop - dt * 6);
        if (S.dead) {
            S.dead -= dt;
            if (S.dead <= 0) { S.dead = 0; if (S.lives > 0) { S.fx = 4; S.fy = 9; S.maxRow = 9; } }
            return;
        }
        var lane = laneAt(S.fy);
        if (!lane) return;
        var hit = lane.items.some(function (it) { return S.fx + 0.65 > it[0] && S.fx + 0.35 < it[0] + it[1]; });
        if (lane.kind === 'car') { if (hit) die('Watch the road!'); }
        else {
            if (!hit) die('Splash!');
            else { S.fx += lane.v * dt; if (S.fx < -0.5 || S.fx > COLS - 0.5) die('Swept away!'); }
        }
    }

    function loop(now) {
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (S.running && !S.paused) update(dt);
        draw(now / 1000);
        if (S.running || S.dead > 0) raf = requestAnimationFrame(loop);
    }

    // ---------- Drawing ----------
    function rr(x, y, w, h, r, fill) {
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
        else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
        ctx.fillStyle = fill; ctx.fill();
    }
    function draw(t) {
        // Ponds row
        ctx.fillStyle = C.deep; ctx.fillRect(0, 0, W, T);
        HOMES.forEach(function (c, i) {
            rr(c * T + 3, 4, T - 6, T - 6, 10, C.water);
            if (S.homes[i]) drawFrog(c * T, 0, 0.8);
        });
        // River
        for (var r = 1; r <= 4; r++) { ctx.fillStyle = r % 2 ? C.water : C.water2; ctx.fillRect(0, r * T, W, T); }
        ctx.strokeStyle = 'rgba(245,240,231,.25)'; ctx.lineWidth = 1.5;
        for (r = 1; r <= 4; r++) for (var x = 0; x < W; x += 46) {
            var o = (t * 18 * (r % 2 ? 1 : -1) + r * 13) % 46;
            ctx.beginPath(); ctx.moveTo(x + o, r * T + 14); ctx.quadraticCurveTo(x + o + 6, r * T + 10, x + o + 12, r * T + 14); ctx.stroke();
        }
        // Banks
        drawBank(5); drawBank(9);
        // Road
        ctx.fillStyle = C.road; ctx.fillRect(0, 6 * T, W, 3 * T);
        ctx.strokeStyle = 'rgba(245,240,231,.55)'; ctx.lineWidth = 2; ctx.setLineDash([12, 12]);
        [7, 8].forEach(function (row) { ctx.beginPath(); ctx.moveTo(0, row * T); ctx.lineTo(W, row * T); ctx.stroke(); });
        ctx.setLineDash([]);
        // Moving things
        S.lanes.forEach(function (l) {
            l.items.forEach(function (it) {
                var x = it[0] * T, y = l.row * T, w = it[1] * T;
                if (l.kind === 'log') {
                    rr(x + 2, y + 7, w - 4, T - 14, 12, C.log);
                    ctx.strokeStyle = C.logDark; ctx.lineWidth = 2;
                    for (var k = 1; k < it[1] * 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * T / 2, y + 12); ctx.lineTo(x + k * T / 2 + 6, y + 12); ctx.stroke(); }
                } else if (l.kind === 'pad') {
                    for (var p = 0; p < it[1]; p++) {
                        var cx = x + p * T + T / 2, cy = y + T / 2;
                        ctx.beginPath(); ctx.arc(cx, cy, T / 2 - 4, 0.35, Math.PI * 2 - 0.05); ctx.lineTo(cx, cy); ctx.closePath();
                        ctx.fillStyle = C.pad; ctx.fill();
                    }
                } else {
                    rr(x + 3, y + 7, w - 6, T - 14, 7, l.color);
                    var front = l.v > 0 ? x + w - 13 : x + 6;
                    rr(front, y + 11, 7, T - 22, 3, 'rgba(44,62,80,.55)');   // windscreen
                    ctx.fillStyle = 'rgba(245,240,231,.9)';
                    var lx = l.v > 0 ? x + w - 4 : x + 2;
                    ctx.fillRect(lx, y + 9, 2, 4); ctx.fillRect(lx, y + T - 13, 2, 4);     // headlights
                }
            });
        });
        // Frog
        if (S.dead > 0 && S.deathAt) {
            var a = S.dead / 0.8, cx2 = S.deathAt.x * T + T / 2, cy2 = S.deathAt.y * T + T / 2;
            ctx.strokeStyle = 'rgba(245,240,231,' + a + ')'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(cx2, cy2, (1 - a) * T * 0.9 + 6, 0, Math.PI * 2); ctx.stroke();
        } else drawFrog(S.fx * T, S.fy * T, 1 + S.hop * 0.18);
    }
    function drawBank(row) {
        ctx.fillStyle = C.grass; ctx.fillRect(0, row * T, W, T);
        ctx.fillStyle = C.grass2;
        for (var x = 6; x < W; x += 22) { ctx.fillRect(x, row * T + 10 + (x % 3) * 6, 2, 6); ctx.fillRect(x + 3, row * T + 12 + (x % 3) * 6, 2, 4); }
    }
    function drawFrog(x, y, s) {
        var size = (T - 6) * s, off = (T - size) / 2;
        if (frogImg.complete && frogImg.naturalWidth) ctx.drawImage(frogImg, x + off, y + off - 1, size, size * 208 / 192);
        else { ctx.beginPath(); ctx.arc(x + T / 2, y + T / 2, size / 2.4, 0, Math.PI * 2); ctx.fillStyle = C.forest; ctx.fill(); }
    }

    // ---------- Styles (scoped to the game) ----------
    var css = document.createElement('style');
    css.textContent =
        '.fg{padding:0;border:0;background:transparent;max-width:min(26rem,calc(100vw - 1.5rem));width:100%;color:#2c3e50}' +
        '.fg::backdrop{background:rgba(40,69,48,.55);backdrop-filter:blur(2px)}' +
        '.fg-panel{background:#F5F0E7;border-radius:18px;padding:1.1rem 1.1rem 1.25rem;box-shadow:0 24px 60px rgba(20,35,24,.35)}' +
        '.fg-head{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}' +
        '.fg h2{font-size:1.5rem;font-weight:600;letter-spacing:-.03em;color:#34593D;margin:0}' +
        '.fg-sub{font-size:.875rem;color:#536455;margin:.25rem 0 0;line-height:1.45}' +
        '.fg-close{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid #E0D1B7;background:#fff;color:#34593D;font-size:1rem;cursor:pointer}' +
        '.fg-stats{display:flex;gap:1rem;align-items:center;margin:.85rem 0 .6rem;font-size:.875rem;color:#536455}' +
        '.fg-stats b{color:#34593D;font-variant-numeric:tabular-nums;margin-left:.2rem}' +
        '.fg-pause{margin-left:auto;min-height:32px;padding:0 .8rem;border-radius:999px;border:1px solid #34593D;background:none;color:#34593D;font:inherit;font-size:.8125rem;cursor:pointer}' +
        '.fg-stage{position:relative;border-radius:12px;overflow:hidden;line-height:0}' +
        '.fg canvas{width:100%;height:auto;display:block;touch-action:none;outline:none}' +
        '.fg-overlay{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5rem;padding:1.5rem;text-align:center;background:rgba(40,69,48,.82);color:#F5F0E7;line-height:1.4}' +
        '.fg-overlay[hidden]{display:none}' +
        '.fg-o-title{font-size:1.6rem;font-weight:600;letter-spacing:-.03em;margin:0;color:#E0D1B7}' +
        '.fg-o-text{margin:0;font-size:.9375rem;color:#D2D5C8;max-width:18rem}' +
        '.fg-o-btn{margin-top:.5rem;min-height:44px;padding:0 1.4rem;border-radius:999px;border:0;background:#F5F0E7;color:#34593D;font:inherit;font-weight:600;cursor:pointer}' +
        '.fg-pad{display:grid;grid-template-columns:repeat(3,52px);grid-template-rows:repeat(2,52px);gap:.4rem;justify-content:center;margin-top:.85rem}' +
        '.fg-pad button{border-radius:12px;border:1px solid #E0D1B7;background:#fff;color:#34593D;font-size:1.1rem;cursor:pointer}' +
        '.fg-pad [data-d=up]{grid-column:2}.fg-pad [data-d=left]{grid-column:1;grid-row:2}.fg-pad [data-d=down]{grid-column:2;grid-row:2}.fg-pad [data-d=right]{grid-column:3;grid-row:2}' +
        '.fg button:focus-visible{outline:3px solid #34593D;outline-offset:2px}' +
        '.fg-overlay button:focus-visible{outline-color:#E0D1B7}' +
        '@media (hover:hover) and (pointer:fine){.fg-pad button:hover,.fg-close:hover{background:#EDE5D6}}' +
        '@media (max-height:700px){.fg-pad{grid-template-columns:repeat(3,44px);grid-template-rows:repeat(2,44px)}}';
    document.head.appendChild(css);

    window.openFrogGame = open;
})();
