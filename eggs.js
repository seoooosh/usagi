/* 이스터 에그 — 다마고치 파란 버튼 LCD 픽셀 애니메이션 (사용자 제공 스프라이트) */
var LcdEggs = (function () {
  'use strict';
  var FPS = 10, BW = 336, BH = 320, INK = '#343c1c';  // 캔버스 내부 해상도 = LCD 168×160의 2배
  var active = null;                                  // 한 번에 하나만 재생

  function makeDance(o) {
    var TW = Math.round(o.cw * o.scale), TH = Math.round(o.ch * o.scale);
    var TS = o.split ? Math.round(o.split * o.scale) : TH;
    var DX = Math.round((BW - TW) / 2) + (o.offsetX || 0), DY = BH - TH - (o.bottomPad || 4);
    var tiles = null, ready = false, waiters = [];
    var canvas, ctx, timer = null, frame = 0, onDone = null, playing = false;

    /* 각 칸을 LCD 해상도로 미리 축소하고 알파를 이진화 → 번짐 없는 도트 */
    (function prepare() {
      var img = new Image();
      img.onload = function () {
        tiles = [];
        for (var i = 0; i < 8; i++) {
          var c = document.createElement('canvas'); c.width = TW; c.height = TH;
          var x = c.getContext('2d');
          if (o.prescaled) {                              // 이미 LCD 해상도·팔레트로 변환된 칸
            x.imageSmoothingEnabled = false; x.drawImage(img, i * TW, 0, TW, TH, 0, 0, TW, TH); tiles.push(c); continue;
          }
          x.imageSmoothingEnabled = true;
          try { x.imageSmoothingQuality = 'high'; } catch (e) {}
          x.drawImage(img, i * o.cw, 0, o.cw, o.ch, 0, 0, TW, TH);
          try {                                         // file://로 열면 캔버스 보안 제한 → 이진화만 생략
            var d = x.getImageData(0, 0, TW, TH), p = d.data;
            for (var k = 3; k < p.length; k += 4) p[k] = p[k] > 100 ? 255 : 0;
            x.putImageData(d, 0, 0);
          } catch (err) {}
          tiles.push(c);
        }
        ready = true; waiters.splice(0).forEach(function (f) { f(); });
      };
      img.src = o.src;
    })();

    var api = {
      // 윗부분(머리·몸)
      top: function (i, ox, oy) { ctx.drawImage(tiles[i], 0, 0, TW, TS, DX + ox, DY + oy, TW, TS); },
      // 아랫부분: 위쪽 줄일수록 더 밀려 탱글탱글
      bottom: function (i, shear) {
        var h = TH - TS;
        for (var r = 0; r < h; r += 2) {
          var off = Math.round(shear * 3 * (1 - r / h));
          ctx.drawImage(tiles[i], 0, TS + r, TW, 2, DX + off, DY + TS + r, TW, 2);
        }
        return Math.round(shear * 3);
      },
      whole: function (i, ox, oy) { ctx.drawImage(tiles[i], DX + ox, DY + oy); },
      // 스프라이트 좌표 → 캔버스 좌표
      map: function (tx, ty) { return [DX + tx * o.scale, DY + ty * o.scale]; },
      block: function (x, y, s) { ctx.fillStyle = INK; ctx.fillRect(Math.round(x), Math.round(y), s, s); },
      sparkle: function (x, y) { ctx.fillStyle = INK; [[0,0],[-6,0],[6,0],[0,-6],[0,6]].forEach(function (d) { ctx.fillRect(x + d[0], y + d[1], 6, 6); }); }
    };

    function stop(callDone) {
      if (timer) { clearInterval(timer); timer = null; }
      var was = playing; playing = false;
      if (active === self) active = null;
      if (canvas) canvas.style.visibility = 'hidden';
      var cb = onDone; onDone = null;
      if (was && callDone && cb) cb();
    }
    function draw(f) { ctx.clearRect(0, 0, BW, BH); o.script(api, f); }
    function start() {
      if (!playing) return;
      canvas.style.visibility = 'visible';
      draw(frame);
      timer = setInterval(function () {
        frame++;
        if (frame >= o.total) { stop(true); return; }
        draw(frame);
      }, 1000 / FPS);
    }
    function play(cnv, done) {
      if (active) return false;                         // 다른 에그 재생 중이면 무시
      canvas = cnv;
      if (canvas.width !== BW) { canvas.width = BW; canvas.height = BH; }
      ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
      onDone = done; playing = true; frame = 0; active = self;
      if (ready) start(); else waiters.push(start);
      return true;
    }
    var self = { play: play, stop: stop, isPlaying: function () { return playing; },
      _draw: function (c, f) { canvas = c; c.width = BW; c.height = BH; ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; draw(f); },
      _ready: function () { return ready; }, total: o.total };
    return self;
  }

  /* 01 — 푸딩 댄스: 원본 도트 ≈10.5px × 0.72 = LCD 내부 약 7.6px */
  var JIGGLE = [-2, -1, 1, 2, 1, -1];
  var pudding = makeDance({
    src: 'assets/sprites/pudding-dance.png', cw: 280, ch: 430, split: 310, scale: 0.72, total: 40,
    script: function (g, f) {
      var SPIN = [0, 1, 2, 3, 5, 6];
      if (f < 4) { if (f % 2 === 1) g.bottom(0, 0); return; }                 // 푸딩 깜빡이며 등장
      if (f <= 8) { var drop = [-240, -130, -40, -6, 0][f - 4]; g.bottom(0, f === 7 ? 1 : 0); g.top(0, 0, drop); return; }
      if (f <= 35) { var k = f - 9, i = SPIN[k % 6], t = g.bottom(i, JIGGLE[k % 6]); g.top(i, t, (k % 2) ? -4 : 0); return; }
      var e = f - 36, t2 = g.bottom(7, [1, -1, 0, 0][e]); g.top(7, t2, 0);
      if (e % 2 === 0) { g.sparkle(40, 48); g.sparkle(290, 70); } else { g.sparkle(56, 96); g.sparkle(276, 34); }
    }
  });

  /* 02 — 요술봉 휘두르기: 원본 도트 ≈8.5px × 0.89 = 약 7.6px (01과 같은 도트 크기)
     원본 그림의 지팡이는 지우고, 손을 축으로 도트 지팡이를 다시 그려 휘두름 */
  var PX = 7;                                               // 도트 한 칸(캔버스 기준)
  var HAND = [52, 262];                                     // 스프라이트 안 손 위치
  var WAND_LEN = 7;                                         // 지팡이 길이(도트)
  // 각도(도): 90 아래, 180 왼쪽, 270 위. 손목 스냅처럼 끊어지는 프레임
  var SWING = [125, 150, 185, 215, 235, 210, 170, 135];      // 몸 바깥쪽(왼쪽)으로만 휘두름
  var FLOURISH = [235, 150, 235, 150];                         // 마지막 빠른 휘두르기
  function wandTip(g, ang, oy) {
    var p = g.map(HAND[0], HAND[1]), r = ang * Math.PI / 180;
    return [p[0] + Math.cos(r) * WAND_LEN * PX, p[1] + oy + Math.sin(r) * WAND_LEN * PX];
  }
  function drawWand(g, ang, oy) {
    var p = g.map(HAND[0], HAND[1]), r = ang * Math.PI / 180;
    var bx = Math.round(p[0] / PX) * PX, by = Math.round((p[1] + oy) / PX) * PX;
    for (var k = 1; k <= WAND_LEN; k++) {                   // 격자에 맞춘 계단식 막대
      var x = Math.round((bx + Math.cos(r) * k * PX) / PX) * PX;
      var y = Math.round((by + Math.sin(r) * k * PX) / PX) * PX;
      g.block(x, y, PX);
    }
    var t = [Math.round((bx + Math.cos(r) * (WAND_LEN + 1) * PX) / PX) * PX, Math.round((by + Math.sin(r) * (WAND_LEN + 1) * PX) / PX) * PX];
    g.block(t[0], t[1], PX); g.block(t[0] - PX, t[1], PX); g.block(t[0] + PX, t[1], PX); g.block(t[0], t[1] - PX, PX); g.block(t[0], t[1] + PX, PX); // 별 끝
  }
  function trail(g, ang, age, oy) {                         // 지나간 자리에 남는 반짝이
    var t = wandTip(g, ang, oy), x = t[0], y = t[1] + age * 6;
    if (age === 1) { g.block(x, y, PX); g.block(x - PX, y, PX); g.block(x + PX, y, PX); g.block(x, y - PX, PX); g.block(x, y + PX, PX); }
    else g.block(x, y, PX);
  }
  function angleAt(f) {
    if (f < 8) return 125;
    if (f < 32) return SWING[(f - 8) % SWING.length];
    if (f < 36) return FLOURISH[f - 32];
    return 225;
  }
  var wand = makeDance({
    src: 'assets/sprites/wand.png', cw: 340, ch: 350, scale: 0.89, total: 40, bottomPad: 4, offsetX: 14,   // 지팡이가 LCD 밖으로 잘리지 않게 살짝 오른쪽
    script: function (g, f) {
      if (f < 4) { if (f % 2 === 1) { g.whole(0, 0, 0); drawWand(g, 125, 0); } return; }   // 깜빡이며 등장
      var oy = 0, tile = 0;
      if (f < 8) oy = [-8, 0, -4, 0][f - 4];                                             // 통통 준비
      else if (f < 32) { var a = angleAt(f); oy = a >= 210 ? -6 : 0; tile = (a >= 215) ? 1 : 0; }  // 올려칠 때 몸도 살짝 돌아감
      else if (f < 36) { oy = -8; tile = 1; }
      else { tile = 7; oy = [-12, -4, 0, 0][f - 36]; }
      var ang = angleAt(f);
      if (f >= 9 && f < 36) { trail(g, angleAt(f - 2), 2, oy); trail(g, angleAt(f - 1), 1, oy); }
      g.whole(tile, 0, oy);
      drawWand(g, ang, oy);
      if (f >= 32 && f < 36 && f % 2 === 0) { g.sparkle(60, 40); g.sparkle(280, 60); }
      if (f >= 37) { var t = wandTip(g, ang, oy); g.sparkle(t[0] + 14, t[1] - 10); }
    }
  });

  /* 03 — 트리 빙글빙글 & 대시: 원본 도트 ≈8.5px × 0.89 (01·02와 같은 도트 크기)
     색이 있는 원본을 미리 LCD 3톤(외곽선·몸통·볼)으로 변환해 둔 247×300 칸 */
  var tree = makeDance({
    src: 'assets/sprites/tree.png', cw: 247, ch: 300, scale: 1, prescaled: true, total: 40, bottomPad: 4,
    script: function (g, f) {
      var SPIN = [0, 1, 2, 3, 4];                                            // 정면 → ¾ → 옆 → 뒤 → 뒤(흔들)
      if (f < 4) { if (f % 2 === 1) g.whole(0, 0, 0); return; }               // 깜빡이며 등장
      if (f < 24) { var k = f - 4; g.whole(SPIN[k % 5], 0, (k % 2) ? -4 : 0); return; }   // 빙글빙글
      if (f < 28) { g.whole(5, [0, 50, 130, 260][f - 24], 0); return; }       // 오른쪽으로 슝 퇴장
      if (f === 28) return;                                                   // 잠깐 빈 화면
      if (f < 32) { g.whole(7, [90, 60, 45][f - 29], 0); return; }            // 오른쪽에서 빼꼼
      if (f < 35) { g.whole(6, [180, 80, 20][f - 32], 0); return; }           // 다시 슝 들어옴
      g.whole(6, 0, [-10, 0, -6, 0, 0][f - 35]);                              // '!' 하고 통통
    }
  });

  return { pudding: pudding, wand: wand, tree: tree, isPlaying: function () { return !!active; }, stopAll: function () { if (active) active.stop(false); } };
})();
var PuddingDance = LcdEggs.pudding;
