/* Hop Across: a pixel-art frog-crossing easter egg, opened by clicking the footer frog.
   Six level layouts with their own colours, and a top-3 high-score table with
   arcade-style three-letter initials. Everything (sprites, font, screens) is drawn here.
   Loaded only when someone clicks the frog. */
(function () {
    if (window.openFrogGame) return;

    // ---------- Board ----------
    var COLS = 11, TILE = 10, GROWS = 12;           // 11 x 12 tiles of 10 px
    var W = COLS * TILE, GY = 10, H = GY + GROWS * TILE + 22;   // HUD on top, lives/level bar below
    var PONDS = [1, 3, 5, 7, 9];
    var SPAN = COLS + 4;                             // items wrap over a slightly wider strip

    // Six layouts for rows 1–10 (row 0 = ponds, row 11 = start). G grass, R road, W water.
    var LEVELS = [
        { name: 'MEADOW', rows: 'WWWWGRRRRG', pal: { grass: '#76A85C', grass2: '#689A4F', road: '#474B53', line: '#E8E2C8', water: '#3C78AE', water2: '#4785BB', log: '#8C5A2B', logD: '#6A4220', pad: '#3D8C38', padD: '#2E6E2A', cars: ['#D9534F', '#F0C04A', '#E8E2C8'], frog: '#6BD04F', frogD: '#2E6B2A', hedge: '#2D5A28', pond: '#2F6699' } },
        { name: 'DUSK', rows: 'RRGWWWGRRR', pal: { grass: '#A97A9C', grass2: '#9A6C8D', road: '#3A2E4A', line: '#F2C6A0', water: '#5A4A8A', water2: '#6656A0', log: '#C97B4A', logD: '#9C5A33', pad: '#7FB069', padD: '#5E8A4C', cars: ['#F2A541', '#F25F5C', '#70C1B3'], frog: '#A6EB6A', frogD: '#3E6B2A', hedge: '#4A3263', pond: '#4A3C78' } },
        { name: 'AUTUMN', rows: 'WWGRRRGWWR', pal: { grass: '#C98B3A', grass2: '#B67A2E', road: '#4A3B33', line: '#F3E3C3', water: '#3D6F7A', water2: '#487C88', log: '#6B3E1F', logD: '#522F16', pad: '#9AA84A', padD: '#7A8838', cars: ['#E4572E', '#F3C969', '#EDE6D6'], frog: '#8FD14F', frogD: '#3C6B22', hedge: '#7A4A1E', pond: '#335E68' } },
        { name: 'NIGHT', rows: 'WGRRWWGRRR', pal: { grass: '#1F3B2F', grass2: '#18301F', road: '#15161E', line: '#5E6A8A', water: '#10264A', water2: '#163058', log: '#5A4632', logD: '#40311F', pad: '#2F7D4F', padD: '#22603B', cars: ['#FF5E8A', '#4DD6E5', '#F7E26B'], frog: '#7CFF6B', frogD: '#2A7A23', hedge: '#0E1F17', pond: '#0C1E3C' } },
        { name: 'SNOW', rows: 'RWRWGWRWRG', pal: { grass: '#E6EEF2', grass2: '#D5E1E8', road: '#6F7C85', line: '#FFFFFF', water: '#7FB3D5', water2: '#8EC0DF', log: '#7A5C45', logD: '#5C4433', pad: '#FFFFFF', padD: '#C9DCE8', cars: ['#C0392B', '#2C3E50', '#F39C12'], frog: '#4CAF50', frogD: '#245A27', hedge: '#A9BCC7', pond: '#6AA2C7' } },
        { name: 'DESERT', rows: 'WWWRRGWWWR', pal: { grass: '#E3C27D', grass2: '#D2AF68', road: '#8A6A4A', line: '#F6EBD0', water: '#2FA3A3', water2: '#3BB0B0', log: '#6B4A2B', logD: '#4F361F', pad: '#6FA34A', padD: '#548039', cars: ['#B23A48', '#F6F1E9', '#3B5249'], frog: '#58C24A', frogD: '#2A6A22', hedge: '#B08A4A', pond: '#248A8A' } }
    ];
    var DEFAULT_TOP = [{ n: 'FRG', s: 500 }, { n: 'HOP', s: 300 }, { n: 'LIL', s: 100 }];

    // ---------- 3x5 pixel font ----------
    var F = {"A": ".#.#.#####.##.#", "B": "##.#.###.#.###.", "C": ".###..#..#...##", "D": "##.#.##.##.###.", "E": "####..##.#..###", "F": "####..##.#..#..", "G": ".###..#.##.#.##", "H": "#.##.#####.##.#", "I": "###.#..#..#.###", "J": "..#..#..##.#.#.", "K": "#.##.###.#.##.#", "L": "#..#..#..#..###", "M": "#######.##.##.#", "N": "#.########.##.#", "O": ".#.#.##.##.#.#.", "P": "##.#.###.#..#..", "Q": ".#.#.##.###..##", "R": "##.#.###.#.##.#", "S": ".###...#...###.", "T": "###.#..#..#..#.", "U": "#.##.##.##.####", "V": "#.##.##.#.#..#.", "W": "#.##.########.#", "X": "#.##.#.#.#.##.#", "Y": "#.##.#.#..#..#.", "Z": "###..#.#.#..###", "0": "####.##.##.####", "1": ".#.##..#..#.###", "2": "##...#.#.#..###", "3": "##...#.#...###.", "4": "#.##.####..#..#", "5": "####..##...###.", "6": ".###..####.####", "7": "###..#.#..#..#.", "8": "####.#####.####", "9": "####.####..###.", " ": "...............", "-": "......###......", ":": "....#.....#....", "!": ".#..#..#.....#.", ".": ".............#.", "?": "##...#.#.....#.", ">": "#...#...#.#.#..", "<": "..#.#.#...#...#", "^": ".#.#.#.........", "v": ".........#.#.#.", "/": "..#..#.#.#..#.."};

    function text(str, x, y, col, s) {
        s = s || 1; ctx.fillStyle = col;
        for (var i = 0; i < str.length; i++) {
            var g = F[str[i]] || F[str[i].toUpperCase()] || F[' '];
            for (var p = 0; p < 15; p++) if (g[p] === '#') ctx.fillRect(x + i * 4 * s + (p % 3) * s, y + Math.floor(p / 3) * s, s, s);
        }
    }
    function textW(str, s) { return str.length * 4 * (s || 1) - (s || 1); }
    function center(str, y, col, s) { text(str, Math.round((W - textW(str, s)) / 2), y, col, s); }
    function pad(n, len) { n = String(n); while (n.length < len) n = '0' + n; return n; }

    // ---------- Sprites (10 x 10 tiles; 8 x 8 frog) ----------
    var FROG = [
        '.g....g.',
        'gWg..gWg',
        'gggggggg',
        '.gGggGg.',
        'gggggggg',
        '.gggggg.',
        'gg.gg.gg',
        'g......g'
    ];
    function frogSprite(x, y, pal, squash) {
        for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) {
            var ch = FROG[r][c]; if (ch === '.') continue;
            ctx.fillStyle = ch === 'W' ? '#FFFFFF' : ch === 'G' ? pal.frogD : pal.frog;
            ctx.fillRect(x + 1 + c, y + 1 + r + (squash && r > 5 ? -1 : 0), 1, 1);
        }
        ctx.fillStyle = '#111'; ctx.fillRect(x + 2, y + 2, 1, 1); ctx.fillRect(x + 7, y + 2, 1, 1);   // pupils
    }
    function car(x, y, len, col, dir, pal) {
        var w = len * TILE;
        ctx.fillStyle = col; ctx.fillRect(x + 1, y + 2, w - 2, 6);
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 2, y + 1, 2, 1); ctx.fillRect(x + w - 4, y + 1, 2, 1); ctx.fillRect(x + 2, y + 8, 2, 1); ctx.fillRect(x + w - 4, y + 8, 2, 1);   // wheels
        ctx.fillStyle = '#1B2430'; ctx.fillRect(dir > 0 ? x + w - 4 : x + 2, y + 3, 2, 4);             // windscreen
        if (len > 1) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(dir > 0 ? x + 2 : x + 5, y + 3, w - 8, 1); }
        ctx.fillStyle = '#FFF6C8'; var hx = dir > 0 ? x + w - 2 : x + 1; ctx.fillRect(hx, y + 2, 1, 1); ctx.fillRect(hx, y + 7, 1, 1);   // headlights
    }
    function log(x, y, len, pal) {
        var w = len * TILE;
        ctx.fillStyle = pal.log; ctx.fillRect(x + 1, y + 2, w - 2, 6);
        ctx.fillStyle = pal.logD; ctx.fillRect(x + 1, y + 7, w - 2, 1);
        for (var i = 4; i < w - 3; i += 5) ctx.fillRect(x + i, y + 4, 2, 1);
        ctx.fillRect(x, y + 3, 1, 4); ctx.fillRect(x + w - 1, y + 3, 1, 4);
    }
    function lily(x, y, pal) {
        ctx.fillStyle = pal.pad;
        ctx.fillRect(x + 2, y + 1, 6, 8); ctx.fillRect(x + 1, y + 2, 8, 6);
        ctx.fillStyle = pal.padD; ctx.fillRect(x + 5, y + 4, 4, 1); ctx.fillRect(x + 1, y + 7, 2, 1);
    }

    // ---------- Lanes ----------
    function makeLanes(levelIdx) {
        var L = LEVELS[levelIdx], lanes = [], waterN = 0, roadN = 0;
        for (var r = 1; r <= 10; r++) {
            var k = L.rows[r - 1];
            if (k === 'G') continue;
            var dir = ((r + levelIdx) % 2) ? -1 : 1, items = [], len, count, v;
            if (k === 'R') {
                len = (roadN % 3 === 1) ? 2 : 1; count = len === 2 ? 2 : 3;
                v = dir * (1.1 + ((r * 7 + levelIdx * 3) % 5) * 0.22);
                roadN++;
            } else {
                var isLog = (waterN + levelIdx) % 2 === 0;
                len = isLog ? (waterN % 2 ? 4 : 3) : 2; count = isLog ? (len === 4 ? 2 : 3) : 4;
                v = dir * (0.8 + ((r * 5 + levelIdx) % 4) * 0.2);
                waterN++;
            }
            var off = (r * 3.3) % SPAN;
            for (var i = 0; i < count; i++) items.push({ x: (off + i * SPAN / count) % SPAN - 2, len: len, col: i });
            lanes.push({ row: r, kind: k === 'R' ? 'road' : (len >= 3 ? 'log' : 'pad'), v: v, items: items });
        }
        return lanes;
    }
    function laneAt(row) { for (var i = 0; i < S.lanes.length; i++) if (S.lanes[i].row === row) return S.lanes[i]; return null; }

    // ---------- State ----------
    var dlg, canvas, ctx, statusEl, boardList, pauseBtn, raf = null, last = 0, SCALE = 4;
    var S = null;

    function readTop() {
        try { var t = JSON.parse(localStorage.getItem('hopAcrossTop3') || 'null'); if (Array.isArray(t) && t.length) return t.slice(0, 3); } catch (e) {}
        return DEFAULT_TOP.slice();
    }
    function saveTop(t) { try { localStorage.setItem('hopAcrossTop3', JSON.stringify(t)); } catch (e) {} }
    function qualifies(score) { var t = S.top; return score > 0 && (t.length < 3 || score > t[t.length - 1].s); }

    function newGame() {
        S.score = 0; S.lives = 3; S.level = 0; S.homes = [0, 0, 0, 0, 0];
        startLevel(); S.mode = 'banner'; S.bannerT = 1.4;
    }
    function startLevel() {
        S.lanes = makeLanes(S.level % 6); respawn();
    }
    function respawn() { S.fx = 5; S.fy = 11; S.maxRow = 11; S.dead = 0; S.hop = 0; }

    // ---------- Build the cabinet ----------
    function build() {
        dlg = document.createElement('dialog');
        dlg.className = 'hx';
        dlg.setAttribute('aria-labelledby', 'hx-title');
        dlg.innerHTML =
            '<div class="hx-cab">' +
              '<div class="hx-marquee"><canvas class="hx-mq" width="110" height="14" aria-hidden="true"></canvas><h2 id="hx-title" class="visually-hidden">Hop Across, a frog-crossing mini game</h2></div>' +
              '<div class="hx-bezel"><div class="hx-screen"><canvas class="hx-game" role="img" aria-label="Game screen. Use the arrow keys or the controls below; A starts and confirms."></canvas></div></div>' +
              '<div class="hx-panel">' +
                '<div class="hx-pad" role="group" aria-label="Joystick">' +
                  '<button type="button" data-k="up" aria-label="Up">▲</button><button type="button" data-k="left" aria-label="Left">◀</button>' +
                  '<button type="button" data-k="down" aria-label="Down">▼</button><button type="button" data-k="right" aria-label="Right">▶</button></div>' +
                '<div class="hx-btns"><button type="button" class="hx-a" data-k="a" aria-label="A: start or confirm">A</button>' +
                  '<div class="hx-small"><button type="button" class="hx-pause" aria-pressed="false">Pause</button><button type="button" class="hx-close">Close</button></div></div>' +
              '</div>' +
              '<div class="visually-hidden"><p class="hx-status" role="status" aria-live="polite"></p><h3>High scores</h3><ol class="hx-list"></ol></div>' +
            '</div>';
        document.body.appendChild(dlg);
        canvas = dlg.querySelector('.hx-game'); ctx = canvas.getContext('2d');
        canvas.width = W * SCALE; canvas.height = H * SCALE; ctx.imageSmoothingEnabled = false; ctx.scale(SCALE, SCALE);
        statusEl = dlg.querySelector('.hx-status'); boardList = dlg.querySelector('.hx-list'); pauseBtn = dlg.querySelector('.hx-pause');

        // Marquee: the title in the same pixel font
        var mq = dlg.querySelector('.hx-mq'), mctx = mq.getContext('2d'), keep = ctx;
        mq.width = 110 * SCALE; mq.height = 14 * SCALE; mctx.imageSmoothingEnabled = false; mctx.scale(SCALE, SCALE);
        ctx = mctx; text('HOP ACROSS', Math.round((110 - textW('HOP ACROSS', 2)) / 2) + 1, 3, '#284530', 2); text('HOP ACROSS', Math.round((110 - textW('HOP ACROSS', 2)) / 2), 2, '#F5F0E7', 2); ctx = keep;

        dlg.querySelector('.hx-close').addEventListener('click', close);
        dlg.addEventListener('close', stop);
        dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
        pauseBtn.addEventListener('click', function () { togglePause(); });
        dlg.querySelectorAll('[data-k]').forEach(function (b) { b.addEventListener('click', function () { input(b.dataset.k); }); });
        dlg.addEventListener('keydown', function (e) {
            var k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', Enter: 'a', ' ': 'a', Backspace: 'back' }[e.key];
            if (S && S.mode === 'entry' && /^[a-zA-Z]$/.test(e.key)) { e.preventDefault(); typeLetter(e.key.toUpperCase()); return; }
            if (e.key === 'p' || e.key === 'P') { togglePause(); return; }
            if (k) {
                if (document.activeElement && document.activeElement.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;   // let buttons click themselves
                e.preventDefault(); input(k);
            }
        });
        var sx = 0, sy = 0;
        canvas.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
        canvas.addEventListener('touchend', function (e) {
            var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) { input(S.mode === 'play' ? 'up' : 'a'); return; }
            input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
        });
        document.addEventListener('visibilitychange', function () { if (document.hidden && S && S.mode === 'play' && !S.paused) togglePause(); });
    }

    function open() {
        if (!dlg) build();
        S = { top: readTop(), mode: 'title', paused: false, t: 0, level: 0, homes: [0, 0, 0, 0, 0], score: 0, lives: 3 };
        S.lanes = makeLanes(0); respawn();
        renderList();
        dlg.showModal();
        dlg.querySelector('.hx-a').focus();
        announce('Hop Across. Press A to start.');
        last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    function close() { if (dlg.open) dlg.close(); }
    function stop() { cancelAnimationFrame(raf); raf = null; }
    function announce(m) { statusEl.textContent = ''; setTimeout(function () { statusEl.textContent = m; }, 30); }
    function renderList() {
        boardList.innerHTML = '';
        S.top.forEach(function (e) { var li = document.createElement('li'); li.textContent = e.n + ', ' + e.s + ' points'; boardList.appendChild(li); });
    }
    function togglePause() {
        if (!S || S.mode !== 'play') return;
        S.paused = !S.paused; pauseBtn.setAttribute('aria-pressed', String(S.paused)); pauseBtn.textContent = S.paused ? 'Resume' : 'Pause';
        announce(S.paused ? 'Paused.' : 'Resumed.'); last = performance.now();
    }

    // ---------- Input by mode ----------
    function input(k) {
        if (!S) return;
        if (S.mode === 'title' || S.mode === 'board') { if (k === 'a' || k === 'up') { newGame(); announce('Level 1, ' + LEVELS[0].name.toLowerCase() + '.'); } return; }
        if (S.mode === 'entry') { entryKey(k); return; }
        if (S.mode === 'banner') return;
        if (S.mode === 'play') { if (k === 'a') { if (S.paused) togglePause(); return; } if (!S.paused) move(k); }
    }

    function move(d) {
        if (S.dead) return;
        var nx = S.fx, ny = S.fy;
        if (d === 'up') ny--; else if (d === 'down') ny++; else if (d === 'left') nx--; else if (d === 'right') nx++; else return;
        if (ny > 11 || nx < -0.4 || nx > COLS - 0.6) return;
        var lane = laneAt(ny), onWater = lane && lane.kind !== 'road';
        S.fx = onWater ? nx : Math.min(COLS - 1, Math.max(0, Math.round(nx)));
        S.fy = ny; S.hop = 1;
        if (ny < S.maxRow) { S.maxRow = ny; S.score += 10; }
        if (ny === 0) reachTop();
    }
    function reachTop() {
        var slot = -1, best = 1.01;
        PONDS.forEach(function (c, i) { var d = Math.abs(S.fx - c); if (!S.homes[i] && d < best) { best = d; slot = i; } });
        if (slot === -1) { die(S.homes.some(Boolean) ? 'That pond is taken!' : 'Missed the pond!'); return; }
        S.homes[slot] = 1; S.score += 50;
        var filled = S.homes.filter(Boolean).length;
        if (S.homes.every(Boolean)) {
            S.score += 200; S.level++; S.homes = [0, 0, 0, 0, 0];
            startLevel(); S.mode = 'banner'; S.bannerT = 1.6;
            var L = LEVELS[S.level % 6]; announce('All five ponds filled! Level ' + (S.level + 1) + ', ' + L.name.toLowerCase() + '.');
        } else { respawn(); flash('HOME! ' + filled + '/5'); announce('Home safe! ' + filled + ' of 5 ponds. Fill all five to reach the next level.'); }
    }
    function flash(msg) { S.msg = msg; S.msgT = 1.1; }
    function die(why) {
        if (S.dead) return;
        S.dead = 0.9; S.lives--; S.deathAt = { x: S.fx, y: S.fy }; if (S.lives > 0) flash(why.toUpperCase());
        if (S.lives <= 0) {
            setTimeout(gameOver, 900);
            announce('Game over. You scored ' + S.score + '.');
        } else announce(why + ' ' + S.lives + (S.lives === 1 ? ' life' : ' lives') + ' left.');
    }
    function gameOver() {
        if (qualifies(S.score)) {
            S.mode = 'entry'; S.entry = { letters: ['A', 'A', 'A'], i: 0 };
            announce('New high score, ' + S.score + '! Enter three initials: up and down change the letter, right or A moves on. You can also type letters. Current letter A.');
        } else { S.mode = 'board'; S.newIdx = -1; announce('Top three: ' + S.top.map(function (e) { return e.n + ' ' + e.s; }).join(', ') + '. Press A to play again.'); }
    }
    var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    function entryKey(k) {
        var E = S.entry, c = ABC.indexOf(E.letters[E.i]);
        if (k === 'up') E.letters[E.i] = ABC[(c + 1) % 26];
        else if (k === 'down') E.letters[E.i] = ABC[(c + 25) % 26];
        else if (k === 'left' || k === 'back') E.i = Math.max(0, E.i - 1);
        else if (k === 'right' || k === 'a') { if (E.i < 2) E.i++; else return finishEntry(); }
        announce('Letter ' + (E.i + 1) + ': ' + E.letters[E.i]);
    }
    function typeLetter(ch) {
        var E = S.entry; E.letters[E.i] = ch;
        if (E.i < 2) { E.i++; announce(ch + '. Letter ' + (E.i + 1) + '.'); } else finishEntry();
    }
    function finishEntry() {
        var name = S.entry.letters.join(''), t = S.top.slice();
        t.push({ n: name, s: S.score }); t.sort(function (a, b) { return b.s - a.s; }); t = t.slice(0, 3);
        S.top = t; saveTop(t); renderList();
        S.newIdx = t.findIndex(function (e) { return e.n === name && e.s === S.score; });
        S.mode = 'board';
        announce('Saved, ' + name + '. Top three: ' + t.map(function (e) { return e.n + ' ' + e.s; }).join(', ') + '. Press A to play again.');
    }

    // ---------- Loop ----------
    function wrapX(x) { return ((x + 2) % SPAN + SPAN) % SPAN - 2; }
    function update(dt) {
        S.t += dt;
        if (S.msgT > 0) S.msgT -= dt;
        if (S.mode === 'banner') { S.bannerT -= dt; if (S.bannerT <= 0) S.mode = 'play'; }
        if ((S.mode === 'play' && !S.paused) || S.mode === 'title' || S.mode === 'banner') {
            S.lanes.forEach(function (l) { l.items.forEach(function (it) { it.x = wrapX(it.x + l.v * dt); }); });
        }
        if (S.mode !== 'play' || S.paused) return;
        if (S.hop) S.hop = Math.max(0, S.hop - dt * 8);
        if (S.dead) { S.dead -= dt; if (S.dead <= 0) { S.dead = 0; if (S.lives > 0) respawn(); else S.fy = -9; } return; }
        var lane = laneAt(S.fy); if (!lane) return;
        var hit = lane.items.some(function (it) { return S.fx + 0.7 > it.x && S.fx + 0.3 < it.x + it.len; });
        if (lane.kind === 'road') { if (hit) die('Watch the road!'); }
        else if (!hit) die('Splash!');
        else { S.fx += lane.v * dt; if (S.fx < -0.5 || S.fx > COLS - 0.5) die('Swept away!'); }
    }
    function loop(now) {
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        update(dt); draw();
        raf = requestAnimationFrame(loop);
    }

    // ---------- Draw ----------
    function draw() {
        var L = LEVELS[S.level % 6], P = L.pal, blink = Math.floor(S.t * 3) % 2;
        ctx.fillStyle = '#0B0E0C'; ctx.fillRect(0, 0, W, H);
        // HUD
        text('SCORE', 2, 2, '#9BA39C'); text(pad(S.score, 5), 24, 2, '#F5F0E7');
        var hi = Math.max(S.score, S.top.length ? S.top[0].s : 0);
        text('HI', 64, 2, '#9BA39C'); text(pad(hi, 5), 74, 2, '#F0C04A');
        // Pond row
        ctx.fillStyle = P.hedge; ctx.fillRect(0, GY, W, TILE);
        PONDS.forEach(function (c, i) {
            ctx.fillStyle = P.pond; ctx.fillRect(c * TILE + 1, GY + 1, TILE - 2, TILE - 1);
            if (S.homes[i]) {   // a resting frog on a lily pad: smaller and darker than the player
                var px = c * TILE, py = GY;
                ctx.fillStyle = P.pad; ctx.fillRect(px + 2, py + 2, 6, 7); ctx.fillRect(px + 1, py + 3, 8, 5);
                ctx.fillStyle = P.frogD; ctx.fillRect(px + 3, py + 4, 4, 3); ctx.fillRect(px + 3, py + 3, 1, 1); ctx.fillRect(px + 6, py + 3, 1, 1);
                ctx.fillStyle = '#F0C04A'; ctx.fillRect(px + 4, py + 1, 2, 1);   // a little gold star above
            } else if (Math.floor(S.t * 2) % 2 && S.mode === 'play') { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(c * TILE + 4, GY + 4, 2, 2); }
        });
        // Lanes
        for (var r = 1; r <= 11; r++) {
            var k = r === 11 ? 'G' : L.rows[r - 1], y = GY + r * TILE;
            if (k === 'G') {
                ctx.fillStyle = P.grass; ctx.fillRect(0, y, W, TILE);
                ctx.fillStyle = P.grass2; for (var gx = (r * 3) % 7; gx < W; gx += 7) { ctx.fillRect(gx, y + 3 + (gx % 3) * 2, 1, 2); }
            } else if (k === 'R') {
                ctx.fillStyle = P.road; ctx.fillRect(0, y, W, TILE);
                var below = r < 10 ? L.rows[r] : 'G';
                if (below === 'R') { ctx.fillStyle = P.line; for (var lx = 1; lx < W; lx += 8) ctx.fillRect(lx, y + TILE - 1, 4, 1); }
            } else {
                ctx.fillStyle = r % 2 ? P.water : P.water2; ctx.fillRect(0, y, W, TILE);
                ctx.fillStyle = 'rgba(255,255,255,.18)';
                var o = Math.floor(S.t * 6 * (r % 2 ? 1 : -1)) ;
                for (var wx = 0; wx < W + 12; wx += 12) ctx.fillRect(((wx + o + r * 5) % (W + 12) + W + 12) % (W + 12) - 6, y + 4, 3, 1);
            }
        }
        // Moving objects
        S.lanes.forEach(function (l) {
            var y = GY + l.row * TILE;
            l.items.forEach(function (it) {
                var x = Math.round(it.x * TILE);
                if (l.kind === 'road') car(x, y, it.len, P.cars[(it.col + l.row) % P.cars.length], l.v, P);
                else if (l.kind === 'log') log(x, y, it.len, P);
                else for (var p = 0; p < it.len; p++) lily(x + p * TILE, y, P);
            });
        });
        // Frog
        if (S.mode === 'play' || S.mode === 'banner') {
            if (S.dead > 0 && S.deathAt) {
                var a = S.dead / 0.9, cx = Math.round(S.deathAt.x * TILE) + 5, cy = GY + S.deathAt.y * TILE + 5, rad = Math.round((1 - a) * 6) + 1;
                ctx.fillStyle = '#FFFFFF';
                [[-rad, 0], [rad, 0], [0, -rad], [0, rad], [-rad + 1, -rad + 1], [rad - 1, rad - 1], [rad - 1, -rad + 1], [-rad + 1, rad - 1]].forEach(function (d) { ctx.fillRect(cx + d[0], cy + d[1], 1, 1); });
            } else if (S.fy >= 0) frogSprite(Math.round(S.fx * TILE), GY + S.fy * TILE, P, S.hop > 0.5);
        }
        // Bottom bar: lives and level
        var by = GY + GROWS * TILE + 4;
        for (var i = 0; i < Math.max(0, S.lives); i++) { ctx.fillStyle = P.frog; ctx.fillRect(2 + i * 7, by + 1, 5, 4); ctx.fillStyle = '#fff'; ctx.fillRect(3 + i * 7, by, 1, 1); ctx.fillRect(5 + i * 7, by, 1, 1); }
        var lv = 'LV' + (S.level + 1) + ' ' + L.name; text(lv, W - textW(lv) - 2, by, '#9BA39C');
        var pc = S.homes.filter(Boolean).length + '/5'; text(pc, 26, by, '#F0C04A');
        for (var q = 0; q < 5; q++) { ctx.fillStyle = S.homes[q] ? '#F0C04A' : '#3A423C'; ctx.fillRect(40 + q * 3, by + 1, 2, 3); }
        if (S.paused) text('PAUSED', 2, by + 9, '#F0C04A');

        if (S.mode === 'play' && S.msgT > 0 && S.msg) {
            var mw = textW(S.msg) + 6, mx = Math.round((W - mw) / 2), my = GY + 5 * TILE + 1;
            ctx.fillStyle = 'rgba(11,14,12,.85)'; ctx.fillRect(mx, my, mw, 9); text(S.msg, mx + 3, my + 2, '#F0C04A');
        }
        // Screens
        if (S.mode === 'title') panel(function (y) {
            center('HOP ACROSS', y, '#F0C04A', 2); y += 16;
            center('FILL ALL 5 PONDS', y, '#F5F0E7'); y += 7;
            center('TO LEVEL UP', y, '#F5F0E7'); y += 10;
            center('TOP 3', y, '#9BA39C'); y += 8;
            S.top.forEach(function (e, i) { center((i + 1) + ' ' + e.n + ' ' + pad(e.s, 5), y, '#F5F0E7'); y += 7; });
            y += 5; if (blink) center('PRESS A TO START', y, '#6BD04F');
        }, 84);
        if (S.mode === 'banner') panel(function (y) {
            center('LEVEL ' + (S.level + 1), y + 4, '#F0C04A', 2); center(L.name, y + 19, '#F5F0E7'); center('FILL ALL 5 PONDS', y + 28, '#9BA39C');
        }, 48);
        if (S.mode === 'entry') panel(function (y) {
            center('NEW HIGH SCORE!', y, blink ? '#F0C04A' : '#F5F0E7'); y += 9;
            center(pad(S.score, 5), y, '#F5F0E7', 2); y += 16;
            center('ENTER YOUR NAME', y, '#9BA39C'); y += 10;
            var x0 = Math.round(W / 2 - 17);
            S.entry.letters.forEach(function (ch, i) {
                var x = x0 + i * 13, on = i === S.entry.i;
                if (on) { text('^', x + 2, y - 7 + 0, '#6BD04F'); text('v', x + 2, y + 14, '#6BD04F'); }
                text(ch, x, y, on ? '#FFFFFF' : '#F5F0E7', 2);
                ctx.fillStyle = on && blink ? '#6BD04F' : '#4A524C'; ctx.fillRect(x - 1, y + 12, 9, 1);
            });
            y += 22; center('A: NEXT  </>: MOVE', y, '#9BA39C');
        }, 78);
        if (S.mode === 'board') panel(function (y) {
            center('GAME OVER', y, '#F25F5C', 2); y += 16;
            center('TOP 3', y, '#9BA39C'); y += 9;
            S.top.forEach(function (e, i) {
                var col = i === S.newIdx ? (blink ? '#F0C04A' : '#FFFFFF') : '#F5F0E7';
                center((i + 1) + '  ' + e.n + '  ' + pad(e.s, 5), y, col); y += 8;
            });
            y += 4; center('YOU ' + pad(S.score, 5), y, '#9BA39C'); y += 11;
            if (blink) center('A TO PLAY AGAIN', y, '#6BD04F');
        });
    }
    function panel(fn, h) {
        h = h || 76; var y = Math.round(GY + (GROWS * TILE - h) / 2);
        ctx.fillStyle = 'rgba(11,14,12,.88)'; ctx.fillRect(6, y, W - 12, h);
        ctx.fillStyle = '#34593D'; ctx.fillRect(6, y, W - 12, 1); ctx.fillRect(6, y + h - 1, W - 12, 1); ctx.fillRect(6, y, 1, h); ctx.fillRect(W - 7, y, 1, h);
        fn(y + 6);
    }

    // ---------- Cabinet styles ----------
    var css = document.createElement('style');
    css.textContent =
        '.hx{padding:0;border:0;background:transparent;width:min(24rem,calc(100vw - 1.25rem));max-height:calc(100dvh - 1rem);overflow:auto}' +
        '.hx::backdrop{background:rgba(20,28,22,.7)}' +
        '.hx-cab{position:relative;background:linear-gradient(#3D6646,#284530);border-radius:22px 22px 14px 14px;padding:.75rem .85rem 1rem;box-shadow:inset 6px 0 0 #8C735A,inset -6px 0 0 #8C735A,0 30px 60px rgba(0,0,0,.45)}' +
        '.hx-marquee{background:#E0D1B7;border-radius:12px 12px 4px 4px;padding:.45rem .5rem;box-shadow:inset 0 -3px 0 #C9B790}' +
        '.hx-marquee canvas{display:block;width:100%;height:auto;image-rendering:pixelated}' +
        '.hx-bezel{margin-top:.6rem;background:#111;border-radius:10px;padding:.55rem;box-shadow:inset 0 0 0 2px #000,inset 0 0 18px rgba(0,0,0,.9)}' +
        '.hx-screen{position:relative;border-radius:6px;overflow:hidden;line-height:0}' +
        '.hx-screen::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(rgba(0,0,0,.18) 0 1px,transparent 1px 3px);mix-blend-mode:multiply}' +
        '.hx-game{width:100%;height:auto;display:block;image-rendering:pixelated;touch-action:none;outline:none}' +
        '.hx-panel{display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-top:.8rem;padding:.7rem .8rem;background:#284530;border-radius:10px;box-shadow:inset 0 2px 0 rgba(0,0,0,.25)}' +
        '.hx-pad{display:grid;grid-template-columns:repeat(3,44px);grid-template-rows:repeat(2,44px);gap:4px}' +
        '.hx-pad button{border-radius:10px;border:0;background:#1B2E20;color:#E0D1B7;font-size:1rem;cursor:pointer;box-shadow:inset 0 -3px 0 #0E1A12}' +
        '.hx-pad [data-k=up]{grid-column:2}.hx-pad [data-k=left]{grid-column:1;grid-row:2}.hx-pad [data-k=down]{grid-column:2;grid-row:2}.hx-pad [data-k=right]{grid-column:3;grid-row:2}' +
        '.hx-btns{display:flex;flex-direction:column;align-items:center;gap:.55rem}' +
        '.hx-a{width:58px;height:58px;border-radius:50%;border:0;background:#C9503F;color:#F5F0E7;font:700 1.1rem/1 monospace;cursor:pointer;box-shadow:inset 0 -5px 0 #8E3328,0 2px 0 rgba(0,0,0,.3)}' +
        '.hx-small{display:flex;gap:.35rem}' +
        '.hx-small button{min-height:32px;padding:0 .6rem;border-radius:999px;border:1px solid rgba(224,209,183,.45);background:none;color:#E0D1B7;font:inherit;font-size:.75rem;cursor:pointer}' +
        '.hx button:active{transform:translateY(1px)}' +
        '.hx button:focus-visible{outline:3px solid #F0C04A;outline-offset:2px}' +
        '@media (hover:hover) and (pointer:fine){.hx-pad button:hover{background:#22392A}.hx-small button:hover{background:rgba(224,209,183,.12)}}' +
        '@media (forced-colors:active){.hx-pad button,.hx-a,.hx-small button{border:1px solid ButtonText}}';
    document.head.appendChild(css);

    window.openFrogGame = open;
})();
