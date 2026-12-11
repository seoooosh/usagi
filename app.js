(function () {
  'use strict';
  var DESIGN_W = 402, DESIGN_H = 874, DEFAULT_TEXT = '우라!';
  var vp = document.getElementById('viewport');
  var stage = document.getElementById('stage');
  var img = document.getElementById('tama');
  var lcd = document.getElementById('lcdText');
  var measure = document.getElementById('lcdMeasure');
  var input = document.getElementById('input');
  var btnT = document.getElementById('btnTranslate');
  var btnR = document.getElementById('btnReset');
  var btnE = document.getElementById('btnEgg');
  var btnE2 = document.getElementById('btnEgg2');
  var btnE3 = document.getElementById('btnEgg3');
  var eggCanvas = document.getElementById('lcdEgg');
  var lcdBox = lcd.parentNode;
  var currentText = DEFAULT_TEXT;            // LCD에 최종적으로 보여야 할 문장 (이스터 에그 후 복구용)

  /* ---------- 화면 맞춤 (비율 고정) ---------- */
  function fit() {
    var w = document.documentElement.clientWidth || window.innerWidth;
    var h = window.innerHeight;
    var s = w / DESIGN_W;
    if (w > 560) s = Math.min(s, Math.max(h / DESIGN_H, .9), 1.4);   // 태블릿·데스크톱
    var sw = DESIGN_W * s;
    vp.style.width = sw + 'px';
    vp.style.height = (DESIGN_H * s) + 'px';
    stage.style.transform = 'scale(' + s + ')';
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 120); });

  /* ---------- 이미지 로딩 오류 대비 ---------- */
  function imgFail() { stage.classList.add('img-failed'); }
  img.addEventListener('error', imgFail);
  if (img.complete && img.naturalWidth === 0) imgFail();

  /* ---------- LCD 글자 크기: 실제 영역에 들어가는지 측정 ---------- */
  var BOX_W = 152, BOX_H = 148, MAX_FS = 40, MIN_FS = 11;
  function fits() { return measure.scrollWidth <= BOX_W + .5 && measure.offsetHeight <= BOX_H + .5; }
  function bestSize(text) {
    measure.textContent = text;
    measure.classList.remove('breakable');
    var lo = MIN_FS, hi = MAX_FS, best = 0;
    while (lo <= hi) {                       // 이진 탐색으로 들어가는 가장 큰 크기
      var mid = (lo + hi) >> 1;
      measure.style.fontSize = mid + 'px';
      if (fits()) { best = mid; lo = mid + 1; } else hi = mid - 1;
    }
    var breakable = false;
    if (best < 26) {                          // 한 단어가 너무 길어 작아지면 글자 단위 줄바꿈과 비교
      measure.classList.add('breakable');
      var alt = 0;
      for (var f = MAX_FS; f >= 8; f--) { measure.style.fontSize = f + 'px'; if (fits()) { alt = f; break; } }
      if (alt >= best + 6 || !best) { best = alt || 8; breakable = true; }
      measure.classList.remove('breakable');
    }
    return { size: best, breakable: breakable };
  }
  function applySize(text) {
    var r = bestSize(text);
    lcd.style.fontSize = r.size + 'px';
    lcd.classList.toggle('breakable', r.breakable);
  }


  /* ---------- 도트 글씨 렌더러 (Unifont 16px 비트맵 한글) ----------
     16px 비트맵 글꼴을 1:1로 찍고 가로 1도트 굵게 처리 → 도트 크기(3.5~1.5px)를 문장 길이에 맞춰 고름.
     줄바꿈·크기는 최종 문장 기준으로 먼저 정하고, 타이핑 중에는 글자만 늘어남 */
  var pix = document.getElementById('lcdPix'), pctx = pix.getContext('2d');
  var AREA_W = 152, AREA_H = 148, FPX = 16, LH = 18;
  var DOTS = [3.5, 3, 2.5, 2.25, 2, 1.75, 1.5];
  var COLS = 43, ROWS = 42, DOT = 3.5;
  var off = document.createElement('canvas');
  var octx = off.getContext('2d', { willReadFrequently: true });
  var FONT = '16px "UsaPix", monospace';
  var INK = [52, 60, 26];
  var pixLayout = null;
  function useDot(d) {
    DOT = d; COLS = Math.floor(AREA_W / d); ROWS = Math.floor(AREA_H / d);
    off.width = COLS + 2; off.height = ROWS;
    pix.width = COLS; pix.height = ROWS;
    pix.style.width = (COLS * d) + 'px'; pix.style.height = (ROWS * d) + 'px';
    pix.style.left = ((188 - COLS * d) / 2) + 'px'; pix.style.top = ((184 - ROWS * d) / 2) + 'px';
  }
  function widthOf(chars, s, e) { octx.font = FONT; return Math.round(octx.measureText(chars.slice(s, e).join('')).width) + 1; }
  function layoutFor(chars, cols, rows, allowBreak) {
    var maxW = cols - 1, words = [], i = 0, n = chars.length;
    while (i < n) { if (chars[i] === ' ' || chars[i] === '\n') { i++; continue; } var s = i; while (i < n && chars[i] !== ' ' && chars[i] !== '\n') i++; words.push([s, i]); }
    var lines = [], cur = null;
    for (var w = 0; w < words.length; w++) {
      var ws = words[w][0], we = words[w][1];
      if (cur && widthOf(chars, cur[0], we) <= maxW) { cur[1] = we; continue; }
      if (cur) lines.push(cur);
      if (widthOf(chars, ws, we) <= maxW) { cur = [ws, we]; continue; }
      if (!allowBreak) return null;
      var ps = ws;                                    // 긴 단어는 글자 단위로 나눔
      for (var k = ws + 1; k <= we; k++) {
        if (widthOf(chars, ps, k) > maxW) {
          var cut = k - 1;
          while (cut > ps + 1 && /[!?~…,.]/.test(chars[cut])) cut--;   // 문장부호가 줄 맨 앞에 오지 않게
          lines.push([ps, cut]); ps = cut;
        }
      }
      cur = [ps, we];
    }
    if (cur) lines.push(cur);
    if (lines.length * LH - (LH - FPX) > rows) return null;
    return { lines: lines, chars: chars };
  }
  function pixPrepare(text) {
    var chars = Array.from(text), best = null, i;
    for (i = 0; i < DOTS.length && !best; i++) {                  // 1) 단어 단위 줄바꿈으로 가장 큰 도트
      useDot(DOTS[i]); best = layoutFor(chars, COLS, ROWS, false); if (best) best.dot = DOTS[i];
    }
    if (!best || best.dot <= 2) {                                 // 2) 너무 작아지면 글자 단위 줄바꿈과 비교
      for (i = 0; i < DOTS.length; i++) {
        useDot(DOTS[i]); var alt = layoutFor(chars, COLS, ROWS, true);
        if (alt) { alt.dot = DOTS[i]; if (!best || alt.dot >= best.dot + 0.75) best = alt; break; }
      }
    }
    if (!best) { useDot(DOTS[DOTS.length - 1]); best = layoutFor(chars, COLS, ROWS, true) || { lines: [], chars: chars }; best.dot = DOT; }
    useDot(best.dot);
    pixLayout = best;
  }
  function pixRender(count) {
    var L = pixLayout; if (!L) return;
    octx.clearRect(0, 0, off.width, off.height);
    octx.font = FONT; octx.textBaseline = 'alphabetic'; octx.textAlign = 'left'; octx.fillStyle = '#000';
    var total = L.lines.length * LH - (LH - FPX);
    var y0 = Math.floor((ROWS - total) / 2);
    L.lines.forEach(function (ln, idx) {
      var full = widthOf(L.chars, ln[0], ln[1]);
      var x = Math.floor((COLS - full) / 2), e = Math.min(ln[1], count);
      if (e > ln[0]) octx.fillText(L.chars.slice(ln[0], e).join(''), x, y0 + idx * LH + 14);   // Unifont 기준선 = 14px
    });
    var W = off.width, src = octx.getImageData(0, 0, W, ROWS).data;
    var out = pctx.createImageData(COLS, ROWS), d = out.data;
    function raw(x, y) { return x >= 0 && y >= 0 && x < W && y < ROWS && src[(y * W + x) * 4 + 3] >= 128; }
    function on(x, y) { return raw(x, y) || raw(x - 1, y); }        // 가로 1도트 굵게
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
      var p = (y * COLS + x) * 4;
      if (on(x, y)) { d[p] = INK[0]; d[p + 1] = INK[1]; d[p + 2] = INK[2]; d[p + 3] = 255; }
      else if (on(x - 1, y - 1)) { d[p] = INK[0]; d[p + 1] = INK[1]; d[p + 2] = INK[2]; d[p + 3] = 34; }   // LCD 잔상
    }
    pctx.putImageData(out, 0, 0);
  }

  /* ---------- 타이핑 애니메이션 (충돌 방지 토큰) ---------- */
  var runId = 0, timer = null, busy = false, lastKey = null, lastOut = null;
  function stopTyping() { runId++; if (timer) { clearTimeout(timer); timer = null; } setBusy(false); }
  function setBusy(b) { busy = b; btnT.setAttribute('aria-busy', b ? 'true' : 'false'); }
  function typeOut(text, done) {
    stopTyping();
    var my = ++runId, chars = Array.from(text), i = 0;
    currentText = text;
    applySize(text);                          // 최종 문장 기준으로 크기를 먼저 고정 → 출력 중 흔들림 없음
    lcd.textContent = '';
    pixPrepare(text); pixRender(0);
    setBusy(true);
    (function step() {
      if (my !== runId) return;
      i++;
      lcd.textContent = chars.slice(0, i).join('');
      pixRender(i);
      if (i >= chars.length) { timer = null; setBusy(false); if (done) done(); return; }
      var c = chars[i - 1];
      timer = setTimeout(step, /[!?…~.]/.test(c) ? 110 : (c === ' ' ? 60 : 85));
    })();
  }
  function showStatic(text) { stopTyping(); currentText = text; applySize(text); lcd.textContent = text; pixPrepare(text); pixRender(Infinity); }

  /* ---------- 이스터 에그 (01 푸딩 댄스 / 02 요술봉) ---------- */
  function stopEgg() {                        // 번역·초기화가 우선: 복구 없이 즉시 중단
    if (!LcdEggs.isPlaying()) return;
    LcdEggs.stopAll();
    lcdBox.classList.remove('egg-on');
  }
  function playEgg(dance) {
    if (LcdEggs.isPlaying()) return;          // 재생 중 중복 터치 방지
    stopTyping();                             // 출력 중이었다면 멈추고, 끝나면 완성된 문장으로 복구
    var restore = currentText;
    lcdBox.classList.add('egg-on');
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    dance.play(eggCanvas, function () {
      lcdBox.classList.remove('egg-on');
      showStatic(restore);
    });
  }
  btnE.addEventListener('click', function () { playEgg(LcdEggs.pudding); });
  btnE2.addEventListener('click', function () { playEgg(LcdEggs.wand); });
  btnE3.addEventListener('click', function () { playEgg(LcdEggs.tree); });

  /* ---------- 버튼 ---------- */
  function doTranslate() {
    stopEgg();
    if (busy) return;                          // 번역·출력 중 중복 클릭 방지
    var key = input.value.trim();
    var res = UsagiEngine.translate(input.value, { fresh: key !== lastKey, avoid: key === lastKey ? lastOut : null });
    lastKey = key; lastOut = res.text;
    lcd.parentNode.setAttribute('aria-label', '우사기어: ' + res.text + ' (' + res.emotion + ')');
    typeOut(res.text);
  }
  function doReset() {
    stopEgg();
    stopTyping();
    input.value = ''; lastKey = null; lastOut = null;
    showStatic(DEFAULT_TEXT);
    lcd.parentNode.removeAttribute('aria-label');
  }

  /* ---------- 예시 문장 칩: 누르면 입력하고 바로 번역 ---------- */
  var EXAMPLES = ['왜? 왜?', '이것 봐!', '배고파', '야호! 신난다!', '으악!!', '알겠어!', '뭐라는 거야?', '그렇구나',
    '오늘 기분 최고!', '가보자고!', '전국 다 돌아다녀!', '러스크', '생일 축하해!', 'ㅋㅋㅋㅋ 아 개웃겨', '하... 집 가고 싶다..',
    '오늘 마라탕 먹으러 갈까?', '교수님 진짜 짜증 나', '와 이거 개맛있다'];
  var exBox = document.getElementById('examples');
  EXAMPLES.forEach(function (s) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = s;
    b.addEventListener('click', function () {
      stopEgg(); stopTyping();                 // 진행 중인 출력·애니메이션보다 우선
      input.value = s;
      doTranslate();
    });
    exBox.appendChild(b);
  });
  btnT.addEventListener('click', doTranslate);
  btnR.addEventListener('click', doReset);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault(); doTranslate();
    }
  });
  // iOS Safari에서 :active 눌림 효과 활성화
  [btnT, btnR, btnE, btnE2, btnE3].forEach(function (b) {
    b.addEventListener('touchstart', function () { b.classList.add('pressed'); }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (ev) { b.addEventListener(ev, function () { b.classList.remove('pressed'); }, { passive: true }); });
  });

  function init() { showStatic(DEFAULT_TEXT); }
  // 캔버스에서만 쓰는 도트 글꼴은 직접 불러온 뒤 첫 화면을 그림
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.ready, document.fonts.load('16px "UsaPix"', '우라!')]).then(init, init);
  } else init();
  window.addEventListener('load', function () { if (!busy) applySize(lcd.textContent || DEFAULT_TEXT); });
})();
