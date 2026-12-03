/* Konfigurator-Prototyp. Kein Backend: Zustand und Warteliste liegen nur im Browser. */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var LS_KEY = 'rc_config_v1';
  var WL_KEY = 'rc_waitlist_v1';

  /* Beispielpreise – werden erst nach Hersteller-Angeboten festgelegt. */
  var PRICE = {
    base: 24900, mobile: 3500, faceCustom: 1900, facePhoto: 3400,
    warmth: 1500, touch: 900, wig: 290, mask: 1200, intim: 2900, deposit: 199,
    ai: { core: 29, plus: 59 }, premiumVoice: 7, extraLang: 9,
    skills: { fun: 9, fit: 12, learn: 12, home: 9, house: 0 }, care: 49
  };

  var PRESETS = {
    nova: { width: 40, jaw: 30, eyeSize: 70, eyeGap: 50, nose: 35, lips: 65 },
    mira: { width: 75, jaw: 60, eyeSize: 45, eyeGap: 35, nose: 55, lips: 55 },
    elin: { width: 20, jaw: 10, eyeSize: 85, eyeGap: 70, nose: 20, lips: 35 },
    kaia: { width: 90, jaw: 85, eyeSize: 30, eyeGap: 55, nose: 70, lips: 90 },
    ines: { width: 50, jaw: 45, eyeSize: 55, eyeGap: 15, nose: 90, lips: 25 },
    sol:  { width: 30, jaw: 75, eyeSize: 60, eyeGap: 80, nose: 45, lips: 50 }
  };
  var PRESET_NAMES = { nova: 'Nova', mira: 'Mira', elin: 'Elin', kaia: 'Kaia', ines: 'Ines', sol: 'Sol' };

  var LANGS = ['en', 'de', 'ja', 'es', 'fr', 'it', 'zh', 'ko'];
  var LANG_NAMES = { de: 'Deutsch', en: 'English', ja: '日本語', es: 'Español', fr: 'Français', it: 'Italiano', zh: '中文', ko: '한국어' };
  var TRAITS = ['humor', 'calm', 'curious', 'caring', 'direct', 'playful', 'thoughtful', 'adventurous'];
  var SKILLS = ['fun', 'fit', 'learn', 'home', 'house'];
  var VOICES = { warm: { pitch: 1, rate: 0.95 }, clear: { pitch: 1.15, rate: 1 }, deep: { pitch: 0.7, rate: 0.92 }, bright: { pitch: 1.35, rate: 1.08 } };
  var HAIR_STYLES = ['short', 'bob', 'long', 'bun', 'none'];
  var COUNTRIES = ['us', 'jp', 'de', 'eu', 'other'];
  var FACE_KEYS = ['width', 'jaw', 'eyeSize', 'eyeGap', 'nose', 'lips'];
  var LAST_STEP = 6;

  var browserLang = (navigator.language || 'en').toLowerCase().indexOf('de') === 0 ? 'de' : 'en';

  function defaults() {
    return {
      store: 'home', ageOk: false, lang: browserLang, step: 0,
      name: '', type: 'fem', height: 168, build: 'mid', chest: 1, base: 'stand',
      faceMode: 'catalog', preset: 'nova',
      face: { width: 50, jaw: 40, eyeSize: 55, eyeGap: 50, nose: 45, lips: 55 },
      photoWho: 'self', photoConfirm: false,
      hairStyle: 'long', hairColor: 'brown', eyeColor: 'brown', skin: 's2', freckles: false,
      voice: 'warm', premiumVoice: false, lang1: browserLang, extraLangs: [],
      traits: ['humor', 'caring'],
      ai: 'core', skills: [], care: false,
      warmth: false, touch: false, intim: false, extraWigs: 0, extraMasks: 0
    };
  }

  function load() {
    var d = defaults();
    try {
      var s = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      if (s && typeof s === 'object') {
        Object.keys(d).forEach(function (k) {
          if (s[k] !== undefined && typeof s[k] === typeof d[k]) d[k] = s[k];
        });
        d.face = Object.assign(defaults().face, s.face || {});
      }
    } catch (e) { /* beschädigter Speicher: mit Standardwerten starten */ }
    if (!window.I18N[d.lang]) d.lang = 'en';
    if (d.store === 'private' && !d.ageOk) d.store = 'home';
    d.type = 'fem'; /* zum Start nur feminine Modelle */
    d.step = Math.max(0, Math.min(LAST_STEP, d.step | 0));
    return d;
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* privater Modus */ }
  }

  var state = load();
  var ui = { ageGate: false, photoUrl: null, wlEmail: '', wlCountry: 'us', wlConsent: false, wlDone: false, wlError: false, wlBusy: false, wlFail: '', wlRemote: false, wlMail: true, confirm: '' };

  /* ---------- Helfer ---------- */
  function t(key) {
    var v = window.I18N[state.lang][key];
    return v === undefined ? key : v;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    var de = state.lang === 'de';
    return new Intl.NumberFormat(de ? 'de-DE' : 'en-US', { style: 'currency', currency: de ? 'EUR' : 'USD', maximumFractionDigits: 0 }).format(n);
  }
  function plus(n) { return '+ ' + money(n); }
  function perMonth(n) { return money(n) + ' ' + t('per_month'); }
  function heightLabel(cm) {
    if (state.lang === 'de') return cm + ' cm';
    var inches = Math.round(cm / 2.54);
    return Math.floor(inches / 12) + '′' + (inches % 12) + '″ · ' + cm + ' cm';
  }
  function accent() { return state.store === 'private' ? '#7a3f6c' : '#b4552e'; }
  function faceParams() {
    if (state.faceMode === 'custom') return state.face;
    if (state.faceMode === 'photo') return PRESETS.sol;
    return PRESETS[state.preset] || PRESETS.nova;
  }
  function figureCfg(face) {
    return {
      type: state.type, height: state.height, build: state.build, chest: state.chest,
      face: face || faceParams(), hairStyle: state.hairStyle, hairColor: state.hairColor,
      eyeColor: state.eyeColor, skin: state.skin, freckles: state.freckles
    };
  }

  /* ---------- Preise ---------- */
  function lineItems() {
    var once = [{ label: t('base_robot'), price: PRICE.base }];
    if (state.base === 'mobile') once.push({ label: t('base_mobile'), price: PRICE.mobile });
    if (state.faceMode === 'custom') once.push({ label: t('spec_face') + ': ' + t('fm_custom'), price: PRICE.faceCustom });
    if (state.faceMode === 'photo') once.push({ label: t('spec_face') + ': ' + t('fm_photo'), price: PRICE.facePhoto });
    if (state.warmth) once.push({ label: t('warmth'), price: PRICE.warmth });
    if (state.touch) once.push({ label: t('touch'), price: PRICE.touch });
    if (state.store === 'private' && state.intim) once.push({ label: t('intim'), price: PRICE.intim });
    if (state.extraWigs) once.push({ label: state.extraWigs + ' × ' + t('wig_unit'), price: state.extraWigs * PRICE.wig });
    if (state.extraMasks) once.push({ label: state.extraMasks + ' × ' + t('mask_unit'), price: state.extraMasks * PRICE.mask });

    var monthly = [{ label: t('ai') + ' ' + t('ai_' + state.ai), price: PRICE.ai[state.ai] }];
    if (state.premiumVoice) monthly.push({ label: t('premiumVoice'), price: PRICE.premiumVoice });
    if (state.extraLangs.length) monthly.push({ label: state.extraLangs.length + ' × ' + t('extra_lang_unit'), price: state.extraLangs.length * PRICE.extraLang });
    state.skills.forEach(function (s) {
      monthly.push({ label: t('skill_' + s), price: PRICE.skills[s], note: s === 'house' ? t('reserved') : '' });
    });
    if (state.care) monthly.push({ label: t('care'), price: PRICE.care });

    var sum = function (a) { return a.reduce(function (n, i) { return n + i.price; }, 0); };
    return { once: once, monthly: monthly, onceTotal: sum(once), monthlyTotal: sum(monthly) };
  }

  /* ---------- Bausteine ---------- */
  function field(title, inner, note) {
    return '<section class="field"><h3>' + title + '</h3>' + inner + (note ? '<p class="note">' + note + '</p>' : '') + '</section>';
  }
  function chip(key, val, label, on, extra) {
    return '<button type="button" class="chip' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" data-act="set" data-key="' + key + '" data-val="' + val + '" data-fid="' + key + ':' + val + '">' + label + (extra || '') + '</button>';
  }
  function card(key, val, title, desc, price, on, disabled) {
    return '<button type="button" class="card' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '"' + (disabled ? ' disabled' : '') +
      ' data-act="set" data-key="' + key + '" data-val="' + val + '" data-fid="' + key + ':' + val + '">' +
      '<span class="card-t">' + title + '</span>' +
      (desc ? '<span class="card-d">' + desc + '</span>' : '') +
      (price ? '<span class="card-p">' + price + '</span>' : '') + '</button>';
  }
  function swatch(key, val, color, label, on) {
    return '<button type="button" class="swatch' + (on ? ' is-on' : '') + '" style="--c:' + color + '" aria-pressed="' + on + '" aria-label="' + label + '" title="' + label + '" data-act="set" data-key="' + key + '" data-val="' + val + '" data-fid="' + key + ':' + val + '"></button>';
  }
  function row(act, key, val, title, desc, price, on) {
    return '<button type="button" class="row' + (on ? ' is-on' : '') + '" role="switch" aria-checked="' + on + '" data-act="' + act + '" data-key="' + key + '" data-val="' + (val || '') + '" data-fid="' + act + ':' + key + ':' + (val || '') + '">' +
      '<span class="tick" aria-hidden="true"></span>' +
      '<span class="row-main"><span class="row-t">' + title + '</span>' + (desc ? '<span class="row-d">' + desc + '</span>' : '') + '</span>' +
      '<span class="row-p">' + price + '</span></button>';
  }
  function stepper(key, title, unit, max) {
    var n = state[key];
    return '<div class="row row-static"><span class="row-main"><span class="row-t">' + title + '</span><span class="row-d">' + money(unit) + ' ' + t('each') + '</span></span>' +
      '<span class="stepper">' +
      '<button type="button" data-act="dec" data-key="' + key + '" data-fid="dec:' + key + '" aria-label="' + title + ' −"' + (n <= 0 ? ' disabled' : '') + '>−</button>' +
      '<output aria-live="polite">' + n + '</output>' +
      '<button type="button" data-act="inc" data-key="' + key + '" data-max="' + max + '" data-fid="inc:' + key + '" aria-label="' + title + ' +"' + (n >= max ? ' disabled' : '') + '>+</button>' +
      '</span></div>';
  }

  /* ---------- Schritte ---------- */
  function step0() {
    var types = '<div class="cards cards-3">' +
      card('type', 'fem', t('type_fem'), t('type_fem_d'), '', true) +
      card('type', 'masc', t('type_masc'), t('later'), '', false, true) +
      card('type', 'andro', t('type_andro'), t('later'), '', false, true) + '</div>';

    var height = '<label class="slider"><span class="slider-h"><span class="sr">' + t('height') + '</span><output data-out="height">' + heightLabel(state.height) + '</output></span>' +
      '<input type="range" min="155" max="190" step="1" value="' + state.height + '" data-range="height" data-fid="range:height" aria-label="' + t('height') + '"></label>';

    var builds = '<div class="chips">' + ['slim', 'mid', 'strong'].map(function (b) {
      return chip('build', b, t('build_' + b), state.build === b);
    }).join('') + '</div>';

    var chest = '<div class="chips">' + t('chest_opts').map(function (label, i) {
      return '<button type="button" class="chip' + (state.chest === i ? ' is-on' : '') + '" aria-pressed="' + (state.chest === i) + '" data-act="set" data-num="1" data-key="chest" data-val="' + i + '" data-fid="chest:' + i + '">' + label + '</button>';
    }).join('') + '</div>';

    var base = '<div class="cards cards-2">' +
      card('base', 'stand', t('base_stand'), t('base_stand_d'), t('included'), state.base === 'stand') +
      card('base', 'mobile', t('base_mobile'), t('base_mobile_d'), plus(PRICE.mobile), state.base === 'mobile') + '</div>';

    return field(t('type'), types) + field(t('height'), height, t('height_note')) + field(t('build'), builds) + field(t('chest'), chest) + field(t('base'), base);
  }

  function step1() {
    var modes = '<div class="cards cards-3">' +
      card('faceMode', 'catalog', t('fm_catalog'), t('fm_catalog_d'), t('included'), state.faceMode === 'catalog') +
      card('faceMode', 'custom', t('fm_custom'), t('fm_custom_d'), plus(PRICE.faceCustom), state.faceMode === 'custom') +
      card('faceMode', 'photo', t('fm_photo'), t('fm_photo_d'), plus(PRICE.facePhoto), state.faceMode === 'photo') + '</div>';
    var html = '<section class="field">' + modes + '</section>';

    if (state.faceMode === 'catalog') {
      var faces = '<div class="faces">' + Object.keys(PRESETS).map(function (p) {
        var on = state.preset === p;
        return '<button type="button" class="face' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" data-act="set" data-key="preset" data-val="' + p + '" data-fid="preset:' + p + '">' +
          window.Figure.render(figureCfg(PRESETS[p]), { crop: 'head', accent: accent() }) +
          '<span>' + PRESET_NAMES[p] + '</span></button>';
      }).join('') + '</div>';
      html += field(t('catalog'), faces);
    }

    if (state.faceMode === 'custom') {
      var sliders = '<div class="sliders">' + FACE_KEYS.map(function (k) {
        return '<label class="slider"><span class="slider-h"><span>' + t('f_' + k) + '</span></span>' +
          '<input type="range" min="0" max="100" step="1" value="' + state.face[k] + '" data-face="' + k + '" data-fid="face:' + k + '"></label>';
      }).join('') + '</div>';
      html += field(t('custom'), sliders, t('custom_note'));
    }

    if (state.faceMode === 'photo') {
      var who = '<div class="chips">' + chip('photoWho', 'self', t('photo_self'), state.photoWho === 'self') + chip('photoWho', 'other', t('photo_other'), state.photoWho === 'other') + '</div>';
      var steps = '<ol class="flow">' + t('photo_steps_' + state.photoWho).map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' +
        '<p class="rule">' + t('photo_rules') + '</p>';
      var pick = '<div class="photo">' +
        (ui.photoUrl ? '<img src="' + ui.photoUrl + '" alt="">' : '<span class="photo-ph" aria-hidden="true"></span>') +
        '<div><label class="btn btn-ghost file">' + (ui.photoUrl ? t('photo_change') : t('photo_pick')) +
        '<input type="file" accept="image/*" data-file="photo" class="sr"></label>' +
        '<p class="note">' + t('photo_local') + '</p></div></div>' +
        '<label class="check"><input type="checkbox" data-check="photoConfirm"' + (state.photoConfirm ? ' checked' : '') + ' data-fid="check:photoConfirm"><span>' + t('photo_confirm_' + state.photoWho) + '</span></label>';
      html += field(t('photo_who'), who) + field(t('photo_how'), steps) + field(t('fm_photo'), pick);
    }
    return html;
  }

  function step2() {
    var styles = '<div class="chips">' + HAIR_STYLES.map(function (s) { return chip('hairStyle', s, t('hair_' + s), state.hairStyle === s); }).join('') + '</div>';
    var F = window.Figure;
    var hair = '<div class="swatches">' + Object.keys(F.HAIR).map(function (k) { return swatch('hairColor', k, F.HAIR[k], t('hc_' + k), state.hairColor === k); }).join('') + '</div>';
    var eyes = '<div class="swatches">' + Object.keys(F.EYES).map(function (k) { return swatch('eyeColor', k, F.EYES[k], t('ec_' + k), state.eyeColor === k); }).join('') + '</div>';
    var skin = '<div class="swatches">' + Object.keys(F.SKIN).map(function (k, i) { return swatch('skin', k, F.SKIN[k], t('skin_n') + ' ' + (i + 1), state.skin === k); }).join('') + '</div>' +
      '<div class="rows">' + row('toggle', 'freckles', '', t('freckles'), t('freckles_d'), t('included'), state.freckles) + '</div>';
    return field(t('hairStyle'), styles) + field(t('hairColor'), hair, state.hairStyle === 'none' ? '' : t('hc_' + state.hairColor)) +
      field(t('eyeColor'), eyes, t('ec_' + state.eyeColor)) + field(t('skin'), skin);
  }

  function step3() {
    var name = '<input class="input" type="text" maxlength="24" autocomplete="off" placeholder="' + t('name_ph') + '" value="' + esc(state.name) + '" data-text="name" data-fid="text:name" aria-label="' + t('name') + '">';
    var voices = '<div class="chips">' + Object.keys(VOICES).map(function (v) { return chip('voice', v, t('voice_' + v), state.voice === v); }).join('') +
      ('speechSynthesis' in window ? '<button type="button" class="btn btn-ghost btn-sm" data-act="listen" data-fid="listen">▶ ' + t('listen') + '</button>' : '') + '</div>' +
      '<div class="rows">' + row('toggle', 'premiumVoice', '', t('premiumVoice'), t('premiumVoice_d'), perMonth(PRICE.premiumVoice), state.premiumVoice) + '</div>';
    var lang1 = '<select class="input" data-select="lang1" data-fid="select:lang1" aria-label="' + t('lang1') + '">' + LANGS.map(function (l) {
      return '<option value="' + l + '"' + (state.lang1 === l ? ' selected' : '') + '>' + LANG_NAMES[l] + '</option>';
    }).join('') + '</select>';
    var extra = '<div class="chips">' + LANGS.filter(function (l) { return l !== state.lang1; }).map(function (l) {
      var on = state.extraLangs.indexOf(l) > -1;
      return '<button type="button" class="chip' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" data-act="togglein" data-key="extraLangs" data-val="' + l + '" data-fid="extraLangs:' + l + '">' + LANG_NAMES[l] + '</button>';
    }).join('') + '</div>';
    var traits = '<div class="chips">' + TRAITS.map(function (tr) {
      var on = state.traits.indexOf(tr) > -1;
      var full = !on && state.traits.length >= 4;
      return '<button type="button" class="chip' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '"' + (full ? ' disabled' : '') + ' data-act="togglein" data-key="traits" data-val="' + tr + '" data-fid="traits:' + tr + '">' + t('trait_' + tr) + '</button>';
    }).join('') + '</div>';
    return field(t('name'), name) + field(t('voice'), voices) + field(t('lang1'), lang1, t('included')) +
      field(t('extraLangs'), extra, perMonth(PRICE.extraLang) + ' ' + t('per_lang')) + field(t('traits'), traits);
  }

  function step4() {
    var ai = '<div class="cards cards-2">' +
      card('ai', 'core', t('ai_core'), t('ai_core_d'), perMonth(PRICE.ai.core), state.ai === 'core') +
      card('ai', 'plus', t('ai_plus'), t('ai_plus_d'), perMonth(PRICE.ai.plus), state.ai === 'plus') + '</div>';
    var skills = '<div class="rows">' + SKILLS.map(function (s) {
      var price = s === 'house' ? t('reserve_free') : perMonth(PRICE.skills[s]);
      return row('togglein', 'skills', s, t('skill_' + s), t('skill_' + s + '_d'), price, state.skills.indexOf(s) > -1);
    }).join('') + '</div>';
    var care = '<div class="rows">' + row('toggle', 'care', '', t('care'), t('care_d'), perMonth(PRICE.care), state.care) + '</div>';
    return field(t('ai'), ai) + field(t('skills'), skills) + field(t('service'), care);
  }

  function step5() {
    var mods = '<div class="rows">' +
      row('toggle', 'warmth', '', t('warmth'), t('warmth_d'), plus(PRICE.warmth), state.warmth) +
      row('toggle', 'touch', '', t('touch'), t('touch_d'), plus(PRICE.touch), state.touch) +
      (state.store === 'private' ? row('toggle', 'intim', '', t('intim'), t('intim_d'), plus(PRICE.intim), state.intim) : '') +
      '</div>';
    var acc = '<div class="rows">' + stepper('extraWigs', t('extraWigs'), PRICE.wig, 3) + stepper('extraMasks', t('extraMasks'), PRICE.mask, 2) + '</div>';
    return field(t('modules'), mods, state.store === 'private' ? t('intim_note') : '') + field(t('accessories'), acc);
  }

  function step6() {
    var li = lineItems();
    var faceLabel = state.faceMode === 'catalog' ? PRESET_NAMES[state.preset] : t('fm_' + state.faceMode);
    var langs = [state.lang1].concat(state.extraLangs).map(function (l) { return LANG_NAMES[l]; }).join(', ');
    var specs = [
      [t('type'), t('type_' + state.type)],
      [t('height'), heightLabel(state.height)],
      [t('build'), t('build_' + state.build)],
      [t('chest'), t('chest_opts')[state.chest]],
      [t('base'), t('base_' + state.base)],
      [t('spec_face'), faceLabel],
      [t('spec_hair'), state.hairStyle === 'none' ? t('hair_none') : t('hair_' + state.hairStyle) + ', ' + t('hc_' + state.hairColor)],
      [t('spec_eyes'), t('ec_' + state.eyeColor)],
      [t('voice'), t('voice_' + state.voice)],
      [t('spec_langs'), langs],
      [t('spec_traits'), state.traits.map(function (x) { return t('trait_' + x); }).join(', ') || '–']
    ];
    var specHtml = '<dl class="specs">' + specs.map(function (s) { return '<div><dt>' + s[0] + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '</dl>';

    var list = function (items, total, monthly) {
      return '<ul class="lines">' + items.map(function (i) {
        var p = i.note ? i.note : (monthly ? perMonth(i.price) : money(i.price));
        return '<li><span>' + i.label + '</span><span>' + p + '</span></li>';
      }).join('') + '<li class="total"><span>' + (monthly ? t('monthly') : t('once')) + '</span><span>' + (monthly ? perMonth(total) : money(total)) + '</span></li></ul>';
    };

    var wl;
    if (ui.wlDone) {
      wl = ui.wlRemote
        ? '<div class="done" role="status"><strong>' + t(ui.wlMail ? 'wl_mail_t' : 'wl_noted_t') + '</strong><p class="note">' + t(ui.wlMail ? 'wl_mail' : 'wl_noted') + '</p></div>'
        : '<div class="done" role="status"><strong>' + t('wl_done') + '</strong><p class="note">' + t('wl_local') + '</p></div>';
    } else {
      wl = '<form class="wl" data-form="waitlist" novalidate>' +
        '<label><span>' + t('wl_email') + '</span><input class="input" type="email" autocomplete="email" value="' + esc(ui.wlEmail) + '" data-ui="wlEmail" data-fid="ui:wlEmail"' + (ui.wlError ? ' aria-invalid="true"' : '') + '></label>' +
        '<label><span>' + t('wl_country') + '</span><select class="input" data-ui="wlCountry" data-fid="ui:wlCountry">' + COUNTRIES.map(function (c) {
          return '<option value="' + c + '"' + (ui.wlCountry === c ? ' selected' : '') + '>' + t('c_' + c) + '</option>';
        }).join('') + '</select></label>' +
        (ui.wlError ? '<p class="err" role="alert">' + t('wl_err') + '</p>' : '') +
        (ui.wlFail ? '<p class="err" role="alert">' + t(ui.wlFail === 'rate' ? 'wl_rate' : 'wl_fail') + '</p>' : '') +
        '<div class="hp" aria-hidden="true"><label>' + t('wl_hp') + ' <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
        '<label class="check"><input type="checkbox" data-uicheck="wlConsent"' + (ui.wlConsent ? ' checked' : '') + '><span>' + t('wl_consent') + '</span></label>' +
        '<button type="submit" class="btn btn-primary" data-fid="wl:submit"' + (ui.wlBusy ? ' disabled' : '') + '>' + t(ui.wlBusy ? 'wl_sending' : 'wl_submit') + '</button>' +
        '<p class="note">' + t('deposit_note').replace('{amount}', money(PRICE.deposit)) + ' ' + t(remoteReady() ? 'wl_privacy' : 'wl_local') + '</p>' +
        '</form>';
    }

    return field(t('specs'), specHtml) +
      (state.faceMode === 'photo' ? '<p class="rule">' + t('photo_pending') + '</p>' : '') +
      field(t('once'), list(li.once, li.onceTotal, false)) +
      field(t('monthly'), list(li.monthly, li.monthlyTotal, true), t('example_prices')) +
      field(t('wl_title'), wl);
  }

  /* ---------- Warteliste: Versand an die Datenbank ---------- */
  function remoteCfg() {
    var c = window.RC_CONFIG || {};
    return { url: String(c.supabaseUrl || '').replace(/\/+$/, ''), key: String(c.supabaseKey || '') };
  }
  function remoteReady() { var c = remoteCfg(); return !!(c.url && c.key); }
  function callWaitlist(body) {
    var c = remoteCfg();
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
    // Nur die apikey-Kopfzeile: Mit Authorization lehnt Supabase den öffentlichen Schlüssel ab.
    return fetch(c.url + '/functions/v1/waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: c.key },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) { var e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
      return r.json().catch(function () { return {}; });
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }
  function sendWaitlist(entry) {
    return callWaitlist({
      action: 'join', email: entry.email, country: entry.country, store: entry.store,
      locale: entry.locale, news_consent: !!entry.consent, website: entry.website || ''
    });
  }
  // Link aus der Bestätigungs-Mail: …/#confirm=CODE
  function confirmFromLink() {
    var m = /^#confirm=([A-Za-z0-9_-]{20,100})$/.exec(location.hash);
    if (!m) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* egal */ }
    if (!remoteReady()) return;
    ui.confirm = 'pending';
    callWaitlist({ action: 'confirm', token: m[1] }).then(function () {
      ui.confirm = 'ok'; renderAll('cf:close');
    }, function (err) {
      ui.confirm = err && err.status === 400 ? 'invalid' : 'fail'; renderAll('cf:close');
    });
  }
  function confirmBox() {
    if (!ui.confirm) return '';
    var k = 'cf_' + ui.confirm;
    return '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="cf-t"><div class="modal-box" aria-live="polite">' +
      '<h2 id="cf-t">' + t(k + '_t') + '</h2><p>' + t(k) + '</p>' +
      (ui.confirm === 'pending' ? '' : '<div class="modal-act"><button type="button" class="btn btn-primary" data-act="cf-close" data-fid="cf:close">' + t('cf_close') + '</button></div>') +
      '</div></div>';
  }

  var STEP_FN = [step0, step1, step2, step3, step4, step5, step6];

  /* ---------- Rendern ---------- */
  function renderHeader() {
    var seg = function (act, val, label, on) {
      return '<button type="button" class="seg' + (on ? ' is-on' : '') + '" aria-pressed="' + on + '" data-act="' + act + '" data-val="' + val + '" data-fid="' + act + ':' + val + '">' + label + '</button>';
    };
    return '<header class="top"><div class="top-in">' +
      '<div class="brand"><span class="brand-n">' + t('brand') + '</span><span class="tag">' + t('proto') + '</span></div>' +
      '<div class="top-ctl">' +
      '<div class="segs" role="group" aria-label="Storefront">' + seg('store', 'home', t('store_home'), state.store === 'home') + seg('store', 'private', '<span class="wide">Private </span>18+', state.store === 'private') + '</div>' +
      '<div class="segs" role="group" aria-label="Language">' + seg('lang', 'de', 'DE', state.lang === 'de') + seg('lang', 'en', 'EN', state.lang === 'en') + '</div>' +
      '</div></div></header>';
  }

  function stageInner() {
    var photo = state.faceMode === 'photo';
    var svg = window.Figure.render(figureCfg(), { accent: accent(), photoFrame: photo, label: t('default_name') });
    var meta = [t('voice_' + state.voice), [state.lang1].concat(state.extraLangs).map(function (l) { return l.toUpperCase(); }).join(' · ')]
      .concat(state.traits.map(function (x) { return t('trait_' + x); }));
    return '<div class="cap"><p class="cap-n">' + esc(state.name.trim() || t('default_name')) + '</p>' +
      '<p class="cap-m">' + meta.map(function (m) { return '<span>' + m + '</span>'; }).join('') + '</p></div>' +
      '<div class="ruler" aria-hidden="true"><span>' + heightLabel(state.height) + '</span></div>' +
      '<div class="figure">' + svg + '</div>' +
      (photo ? '<p class="stage-note">' + t('photo_frame') + '</p>' : '');
  }

  function priceInner() {
    var li = lineItems();
    var last = state.step === LAST_STEP;
    return '<div class="price-in">' +
      '<div class="totals"><div><span class="lbl">' + t('once') + '</span><strong>' + money(li.onceTotal) + '</strong></div>' +
      '<div><span class="lbl">' + t('monthly') + '</span><strong>' + perMonth(li.monthlyTotal) + '</strong></div>' +
      '<span class="lbl ex">' + t('example_prices') + '</span></div>' +
      '<div class="price-nav">' +
      (state.step > 0 ? '<button type="button" class="btn btn-ghost" data-act="back" data-fid="nav:back">' + t('back') + '</button>' : '') +
      (last ? '' : '<button type="button" class="btn btn-primary" data-act="next" data-fid="nav:next">' + (state.step === LAST_STEP - 1 ? t('to_summary') : t('next')) + '</button>') +
      '</div></div>';
  }

  function panelInner() {
    var steps = t('steps');
    var nav = '<nav class="steps" aria-label="Steps"><ol>' + steps.map(function (s, i) {
      var cls = i === state.step ? ' is-on' : (i < state.step ? ' is-done' : '');
      return '<li><button type="button" class="step' + cls + '"' + (i === state.step ? ' aria-current="step"' : '') + ' data-act="step" data-val="' + i + '" data-fid="step:' + i + '"><span class="step-n">' + (i + 1) + '</span><span class="step-l">' + s + '</span></button></li>';
    }).join('') + '</ol></nav>';
    return nav +
      '<div class="head"><h1>' + t('s' + state.step + '_title') + '</h1><p>' + t('s' + state.step + '_sub') + '</p></div>' +
      STEP_FN[state.step]() +
      '<p class="foot"><button type="button" class="link" data-act="reset" data-fid="reset">' + t('reset') + '</button>' +
      '<a class="link" href="rechtliches.html#datenschutz">' + t('legal_privacy') + '</a>' +
      '<a class="link" href="rechtliches.html#impressum">' + t('legal_imprint') + '</a></p>';
  }

  function ageGate() {
    if (!ui.ageGate) return '';
    return '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="age-t"><div class="modal-box">' +
      '<h2 id="age-t">' + t('age_title') + '</h2><p>' + t('age_text') + '</p>' +
      '<div class="modal-act"><button type="button" class="btn btn-primary" data-act="age-yes" data-fid="age:yes">' + t('age_yes') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="age-no" data-fid="age:no">' + t('age_no') + '</button></div>' +
      '<p class="note">' + t('age_note') + '</p></div></div>';
  }

  function renderAll(focusId) {
    var active = document.activeElement;
    var fid = focusId || (active && active.dataset ? active.dataset.fid : null);
    document.documentElement.lang = state.lang;
    document.body.dataset.store = state.store;
    app.innerHTML = renderHeader() +
      '<main class="layout"><section class="stage" id="stage" aria-label="Preview">' + stageInner() + '</section>' +
      '<section class="panel" id="panel">' + panelInner() + '</section></main>' +
      '<div class="pricebar" id="pricebar">' + priceInner() + '</div>' + ageGate() + confirmBox();
    var nav = app.querySelector('.steps'), cur = app.querySelector('.step.is-on');
    if (nav && cur) {
      nav.scrollLeft += cur.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - cur.offsetWidth) / 2;
    }
    if (fid) {
      var el = app.querySelector('[data-fid="' + fid.replace(/"/g, '') + '"]');
      if (el && !el.disabled) {
        el.focus({ preventScroll: true });
        // Schreibmarke ans Ende setzen (E-Mail-Felder kennen kein setSelectionRange)
        if (el.tagName === 'INPUT' && (el.type === 'email' || el.type === 'text')) { var v = el.value; el.value = ''; el.value = v; }
      }
    }
  }
  function renderLive() {
    document.getElementById('stage').innerHTML = stageInner();
    document.getElementById('pricebar').innerHTML = priceInner();
  }

  /* ---------- Aktionen ---------- */
  function goStep(n) {
    state.step = Math.max(0, Math.min(LAST_STEP, n));
    save();
    renderAll('step:' + state.step);
    window.scrollTo(0, 0);
  }

  function speak() {
    if (!('speechSynthesis' in window)) return;
    var name = state.name.trim();
    var text = name ? t('sample').replace('{name}', name) : t('sample_noname');
    var u = new SpeechSynthesisUtterance(text);
    u.lang = state.lang === 'de' ? 'de-DE' : 'en-US';
    u.pitch = VOICES[state.voice].pitch;
    u.rate = VOICES[state.voice].rate;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  app.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var d = el.dataset, key = d.key, val = d.val, arr, i;

    switch (d.act) {
      case 'set':
        if (key === 'faceMode' && val === 'custom' && state.faceMode === 'catalog') {
          state.face = Object.assign({}, PRESETS[state.preset]);
        }
        state[key] = d.num ? Number(val) : val;
        if (key === 'photoWho') state.photoConfirm = false;
        break;
      case 'toggle':
        state[key] = !state[key];
        break;
      case 'togglein':
        arr = state[key].slice();
        i = arr.indexOf(val);
        if (i > -1) arr.splice(i, 1);
        else if (!(key === 'traits' && arr.length >= 4)) arr.push(val);
        state[key] = arr;
        break;
      case 'inc':
        state[key] = Math.min(Number(d.max), state[key] + 1);
        break;
      case 'dec':
        state[key] = Math.max(0, state[key] - 1);
        break;
      case 'step': return goStep(Number(val));
      case 'next': return goStep(state.step + 1);
      case 'back': return goStep(state.step - 1);
      case 'store':
        if (val === 'private' && !state.ageOk) { ui.ageGate = true; renderAll('age:yes'); return; }
        state.store = val;
        if (val === 'home') state.intim = false;
        break;
      case 'age-yes':
        state.ageOk = true; state.store = 'private'; ui.ageGate = false;
        save(); renderAll('store:private'); return;
      case 'age-no':
        ui.ageGate = false; renderAll('store:home'); return;
      case 'lang':
        state.lang = val;
        break;
      case 'listen':
        speak(); return;
      case 'cf-close':
        ui.confirm = ''; renderAll('step:' + state.step); return;
      case 'reset':
        var keep = { lang: state.lang, store: state.store, ageOk: state.ageOk };
        state = Object.assign(defaults(), keep);
        ui.photoUrl = null; ui.wlDone = false; ui.wlError = false; ui.wlFail = '';
        save(); renderAll('step:0'); window.scrollTo(0, 0); return;
      default: return;
    }
    save();
    renderAll();
  });

  app.addEventListener('input', function (e) {
    var el = e.target, d = el.dataset;
    if (d.range) {
      state[d.range] = Number(el.value);
      var o = app.querySelector('[data-out="' + d.range + '"]');
      if (o) o.textContent = heightLabel(state[d.range]);
      save(); renderLive();
    } else if (d.face) {
      state.face[d.face] = Number(el.value);
      save(); renderLive();
    } else if (d.text) {
      state[d.text] = el.value;
      save(); renderLive();
    } else if (d.ui) {
      ui[d.ui] = el.value;
    }
  });

  app.addEventListener('change', function (e) {
    var el = e.target, d = el.dataset;
    if (d.select) {
      state[d.select] = el.value;
      if (d.select === 'lang1') state.extraLangs = state.extraLangs.filter(function (l) { return l !== el.value; });
      save(); renderAll();
    } else if (d.check) {
      state[d.check] = el.checked; save();
    } else if (d.uicheck) {
      ui[d.uicheck] = el.checked;
    } else if (d.file && el.files && el.files[0]) {
      if (ui.photoUrl) URL.revokeObjectURL(ui.photoUrl);
      ui.photoUrl = URL.createObjectURL(el.files[0]);
      renderAll();
    }
  });

  app.addEventListener('submit', function (e) {
    if (!e.target.dataset.form) return;
    e.preventDefault();
    if (ui.wlBusy) return;
    var email = ui.wlEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
      ui.wlError = true; ui.wlFail = ''; renderAll('ui:wlEmail'); return;
    }
    var hp = e.target.querySelector('input[name="website"]');
    var entry = { email: email, country: ui.wlCountry, consent: ui.wlConsent, store: state.store, locale: state.lang };
    ui.wlError = false; ui.wlFail = '';

    if (!remoteReady()) {
      try {
        var list = JSON.parse(localStorage.getItem(WL_KEY) || '[]');
        entry.at = new Date().toISOString();
        list.push(entry);
        localStorage.setItem(WL_KEY, JSON.stringify(list));
      } catch (err) { /* privater Modus: Erfolg trotzdem anzeigen */ }
      ui.wlRemote = false; ui.wlDone = true; ui.wlEmail = '';
      renderAll();
      return;
    }

    entry.website = hp ? hp.value : '';
    ui.wlBusy = true; renderAll();
    sendWaitlist(entry).then(function (res) {
      ui.wlBusy = false; ui.wlRemote = true; ui.wlMail = !(res && res.mail === false); ui.wlDone = true; ui.wlEmail = '';
      renderAll();
    }, function (err) {
      ui.wlBusy = false; ui.wlFail = err && err.status === 429 ? 'rate' : 'fail';
      renderAll('wl:submit');
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ui.ageGate) { ui.ageGate = false; renderAll('store:home'); }
    else if (e.key === 'Escape' && ui.confirm && ui.confirm !== 'pending') { ui.confirm = ''; renderAll('step:' + state.step); }
  });

  // Auch wenn der Link bei schon geöffneter Seite angeklickt wird
  window.addEventListener('hashchange', function () {
    if (/^#confirm=/.test(location.hash)) { confirmFromLink(); renderAll(); }
  });

  confirmFromLink();
  renderAll();
})();
