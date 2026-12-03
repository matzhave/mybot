/* Zeichnet die stilisierte Vorschau-Figur als SVG.
   Bewusst eine Illustration und kein Fotorealismus: Sie zeigt, wie Optionen wirken. */
(function (global) {
  'use strict';

  var uid = 0;

  var SKIN = { s1: '#f7dfcf', s2: '#eec7a8', s3: '#d9a882', s4: '#b57f58', s5: '#855739', s6: '#5a3823' };
  var HAIR = { black: '#1e1b1c', brown: '#4b3024', chestnut: '#7c4b2c', blonde: '#d8b677', red: '#a9472c', silver: '#c8ccd2', rose: '#d68fa3' };
  var EYES = { brown: '#6a4127', hazel: '#8b6b3b', green: '#4f7e5b', blue: '#4b80b1', grey: '#7d8b95', amber: '#b9792b' };

  function rgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    var x = rgb(a), y = rgb(b);
    var c = x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); });
    return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }
  function r(n) { return Math.round(n * 10) / 10; }

  var TYPES = {
    fem:   { rx: 0, jaw: 0,    neck: 19, sw: 86,  ww: 60, hip: 16, brow: 2.6, mw: 15,   scoop: 58 },
    andro: { rx: 1, jaw: 0.04, neck: 22, sw: 96,  ww: 68, hip: 8,  brow: 3.2, mw: 15.5, scoop: 46 },
    masc:  { rx: 2, jaw: 0.08, neck: 26, sw: 108, ww: 78, hip: 3,  brow: 4,   mw: 16,   scoop: 38 }
  };
  var BUILDS = {
    slim:   { s: 0.94, w: 0.9,  n: -1.5 },
    mid:    { s: 1,    w: 1,    n: 0 },
    strong: { s: 1.08, w: 1.13, n: 2.5 }
  };

  function render(cfg, opts) {
    opts = opts || {};
    var id = 'fig' + (++uid);
    var cx = 200, cy = 160, ry = 72;
    var f = cfg.face;
    var T = TYPES[cfg.type] || TYPES.fem;
    var B = BUILDS[cfg.build] || BUILDS.mid;

    var rx = 46 + f.width * 0.15 + T.rx;
    var jw = rx * (0.46 + (f.jaw / 100) * 0.36 + T.jaw);
    var es = 0.8 + (f.eyeSize / 100) * 0.4;
    var ex = Math.min(20 + (f.eyeGap / 100) * 10, rx - 11 * es - 6);
    var nl = 14 + (f.nose / 100) * 16;
    var lf = 0.6 + (f.lips / 100) * 0.9;

    var skin = SKIN[cfg.skin] || SKIN.s2;
    var skinD = mix(skin, '#5a2d1a', 0.18);
    var skinDD = mix(skin, '#3d1c10', 0.38);
    var hair = HAIR[cfg.hairColor] || HAIR.brown;
    var hairL = mix(hair, '#ffffff', 0.28);
    var brow = mix(hair, '#2a1c16', 0.5);
    var lash = mix(hair, '#16100e', 0.75);
    var eye = EYES[cfg.eyeColor] || EYES.brown;
    var lip = mix(skin, '#b3475a', 0.5);
    var lipD = mix(skin, '#8f3145', 0.6);
    var cloth = opts.cloth || '#2c333b';
    var clothD = mix(cloth, '#000000', 0.45);
    var clothL = mix(cloth, '#ffffff', 0.2);
    var accent = opts.accent || '#b4552e';

    var nw = T.neck + B.n, sw = T.sw * B.s, ww = T.ww * B.w, hw = ww + T.hip;
    var sy = 284;
    var c = cfg.chest || 0;
    var ht = cy - ry - 9;
    var style = cfg.hairStyle;
    var out = [];

    /* --- Haare hinter dem Kopf --- */
    if (style === 'bob') {
      out.push('<path fill="' + hair + '" d="M' + r(cx - rx - 8) + ' ' + (cy - 24) +
        ' L' + r(cx - rx - 13) + ' ' + (cy + ry - 8) + ' Q' + r(cx - rx - 8) + ' ' + (cy + ry + 9) + ' ' + r(cx - rx + 14) + ' ' + (cy + ry + 3) +
        ' L' + r(cx + rx - 14) + ' ' + (cy + ry + 3) + ' Q' + r(cx + rx + 8) + ' ' + (cy + ry + 9) + ' ' + r(cx + rx + 13) + ' ' + (cy + ry - 8) +
        ' L' + r(cx + rx + 8) + ' ' + (cy - 24) + ' Z"/>');
    }
    if (style === 'long') {
      out.push('<path fill="' + mix(hair, '#000000', 0.12) + '" d="M' + r(cx - rx - 8) + ' ' + (cy - 24) +
        ' C' + r(cx - rx - 22) + ' ' + (cy + 60) + ' ' + r(cx - rx - 26) + ' ' + (cy + 140) + ' ' + r(cx - rx - 14) + ' ' + (cy + ry + 112) +
        ' Q' + r(cx - rx + 4) + ' ' + (cy + ry + 122) + ' ' + r(cx - rx + 24) + ' ' + (cy + ry + 104) +
        ' L' + r(cx + rx - 24) + ' ' + (cy + ry + 104) +
        ' Q' + r(cx + rx - 4) + ' ' + (cy + ry + 122) + ' ' + r(cx + rx + 14) + ' ' + (cy + ry + 112) +
        ' C' + r(cx + rx + 26) + ' ' + (cy + 140) + ' ' + r(cx + rx + 22) + ' ' + (cy + 60) + ' ' + r(cx + rx + 8) + ' ' + (cy - 24) + ' Z"/>');
    }
    if (style === 'bun') {
      out.push('<circle cx="' + cx + '" cy="' + (ht - 9) + '" r="22" fill="' + hair + '"/>');
      out.push('<path d="M' + (cx - 12) + ' ' + (ht - 20) + ' Q' + cx + ' ' + (ht - 30) + ' ' + (cx + 12) + ' ' + (ht - 20) + '" fill="none" stroke="' + hairL + '" stroke-opacity=".45" stroke-width="2.5" stroke-linecap="round"/>');
    }

    /* --- Hals und Dekolleté --- */
    out.push('<ellipse cx="' + cx + '" cy="272" rx="' + r(nw + 24) + '" ry="32" fill="' + skin + '"/>');
    out.push('<path fill="' + skin + '" d="M' + r(cx - nw) + ' ' + (cy + ry - 20) + ' L' + r(cx - nw - 4) + ' 266 L' + r(cx + nw + 4) + ' 266 L' + r(cx + nw) + ' ' + (cy + ry - 20) + ' Z"/>');
    out.push('<path fill="' + skinDD + '" fill-opacity=".3" d="M' + r(cx - nw) + ' ' + (cy + ry - 20) + ' L' + r(cx + nw) + ' ' + (cy + ry - 20) + ' L' + r(cx + nw) + ' ' + (cy + ry + 3) + ' Q' + cx + ' ' + (cy + ry + 24) + ' ' + r(cx - nw) + ' ' + (cy + ry + 3) + ' Z"/>');
    /* Naht des Kopfmoduls: zeigt, dass es ein Roboter ist */
    out.push('<path d="M' + r(cx - nw - 1.5) + ' 247 Q' + cx + ' 252 ' + r(cx + nw + 1.5) + ' 247" fill="none" stroke="' + skinDD + '" stroke-opacity=".5" stroke-width="1.2"/>');

    /* --- Oberteil --- */
    var neckY = 258;
    out.push('<path fill="' + cloth + '" d="M' + r(cx - nw - 9) + ' ' + neckY +
      ' Q' + r(cx - sw * 0.55) + ' 262 ' + r(cx - sw) + ' ' + sy +
      ' Q' + r(cx - sw - 17) + ' ' + (sy + 8) + ' ' + r(cx - sw - 19) + ' ' + (sy + 50) +
      ' L' + r(cx - sw - 23) + ' 520 L' + r(cx + sw + 23) + ' 520' +
      ' L' + r(cx + sw + 19) + ' ' + (sy + 50) +
      ' Q' + r(cx + sw + 17) + ' ' + (sy + 8) + ' ' + r(cx + sw) + ' ' + sy +
      ' Q' + r(cx + sw * 0.55) + ' 262 ' + r(cx + nw + 9) + ' ' + neckY +
      ' Q' + cx + ' ' + (neckY + T.scoop) + ' ' + r(cx - nw - 9) + ' ' + neckY + ' Z"/>');
    out.push('<path d="M' + r(cx - nw - 9) + ' ' + neckY + ' Q' + cx + ' ' + (neckY + T.scoop) + ' ' + r(cx + nw + 9) + ' ' + neckY + '" fill="none" stroke="' + clothL + '" stroke-width="2.4" stroke-linecap="round"/>');

    /* Trennlinie Arm / Rumpf */
    var ax = sw - 15, ay = sy + 64;
    [-1, 1].forEach(function (s) {
      out.push('<path d="M' + r(cx + s * ax) + ' ' + ay +
        ' Q' + r(cx + s * (ax - 5 + c * 2.2)) + ' ' + (ay + 52) + ' ' + r(cx + s * ww) + ' 452' +
        ' Q' + r(cx + s * (ww - 1)) + ' 490 ' + r(cx + s * hw) + ' 520" fill="none" stroke="' + clothD + '" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>');
      /* Schulternaht */
      out.push('<path d="M' + r(cx + s * (sw - 5)) + ' ' + (sy + 5) + ' Q' + r(cx + s * (sw + 5)) + ' ' + (sy + 30) + ' ' + r(cx + s * (sw - 3)) + ' ' + (sy + 58) + '" fill="none" stroke="' + clothL + '" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>');
    });

    /* Oberweite: nur als weiche Schattenlinie im Stoff */
    if (c > 0) {
      var bx = 27 + c * 2.5, by = sy + 70 + c * 4, br = 17 + c * 5.5;
      [-1, 1].forEach(function (s) {
        out.push('<path d="M' + r(cx + s * (bx + br)) + ' ' + (by - 4) + ' Q' + r(cx + s * bx) + ' ' + r(by + br * 0.95) + ' ' + r(cx + s * (bx - br * 0.9)) + ' ' + (by - 2) + '" fill="none" stroke="' + clothD + '" stroke-opacity="' + (0.34 + c * 0.06) + '" stroke-width="1.8" stroke-linecap="round"/>');
      });
    }

    /* Statuslicht */
    out.push('<circle cx="' + cx + '" cy="' + (sy + 128) + '" r="7.5" fill="' + accent + '" fill-opacity=".22"/>');
    out.push('<circle cx="' + cx + '" cy="' + (sy + 128) + '" r="3.2" fill="' + accent + '"/>');

    /* --- Lange Haare vor den Schultern --- */
    if (style === 'long') {
      [-1, 1].forEach(function (s) {
        out.push('<path fill="' + hair + '" d="M' + r(cx + s * (rx + 6)) + ' ' + (cy - 12) +
          ' C' + r(cx + s * (rx + 19)) + ' ' + (cy + 50) + ' ' + r(cx + s * (rx + 21)) + ' ' + (cy + 120) + ' ' + r(cx + s * (rx + 9)) + ' ' + (cy + ry + 106) +
          ' Q' + r(cx + s * (rx - 2)) + ' ' + (cy + ry + 112) + ' ' + r(cx + s * (rx - 13)) + ' ' + (cy + ry + 98) +
          ' C' + r(cx + s * (rx - 5)) + ' ' + (cy + 120) + ' ' + r(cx + s * (rx - 3)) + ' ' + (cy + 60) + ' ' + r(cx + s * (rx - 6)) + ' ' + (cy + 10) + ' Z"/>');
      });
    }

    /* --- Ohren und Kopf --- */
    [-1, 1].forEach(function (s) {
      out.push('<ellipse cx="' + r(cx + s * (rx + 1)) + '" cy="' + (cy + 5) + '" rx="7" ry="13" fill="' + skinD + '"/>');
    });
    out.push('<path fill="' + skin + '" d="M' + cx + ' ' + (cy - ry) +
      ' C' + r(cx + rx * 0.75) + ' ' + (cy - ry) + ' ' + r(cx + rx) + ' ' + r(cy - ry * 0.55) + ' ' + r(cx + rx) + ' ' + (cy - 8) +
      ' C' + r(cx + rx) + ' ' + r(cy + ry * 0.28) + ' ' + r(cx + jw + (rx - jw) * 0.5) + ' ' + r(cy + ry * 0.45) + ' ' + r(cx + jw) + ' ' + r(cy + ry * 0.62) +
      ' C' + r(cx + jw * 0.8) + ' ' + r(cy + ry * 0.86) + ' ' + r(cx + jw * 0.42) + ' ' + (cy + ry) + ' ' + cx + ' ' + (cy + ry) +
      ' C' + r(cx - jw * 0.42) + ' ' + (cy + ry) + ' ' + r(cx - jw * 0.8) + ' ' + r(cy + ry * 0.86) + ' ' + r(cx - jw) + ' ' + r(cy + ry * 0.62) +
      ' C' + r(cx - jw - (rx - jw) * 0.5) + ' ' + r(cy + ry * 0.45) + ' ' + r(cx - rx) + ' ' + r(cy + ry * 0.28) + ' ' + r(cx - rx) + ' ' + (cy - 8) +
      ' C' + r(cx - rx) + ' ' + r(cy - ry * 0.55) + ' ' + r(cx - rx * 0.75) + ' ' + (cy - ry) + ' ' + cx + ' ' + (cy - ry) + ' Z"/>');

    /* Wangen */
    [-1, 1].forEach(function (s) {
      out.push('<ellipse cx="' + r(cx + s * rx * 0.58) + '" cy="' + (cy + 30) + '" rx="13" ry="8" fill="#e8806f" fill-opacity=".13"/>');
    });

    /* Sommersprossen */
    if (cfg.freckles) {
      var fr = mix(skin, '#7a4326', 0.55);
      var dots = [[-26, 22], [-19, 27], [-31, 29], [-22, 33], [-13, 24], [26, 22], [19, 27], [31, 29], [22, 33], [13, 24], [-5, 20], [5, 21]];
      dots.forEach(function (d) {
        out.push('<circle cx="' + (cx + d[0]) + '" cy="' + (cy + d[1]) + '" r="1.25" fill="' + fr + '" fill-opacity=".7"/>');
      });
    }

    /* --- Augen --- */
    var ey = cy + 4;
    [-1, 1].forEach(function (s, i) {
      var x = cx + s * ex;
      var almond = 'M' + r(x - 11 * es) + ' ' + ey + ' Q' + r(x) + ' ' + r(ey - 11 * es) + ' ' + r(x + 11 * es) + ' ' + ey + ' Q' + r(x) + ' ' + r(ey + 8 * es) + ' ' + r(x - 11 * es) + ' ' + ey + ' Z';
      var clip = id + 'e' + i;
      out.push('<clipPath id="' + clip + '"><path d="' + almond + '"/></clipPath>');
      out.push('<path d="' + almond + '" fill="#fbf7f2"/>');
      out.push('<g clip-path="url(#' + clip + ')">' +
        '<circle cx="' + r(x) + '" cy="' + r(ey - 0.6) + '" r="' + r(5.1 * es) + '" fill="' + eye + '"/>' +
        '<circle cx="' + r(x) + '" cy="' + r(ey - 0.6) + '" r="' + r(2.2 * es) + '" fill="#17120f"/>' +
        '<circle cx="' + r(x + 1.7) + '" cy="' + r(ey - 2.4) + '" r="1.15" fill="#ffffff" fill-opacity=".9"/>' +
        '</g>');
      /* Oberlid, außen leicht verlängert */
      var outer = x + s * 11 * es, inner = x - s * 11 * es;
      out.push('<path d="M' + r(inner) + ' ' + ey + ' Q' + r(x) + ' ' + r(ey - 11 * es) + ' ' + r(outer) + ' ' + ey + '" fill="none" stroke="' + lash + '" stroke-width="' + (cfg.type === 'masc' ? 1.7 : 2.3) + '" stroke-linecap="round" stroke-linejoin="round"/>');
      /* Braue */
      var by2 = ey - 12 * es - 5;
      out.push('<path d="M' + r(x - s * 11) + ' ' + r(by2 + 2.5) + ' Q' + r(x + s * 2) + ' ' + r(by2 - 4) + ' ' + r(x + s * 13) + ' ' + r(by2 + 1) + '" fill="none" stroke="' + brow + '" stroke-width="' + T.brow + '" stroke-linecap="round"/>');
    });

    /* --- Nase --- */
    var ny = cy + nl + 6;
    out.push('<path d="M' + (cx + 2.5) + ' ' + (ey + 7) + ' Q' + (cx + 5.5) + ' ' + r(ny - 9) + ' ' + (cx + 4.5) + ' ' + r(ny - 2) + '" fill="none" stroke="' + skinDD + '" stroke-opacity=".22" stroke-width="1.6" stroke-linecap="round"/>');
    out.push('<path d="M' + (cx - 6) + ' ' + r(ny) + ' Q' + cx + ' ' + r(ny + 5) + ' ' + (cx + 6) + ' ' + r(ny) + '" fill="none" stroke="' + skinDD + '" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>');

    /* --- Mund --- */
    var my = ny + 16, mw = T.mw;
    out.push('<path fill="' + lipD + '" d="M' + (cx - mw) + ' ' + r(my) +
      ' Q' + r(cx - mw * 0.5) + ' ' + r(my - 4.2 * lf) + ' ' + cx + ' ' + r(my - 1.8 * lf) +
      ' Q' + r(cx + mw * 0.5) + ' ' + r(my - 4.2 * lf) + ' ' + (cx + mw) + ' ' + r(my) +
      ' Q' + cx + ' ' + r(my + 1.6) + ' ' + (cx - mw) + ' ' + r(my) + ' Z"/>');
    out.push('<path fill="' + lip + '" d="M' + (cx - mw) + ' ' + r(my) +
      ' Q' + cx + ' ' + r(my + 8 * lf) + ' ' + (cx + mw) + ' ' + r(my) +
      ' Q' + cx + ' ' + r(my + 1.6) + ' ' + (cx - mw) + ' ' + r(my) + ' Z"/>');

    /* --- Deckhaar --- */
    if (style !== 'none') {
      var sideY = style === 'short' ? cy - 8 : cy + 6;
      out.push('<path fill="' + hair + '" d="M' + r(cx - rx - 5) + ' ' + sideY +
        ' C' + r(cx - rx - 10) + ' ' + r(cy - ry * 0.85) + ' ' + r(cx - rx * 0.55) + ' ' + ht + ' ' + cx + ' ' + ht +
        ' C' + r(cx + rx * 0.55) + ' ' + ht + ' ' + r(cx + rx + 10) + ' ' + r(cy - ry * 0.85) + ' ' + r(cx + rx + 5) + ' ' + sideY +
        ' L' + r(cx + rx - 1) + ' ' + (sideY - 8) +
        ' C' + r(cx + rx - 3) + ' ' + r(cy - ry * 0.42) + ' ' + r(cx + rx * 0.5) + ' ' + r(cy - ry * 0.66) + ' ' + r(cx + rx * 0.18) + ' ' + r(cy - ry * 0.6) +
        ' C' + r(cx - rx * 0.25) + ' ' + r(cy - ry * 0.74) + ' ' + r(cx - rx + 6) + ' ' + r(cy - ry * 0.5) + ' ' + r(cx - rx + 1) + ' ' + (sideY - 8) + ' Z"/>');
      out.push('<path d="M' + r(cx - rx * 0.55) + ' ' + r(cy - ry * 0.93) + ' Q' + r(cx - rx * 0.1) + ' ' + (ht + 5) + ' ' + r(cx + rx * 0.4) + ' ' + r(cy - ry * 0.96) + '" fill="none" stroke="' + hairL + '" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>');
    }

    /* --- Rahmen für die Foto-Vorlage --- */
    if (opts.photoFrame) {
      out.push('<rect x="' + r(cx - rx - 22) + '" y="' + (cy - ry - 26) + '" width="' + r((rx + 22) * 2) + '" height="' + (ry * 2 + 44) + '" rx="22" fill="' + accent + '" fill-opacity=".06" stroke="' + accent + '" stroke-width="2" stroke-dasharray="7 7"/>');
    }

    var body = out.join('');
    var label = opts.label ? ' role="img" aria-label="' + opts.label + '"' : ' aria-hidden="true"';

    if (opts.crop === 'head') {
      return '<svg viewBox="' + (cx - 96) + ' ' + (cy - 112) + ' 192 208" xmlns="http://www.w3.org/2000/svg"' + label + '>' + body + '</svg>';
    }
    var h = Math.max(155, Math.min(195, cfg.height || 170));
    var scale = 0.86 + ((h - 155) / 40) * 0.14;
    return '<svg viewBox="40 40 320 480" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax meet"' + label + '>' +
      '<g transform="translate(200 520) scale(' + r(scale * 100) / 100 + ') translate(-200 -520)">' + body + '</g></svg>';
  }

  global.Figure = { render: render, SKIN: SKIN, HAIR: HAIR, EYES: EYES };
})(window);
