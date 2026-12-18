import * as Progress from "./progression.js";
import { spatialAudio } from "./spatial.js";
import {
  beginFall,
  advancePhysics,
  cutImpulse,
  react,
  playReaction,
  actor,
  pose,
  draw,
  rand,
  scene,
  spark,
  tau,
} from "./world.js";
const $ = (id) => document.getElementById(id),
  keys = new Set(),
  hero = actor("hero"),
  p = hero.position;
const enemies = [],
  shots = [],
  fallen = [],
  dust = [],
  drops = [];
let state = "home",
  level,
  time,
  spawn,
  stats,
  cd,
  dash,
  immune,
  kills,
  shake = 0,
  selection,
  pad,
  held = [],
  audio,
  spatial,
  clock = 0,
  axis = 0;
function beep(f, length = 0.07, end = f * 0.45) {
  if (!audio || !prefs.sound) return;
  const o = audio.createOscillator(),
    g = audio.createGain();
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, audio.currentTime + length);
  g.gain.value = 0.048;
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + length);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + length);
}
const profile = {
  branch: 0,
  talents: [0, 0, 0],
  awards: [],
  generated: false,
  curse: false,
  music: true,
  arena: 0,
  job: 0,
  endless: false,
  bank: 0,
  vital: 0,
  might: 0,
  best: 0,
};
try {
  Object.assign(
    profile,
    JSON.parse(localStorage.getItem("kor.profile") || "{}"),
  );
} catch {}
function save() {
  try {
    localStorage.setItem("kor.profile", JSON.stringify(profile));
  } catch {}
}
const bossWave = () => level % 5 === 0;
const prefs = {
  quality: 2,
  adaptive: true,
  fps: false,
  dead: 20,
  invert: false,
  curve: 1,
  keys: {},
  buttons: {},
  sound: true,
  rumble: true,
  speed: 1,
};
try {
  Object.assign(
    prefs,
    JSON.parse(localStorage.getItem("kor.preferences") || "{}"),
  );
} catch {}
let parentMenu = "home",
  parentIndex = 0,
  entries = [],
  neutralRequired = false;
let repeatAt = 0,
  blocked = new Set(),
  padAt = 0;
function stickPair(x = 0, y = 0, dead = 0.2, power = 1) {
  const len = Math.hypot(x, y);
  if (len <= dead) return [0, 0];
  const scale = Math.pow(Math.min(1, (len - dead) / (1 - dead)), power) / len;
  return [x * scale, y * scale];
}
function padDisplay(sticks) {
  if (state !== "settings") return;
  const label = pad
    ? ps()
      ? "PlayStation"
      : /xbox/i.test(pad.id)
        ? "Xbox"
        : "Gamepad"
    : "—";
  const title =
    label + "  /  " + (pad?.vibrationActuator?.playEffect ? "◉" : "○");
  if ($("device").textContent !== title) $("device").textContent = title;
  for (const i of [0, 1]) {
    const el = $(i ? "rightDot" : "leftDot");
    el.style.transform =
      "translate(" + sticks[2 * i] * 37 + "%," + sticks[2 * i + 1] * 37 + "%)";
    $("trigger" + i).style.width =
      100 * (pad?.buttons[6 + i]?.value || 0) + "%";
  }
}
function menuCaption() {
  const id = entries[selection]?.id;
  const copy = {
    play: ["Yeni sefere başla", "Start a new run"],
    resumeHome: ["Kaldığın dalgadan devam et", "Continue from your checkpoint"],
    camp: [
      "Harita, sınıf ve kalıcı yetenekler",
      "Maps, classes and permanent skills",
    ],
    help: ["Klavye ve oyun kolu düzeni", "Keyboard and controller layout"],
    settings: ["Görüntü, ses ve kontroller", "Display, sound and controls"],
    dead: [
      "Çubuk kendi kendine hareket ediyorsa değeri artır.",
      "Raise this if the sticks drift.",
    ],
    curve: [
      "Sağ çubuğun merkez çevresindeki tepkisi.",
      "Adjust fine movement near the centre of the right stick.",
    ],
    mapPad: mapping
      ? [
          "Yeni tuşa bas. İptal için Start / Options.",
          "Press a button. Cancel with Start / Options.",
        ]
      : [
          "← → Eylem seç · Onayla ve yeni tuşa bas.",
          "← → Choose an action, confirm and press a button.",
        ],
    mapKey: [
      "← → Eylem seç · Enter ile ata.",
      "← → Choose an action, then press Enter.",
    ],
    rumble: pad?.vibrationActuator?.playEffect
      ? [
          "Açtığında kısa bir titreşim hissedersin.",
          "Enabling this plays a test pulse.",
        ]
      : ["Titreşim desteği algılanmadı.", "Vibration unavailable."],
    sensitivity: ["Bakış hızını değiştirir.", "Adjust camera speed."],
    invert: [
      "Sağ çubuğun dikey yönünü ters çevirir.",
      "Reverse vertical stick input.",
    ],
    resetKeys: [
      "Klavye ve kol atamalarını sıfırla.",
      "Restore default key and button bindings.",
    ],
  };
  const en = Number(!!profile.en);
  $("homeCopy").textContent = state === "home" ? copy[id]?.[en] || "" : "";
  if (state === "settings") {
    $("deviceHelp").textContent =
      copy[id]?.[en] ||
      (pad
        ? [
            "Çubukları ve tetikleri burada dene.",
            "Test both sticks and triggers here.",
          ][en]
        : [
            "Kolu bağla ve bir tuşa bas.",
            "Connect a controller and press a button.",
          ][en]);
    $("options").classList.toggle("binding", !!mapping);
  }
}
function enableAudio() {
  if (!audio && window.AudioContext) {
    audio = new AudioContext();
    spatial = spatialAudio(audio);
    spatial.mute(!prefs.sound);
    spatial.listen(p, v);
  }
  if (audio?.state === "suspended") audio.resume();
}
function hints() {
  const hints = pad ? ["↑ ↓|Gezin", "A / ×|Seç"] : ["↑ ↓|Gezin", "Enter|Seç"];
  if (state === "run") $("stance").textContent = "";
  if (state === "pick") hints[0] = "↑ ↓|Mağaza · Ücretsiz seçimle devam";
  if (state === "settings" || state === "camp") hints[0] = "← →|Değiştir";
  if (!["home", "pick"].includes(state))
    hints.push(pad ? "B / ○|Geri" : "Esc|Geri");
  if (pad && !ps()) hints[1] = "A|Seç";
  if (ps()) {
    hints[1] = "×|Seç";
    if (hints[2]) hints[2] = "○|Geri";
  }
  $("hint").innerHTML = hints
    .map((s) => "<span><kbd>" + s.replace("|", "</kbd>") + "</span>")
    .join("");
  $("pad").textContent = pad ? "Oyun kolu bağlı" : "Klavye ve fare";
  const keyName = (i) =>
    (prefs.keys[binds[i]] || binds[i])
      .replace("Key", "")
      .replace("Space", "Boşluk");
  $("guide").textContent = pad
    ? [7, 2, 6, 3, 11, 0]
        .map(
          (id, i) =>
            padName(id) +
            " " +
            ["Saldır", "Ağır", "Kalkan", "Değiştir", "Kilit", "Atıl"][i],
        )
        .join(" · ")
    : "Sol tık Saldır · " +
      keyName(2) +
      " Ağır · Sağ tık Kalkan · " +
      keyName(3) +
      " Değiştir · " +
      keyName(4) +
      " Kilit · " +
      keyName(5) +
      " Atıl";
  $("manual").innerHTML =
    (pad
      ? [
          "Sol çubuk",
          "Sağ çubuk",
          ...[7, 2, 6, 3, 11].map(padName),
          padName(4) + " / " + padName(5),
          padName(0),
          ps() ? "Options" : "Start",
          ps() ? "○" : "B",
          padName(6) + " + " + padName(7),
          padName(2) + " basılı",
        ]
      : [
          "W A S D",
          "Fare / Oklar",
          "Sol tık / J",
          "L",
          "Sağ tık / K",
          "Q",
          "F",
          "Z / X",
          "Boşluk",
          "Esc",
          "Esc",
          "K + J",
          "L basılı",
        ]
    )
      .map((key) =>
        pad
          ? key
          : key.replace(/Boşluk|\b[A-Z]\b/g, (k) => {
              const id = k === "Boşluk" ? "Space" : "Key" + k;
              return (prefs.keys[id] || k).replace("Key", "");
            }),
      )
      .map(
        (key, i) =>
          "<span>" +
          [
            "Hareket",
            "Bakış",
            "Seri saldırı / Ateş",
            "Ağır saldırı",
            "Kalkan",
            "Silah değiştir",
            "Hedef kilidi",
            "Hedef değiştir",
            "Atıl",
            "Duraklat",
            "Geri",
            "Kalkan itişi",
            "Güç biriktir",
          ][i] +
          "<b>" +
          key +
          "</b></span>",
      )
      .join("") +
    "<span>Silah çarkı<b>" +
    (pad ? (ps() ? "Share" : "Back") : "Tab") +
    "</b></span>";
}
function highlight(n, feedback = true) {
  if (!entries.length) return;
  const old = selection;
  selection = (n + entries.length) % entries.length;
  entries.forEach((el, i) => {
    el.classList?.toggle("selected", i === selection);
    el.tabIndex = i === selection ? 0 : -1;
    if (i === selection) el.focus?.({ preventScroll: true });
  });
  if (state !== "wheel")
    entries[selection]?.scrollIntoView?.({ block: "nearest" });
  menuCaption();
  if (feedback && old !== selection) {
    beep(480, 0.064, 330);
    if (prefs.rumble)
      pad?.vibrationActuator
        ?.playEffect?.("dual-rumble", {
          duration: 42,
          weakMagnitude: 0.18,
          strongMagnitude: 0.05,
        })
        ?.catch(() => {});
  }
}
function bindMenu(items, index = 0) {
  entries = items;
  entries.forEach((el, i) => {
    el.onpointermove = (e) => {
      if (e.movementX || e.movementY) highlight(i, false);
    };
  });
  highlight(index, false);
}
const extra = [
  "quality",
  "adaptive",
  "fps",
  "dead",
  "curve",
  "mapKey",
  "mapPad",
  "resetKeys",
];
let mapping = null;
const binds = [
  "KeyJ",
  "KeyK",
  "KeyL",
  "KeyQ",
  "KeyF",
  "Space",
  "KeyZ",
  "KeyX",
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
];
const padIds = [7, 6, 2, 3, 11, 0, 4, 5];
const bindNames = [
  "Saldır",
  "Kalkan",
  "Ağır",
  "Değiştir",
  "Kilit",
  "Atıl",
  "Önceki",
  "Sonraki",
  "İleri",
  "Sol",
  "Geri",
  "Sağ",
];
let bindAt = 0;
const ps = () =>
  /054c|sony|playstation|dualsense|dualshock|^wireless controller/i.test(
    pad?.id || "",
  );
function padName(id) {
  const i = prefs.buttons[id] ?? id;
  return (
    (ps()
      ? [
          "×",
          "○",
          "□",
          "△",
          "L1",
          "R1",
          "L2",
          "R2",
          "Share",
          "Options",
          "L3",
          "R3",
        ]
      : [
          "A",
          "B",
          "X",
          "Y",
          "LB",
          "RB",
          "LT",
          "RT",
          "Back",
          "Start",
          "LS",
          "RS",
        ])[i] ||
    ["↑", "↓", "←", "→"][i - 12] ||
    "D" + i
  );
}
function bindCode(code) {
  if (!mapping) return;
  const map = mapping === "key" ? prefs.keys : prefs.buttons,
    ids = mapping === "key" ? binds : padIds;
  const target = ids[mapping === "pad" ? padAt : bindAt],
    other = ids.find((k) => (map[k] ?? k) === code);
  if (other !== undefined) map[other] = map[target] ?? target;
  map[target] = code;
  mapping = null;
  persist();
  options();
  hints();
}
function persist() {
  try {
    localStorage.setItem("kor.preferences", JSON.stringify(prefs));
  } catch {}
}
function options() {
  $("qualityVal").textContent = ["Düşük", "Orta", "Yüksek", "Ultra"][
    prefs.quality
  ];
  for (const id of ["adaptive", "fps"])
    $(id + "Val").textContent = prefs[id] ? "Açık" : "Kapalı";
  $("deadVal").textContent = "%" + prefs.dead;
  $("curveVal").textContent = ["Doğrusal", "Hassas", "Kademeli"][prefs.curve];
  $("mapKeyVal").textContent =
    bindNames[bindAt] +
    " · " +
    (mapping === "key"
      ? "Tuşa bas"
      : (prefs.keys[binds[bindAt]] || binds[bindAt]).replace("Key", ""));
  $("mapPadVal").textContent =
    bindNames[padAt] +
    " · " +
    (mapping === "pad" ? "Düğmeye bas" : padName(padIds[padAt]));
  $("langVal").textContent = profile.en ? "English" : "Türkçe";
  $("musicVal").textContent = profile.music ? "Açık" : "Kapalı";
  $("layoutVal").textContent = profile.generated ? "Değişken" : "Sabit";
  $("curseVal").textContent = profile.curse
    ? "Hasar +45% · +1 sikke"
    : "Kapalı";
  $("branchVal").textContent =
    Progress.branches[profile.branch] +
    " " +
    profile.talents[profile.branch] +
    "/3";
  $("learnVal").textContent =
    Progress.skills[profile.branch][profile.talents[profile.branch]] ??
    "Ustalık";
  $("dailyVal").textContent =
    profile.day === Progress.dayKey() ? "Tamamlandı" : "20 düşman · +4 mühür";
  $("arenaVal").textContent = arena().name;
  $("classVal").textContent = Progress.classes[profile.job];
  $("modeVal").textContent = profile.endless ? "Sonsuz" : "5 dalga";
  $("vitalVal").textContent = profile.vital + "/8";
  $("mightVal").textContent = profile.might + "/8";
  if (state === "camp") {
    $("label").textContent =
      profile.bank + " MÜHÜR  ·  REKOR " + profile.best + " DALGA";
    $("detail").textContent =
      [
        "Dengeli başlangıç",
        "35 ek can ve güçlü blok",
        "Hız ve dayanıklılık",
        "Hızlı atışla başlar",
      ][profile.job] + " · Her kalıcı geliştirme 3 mühür";
  }
  $("invertVal").textContent = prefs.invert ? "Açık" : "Kapalı";
  menuCaption();
  $("soundVal").textContent = prefs.sound ? "Açık" : "Kapalı";
  $("rumbleVal").textContent = prefs.rumble ? "Açık" : "Kapalı";
  $("speedVal").textContent = "%" + Math.round(prefs.speed * 100);
}
function adjust(i, step = 1, click = false) {
  if (i === 3) prefs.quality = (prefs.quality + step + 4) % 4;
  if (i === 4) prefs.adaptive = !prefs.adaptive;
  if (i === 5) prefs.fps = !prefs.fps;
  if (i === 6) prefs.dead = 5 + ((prefs.dead - 5 + step * 5 + 35) % 35);
  if (i === 7) prefs.curve = (prefs.curve + step + 3) % 3;
  if (i === 8 || i === 9) {
    if (i === 9 && !pad) {
      $("mapPadVal").textContent = "Kol bağla";
      return;
    }
    if (click) mapping = i === 8 ? "key" : "pad";
    else {
      const length = i === 9 ? 8 : binds.length;
      if (i === 9) padAt = (padAt + step + length) % length;
      else bindAt = (bindAt + step + length) % length;
    }
  }
  if (i === 10 && click) {
    prefs.keys = {};
    prefs.buttons = {};
    hints();
  }

  if (i === 0) {
    prefs.sound = !prefs.sound;
    spatial?.mute(!prefs.sound);
  }
  if (i === 1) {
    prefs.rumble = !prefs.rumble;
    if (prefs.rumble) pulse(160, 0.32, 0.65);
    else pad?.vibrationActuator?.reset?.()?.catch?.(() => {});
  }
  if (i === 2)
    prefs.speed =
      ((Math.round(prefs.speed * 100) + step * 25 - 50 + 175) % 175) / 100 +
      0.5;
  options();
  try {
    localStorage.setItem("kor.preferences", JSON.stringify(prefs));
  } catch {}
  beep(560, 0.093, 740);
}
function screen(s, index = 0) {
  state = s;
  mapping = null;
  const sub = s === "help" || s === "settings" || s === "camp",
    home = s === "home" || (sub && parentMenu === "home");
  hero.visible = home;
  if (s !== "photo") v.photo = null;
  if (s === "run") $("stance").textContent = "";
  if (s !== "run") {
    mouse = 0;
    queued = false;
    charge = v.charge = heavyQueue = 0;
    keys.clear();
    if (document.pointerLockElement) document.exitPointerLock();
  }
  $("wheel").hidden = s !== "wheel";
  $("lodge").hidden = s !== "lodge" && s !== "visit";
  $("home").hidden = s !== "home";
  $("hud").hidden = s !== "run";
  $("panel").hidden = ["home", "run"].includes(s);
  $("hint").hidden = $("pad").hidden = s === "run";
  $("choices").hidden = s !== "pick";
  $("actions").hidden = sub || s === "pick";
  $("detail").hidden = s === "pick" || sub;
  $("journalPage").hidden = s !== "journal";
  $("photoHelp").hidden = true;
  $("journal").hidden = $("photo").hidden = s !== "pause";
  $("manual").hidden = s !== "help";
  $("campOptions").hidden = s !== "camp";
  $("padDesk").hidden = s !== "settings";
  $("resumeHome").hidden = $("resumeWave").hidden = !checkpoint;
  $("progressHome").textContent =
    profile.bank + " MÜHÜR   ·   " + profile.best + " DALGA";
  $("play").textContent = checkpoint
    ? profile.en
      ? "New run"
      : "Yeni sefer"
    : "Oyuna başla";
  if (checkpoint)
    $("resumeHome").textContent =
      "Devam et · " +
      (checkpoint.shop ? "Mağaza " : "Dalga ") +
      checkpoint.level;
  if (checkpoint)
    $("resumeWave").textContent =
      "Devam et · " +
      (checkpoint.shop ? "Mağaza " : "Dalga ") +
      checkpoint.level;
  $("detail").hidden = s === "camp" ? false : $("detail").hidden;
  $("options").hidden = s !== "settings";
  $("return").hidden = !sub;
  $("pauseHelp").hidden = $("pauseSettings").hidden = s !== "pause";
  $("next").textContent = s === "pause" ? "Devam et" : "Tekrar oyna";
  if (sub) {
    $("label").textContent = "GECE NÖBETİ";
    $("title").textContent =
      s === "camp" ? "Sefer" : s === "help" ? "Kontroller" : "Ayarlar";
    options();
  }
  const names = {
    home: [
      ...(checkpoint ? ["resumeHome"] : []),
      "play",
      "camp",
      "help",
      "openLodge",
      "settings",
    ],
    camp: [
      "class",
      "mode",
      "arena",
      "vital",
      "might",
      "layout",
      "curse",
      "branch",
      "learn",
      "daily",
      ...(checkpoint ? ["resumeWave"] : []),
      "return",
    ],
    pause: ["next", "pauseHelp", "pauseSettings", "journal", "photo", "back"],
    journal: ["return"],
    win: ["next", "back"],
    lose: ["next", "back"],
    settings: [
      "sound",
      "rumble",
      "sensitivity",
      ...extra,
      "language",
      "music",
      "invert",
      "return",
    ],
    help: ["return"],
  };
  neutralRequired =
    !!pad &&
    (Math.abs(pad.axes[0]) > 0.36 ||
      Math.abs(pad.axes[1]) > 0.36 ||
      [12, 13, 14, 15].some((i) => pad.buttons[i]?.pressed));
  axis = 0;
  bindMenu((names[s] || []).map($), index);
  if (s !== "run") hints();
}
function openSub(s) {
  parentMenu = state;
  parentIndex = selection;
  screen(s);
}
function returnSub() {
  if (state === "journal" || state === "photo") {
    v.photo = null;
    panel("pause");
    highlight(parentIndex, false);
    return;
  }
  if (parentMenu === "pause") {
    panel("pause");
    highlight(parentIndex, false);
  } else screen("home", parentIndex);
}
function nav(direction) {
  if (state === "wheel") return highlight(selection + Math.sign(direction));
  if (state === "journal") {
    page = (page + Math.sign(direction) + pages.length) % pages.length;
    book();
    return;
  }
  if (state === "photo") return;
  if (
    state === "camp" &&
    Math.abs(direction) === 2 &&
    [5, 6, 7].includes(selection)
  )
    return campSet(selection, Math.sign(direction));
  if (!entries.length) return;
  if (mapping) return;
  if (state === "camp" && Math.abs(direction) === 2 && selection < 3)
    return configure(selection, Math.sign(direction));
  if (state === "pick" && Math.abs(direction) === 1)
    return highlight((selection + 3) % 6);
  if (state === "pick" && Math.abs(direction) === 2)
    return highlight(
      Math.floor(selection / 3) * 3 +
        (((selection % 3) + Math.sign(direction) + 3) % 3),
    );
  if (state === "settings" && Math.abs(direction) === 2) {
    if (selection < 10) adjust(selection, Math.sign(direction));
    else if (selection > 10 && selection < 14) entries[selection].click();
  } else highlight(selection + Math.sign(direction));
}
function remove(list, m) {
  scene.remove(m);
  m.doll?.dispose();
  m.dispose?.();
  list.splice(list.indexOf(m), 1);
}
const bolts = [];
let charge = 0,
  bash = 0,
  finishTime = 0,
  notice = "",
  noteTime = 0,
  swingSide = 0,
  comboCount = 0,
  comboUntil = 0;
let lastSide = 0;
let fury = 0;
function triggerPerk(event) {
  if (event === "swap") {
    if (time < (stats.nextSwap ?? 0)) return;
    stats.nextSwap = time + 2;
  }
  if (event === "parry") {
    stats.parries = (stats.parries || 0) + 1;
    award(1);
  }
  if (
    event === "wound" &&
    stats.hp > 0 &&
    stats.hp < stats.max / 3 &&
    !stats.low
  ) {
    stats.low = true;
    triggerPerk("low");
  }
  const a = stats.triggers[event];
  if (!a) return;
  if (stats.hp <= 0) return;
  stats.hp = Math.min(stats.max, stats.hp + a[0]);
  stamina = Math.min(100, stamina + a[1]);
  guard = Math.min(100, guard + a[2]);
  stats.coins += a[5] || 0;
  cd -= a[3];
  fury = Math.max(fury, a[4]);
}
function message(text, duration = 0.7) {
  notice = text;
  noteTime = duration;
}
let victory = null;
function clear() {
  victory = null;
  fury = 0;
  charge = bash = finishTime = noteTime = comboCount = comboUntil = 0;
  v.charge = v.bash = v.finish = v.drive = 0;
  for (const list of [enemies, shots, dust, drops, fallen, bolts]) {
    for (const m of list) {
      scene.remove(m);
      m.doll?.dispose();
      m.dispose?.();
    }
    list.length = 0;
  }
  p.set(0, 0, 0);
  hero.visible = true;
  shake = 0;
}
function enemy(type, x, z) {
  const role = type;
  type =
    {
      archer: "imp",
      mage: "imp",
      duelist: "swift",
      giant: "tank",
      warden: "tank",
    }[role] || role;
  const m = actor(type);
  m.role = role;
  m.ranged = role === "archer" || role === "mage";
  m.phase = 1;
  m.defend = 0;
  m.cool = 0;

  m.position.set(x, 0, z);
  m.rotation.y = Math.atan2(p.x - x, p.z - z);
  m.side = spawnSerial++ % 2 ? 1 : -1;
  m.vx = m.vz = m.wait = m.turn = m.lean = m.poise = 0;
  m.engaged = false;
  const [hp, speed, r] = {
    imp: [2, 2, 0.53],
    swift: [1, 3.55, 0.39],
    tank: [7, 1.4, 0.86],
    boss: [85, 1.65, 1.4],
  }[type];
  Object.assign(m, {
    type,
    ready: 0,
    wind: 0,
    stun: 0,
    knock: 0,
    recovery: 0,
    followUp: 0,
    stride: 0,
    take: -1,
    hp: hp + (level - 1) * 0.28,
    speed: speed + Math.min(level, 14) * 0.12,
    r,
  });
  if (role === "giant") {
    m.scale.setScalar(1.58);
    m.hp *= 2.4;
    m.speed *= 0.83;
    m.r = 1.1;
  }
  if (role === "duelist") m.hp += 3;
  if (role === "warden") m.hp += 5;
  if (m.ranged) {
    m.hp += 1;
    m.ready = time + 0.75;
  }
  if (stats?.story) m.hp *= 1 / (1 + Math.max(0, level - 5) * 0.018);
  if (profile.endless) m.hp *= 1.15 ** Math.max(0, level - 5);
  if (stats?.mod) m.hp *= stats.mod.enemyHealth;
  if (stats?.event === 1) m.speed *= 1.22;
  m.maximum = m.hp;
  m.outfit?.(role);
  if (type === "boss" && m.mirrorSkin)
    m.mirrorSkin.material.color.set(
      [0xd3af75, 0x77aa70, 0xae99c5, 0xff7142, 0x82d3ff, 0xffcb69][storyId()],
    );
  enemies.push(m);
  return m;
}
function menu() {
  clear();
  level = 1;
  screen("home");
  hero.rotation.y = -0.52;
  hero.scale.setScalar(1.45);
}
let checkpoint = null;
try {
  checkpoint = JSON.parse(localStorage.getItem("kor.run") || "null");
} catch {}
function checkpointRun(value) {
  checkpoint = value;
  try {
    if (value) localStorage.setItem("kor.run", JSON.stringify(value));
    else localStorage.removeItem("kor.run");
  } catch {}
}
$("invert").onclick = () => {
  prefs.invert = !prefs.invert;
  persist();
  options();
};
$("resumeHome").onclick = $("resumeWave").onclick = () => {
  if (!checkpoint) return;
  enableAudio();
  const snap = checkpoint;
  stats = structuredClone(snap.stats);
  level = snap.level - 1;
  kills = snap.kills;
  profile.arena = snap.arena ?? 0;
  profile.job = snap.job;
  profile.endless = snap.endless;
  v.sword = snap.sword;
  v.scars = snap.scars;
  hero.scale.setScalar(1);
  if (snap.shop) {
    clear();
    hero.visible = false;
    level = snap.level;
    choose(snap.shop);
    return;
  }
  wave(true);
  capture();
};
let wheelIndex = 0,
  backIndex = 0,
  calibration = 0,
  framesSeen = 0,
  triggerMode = -1;
const arm = () => Progress.weapons[v.weapon] || Progress.weapons[0];
function selectWeapon(id) {
  v.weapon = id;
  v.sword = arm().melee;
  if (stats) stats.weapon = id;
  charge = heavyQueue = queued = swing = v.swing = 0;
  fire = switchWait = 0.18;
  triggerMode = -1;
}
function wheel() {
  if (guestMode) return;
  if (state !== "run" || victory || swing > 0) return;
  wheelIndex = v.weapon || 0;
  screen("wheel");
  $("panel").hidden = $("hint").hidden = $("pad").hidden = true;
  const box = $("wheel");
  box.replaceChildren();
  for (const w of Progress.weapons) {
    const b = document.createElement("button"),
      angle = (tau * w.id) / 7;
    b.style.left = 50 + 35 * Math.sin(angle) + "%";
    b.style.top = 50 - 36 * Math.cos(angle) + "%";
    b.textContent = w.name + (stats.evolution?.[w.id] ? " ✦" : "");
    b.onclick = () => {
      selectWeapon(w.id);
      screen("run");
      capture();
    };
    box.append(b);
  }
  bindMenu(Array.from(box.children), wheelIndex);
}
function say(line) {
  if (!profile.voice || !prefs.sound || !window.speechSynthesis) return;
  const voice = new SpeechSynthesisUtterance(line);
  voice.lang = "tr-TR";
  voice.rate = 0.95;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(voice);
}
const storyId = () =>
  stats?.story
    ? Math.min(5, Math.floor((level - 1) / 5))
    : (stats?.map ?? profile.arena);
function lodge(index = 0) {
  if (state !== "lodge") {
    backIndex = selection;
    screen("lodge");
  }
  $("actions").hidden = true;
  $("title").textContent = "Nöbet evi";
  $("label").textContent = "KOR  /  " + profile.bank + " MÜHÜR";
  $("detail").textContent = "Altı bölge · Her bölgede beş dalga";
  const list = $("lodge");
  list.replaceChildren();
  function add(name, value, fn) {
    const item = document.createElement("button");
    item.textContent = name + "   " + value;
    item.onclick = fn;
    list.append(item);
  }
  function toggle(key, title, def = false) {
    add(title, (profile[key] ?? def) ? "◆" : "◇", () => {
      profile[key] = !(profile[key] ?? def);
      save();
      lodge(selection);
    });
  }
  add("Hikâyeli sefer", "→", () => {
    profile.endless = false;
    start(false, "story");
    capture();
  });
  add("Zindan", "→", () => {
    profile.endless = false;
    start(false, "dungeon");
    capture();
  });
  for (const [key, title, values] of [
    ["dye", "Zırh", ["Çelik", "Bakır", "Safir", "Yosun"]],
    [
      "trait",
      "Nişan",
      ["Denge", "Kartal · hız +%10", "Kurt · hasar +%10", "Ayı · can +20"],
    ],
  ]) {
    add(title, values[profile[key] || 0], () => {
      profile[key] = ((profile[key] || 0) + 1) % values.length;
      save();
      lodge(selection);
    });
  }
  toggle("voice", "Türkçe anlatım");
  toggle("quiet", "Düşük kamera hareketi");
  toggle("contrast", "Yüksek kontrast");
  toggle("gore", "Kan izleri", true);
  toggle("assist", "Otomatik hedef", false);
  toggle("adaptiveTrigger", "DualSense · macOS");
  toggle("cinema", "Sinematik renkler", true);
  add("Grafik testi", "5 sn", () => {
    calibration = 5;
    framesSeen = 0;
    screen("home");
    $("homeCopy").textContent = "Grafik testi…";
  });
  add("WebGPU · renk geçişi", profile.gpu ? "◆" : "◇", () => {
    profile.gpu = !profile.gpu;
    save();
    lodge(selection);
    useGPU();
  });
  add("Mod", profile.mod ? "Sıfırla" : "JSON", () => {
    if (profile.mod) {
      delete profile.mod;
      save();
      lodge(selection);
    } else $("modFile").click();
  });
  add("İki oyuncu · Kayıt · Sıralama", "→", () => window.services?.());
  add("Geri", "", () => action("back"));
  bindMenu(Array.from(list.children), index);
}
$("openLodge").onclick = () => lodge();
$("modFile").onchange = async (e) => {
  try {
    const f = e.target.files[0];
    if (!f || f.size > 4096) throw Error();
    profile.mod = Progress.modRules(JSON.parse(await f.text()));
    save();
    lodge(selection);
  } catch {
    $("detail").textContent = "Geçersiz mod";
  }
  e.target.value = "";
};
function visit() {
  screen("visit");
  $("actions").hidden = true;
  $("label").textContent = "KOR   /   " + stats.coins + " SİKKE";
  $("title").textContent = "Yol ayrımı";
  $("detail").textContent = Progress.chapters[Math.floor(level / 5)][1];
  const list = $("lodge");
  list.replaceChildren();
  for (const [name, price, fn] of [
    ["Demirci · hasar +%25", 12, () => (stats.damage *= 1.25)],
    ["Tüccar · ek atış", 15, () => stats.count++],
    ["Dinlen · tam can", 0, () => (stats.hp = stats.max)],
  ]) {
    const b = document.createElement("button");
    b.textContent = name + "   " + price + " ◈";
    b.onclick = () => {
      if (stats.coins < price) {
        $("detail").textContent = "Sikke yetersiz";
        return;
      }
      stats.coins -= price;
      fn();
      wave();
      capture();
    };
    list.append(b);
  }
  bindMenu(Array.from(list.children));
}
function bossMove(m) {
  const k = storyId();
  message(Progress.chapters[k][2], 1.4);
  if (k === 0) {
    m.rush = 0.4;
    m.heading = bearing(m);
  }
  if (k === 1 || k === 2) {
    for (const sign of [-1, 1])
      if (enemies.length < 46)
        enemy(k === 1 ? "swift" : "warden", sign * 11, -6);
  }
  if (k === 3) for (let i = 0; i < 12; i++) cast(m, (tau * i) / 12);
  if (k === 4) stats.cold = time + 2.3;
  if (k === 5) for (let i = -4; i <= 4; i++) cast(m, i * 0.26);
}
function equipmentTick() {
  v.dye = profile.dye || 0;
  v.gore = profile.gore !== false;
  v.cinema = profile.cinema !== false;
  v.evolved = !!stats?.evolution?.[v.weapon];
  v.blood = v.gore ? stats?.blood || 0 : 0;
  const mode =
    state === "run" && profile.adaptiveTrigger && pad && ps()
      ? v.weapon + 1
      : 0;
  if (triggerMode !== mode) {
    triggerMode = mode;
    window.webkit?.messageHandlers?.resistance?.postMessage(mode);
  }
  document.body?.classList.toggle("contrast", !!profile.contrast);
}

function start(daily = false, mode = "") {
  enableAudio();
  level = kills = 0;
  stats = Progress.startStats(profile);
  stats.story = mode === "story";
  stats.dungeon = mode === "dungeon";
  stats.mod = profile.mod;
  stats.damage *= profile.mod?.damage || 1;
  stats.speed *= profile.mod?.speed || 1;
  if (profile.trait === 1) stats.speed *= 1.1;
  if (profile.trait === 2) stats.damage *= 1.1;
  if (profile.trait === 3) {
    stats.hp += 20;
    stats.max += 20;
  }
  stats.style = 0;
  stats.mastery = Array(7).fill(0);
  stats.evolution = {};

  Progress.spec(stats, profile);
  stats.seed = daily
    ? Progress.dayKey()
    : profile.generated
      ? Math.floor(Math.random() * 1e8) + 1
      : 0;
  stats.daily = daily ? stats.seed : 0;
  stats.map = daily ? stats.seed % 6 : profile.arena;
  if (stats.dungeon || stats.story)
    stats.seed = Math.floor(Math.random() * 1e8) + 1;
  if (stats.dungeon) stats.map = 2;
  stats.seconds = stats.dealt = stats.parries = 0;
  stats.pack = [];
  stats.cursed = profile.curse;
  stats.tutorial = !profile.trained ? 1 : 0;
  v.sword = profile.job !== 3;
  stats.weapon = v.sword ? 0 : 1;
  v.scars = 0;
  dx = 0;
  dz = -1;
  hero.scale.setScalar(1);
  wave();
}
let activeMap,
  spawnRandom = Math.random;
function arena() {
  if (!hero.visible && stats?.seed) {
    if (
      activeMap?.seed !== stats.seed ||
      activeMap.id !== stats.map ||
      !!activeMap.dungeon !== !!stats.dungeon
    )
      activeMap = Progress.layout(stats.map, stats.seed, stats.dungeon);
    return activeMap;
  }
  return Progress.arenas[profile.arena] ?? Progress.arenas[0];
}
function occluded(q) {
  return Progress.rayCover(arena().cover, p, q.x - p.x, q.z - p.z, 1) < 1;
}
function wave(resuming = false) {
  clear();
  level++;
  if (stats.story) stats.map = storyId();
  if (stats.dungeon && !resuming) stats.seed += 717;
  spawnRandom = stats.seed
    ? Progress.randomStream(stats.seed + level * 977)
    : Math.random;
  v.wave = (v.wave || 0) + 1;
  if (level > 1 && !resuming) {
    stats.damage *= level <= 5 ? 1.19 : 1.085;
    stats.hp = Math.min(stats.max, stats.hp + 20);
  }
  if (!resuming) {
    stats.event =
      level === 1 || bossWave()
        ? 0
        : 1 +
          Math.floor(
            (stats.seed
              ? Progress.randomStream(stats.seed + level * 8101)()
              : Math.random()) * 3,
          );
    stats.low = false;
    stats.opening = true;
    stats.nextSwap = 0;
  }
  checkpointRun({
    level,
    kills,
    arena: profile.arena,
    job: profile.job,
    endless: profile.endless,
    sword: v.sword,
    scars: v.scars,
    stats: structuredClone(stats),
  });
  time = spawn = cd = dash = immune = fire = 0;
  resetView();
  v.weapon = stats.weapon ?? (v.sword ? 0 : 1);
  v.sword = arm().melee;
  triggerPerk("wave");
  screen("run");
  message(arena().name.toLocaleUpperCase("tr"), 1.75);
  if (stats.story || bossWave()) {
    const line = Progress.chapters[storyId()][bossWave() ? 0 : 1];
    message(line, 3);
    say(line);
  } else say("Dalga " + level);
  spawn = 1.4;
  if (bossWave()) enemy("boss", 0, -10);
  else {
    enemy("imp", 0, -7);
    enemy(level >= 3 ? "mage" : level === 2 ? "archer" : "imp", -4, -10);
    enemy(
      level >= 4
        ? "giant"
        : level >= 3
          ? "warden"
          : level === 2
            ? "duelist"
            : "imp",
      6,
      -11,
    );
  }
  beep(300, 0.3, 800);
}
const perks = [
  ["✦", "Kızgın kor", "Hasar +%60", () => (stats.damage *= 1.6)],
  ["»", "Hızlı kıvılcım", "Atış hızı +%40", () => (stats.delay /= 1.4)],
  ["✣", "Çatal alev", "Her atışta +1 alev", () => stats.count++],
  [
    "♥",
    "Köz zırhı",
    "Azami can +35 ve tam iyileşme",
    () => (stats.hp = stats.max += 35),
  ],
  ["↯", "Rüzgâr", "Hareket hızı +%25", () => (stats.speed *= 1.25)],
  ["✚", "Küllerden", "Saniyede +2 can", () => (stats.regen += 2)],
];
function choose(saved = null) {
  screen("pick");
  if (!saved) profile.bank++;
  profile.best = Math.max(level, profile.best);
  save();
  $("choices").replaceChildren();
  const offers = [];
  const update = () => {
    checkpointRun({
      level,
      kills,
      arena: profile.arena,
      job: profile.job,
      endless: profile.endless,
      sword: v.sword,
      scars: v.scars,
      stats: structuredClone(stats),
      shop: offers.map(({ id, legacy, sold }) => ({ id, legacy, sold })),
    });
    $("label").textContent =
      "DALGA " + level + "  ·  " + stats.coins + " SİKKE  ·  +1 MÜHÜR";
    $("title").textContent = "Bir güç seç";
    offers.forEach((item, i) => {
      const el = $("choices").children[i],
        set = item.set;
      el.innerHTML =
        "<strong>" +
        (i < 3 ? "ÜCRETSİZ" : item.sold ? "ALINDI" : item.price + " SİKKE") +
        " · " +
        item.rank +
        "</strong>" +
        item.name +
        "<em>" +
        item.text +
        " · " +
        Progress.elements[set] +
        (item.r === 3 && !item.legacy ? " · " + Progress.legendary[set] : "") +
        "</em><em>" +
        Progress.sets[set] +
        " " +
        Math.min(2, stats.sets[set]) +
        "/2 · " +
        Progress.bonuses[set] +
        "</em>";
      el.style.borderTopColor = ["#9e9580", "#70bbdb", "#c493f2", "#ffc04e"][
        item.r
      ];
      el.style.opacity = item.sold ? 0.43 : 1;
    });
  };
  for (let i = 0; i < 6; i++) {
    const original = saved
      ? Progress.items[saved[i].id]
      : Progress.roll(offers);
    const item = {
      ...original,
      id: Progress.items.indexOf(original),
      sold: saved?.[i]?.sold,
    };
    const legacy = saved
      ? saved[i].legacy
      : i === 2 && Math.random() < 0.3
        ? 1 + Math.floor(Math.random() * perks.length)
        : 0;
    if (legacy) {
      const [, name, text, take] = perks[legacy - 1];
      Object.assign(item, { name, rank: "Yadigâr", text, take, legacy });
    }
    offers.push(item);
    const el = document.createElement("button");
    el.onclick = () => {
      if (state !== "pick" || item.sold) return;
      if (i >= 3 && stats.coins < item.price) {
        $("label").textContent = "Sikke yetersiz · " + stats.coins + " sikke";
        return;
      }
      if (item.legacy) Progress.setBonus(stats, item.set);
      Progress.equip(stats, item);
      if (item.r === 3 && !item.legacy) award(3);
      item.sold = true;
      if (i < 3) {
        wave();
        capture();
      } else {
        stats.coins -= item.price;
        update();
        beep(560, 0.1, 900);
      }
    };
    $("choices").append(el);
  }
  update();
  bindMenu(Array.from($("choices").children));
  beep(420, 0.35, 1000);
}
function configure(i, step = 1) {
  if (i === 0) profile.job = (profile.job + step + 4) % 4;
  if (i === 1) profile.endless = !profile.endless;
  if (i === 2)
    profile.arena =
      (profile.arena + step + Progress.arenas.length) % Progress.arenas.length;
  if (i >= 3) {
    const key = i === 3 ? "vital" : "might";
    if (profile.bank < 3 || profile[key] >= 8) {
      $("label").textContent =
        profile[key] >= 8 ? "En yüksek seviye" : "3 mühür gerekli";
      return;
    }
    profile.bank -= 3;
    profile[key]++;
  }
  save();
  options();
}
const awards = [
  "İlk zafer",
  "Kusursuz savuşturma",
  "Yirmi düşman",
  "Efsanevi eşya",
  "Şafak",
  "Günlük görev",
];
function award(i) {
  if (profile.awards.includes(i)) return;
  profile.awards.push(i);
  save();
  message("✦ " + awards[i], 1.6);
}
function campSet(i, d = 1) {
  if (i === 5) profile.generated = !profile.generated;
  if (i === 6) profile.curse = !profile.curse;
  if (i === 7) profile.branch = (profile.branch + d + 3) % 3;
  if (i === 8) {
    if (profile.talents[profile.branch] >= 3 || profile.bank < 3) {
      $("label").textContent =
        profile.bank < 3 ? "3 mühür gerekli" : "En yüksek seviye";
      return;
    }
    profile.bank -= 3;
    profile.talents[profile.branch]++;
  }
  if (i === 9) {
    profile.endless = false;
    start(true);
    capture();
    return;
  }
  save();
  options();
}
for (const [i, key] of [
  "layout",
  "curse",
  "branch",
  "learn",
  "daily",
].entries())
  $(key).onclick = () => campSet(i + 5);
$("language").onclick = () => {
  profile.en = !profile.en;
  save();
  options();
  window.korLanguage?.(profile.en);
};
$("music").onclick = () => {
  profile.music = !profile.music;
  save();
  options();
};
let pages = [],
  page = 0;
function book() {
  $("label").textContent = "←  " + (page + 1) + " / " + pages.length + "  →";
  $("title").textContent = pages[page][0];
  $("journalPage").textContent = pages[page].slice(1).join("\n");
}
$("journal").onclick = () => {
  parentIndex = selection;
  screen("journal");
  $("actions").hidden = $("detail").hidden = true;
  $("return").hidden = false;
  page = 0;
  pages = [
    [
      "Başarılar",
      ...awards.map(
        (title, i) => (profile.awards.includes(i) ? "◆ " : "◇ ") + title,
      ),
    ],
  ];
  const lines = (stats.pack || []).map((x) => {
    const item = x.legacy ? perks[x.legacy - 1] : Progress.items[x.id];
    return x.legacy
      ? item[1] + " · " + item[2]
      : item.name +
          " · " +
          item.rank +
          " · " +
          item.text +
          " · " +
          Progress.elements[item.set];
  });
  if (!lines.length) lines.push("Henüz eşya yok");
  for (let i = 0; i < lines.length; i += 6)
    pages.splice(pages.length - 1, 0, ["Envanter", ...lines.slice(i, i + 6)]);
  book();
};
$("photo").onclick = () => {
  parentIndex = selection;
  screen("photo");
  $("panel").hidden = $("hint").hidden = $("pad").hidden = true;
  v.photo = {
    yaw: v.yaw,
    pitch: v.pitch,
    fov: 64,
    height: 1.53,
    x: p.x,
    z: p.z,
  };
  $("photoHelp").hidden = false;
  $("photoHelp").textContent = pad
    ? "LS · RS · LT / RT · A · B"
    : "WASD · ↑ ↓ ← → · Q / E · Enter · Esc";
};
function photoMove(dt) {
  const f = v.photo,
    down = (k) => Number(keys.has(k)),
    axis = (i) => (Math.abs(pad?.axes[i] || 0) > 0.17 ? pad.axes[i] : 0);
  f.yaw += dt * 1.5 * (axis(2) + down("ArrowRight") - down("ArrowLeft"));
  f.pitch = Math.max(
    -1.5,
    Math.min(
      1.5,
      f.pitch + dt * (down("ArrowUp") - down("ArrowDown") - axis(3)),
    ),
  );
  const x = axis(0) + down("KeyD") - down("KeyA"),
    z = axis(1) + down("KeyS") - down("KeyW");
  f.x += dt * 5 * (x * Math.cos(f.yaw) - z * Math.sin(f.yaw));
  f.z += dt * 5 * (x * Math.sin(f.yaw) + z * Math.cos(f.yaw));
  const d = Math.max(1, Math.hypot(f.x, f.z) / 16);
  f.x /= d;
  f.z /= d;
  f.fov = Math.min(
    92,
    Math.max(
      25,
      f.fov +
        dt *
          42 *
          (down("KeyE") -
            down("KeyQ") +
            (pad?.buttons[6]?.value || 0) -
            (pad?.buttons[7]?.value || 0)),
    ),
  );
}
$("camp").onclick = () => openSub("camp");
["class", "mode", "arena", "vital", "might"].forEach(
  (k, i) => ($(k).onclick = () => configure(i)),
);
extra.forEach((k, i) => ($(k).onclick = () => adjust(i + 3, 1, true)));
function panel(s) {
  if (guestMode) return;
  if (s === "lose" || s === "win") {
    window.scoreRun?.(level, kills, !!stats.mod);
    say(s === "win" ? "Şafak söktü" : "Alev söndü");
  }
  if (s === "lose" || s === "win") checkpointRun(null);
  if (s === "win") {
    award(4);
    profile.bank += 3;
    profile.best = Math.max(level, profile.best);
    save();
  }
  screen(s);
  $("title").textContent = {
    pause: "Mola",
    win: "Şafak söktü",
    lose: "Alev söndü",
  }[s];
  $("label").textContent = s === "win" ? "+3 MÜHÜR" : "KOR  /  GECE NÖBETİ";
  $("detail").textContent =
    "Dalga " +
    level +
    (profile.endless ? " · " : stats.story ? " / 30 · " : " / 5   ·   ") +
    kills +
    " düşman yenildi" +
    "\n" +
    Math.floor(stats.seconds || 0) +
    " sn · " +
    Math.round(stats.dealt || 0) +
    " hasar · " +
    (stats.parries || 0) +
    " savuşturma · " +
    stats.coins +
    " sikke";
}
function confirm() {
  if (state === "photo") {
    $("photoHelp").hidden = !$("photoHelp").hidden;
    return;
  }
  entries[selection]?.click();
}
$("play").onclick = () => {
  start();
  capture();
};
$("next").onclick = () => {
  if (state === "pause") screen("run");
  else start();
  capture();
};
$("back").onclick = menu;
$("help").onclick = $("pauseHelp").onclick = () => openSub("help");
$("settings").onclick = $("pauseSettings").onclick = () => openSub("settings");
$("return").onclick = returnSub;
["sound", "rumble", "sensitivity"].forEach(
  (id, i) => ($(id).onclick = () => adjust(i)),
);
let dx = 0,
  dz = 1;
function action(key) {
  if (guestMode) {
    if (key === "pause") net.socket.close();
    return;
  }
  if (state === "run") {
    if (victory && key !== "pause") return;
    if (key === "pause") panel("pause");
    if (key === "lock") {
      if (lock) {
        lock = null;
        v.pitch = -0.1;
      } else target();
    }
    if (typeof key === "number") target(key);
    if (key === "swap" && !switchWait && !swing && !charge) {
      selectWeapon(v.sword ? 1 : 0);
      triggerPerk("swap");
      switchWait = 0.23;
      beep(310, 0.11, 620);
    }
    if (key === "attack") {
      queued = 0.16;
      queuedPressure = 1;
    }
    if (key === "heavy" && v.sword) heavyQueue = 0.2;
    if (key === "dash" && cd <= 0 && spend(22)) {
      dash = 0.16;
      immune = 0.32;
      cd = 1.9 * stats.dashRate;
      pulse(120, 0.13, 0.48);
      triggerPerk("dash");
      beep(760, 0.15, 110);
    }
  } else if (key === "confirm") confirm();
  else if (typeof key === "number") nav(key);
  else if (key === "back" || key === "pause") {
    if (state === "wheel") {
      screen("run");
      capture();
      return;
    }
    if (state === "lodge") {
      screen("home", backIndex);
      return;
    }
    if (["photo", "journal", "help", "settings", "camp"].includes(state))
      returnSub();
    else if (state === "pause") {
      screen("run");
      capture();
    } else if (state === "lose" || state === "win") menu();
  }
}
const canvas = document.querySelector("body > canvas");
function capture() {
  if (!pad && !document.pointerLockElement)
    canvas.requestPointerLock?.()?.catch(() => {});
}
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onmousedown = (e) => {
  if (state !== "run" || victory) return;
  enableAudio();
  capture();
  if (e.button === 0) action("attack");
  if (e.button === 1) action("lock");
  mouse = e.buttons;
};
window.onmouseup = (e) => (mouse = e.buttons);
window.onmousemove = (e) => {
  if (state !== "run" || lock || (!document.pointerLockElement && !e.buttons))
    return;
  v.yaw += e.movementX * 0.0026 * prefs.speed;
  v.pitch = Math.min(
    1.25,
    Math.max(-1.46, v.pitch - e.movementY * 0.0026 * prefs.speed),
  );
};
document.onpointerlockchange = () => {
  if (!document.pointerLockElement && state === "run" && !pad) panel("pause");
};
window.onkeydown = (e) => {
  if ($("net").open) return;
  if (state === "run" && e.code === "Tab") {
    e.preventDefault();
    if (!e.repeat) wheel();
    return;
  }
  if (audio?.state === "suspended") enableAudio();
  if (mapping) {
    e.preventDefault();
    if (e.code === "Escape") {
      mapping = null;
      options();
    } else if (
      mapping === "key" &&
      !e.repeat &&
      /^(Key[A-Z]|Digit[0-9]|Space|ShiftLeft)$/.test(e.code)
    )
      bindCode(e.code);
    return;
  }
  const code =
    state === "run"
      ? binds.find((k) => (prefs.keys[k] ?? k) === e.code) ||
        (!binds.includes(e.code) ? e.code : "")
      : e.code;
  keys.add(code);
  if (
    [
      "Space",
      "Enter",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
    ].includes(e.code)
  )
    e.preventDefault();
  if (state !== "run") {
    const move = {
      ArrowUp: -1,
      ArrowDown: 1,
      KeyW: -1,
      KeyS: 1,
      ArrowLeft: -2,
      ArrowRight: 2,
      KeyA: -2,
      KeyD: 2,
      Tab: e.shiftKey ? -1 : 1,
    }[e.code];
    if (move) {
      e.preventDefault();
      enableAudio();
      nav(move);
    } else if (!e.repeat && ["Enter", "Space", "Escape"].includes(e.code)) {
      enableAudio();
      action(e.code === "Escape" ? "back" : "confirm");
    }
    return;
  }
  if (!e.repeat)
    action(
      {
        KeyQ: "swap",
        KeyF: "lock",
        KeyJ: "attack",
        KeyL: "heavy",
        KeyZ: -1,
        KeyX: 1,
        Space: "dash",
        Escape: "pause",
      }[code],
    );
};
window.onkeyup = (e) => {
  keys.delete(e.code);
  for (const k of binds) if (prefs.keys[k] === e.code) keys.delete(k);
};
window.onblur = () => {
  keys.clear();
  if (state === "run") panel("pause");
};
function controls() {
  const prev = pad;
  pad = Array.from(navigator.getGamepads?.() || []).find(Boolean) || null;
  if (
    prev === undefined ||
    prev?.index !== pad?.index ||
    prev?.id !== pad?.id ||
    !$("hint").innerHTML
  ) {
    held = [];
    axis = 0;
    hints();
    if (prev && state === "run") panel("pause");
    if (prev || pad) {
      blocked = new Set(
        (pad?.buttons || []).flatMap((b, i) => (b.pressed ? [i] : [])),
      );
      neutralRequired = !!pad?.axes?.some((a) => Math.abs(a) > 0.4);
      if (state === "settings") options();
      menuCaption();
    }
  }
  const buttons =
    pad?.buttons.map((b, i) => {
      if (!b.pressed && b.value < 0.15) blocked.delete(i);
      return (
        !blocked.has(i) &&
        (b.pressed || ((i === 6 || i === 7) && b.value >= 0.18))
      );
    }) || [];
  const sticks = [
    ...stickPair(pad?.axes[0], pad?.axes[1], prefs.dead / 100),
    ...stickPair(
      pad?.axes[2],
      pad?.axes[3],
      prefs.dead / 100,
      [1, 1.4, 1.85][prefs.curve],
    ),
  ];
  if (prefs.invert) sticks[3] *= -1;
  padDisplay(sticks);
  if (mapping === "key") {
    held = buttons;
    return [];
  }
  if (mapping === "pad") {
    if (!pad || buttons[9]) {
      mapping = null;
      options();
      held = buttons;
      return [];
    }
    const i = buttons.findIndex((b, i) => b && !held[i] && i !== 9 && i < 16);
    if (i >= 0) bindCode(i);
    held = buttons;
    return [0, 0, 0, 0, false, false, false];
  }
  if (
    !guestMode &&
    state === "run" &&
    buttons[8] &&
    !held[8] &&
    !Object.values(prefs.buttons).includes(8)
  ) {
    wheel();
    held = buttons;
    return [];
  }
  if (state === "wheel" && Math.hypot(sticks[2], sticks[3]) > 0.55) {
    const n = Math.round((Math.atan2(sticks[2], -sticks[3]) * 7) / tau);
    if ((n + 7) % 7 !== selection) highlight(n);
  }
  const raw = buttons.slice();
  const wasPlaying = state === "run";
  if (state === "run") {
    for (const i of padIds) buttons[i] = raw[prefs.buttons[i] ?? i];
    for (const i of [14, 15])
      if (Object.values(prefs.buttons).includes(i)) buttons[i] = false;
  }
  const attackButton = prefs.buttons[7] ?? 7;
  const pressure = blocked.has(attackButton)
    ? 0
    : trigger(pad?.buttons[attackButton]);
  if (state === "run") buttons[7] = pressure > 0;
  if (!guestMode && state === "run" && pressure && !held[7]) {
    queued = 0.16;
    queuedPressure = pressure;
  }
  const stick = (i) => sticks[i];
  if (state !== "run") {
    const x = stick(0),
      y = stick(1);
    let dir = buttons[12]
      ? -1
      : buttons[13]
        ? 1
        : buttons[14]
          ? -2
          : buttons[15]
            ? 2
            : 0;
    if (!dir && Math.max(Math.abs(x), Math.abs(y)) > (axis ? 0.36 : 0.59)) {
      dir = Math.abs(x) > Math.abs(y) ? 2 * Math.sign(x) : Math.sign(y);
    }
    if (!dir) neutralRequired = false;

    const now = performance.now();
    const fresh = dir !== axis;
    if (
      dir &&
      !neutralRequired &&
      (fresh || (Math.abs(dir) === 1 && now >= repeatAt))
    ) {
      repeatAt = now + (fresh ? 440 : 145);
      enableAudio();
      nav(dir);
    }
    axis = dir;
    if (buttons[0] && !held[0]) {
      enableAudio();
      confirm();
    } else if (buttons[1] && !held[1]) action("back");
    else if (buttons[9] && !held[9]) action("pause");
    else if (buttons[4] && !held[4]) nav(-1);
    else if (buttons[5] && !held[5]) nav(1);
  } else {
    for (const [i, k] of [
      [9, "pause"],
      [0, "dash"],
      [3, "swap"],
      [11, "lock"],
      [2, "heavy"],
      [4, -1],
      [5, 1],
      [14, -1],
      [15, 1],
    ]) {
      if (buttons[i] && !held[i]) action(k);
      if (state !== "run") break;
    }
  }
  if (wasPlaying !== (state === "run")) {
    raw.forEach((pressed, i) => {
      if (pressed) blocked.add(i);
    });
    held = [];
    return [0, 0, 0, 0, false, false, false];
  }
  held = buttons;
  return [
    stick(0) + keys.has("KeyD") - keys.has("KeyA"),
    stick(1) + keys.has("KeyS") - keys.has("KeyW"),
    stick(2) + keys.has("ArrowRight") - keys.has("ArrowLeft"),
    stick(3) + keys.has("ArrowDown") - keys.has("ArrowUp"),
    keys.has("KeyJ") || mouse & 1 ? 1 : pressure,
    buttons[6] || keys.has("KeyK") || mouse & 2,
    buttons[2] || keys.has("KeyL"),
  ];
}
function burst(pos, c, n) {
  for (let i = 0; i < n; i++) {
    const m = spark(c, rand(0.009, 0.022));
    m.position.copy(pos);
    m.position.y = 1.19;
    m.scale.y *= 3.5;
    m.rotation.z = rand(-1, 1);
    Object.assign(m, {
      vx: rand(-4, 4),
      vz: rand(-4, 4),
      vy: rand(1, 5),
      life: rand(0.14, 0.36),
    });
    dust.push(m);
  }
}
let fire = 0,
  chain = 0,
  lastStrike = -10,
  freeze = 0;
const cutHits = new Set();
function pulse(duration, strongMagnitude, weakMagnitude) {
  if (prefs.rumble)
    pad?.vibrationActuator
      ?.playEffect?.("dual-rumble", {
        duration,
        strongMagnitude,
        weakMagnitude,
      })
      ?.catch(() => {});
}
function impact(force) {
  shake = Math.max(shake, force * 0.083);
  freeze = Math.max(freeze, 0.037 * force);
  const motor = prefs.rumble ? pad?.vibrationActuator : null;
  motor
    ?.playEffect?.("dual-rumble", {
      duration: Math.round(46 + force * 56),
      strongMagnitude: Math.min(1, force * 0.55),
      weakMagnitude: Math.min(1, 0.18 + force * 0.29),
    })
    ?.catch(() => {});
}
function rush(duration, center, volume) {
  if (!audio || !prefs.sound) return;
  const n = Math.floor(audio.sampleRate * duration),
    buffer = audio.createBuffer(1, n, audio.sampleRate),
    samples = buffer.getChannelData(0);
  for (let i = 0; i < n; i++)
    samples[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n) ** 2;
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = center;
  filter.frequency.exponentialRampToValueAtTime(
    center * 0.22,
    audio.currentTime + duration,
  );
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
}

const v = {
  yaw: 0,
  pitch: 0,
  sword: true,
  block: 0,
  kick: 0,
  swing: 0,
  bob: 0,
};
let spawnSerial = 0,
  nextOpening = 0,
  leadX = 0,
  leadZ = 0;
let lock = null,
  flick = 0,
  stamina = 100,
  rest = 0,
  tired = 0,
  counter = 0,
  heavyQueue = 0,
  duration = 0.54,
  power = 1,
  heavy = false,
  riposte = false,
  damageAngle = 0,
  warning = 0,
  guard = 100,
  broken = 0,
  blocking = false,
  parry = 0,
  swing = 0,
  flash = 0,
  hit = 0,
  mouse = 0,
  queuedPressure = 1,
  queued = false,
  switchWait = 0;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const bearing = (m) => Math.atan2(m.position.x - p.x, p.z - m.position.z);
const distance = (m) => m.position.distanceTo(p);
const elevation = (m) => Math.atan2(1.4 * m.scale.x - 1.53, distance(m));
function target(direction = 0, auto = false) {
  let best = Infinity,
    chosen = null;
  for (const m of enemies) {
    if (m === lock || occluded(m.position)) continue;
    const angle = wrap(
      bearing(m) - (direction && lock ? bearing(lock) : v.yaw),
    );
    const cost = direction
      ? (angle * direction + tau) % tau
      : Math.abs(angle) + distance(m) * 0.042;
    if (auto && distance(m) > 24) continue;
    if (auto && Math.abs(angle) > 1.65 && distance(m) > 5) continue;
    if (cost < best) {
      best = cost;
      chosen = m;
    }
  }
  lock = chosen || lock;
  if (lock && !auto) beep(770, 0.09, 1120);
}
function resetView() {
  spawnSerial = nextOpening = leadX = leadZ = 0;
  Object.assign(v, {
    yaw: 0,
    pitch: -0.094,
    block: 0,
    kick: 0,
    swing: 0,
    bob: 0,
  });
  lock = null;
  chain = freeze = 0;
  lastStrike = -10;
  cutHits.clear();
  v.cut = 1;
  v.recoil = v.combo = 0;
  stamina = 100;
  rest = tired = counter = heavyQueue = warning = 0;
  heavy = riposte = false;
  guard = 100;
  parry = -1;
  broken = swing = flash = hit = switchWait = 0;
  blocking = queued = false;
}
function hurt(m, amount, push, impulse) {
  impulse ??= { vector: m.position.clone().sub(p).normalize(), down: 0 };
  if (!impulse.vector.lengthSq()) impulse.vector.set(0, 0, -1);

  hit = 0.13;
  if (amount > 0) {
    if (Math.random() < stats.crit) {
      amount *= 2;
      triggerPerk("critical");
    }
    if (stats.opening) {
      stats.opening = false;
      triggerPerk("first");
    }
    const effect = Progress.elementHit(stats, m, time);
    if (effect) {
      amount += effect.damage;
      burst(m.position, [0xff5715, 0x77ebff, 0xfcd751, 0x9662fc][effect.id], 5);
      if (effect.combo) {
        triggerPerk("element");
        message("ELEMENT SERİSİ");
      }
    }
    stats.hp = Math.min(stats.max, stats.hp + stats.steal);
  }
  if (fury > 0) amount *= 2;
  stats.dealt = (stats.dealt || 0) + Math.min(amount, m.hp);
  if (amount > 0) {
    const height = (1.53 + Math.tan(v.pitch) * distance(m)) / m.scale.x;
    if (height > 1.68) {
      amount *= 1.48;
      m.breakPlate?.("head");
    } else if (height < 0.85) m.chill = time + 1.5;
    else if (m.type === "tank" || m.type === "boss") {
      m.plates = (m.plates ?? 2) - 1;
      if (m.plates >= 0) {
        if (!heavy && !blocking && !riposte) amount *= 0.82;
        m.breakPlate?.("arm");
      }
    }
    if (profile.gore !== false) {
      v.stain?.(m.position);
      stats.blood = (stats.blood || 0) + 1;
      burst(m.position, 0x830e09, 5);
    }
  }
  m.hp -= amount;
  if (amount > 0) m.scar?.();
  if (m.hp > 0)
    react(m, impulse, (push >= 1 ? 1 : 0.43) * (m.type === "boss" ? 0.55 : 1));
  else {
    if (impulse.down !== undefined && push >= 2.1 && distance(m) < 3.6) {
      finishTime = 0.44;
      v.finish = 1;
      message("BİTİRİŞ");
      impact(1.65);
    }
    beginFall(m, impulse, amount, push);
  }
  m.knock = push * (m.type === "boss" ? 1.9 : 8);

  burst(m.position, 0xffce72, 4);
  if (m.hp > 0) {
    if (push >= 1 && m.type !== "boss") {
      m.stun = push > 2 ? 0.82 : 0.34;
      m.wind = 0;
      m.followUp = 0;
    }
    if (m.position.length() > 17) m.position.setLength(17);
    return;
  }
  const follow = m === lock;
  kills++;
  if (stats.mastery && ++stats.mastery[v.weapon] === 8) {
    stats.evolution[v.weapon] = true;
    message(arm().name + " · EVRİM", 1.8);
  }
  for (const ally of enemies)
    if (
      ally !== m &&
      ally.position.distanceTo(m.position) < 4 &&
      ally.type !== "boss"
    ) {
      if (ally.type === "tank") {
        ally.rage = time + 3;
      } else if (ally.hp < ally.maximum * 0.7) ally.fear = time + 1.1;
    }
  if (kills === 1) award(0);
  if (kills === 20) {
    award(2);
    if (
      stats.daily &&
      profile.day !== stats.daily &&
      stats.daily === Progress.dayKey()
    ) {
      profile.day = stats.daily;
      profile.bank += 4;
      award(5);
      save();
      message("Günlük görev · +4 mühür", 2);
    }
  }
  if (m.type === "tank" || m.type === "boss") triggerPerk("elite");
  if (stats.event === 1) stats.coins++;
  if (stats.event === 3) stats.hp = Math.min(stats.max, stats.hp + 2);
  triggerPerk("kill");
  stats.coins +=
    1 + Math.floor(stats.fortune) + (Math.random() < stats.fortune % 1 ? 1 : 0);
  burst(m.position, 0xffb15a, 11);
  enemies.splice(enemies.indexOf(m), 1);
  m.fall = 0;
  fallen.push(m);
  if (m.signal) m.signal.visible = false;
  if (follow) {
    lock = null;
    target(0, true);
  }
  if (m.type === "boss") {
    victory = m;
    return;
  }
  if (Math.random() < 0.14) {
    const gem = spark(0x50ffbe, 0.46);
    gem.position.copy(m.position);
    gem.position.y = 0.43;
    drops.push(gem);
  }
}
function shoot(yaw) {
  const a = Math.cos(v.pitch),
    vx = Math.sin(yaw) * a,
    vy = Math.sin(v.pitch),
    vz = -Math.cos(yaw) * a;
  let near = Progress.rayCover(arena().cover, p, vx, vz, 39),
    enemyHit = null;
  for (const m of enemies) {
    const x = m.position.x - p.x,
      z = m.position.z - p.z,
      y = 1.4 * m.scale.x - 1.53;
    const along = x * vx + y * vy + z * vz;
    if (
      along > 0 &&
      along < near &&
      x * x + y * y + z * z - along * along < (m.r + 0.19) ** 2
    ) {
      near = along;
      enemyHit = m;
    }
  }
  v.breakNear?.(p, yaw, near, true);
  if (enemyHit && v.weapon !== 6) {
    hurt(
      enemyHit,
      stats.damage * stats.shot * 1.55 * arm().damage * (v.evolved ? 1.35 : 1),
      0.23,
    );
    rush(0.08, 580, 0.26);
  }
  const s = spark(0xffb641, 0.14);
  s.position.set(p.x, 1.53, p.z);
  Object.assign(s, { vx, vy, vz, left: near });
  if (v.weapon === 6) {
    s.arrow = true;
    s.dmg = stats.damage * stats.shot * 4.1 * (v.evolved ? 1.35 : 1);
    s.scale.set(0.035, 0.035, 0.65);
    s.rotation.y = -yaw;
  }
  shots.push(s);
}
function trigger(button) {
  const pressure = button?.value ?? Number(!!button?.pressed);
  return pressure >= 0.18 ? pressure : 0;
}
function spend(cost) {
  cost *= stats.cost;
  if (stamina < cost) {
    tired = 0.35;
    return false;
  }
  stamina -= cost;
  rest = 0.62;
  tired = 0;
  return true;
}
function nearPlayer(offset, forward, height) {
  const s = Math.sin(v.yaw),
    c = Math.cos(v.yaw);
  return {
    x: p.x + forward * s + offset * c,
    y: height,
    z: p.z - forward * c + offset * s,
  };
}
function contact(m, id, volume, rate = 1) {
  if (!spatial) return;
  const pos = m.position;
  const pull = Math.min(1, 0.94 / Math.max(0.01, distance(m)));
  spatial.play(
    id,
    { x: p.x + (pos.x - p.x) * pull, z: p.z + (pos.z - p.z) * pull },
    1.34,
    volume,
    rate,
  );
}
function combat(dt, attack, block, strong) {
  noteTime -= dt;
  bash = Math.max(0, bash - dt);
  finishTime = Math.max(0, finishTime - dt);
  v.bash = Math.sin(Math.PI * Math.min(1, Math.max(0, (bash - 0.49) / 0.33)));
  v.finish = profile.quiet ? 0 : finishTime / 0.44;
  if (block || !v.sword) charge = heavyQueue = 0;
  if (strong && v.sword && !block && fire <= 0 && dash <= 0 && !switchWait) {
    if (charge < 1 && charge + dt / 1.1 >= 1) pulse(134, 0.72, 0.23);
    charge = Math.min(1, charge + dt / 1.1);
    heavyQueue = 0.18;
  }
  if (!strong && charge > 0) heavyQueue = 0.18;
  v.charge = charge;
  if (
    block &&
    (attack || queued) &&
    !bash &&
    !broken &&
    fire <= 0 &&
    guard > 0 &&
    spend(16)
  ) {
    queued = 0;
    bash = 0.82;
    v.recoil = 0.6;
    impact(0.7);
    for (const m of [...enemies])
      if (
        distance(m) < 2.12 + m.r &&
        Math.abs(wrap(bearing(m) - v.yaw)) < 0.92
      ) {
        m.defend = 0;
        m.cool = 2;
        contact(m, "block", 0.42);
        hurt(m, 1.35 * stats.damage, 2.4);
      }
    if (victory) return;
  }
  rest -= dt;
  tired -= dt;
  counter = Math.max(0, counter - dt);
  warning -= dt;
  if (rest <= 0)
    stamina = Math.min(
      100,
      stamina + dt * stats.staminaRate * (block ? 11 : 26),
    );
  guard = Math.min(100, guard + (!block && !broken ? dt * 31 : 0));
  const raised = block && !broken && swing <= 0 && fire <= 0.08 && guard > 0;
  if (raised && !blocking && parry <= -0.38) parry = 0.21 + stats.parry;
  if (!!raised !== !!blocking)
    spatial?.play(
      raised ? "raise" : "lower",
      nearPlayer(-0.48, 0.55, 1.2),
      1.2,
      0.23,
    );
  blocking = raised;
  v.block += (Number(raised) - v.block) * Math.min(1, dt * 17);
  if (
    !block &&
    !raised &&
    !switchWait &&
    fire <= 0 &&
    dash <= 0 &&
    (!strong || !v.sword || charge >= 1) &&
    (attack || queued || (v.sword && (strong || heavyQueue)))
  ) {
    if (v.sword) {
      const charged = !!(strong || heavyQueue);
      if (counter > 0 || spend(charged ? 30 : 12)) {
        riposte = counter > 0;
        counter = tired = heavyQueue = queued = 0;
        heavy = charged && !riposte;
        power =
          heavy || riposte ? 1 : 0.8 + 0.2 * Number(attack || queuedPressure);
        power *= heavy ? 1 + 0.92 * charge : 1;
        charge = v.charge = 0;
        comboCount = time < comboUntil ? comboCount + 1 : 1;
        comboUntil = time + 1.05;
        if (comboCount % 3 === 0) {
          const cross = swingSide && lastSide === -swingSide;
          power *= heavy ? 1.42 : cross ? 1.32 : 1.22;
          triggerPerk("chain");
          if (cross && !heavy) stamina = Math.min(100, stamina + 12);
          message(
            heavy ? "EZİCİ SERİ" : cross ? "ÇAPRAZ SERİ" : "ÜÇLÜ SERİ",
            0.5,
          );
        }
        lastSide = swingSide;
        chain = heavy
          ? 2
          : riposte
            ? 0
            : swingSide
              ? swingSide > 0
                ? 0
                : 1
              : time - lastStrike < 0.91
                ? (chain + 1) % 3
                : 0;
        if (v.weapon === 2 || v.direction === 2) chain = 2;
        lastStrike = heavy || riposte ? -10 : time;
        cutHits.clear();
        duration = riposte ? 0.39 : heavy ? 0.88 : chain === 2 ? 0.72 : 0.54;
        duration *= arm().weight;
        power *= arm().damage * (v.evolved ? 1.35 : 1);
        swing = duration;
        fire = swing + (heavy ? 0.16 : 0.04);
      } else if (!strong) charge = heavyQueue = 0;
    } else {
      queued = 0;
      fire = stats.delay * arm().weight;
      v.kick = 1;
      pulse(64, 0.31, 0.58);
      beep(143, 0.19, 33);
      rush(0.18, 2600, 0.55);
      shake = 0.043;
      for (let i = 0; i < stats.count && state === "run"; i++)
        shoot(v.yaw + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.087);
    }
  }
  queued = Math.max(0, Number(queued) - dt);
  heavyQueue = Math.max(0, heavyQueue - dt);
  const before = 1 - swing / duration;
  swing = Math.max(0, swing - dt);
  const t = 1 - swing / duration;
  v.combo = chain;
  v.cut = t;
  v.swing = swing;
  if (before < 0.24 && t >= 0.24) {
    const side = chain === 2 ? 0.13 : chain === 1 ? -0.72 : 0.72;
    spatial?.play(
      "swing",
      nearPlayer(side, 0.69, 1.5),
      chain === 2 ? 2 : 1.6,
      heavy ? 0.37 : 0.26,
      heavy ? 0.78 : riposte ? 1.23 : 1,
      nearPlayer(-side, 0.96, chain === 2 ? 0.72 : 1.18),
    );
  }
  // Test the swept angular interval, including frames that span the entire contact.
  if (before < 0.58 && t >= 0.27) {
    const angle = (u) => 1.14 - (2.28 * (u - 0.27)) / 0.31;
    for (const m of [...enemies]) {
      if (state !== "run") break;
      const a = wrap(bearing(m) - v.yaw) * (chain === 1 ? -1 : 1);
      const d = distance(m);
      const radius = Math.atan2(m.r, d);
      if (
        cutHits.has(m) ||
        occluded(m.position) ||
        d > (chain === 2 || riposte ? 2.72 : 2.32) + m.r + arm().reach ||
        Math.abs(elevation(m) - v.pitch) >
          0.29 + Math.atan2(0.88 * m.scale.x, d)
      )
        continue;
      if (
        m.wind &&
        !m.ranged &&
        !m.disarmed &&
        Progress.clash(
          d,
          bearing(m) - v.yaw,
          Math.min(t, 0.58),
          m.wind / m.duration,
          chain === 1 ? -1 : 1,
          m.take,
          1.42 + arm().reach,
        )
      ) {
        m.wind = 0;
        m.recovery = 0.38;
        m.stun = 0.26;
        counter = 0.62;
        v.recoil = 1;
        fire += 0.14;
        m.position.addScaledVector(
          m.position.clone().sub(p).normalize(),
          0.29 * arm().weight,
        );
        contact(m, "parry", 0.86);
        burst(m.position, 0xffc25a, 14);
        impact(1.18);
        message("ÇELİK ÇARPIŞTI");
        if (!heavy) {
          swing = 0;
          v.swing = 0;
          break;
        }
      }
      if (chain === 2) {
        if (Math.abs(a) > 0.32 + radius || t < 0.4) continue;
      } else if (
        a > angle(Math.max(0.27, before)) + radius ||
        a < angle(Math.min(0.58, t)) - radius
      )
        continue;
      if (
        m.defend > 0 &&
        !heavy &&
        !riposte &&
        Math.abs(
          wrap(
            Math.atan2(p.x - m.position.x, p.z - m.position.z) - m.rotation.y,
          ),
        ) < 1.18
      ) {
        cutHits.add(m);
        contact(m, "block", 0.65);
        impact(0.69);
        if (m.defend > 0.49) {
          fire += 0.28;
          m.ready = time;
          message("SAVUŞTURULDU");
        } else message("BLOK");
        m.defend = 0;
        m.poiseHits = (m.poiseHits || 0) + 1;
        if (m.poiseHits >= 2) {
          m.stun = 1.2;
          m.poiseHits = 0;
          counter = 1;
          message("GARD KIRILDI");
        } else if (m.role === "duelist") {
          m.ready = time;
          m.followUp = 1;
        }
        continue;
      }
      if ((m.defend && heavy) || riposte) {
        m.disarmed = true;
        if (m.sword) m.sword.visible = false;
        m.wind = 0;
        m.stun = 1;
        message("SİLAHSIZ");
      }
      m.defend = 0;
      if (!cutHits.size) {
        if (heavy) triggerPerk("heavy");
        impact(chain === 2 ? 1.45 : 0.87);
      }
      spatial?.play(
        "hit",
        m.position,
        1.28 * m.scale.x,
        (cutHits.size ? 0.42 : heavy || riposte ? 1 : 0.84) * power,
        heavy ? 0.78 : chain === 2 ? 0.91 : 1,
      );
      cutHits.add(m);
      hurt(
        m,
        stats.damage *
          power *
          stats.blade *
          (heavy ? stats.charge : 1) *
          (riposte ? 9 : heavy ? 7.6 : chain === 2 ? 5.1 : 3.15),
        riposte
          ? 3.2
          : heavy
            ? 2.8
            : chain === 2
              ? 2.1
              : 1 + 0.45 * (power - 0.8),
        cutImpulse(
          chain,
          Math.max(0.27, Math.min(0.58, 0.27 + (0.31 * (1.14 - a)) / 2.28)),
          v.yaw,
          v.pitch,
        ),
      );
    }
  }
  if (t >= 0.27 && before < 0.58) v.breakNear?.(p, v.yaw, heavy ? 3.3 : 2.6);
  for (const s of [...shots]) {
    const d = Math.min(s.left, dt * 38);
    s.left -= d;
    s.position.x += d * s.vx;
    s.position.y += d * s.vy;
    s.position.z += d * s.vz;
    if (s.arrow) {
      s.vy -= dt * 0.19;
      const victim = enemies.find(
        (a) =>
          Math.hypot(
            a.position.x - s.position.x,
            a.position.z - s.position.z,
          ) <=
            a.r + 0.23 &&
          s.position.y > 0 &&
          s.position.y < a.scale.x * 2.2,
      );
      if (victim) {
        hurt(victim, s.dmg, 0.5);
        s.left = 0;
      }
    }
    if (s.left <= 0 || s.position.y < 0) remove(shots, s);
  }
}
function radar() {
  const ctx = $("radar").getContext("2d");
  ctx.clearRect(0, 0, 180, 180);
  ctx.beginPath();
  ctx.moveTo(90, 90);
  ctx.lineTo(22, 32);
  ctx.lineTo(158, 32);
  ctx.fillStyle = "#64ffdf25";
  ctx.fill();
  for (const m of enemies) {
    const a = bearing(m) - v.yaw,
      d = Math.min(78, distance(m) * 4.5);
    ctx.fillStyle = m === lock ? "#ffdc62" : "#ff6285";
    ctx.beginPath();
    ctx.arc(
      90 + Math.sin(a) * d,
      90 - Math.cos(a) * d,
      m.type === "boss" ? 10 : 5,
      0,
      tau,
    );
    ctx.fill();
  }
  ctx.fillStyle = "#90ffda";
  ctx.fillRect(86, 86, 8, 8);
}
function recoil(m, dt) {
  if (!m.reaction) return;
  const decay = Math.exp(-9 * dt);
  m.position.addScaledVector(m.reaction.travel, (m.knock * (1 - decay)) / 9);
  m.knock *= decay;
  if (m.position.length() > 17.5) m.position.setLength(17.5);
}
const reachOf = (m) => m.r + (m.type === "boss" ? 1.85 : 1.23);
// Reserve the inner ring for a pair. Waiting time and recovery rotate the pair.
function coordinate(dt) {
  const order = [];
  let busy = time < nextOpening;
  for (const m of enemies) {
    if (m.ranged) {
      m.engaged = false;
      continue;
    }
    const gap = distance(m) - reachOf(m);
    busy ||= m.wind > 0;
    m.wait =
      gap < 3 && !m.wind && !m.recovery && !m.stun
        ? Math.min(4, m.wait + dt)
        : 0;
    m.rank =
      (m.wind ? -100 : gap) -
      (m.engaged ? 0.55 : 0) -
      m.wait * 0.7 -
      (m.followUp ? 1 : 0) +
      (m.stun || (m.recovery && !m.followUp) ? 2 : 0) -
      (m.type === "boss" ? 1.2 : 0);
    order.push(m);
  }
  order.sort((a, b) => a.rank - b.rank);
  let chosen = null;
  for (let i = 0; i < order.length; i++) {
    const m = order[i];
    m.engaged = i < 2 || !!m.wind;
    if (
      !busy &&
      !chosen &&
      m.engaged &&
      !m.stun &&
      !m.recovery &&
      time >= m.ready &&
      distance(m) <= reachOf(m) - 0.19 &&
      Math.abs(
        wrap(Math.atan2(p.x - m.position.x, p.z - m.position.z) - m.rotation.y),
      ) < 0.38
    )
      chosen = m;
  }
  return chosen;
}
function approach(m, d, reach, dt) {
  const q = m.position,
    swift = m.type === "swift",
    tank = m.type === "tank";
  const blockedPath = stats.dungeon && occluded(q);
  const goal = blockedPath ? Progress.corridor(arena(), p, q) : p;
  const dist = Math.max(0.001, Math.hypot(goal.x - q.x, goal.z - q.z));
  const ux = (goal.x - q.x) / dist,
    uz = (goal.z - q.z) / dist;
  const gap = d - reach,
    close = m.engaged;
  const radial = close
    ? Math.min(1, Math.max(0, (gap + 0.19) * 4 + 0.55))
    : Math.max(-0.55, Math.min(1, (gap - 1.32) * 0.94));
  // Flankers arc around the group, then straighten as they commit.
  const arc = swift
    ? Math.min(1, Math.max(0, (gap - 0.45) / 2), Math.max(0, (11 - d) / 3))
    : 0;
  const flank = m.side * (arc * 0.86 + (!close && gap < 3 ? 0.48 : 0));
  const predict = tank ? Math.min(0.65, Math.max(0, gap * 0.15)) : 0;
  let x = ux * radial + uz * flank + (leadX * predict) / Math.max(1, d),
    z = uz * radial - ux * flank + (leadZ * predict) / Math.max(1, d);
  for (const other of enemies) {
    if (
      other === m ||
      Math.abs(q.x - other.position.x) > 3.6 ||
      Math.abs(q.z - other.position.z) > 3.6
    )
      continue;
    const sx = q.x - other.position.x,
      sz = q.z - other.position.z;
    const radius = m.r + other.r + 0.66,
      len2 = sx * sx + sz * sz;
    if (len2 >= radius * radius) continue;
    const len = Math.sqrt(len2) || 0.001;
    const force = ((radius - len) * (close ? 0.64 : 1.48)) / len;
    x += sx * force;
    z += sz * force;
  }
  for (const c of arena().cover) {
    const dx = c.x - q.x,
      dz = c.z - q.z,
      along = dx * ux + dz * uz,
      side = dx * uz - dz * ux;
    const clearance = c.r + m.r + 0.25;
    if (
      along > 0 &&
      along < Math.min(d, clearance + 1.6) &&
      Math.abs(side) < clearance
    ) {
      const steer =
        -(Math.sign(side) || m.side) * (1.5 - Math.abs(side) / clearance);
      x += uz * steer;
      z -= ux * steer;
    }
  }
  if (m.role === "warden") {
    const ally = enemies.find(
      (a) => a.ranged && a.position.distanceTo(q) < 5 && distance(a) < d + 2,
    );
    if (ally && d > 4) {
      x += (ally.position.x + ux * 1.7 - q.x) * 0.5;
      z += (ally.position.z + uz * 1.7 - q.z) * 0.5;
    }
  }
  if (stats.style < -0.28 && !m.ranged) {
    x += uz * m.side * 0.65;
    z -= ux * m.side * 0.65;
  }
  if (blockedPath) {
    x = ux;
    z = uz;
  }
  const limit =
      (m.speed * (m.chill > time ? 0.52 : 1)) / Math.max(1, Math.hypot(x, z)),
    blend = 1 - Math.exp(-dt * (swift ? 12 : 8));
  m.vx += (x * limit - m.vx) * blend;
  m.vz += (z * limit - m.vz) * blend;
  const ox = q.x,
    oz = q.z;
  q.x += m.vx * dt;
  q.z += m.vz * dt;
  if (q.length() > 17.5) q.setLength(17.5);
  const travel = Math.hypot(q.x - ox, q.z - oz);
  m.span = swift ? 2.52 : 1.36;
  const prev = m.stride;
  const advance = m.vx * Math.sin(m.rotation.y) + m.vz * Math.cos(m.rotation.y);
  if (advance < -0.2 * m.speed) m.reverse = true;
  if (advance > 0.04 * m.speed) m.reverse = false;
  m.stride += ((m.reverse ? -1 : 1) * travel) / (m.span * m.scale.x);
  if (Math.floor(prev * 2) !== Math.floor(m.stride * 2) && d < 13) {
    const foot = (Math.floor(m.stride * 2) % 2 ? 1 : -1) * m.scale.x * 0.14;
    const weight = m.type === "boss" ? 1.65 : tank ? 1.32 : swift ? 0.8 : 1;
    v.print?.(
      q,
      -m.rotation.y,
      m.side * (Math.floor(m.stride * 2) % 2 ? 1 : -1),
    );
    const speed = Math.min(1, travel / Math.max(0.0001, dt * m.speed));
    spatial?.play(
      "step",
      {
        x: q.x + foot * Math.cos(m.rotation.y),
        z: q.z - foot * Math.sin(m.rotation.y),
      },
      0.08,
      0.42 * weight * Math.sqrt(speed),
      1 / weight,
    );
  }
  return Math.min(1, travel / Math.max(0.00001, dt * m.speed));
}
function cast(m, angle = 0) {
  const mage = m.role === "mage" || m.type === "boss",
    speed = mage ? 6.8 : 10;
  const b = spark(mage ? 0x965cff : 0xffaf58, mage ? 0.24 : 0.115);
  b.position.copy(m.position);
  b.position.y = 1.37;
  const a = Math.atan2(p.x - b.position.x, p.z - b.position.z) + angle;
  b.vx = Math.sin(a) * speed;
  b.vz = Math.cos(a) * speed;
  b.ttl = 3.6;
  b.harm = mage ? 16 : 10;
  b.origin = m;
  bolts.push(b);
  spatial?.play("swing", m.position, 1.4, 0.37, mage ? 0.64 : 1.31);
}
function spells(dt) {
  for (const b of [...bolts]) {
    b.position.x += dt * b.vx;
    b.position.z += dt * b.vz;
    b.ttl -= dt;
    if (
      b.ttl < 0 ||
      arena().cover.some(
        (c) => Math.hypot(b.position.x - c.x, b.position.z - c.z) < c.r,
      )
    ) {
      remove(bolts, b);
      continue;
    }
    if (Math.hypot(p.x - b.position.x, p.z - b.position.z) > 0.56) continue;
    const a = Math.atan2(-b.vx, b.vz);
    remove(bolts, b);
    if (immune > 0) continue;
    if (blocking && Math.abs(wrap(a - v.yaw)) < 1.29) {
      triggerPerk(parry > 0 ? "parry" : "block");
      contact(b, parry > 0 ? "parry" : "block", 0.64);
      v.recoil = 1;
      if (parry > 0) {
        counter = 1.15;
        if (enemies.includes(b.origin)) hurt(b.origin, 3 * stats.damage, 1);
      } else guard = Math.max(0, guard - 17 * stats.guardRate);
      if (!guard) {
        broken = 1.45;
        triggerPerk("guard");
        blocking = false;
      }
    } else {
      stats.hp -= b.harm * stats.armor;
      warning = 0.85;
      damageAngle = a;
      flash = 0.32;
      immune = 0.58;
      v.scars++;
      triggerPerk("wound");
      impact(1);
      if (stats.hp <= 0) return panel("lose");
    }
  }
}
function update(dt, [x, z, ax, az, attack, block, strong]) {
  if (freeze > 0) {
    freeze -= dt;
    return;
  }
  if (finishTime > 0.18) dt *= 0.55;
  v.recoil = Math.max(0, v.recoil - dt * 5);
  advancePhysics(dt);
  for (const m of [...fallen]) {
    m.fall += dt;
    const speed = m.doll?.impact() || 0;
    if (speed > 1.4 && !m.landed) {
      m.landed = true;
      spatial?.play(
        "fall",
        m.position,
        0.19,
        Math.min(0.79, 0.13 * speed),
        0.94,
      );
    }
    if (m.fall > 4.5) remove(fallen, m);
  }
  if (victory) {
    if (victory.fall >= 1.6) {
      if (stats.story && level < 30) {
        victory = null;
        visit();
        return;
      }
      if (profile.endless) {
        victory = null;
        choose();
      } else panel("win");
    }
    return;
  }
  if (
    !enemies.length &&
    !bossWave() &&
    time >= 24 &&
    !fallen.some((m) => m.fall < 1.48)
  )
    return choose();
  stats.seconds = (stats.seconds || 0) + dt;
  time += dt;
  fury = Math.max(0, fury - dt);
  spawn -= dt;
  cd -= dt;
  immune -= dt;
  dash -= dt;
  fire -= dt;
  shake = Math.max(0, shake - dt);
  v.kick = Math.max(0, v.kick - dt * 7);
  parry -= dt;
  flash -= dt;
  hit -= dt;
  if (broken > 0 && broken <= dt) guard = 40;
  switchWait = Math.max(0, switchWait - dt);
  broken = Math.max(0, broken - dt);
  stats.hp = Math.min(
    stats.max,
    stats.hp + dt * (stats.regen + (stats.event === 2 ? 3 : 0)),
  );
  if (spawn <= 0 && (time < 24 || bossWave()) && enemies.length < 48) {
    const a = spawnRandom() * tau,
      r = spawnRandom();
    enemy(
      level >= 4 && r < 0.08
        ? "giant"
        : level >= 3 && r < 0.17
          ? "warden"
          : level >= 3 && r < 0.26
            ? "mage"
            : level >= 2 && r < 0.4
              ? "archer"
              : level >= 2 && r > 0.88
                ? "duelist"
                : level >= 3 && r > 0.74
                  ? "tank"
                  : level >= 2 && r > 0.56
                    ? "swift"
                    : "imp",
      Math.sin(a) * 17.5,
      Math.cos(a) * 17.5,
    );
    spawn = bossWave()
      ? 1.12
      : Math.max(0.43, 1.48 - level * 0.168 - time * 0.008);
  }
  if (lock) {
    const dir =
      !block && !attack && !strong && Math.abs(ax) > 0.65 ? Math.sign(ax) : 0;
    if (dir && !flick) target(dir);
    flick = dir;
  } else {
    v.yaw += ax * dt * 3.1 * prefs.speed;
    v.pitch = Math.max(
      -1.46,
      Math.min(1.25, v.pitch - az * dt * 2 * prefs.speed),
    );
  }
  const len = Math.hypot(x, z),
    c = Math.cos(v.yaw),
    s = Math.sin(v.yaw);
  if (dash <= 0 || dash + dt >= 0.16) {
    dx = len ? (x * c - z * s) / len : s;
    dz = len ? (x * s + z * c) / len : -c;
  }
  const speed =
    dash > 0
      ? 22
      : stats.speed *
        (stats.cold > time ? 0.55 : 1) *
        Math.min(1, len) *
        (block ? 0.52 : 1);
  const oldX = p.x,
    oldZ = p.z;
  p.x += dx * dt * speed;
  p.z += dz * dt * speed;
  Progress.resolveCover(arena().cover, p, 0.42);
  if (p.length() > 16.5) p.setLength(16.5);
  const tracking = 1 - Math.exp(-dt * 6);
  leadX += ((p.x - oldX) / Math.max(0.001, dt) - leadX) * tracking;
  leadZ += ((p.z - oldZ) / Math.max(0.001, dt) - leadZ) * tracking;
  swingSide =
    Math.abs(ax) > 0.48 ? Math.sign(ax) : Math.abs(x) > 0.46 ? Math.sign(x) : 0;
  v.direction = Math.abs(az) > 0.55 ? 2 : swingSide;
  if (!lock && profile.assist) target(0, true);
  stats.style =
    (stats.style || 0) * 0.99 + (block ? 0.01 : !v.sword ? -0.01 : 0);
  v.drive += (Math.min(1, len) - v.drive) * (1 - Math.exp(-dt * 9));
  v.fatigue = 1 - stamina / 100;
  const oldStride = v.stride || 0;
  v.stride = (v.stride || 0) + Math.hypot(p.x - oldX, p.z - oldZ) / 2.25;
  if (Math.floor(oldStride * 2) !== Math.floor(v.stride * 2)) {
    spatial?.play("step", p, 0.1, 0.24, 1);
    v.print?.(p, v.yaw, Math.floor(v.stride * 2) % 2 ? 1 : -1);
  }
  v.bob =
    Math.sin(v.stride * tau * 2) * v.drive +
    0.21 * Math.sin(clock * (2.5 + v.fatigue * 2)) * (1 + v.fatigue * 1.7);
  if (lock && (distance(lock) > 24 || occluded(lock.position))) {
    lock = null;
    target(0, true);
  }
  if (lock) {
    const smooth = 1 - Math.exp(-dt * (distance(lock) < 2 ? 13 : 18));
    v.yaw += Math.max(
      -dt * 9,
      Math.min(dt * 9, wrap(bearing(lock) - v.yaw) * smooth),
    );
    const lead = Math.min(
      0.18,
      Math.max(
        -0.18,
        (((lock.vx || 0) * Math.cos(v.yaw) + (lock.vz || 0) * Math.sin(v.yaw)) *
          0.07) /
          Math.max(1, distance(lock)),
      ),
    );
    v.yaw += lead * smooth;
    v.pitch += (elevation(lock) - v.pitch) * smooth;
  }
  spatial?.listen(p, v);
  combat(dt, attack, block, strong);
  if (state !== "run" || victory) return;
  spells(dt);
  if (state !== "run" || victory) return;
  const attacker = coordinate(dt);
  for (const m of [...enemies]) {
    const q = m.position,
      d = distance(m);
    const boss = m.type === "boss",
      reach = reachOf(m);
    m.stun = Math.max(0, m.stun - dt);
    m.recovery = Math.max(0, m.recovery - dt);
    const facing = wrap(Math.atan2(p.x - q.x, p.z - q.z) - m.rotation.y);
    const turnRate = dt * (boss ? 3.6 : m.type === "swift" ? 8 : 5.4);
    if (!m.wind && !m.stun)
      m.rotation.y += Math.max(-turnRate, Math.min(turnRate, facing));
    recoil(m, dt);
    if (m.reaction) m.reaction.age += dt;
    if (q.length() > 17.5) q.setLength(17.5);
    m.cool -= dt;
    m.defend = Math.max(0, m.defend - dt);
    if (m.stun) m.defend = 0;
    if (
      (m.role === "warden" || m.role === "duelist" || boss) &&
      !m.stun &&
      !m.wind &&
      !m.recovery &&
      d < 3.4 &&
      swing > 0 &&
      m.cool <= 0
    ) {
      m.defend = 0.72;
      m.cool = 2.5;
    }
    if (boss && time >= (m.special ?? 4)) {
      bossMove(m);
      m.special = time + 7;
    }
    if (m.rush > 0) {
      if (d < 1.7 && immune <= 0 && !blocking) {
        stats.hp -= 12 * stats.armor;
        immune = 0.6;
        if (stats.hp <= 0) return panel("lose");
      }
      m.rush -= dt;
      q.x -= Math.sin(m.heading) * dt * 10;
      q.z += Math.cos(m.heading) * dt * 10;
      v.breakNear?.(q, m.heading + Math.PI, 1.8);
    }
    if (m.rage > time && !m.angry) {
      m.speed *= 1.38;
      m.angry = true;
    }
    if (m.angry && time >= m.rage) {
      m.speed /= 1.38;
      m.angry = false;
    }
    if (boss) {
      const phase =
        m.hp < m.maximum * 0.33 ? 3 : m.hp < m.maximum * 0.67 ? 2 : 1;
      if (phase > m.phase) {
        m.phase = phase;
        m.speed *= 1.32;
        message("EVRE " + phase, 1.6);
        m.volley = time + 0.65;
      }
      if (m.phase > 1 && !m.stun && time >= m.volley) {
        for (let i = 1 - m.phase; i < m.phase; i++) cast(m, i * 0.19);
        m.volley = time + 5.7 - m.phase;
      }
    }
    let walking = 0;
    if (m.fear > time && !m.wind) {
      m.translateZ(-dt * m.speed);
      walking = 1;
      m.stride -= dt;
    } else if (m.ranged && !m.stun) {
      if (d > 11 || occluded(q)) walking = approach(m, d, reach, dt);
      else if (d < 4) {
        m.translateZ(-dt * m.speed * 0.7);
        m.stride -= dt;
        walking = 0.7;
      }
      if (d < 15 && !occluded(q) && time >= m.ready) {
        if (!m.wind) {
          m.duration = m.wind = 0.72;
          m.take = 1;
        }
        m.wind = Math.max(0, m.wind - dt);
        if (!m.wind) {
          cast(m);
          m.recovery = 0.52;
          m.ready = time + (m.role === "mage" ? 3.9 : 2.95);
        }
      } else m.wind = 0;
    } else if (!m.stun && !m.wind && !m.recovery && !m.defend) {
      if (d > reach - 0.19 || !m.engaged || occluded(q)) {
        if (d > reach) m.followUp = 0;
        walking = approach(m, d, reach, dt);
      } else if (m === attacker) {
        m.wait = 0;
        m.duration =
          m.type === "swift"
            ? 0.34
            : boss
              ? 0.84
              : m.type === "tank"
                ? 0.7
                : 0.51;
        if (boss) m.duration /= 1 + (m.phase - 1) * 0.17;
        if (m.followUp) m.duration *= 0.82;
        if (stats.style > 0.36 && m.role === "duelist" && !m.followUp) {
          m.feint = true;
          m.duration *= 1.2;
        }
        if (stats.style < -0.3) m.duration *= 0.85;
        if (m.role === "giant") v.breakNear?.(q, Math.PI - m.rotation.y, 2.3);
        m.take = (m.take + 1) % 3;
        m.wind = m.duration;
        m.aim = bearing(m);
        spatial?.play("raise", q, 1.23 * m.scale.x, 0.32, boss ? 0.64 : 0.87);
      }
    }
    if (!walking) m.vx = m.vz = 0;
    const smooth = 1 - Math.exp(-dt * 12);
    const lateral =
      (m.vx * Math.cos(m.rotation.y) - m.vz * Math.sin(m.rotation.y)) / m.speed;
    const angle = Math.atan2(
      lateral * (m.reverse ? -1 : 1),
      Math.max(
        0.12,
        Math.abs(
          m.vx * Math.sin(m.rotation.y) + m.vz * Math.cos(m.rotation.y),
        ) / m.speed,
      ),
    );
    m.turn += (angle - m.turn) * smooth;
    m.lean += (lateral - m.lean) * smooth;
    m.poise +=
      (Number(d < reach + 1.9 && !m.stun && !m.wind && !m.recovery) - m.poise) *
      smooth;
    m.gait = (m.gait ?? 0) + (Math.sqrt(walking) - (m.gait ?? 0)) * smooth;
    const separation = q.distanceTo(p);
    if (separation < m.r + 0.48 && !m.wind) {
      const offset = m.r + 0.48 - separation;
      q.x +=
        offset *
        (separation ? (q.x - p.x) / separation : -Math.sin(m.rotation.y));
      q.z +=
        offset *
        (separation ? (q.z - p.z) / separation : -Math.cos(m.rotation.y));
    }
    for (const other of enemies) {
      if (other === m) break;
      if (
        Math.abs(q.x - other.position.x) > 3 ||
        Math.abs(q.z - other.position.z) > 3
      )
        continue;
      const pos = other.position,
        l = q.distanceTo(pos),
        over = (m.r + other.r) * 0.89 - l;
      if (over > 0 && l > 0.001) {
        const nx = (q.x - pos.x) / l,
          nz = (q.z - pos.z) / l;
        const share = other.r ** 2 / (m.r ** 2 + other.r ** 2);
        const impulse =
          Math.max(0, (other.vx - m.vx) * nx + (other.vz - m.vz) * nz) * 0.82;
        q.x += nx * over * share;
        q.z += nz * over * share;
        pos.x -= nx * over * (1 - share);
        pos.z -= nz * over * (1 - share);
        m.vx += nx * impulse * share;
        m.vz += nz * impulse * share;
        other.vx -= nx * impulse * (1 - share);
        other.vz -= nz * impulse * (1 - share);
        Progress.resolveCover(arena().cover, pos, other.r);
        if (pos.length() > 17.5) pos.setLength(17.5);
      }
    }
    if (q.length() > 17.5) q.setLength(17.5);
    Progress.resolveCover(arena().cover, q, m.r);
    if (m.ranged) continue;
    if (m.wind > 0) {
      m.wind = Math.max(0, m.wind - dt);
      if (m.feint && m.wind < m.duration * 0.35) {
        m.feint = false;
        m.wind = 0;
        m.ready = time + 0.14;
        m.followUp = 1;
        continue;
      }
      if (m.wind > 0) continue;
      nextOpening = time + (boss ? 0.38 : 0.27);
      m.recovery = boss ? 0.84 : 0.52;
      const limit = boss
        ? 2 + m.phase
        : m.role === "duelist"
          ? 3
          : m.type === "swift"
            ? 2
            : 1;
      m.followUp = (m.followUp + 1) % limit;
      m.ready = time + m.recovery + (m.followUp ? 0 : limit > 1 ? 0.55 : 0.18);
      spatial?.play("swing", q, 1.35 * m.scale.x, 0.36, boss ? 0.69 : 1.05);
      if (
        distance(m) > reach ||
        occluded(q) ||
        immune > 0 ||
        Math.abs(wrap(bearing(m) - m.aim)) > 0.92
      ) {
        m.followUp = 0;
        continue;
      }
      if (blocking && Math.abs(wrap(bearing(m) - v.yaw)) < 1.27) {
        const aligned = v.direction !== 0 && v.direction === [1, -1, 2][m.take];
        const perfect = parry > 0 || aligned;
        triggerPerk(perfect ? "parry" : "block");
        v.recoil = 1;
        impact(perfect ? 1.35 : 0.7);

        if (perfect) {
          pulse(146, 0.4, 0.98);
          parry = 0;
          counter = 1.15;
          m.followUp = 0;
          m.stun = 0.82;
        }
        guard = Math.max(
          0,
          guard - stats.guardRate * (perfect ? 0 : m.type === "boss" ? 48 : 23),
        );
        if (!guard) {
          broken = 1.45;
          triggerPerk("guard");
          blocking = false;
          parry = 0;
        }
        burst(q, 0x55ffed, 10);
        contact(
          m,
          perfect ? "parry" : broken ? "break" : "block",
          perfect ? 0.82 : broken ? 0.68 : 0.49,
          boss ? 0.83 : 1,
        );
        hurt(m, perfect ? stats.damage * 3 : 0, perfect ? 0.75 : 1.65);
        if (state !== "run" || victory) return;
      } else {
        stats.hp -=
          stats.armor *
          (m.disarmed ? 0.42 : 1) *
          (m.type === "boss" ? 26 : m.role === "giant" ? 22 : 13);
        v.scars++;
        triggerPerk("wound");
        immune = 0.74;
        impact(1.4);
        shake = 0.14;
        flash = 0.32;
        damageAngle = bearing(m);
        pulse(
          170,
          Math.sin(damageAngle - v.yaw) < 0 ? 0.86 : 0.12,
          Math.sin(damageAngle - v.yaw) >= 0 ? 0.86 : 0.12,
        );
        warning = 0.85;
        contact(m, "hit", 0.85, 0.68);
        if (stats.hp <= 0) return panel("lose");
      }
    }
  }
  radar();
  const lesson = stats.tutorial;
  if (
    level === 1 &&
    lesson &&
    [false, len > 0.2, !!lock, attack, block, dash > 0][lesson]
  ) {
    stats.tutorial++;
    if (stats.tutorial > 5) {
      profile.trained = true;
      stats.tutorial = 0;
      save();
      message("Eğitim tamamlandı");
    }
  }
  $("brief").textContent =
    level === 1 && stats.tutorial
      ? stats.tutorial +
        "/5 · " +
        ["", "Hareket", "Hedef kilidi", "Saldır", "Kalkan", "Atıl"][
          stats.tutorial
        ]
      : time < 5
        ? [
            "",
            "Akın · Hızlı düşmanlar · +1 sikke",
            "Bereket · Hızlı yenilenme",
            "Kan ayı · Düşman yenince +2 can",
          ][stats.event || 0]
        : "";
  $("guide").hidden = (time > 6 && !stats.tutorial) || level > 1;
  $("hud").style.boxShadow = flash > 0 ? "inset 0 0 100px #ff205980" : "none";
  $("reticle").className = hit > 0 ? "hit" : lock ? "locked" : "";
  $("target").textContent = lock
    ? "◆ " +
      {
        imp: "Nöbetçi",
        swift: "Akıncı",
        tank: "Zırhlı",
        duelist: "Çift kılıç",
        archer: "Okçu",
        mage: "Büyücü",
        giant: "Dev",
        warden: "Ağır şövalye",
        boss: Progress.chapters[storyId()][0],
      }[lock.role] +
      " · " +
      Math.ceil(distance(lock)) +
      " m   ·   ♥ " +
      Math.ceil(lock.hp)
    : "";
  $("direction").style.transform =
    "rotate(" + wrap(damageAngle - v.yaw) + "rad)";
  $("direction").style.opacity = Math.max(0, Math.min(1, warning * 2));
  $("stamina").style.width = stamina + "%";
  $("reserve").textContent = "DAYANIKLILIK  " + Math.floor(stamina);
  $("feedback").textContent =
    noteTime > 0
      ? notice
      : charge > 0
        ? "GÜÇ %" + Math.round(charge * 100)
        : fury > 0
          ? "ÖFKE · 2×"
          : counter > 0
            ? v.sword
              ? pad
                ? "KARŞI SALDIRI · " + padName(6) + " bırak + " + padName(7)
                : "KARŞI SALDIRI · Kalkanı indir ve saldır"
              : "KARŞI SALDIRI · Kılıca geç"
            : tired > 0
              ? "DAYANIKLILIK YETERSİZ"
              : swing && riposte
                ? "KARŞI SALDIRI"
                : swing && heavy
                  ? "AĞIR VURUŞ"
                  : "";
  $("energy").style.width = guard + "%";
  $("loadout").textContent =
    arm().name.toLocaleUpperCase("tr") +
    (v.evolved ? " ✦" : "") +
    "   /   " +
    (broken ? "KALKAN KIRILDI" : blocking ? "BLOK" : "KALKAN") +
    " " +
    Math.ceil(guard);
  for (const m of [...drops]) {
    m.rotation.y += dt * 3;
    if (m.position.distanceTo(p) < 1.7 && stats.hp < stats.max) {
      stats.hp = Math.min(stats.max, stats.hp + 15 * stats.heal);
      triggerPerk("crystal");
      remove(drops, m);
      beep(620, 0.15, 930);
    }
  }
  for (const m of [...dust]) {
    m.position.x += dt * m.vx;
    m.position.z += dt * m.vz;
    m.position.y += dt * m.vy;
    m.vy -= dt * 17;
    if ((m.life -= dt) < 0) remove(dust, m);
  }
  if (victory) return;
  $("life").textContent = "♥  " + Math.ceil(stats.hp) + " / " + stats.max;
  $("hp").style.width = (stats.hp / stats.max) * 100 + "%";
  $("dash").style.width =
    (1 - Math.max(cd, 0) / (1.9 * stats.dashRate)) * 100 + "%";
  $("wave").textContent =
    "DALGA " +
    level +
    (profile.endless ? " ∞ · " : stats.story ? "/30 · " : "/5 · ") +
    (bossWave()
      ? Progress.chapters[storyId()][0] +
        " · EVRE " +
        enemies[0].phase +
        " ♥ " +
        Math.ceil(enemies[0].hp)
      : time < 24
        ? Math.ceil(24 - time) + " sn"
        : "Kalan " + enemies.length);
  $("score").textContent = "✦  " + kills + " · " + stats.coins + " ◈";
}
const net = window.coop;
let buddy = null,
  guestMode = false,
  packetAt = 0,
  allyFire = 0,
  remoteActors = new Map(),
  netMap;
function dropBuddy() {
  if (!buddy) return;
  scene.remove(buddy);
  buddy.dispose?.();
  buddy = null;
}
function companion() {
  if (!buddy) {
    buddy = actor("imp");
    buddy.role = "imp";
    buddy.outfit?.();
    buddy.position.set(2, 0, 0);
    buddy.type = "imp";
    buddy.wind = buddy.recovery = buddy.stun = buddy.stride = 0;
    buddy.take = 0;
    buddy.gait = 0;
    buddy.mirrorSkin?.material.color.set(0x45bac3);
  }
  return buddy;
}
if (net) {
  net.enter = () => {
    clear();
    level = 1;
    stats = Progress.startStats(profile);
    guestMode = true;
    screen("run");
    resetView();
    v.sword = false;
    v.weapon = 1;
    $("brief").textContent = "Ev sahibi bekleniyor · Esc";
  };
  net.exit = () => {
    guestMode = false;
    $("radar").hidden = false;
    dropBuddy();
    remoteActors.clear();
    menu();
  };
}
function team(dt) {
  if (!net?.ready) {
    dropBuddy();
    return;
  }
  const m = companion(),
    q = m.position;
  m.visible = state === "run";
  if (m.visible && !victory) {
    if (m.wave !== v.wave) {
      q.set(2, 0, 0);
      m.wave = v.wave;
    }
    const [x, z, yaw, attack] =
      performance.now() - net.at < 320 && net.input ? net.input : [0, 0, 0, 0];
    q.x += dt * 5 * Math.sign(x) * Math.min(1, Math.abs(x));
    q.z += dt * 5 * Math.sign(z) * Math.min(1, Math.abs(z));
    Progress.resolveCover(arena().cover, q, 0.5);
    if (q.length() > 16) q.setLength(16);
    m.rotation.y = Math.PI - yaw;
    m.gait = Math.min(1, Math.hypot(x, z));
    m.stride += dt * m.gait * 2;
    pose(m, clock, dt);
    allyFire -= dt;
    if (attack && allyFire <= 0 && !victory) {
      allyFire = 0.32;
      const dx = Math.sin(yaw),
        dz = -Math.cos(yaw);
      let near = Progress.rayCover(arena().cover, q, dx, dz, 30),
        victim;
      for (const a of enemies) {
        const rx = a.position.x - q.x,
          rz = a.position.z - q.z,
          along = rx * dx + rz * dz;
        if (
          along > 0 &&
          along < near &&
          Math.abs(rx * dz - rz * dx) < a.r + 0.26
        ) {
          victim = a;
          near = along;
        }
      }
      if (victim) hurt(victim, stats.damage * 1.8, 0.24);
      burst(q, 0xffb842, 2);
    }
  }
  if (performance.now() < packetAt) return;
  packetAt = performance.now() + 50;
  net.send({
    frame: {
      playing: m.visible,
      id: stats?.map ?? profile.arena,
      seed: stats?.seed,
      dungeon: stats?.dungeon,
      player: [p.x, p.z, v.yaw],
      buddy: [q.x, q.z],
      health: stats?.hp,
      level,
      kills,
      foes: enemies.map((a) => [
        a.id,
        a.role,
        a.position.x,
        a.position.z,
        a.rotation.y,
        a.stride,
        a.wind,
        a.duration,
        a.take,
      ]),
    },
  });
}
function guestFrame(dt, input) {
  const f = net.frame;
  if (!f?.playing) {
    $("brief").textContent = "Ev sahibi bekleniyor · Esc";
    return;
  }
  const [x = 0, z = 0, ax = 0, az = 0, attack] = input;
  clock += dt;
  v.yaw += ax * dt * 3;
  v.pitch = Math.max(-1, Math.min(1, v.pitch - az * dt * 2));
  const y = v.yaw,
    c = Math.cos(y),
    s = Math.sin(y);
  if (performance.now() >= packetAt) {
    packetAt = performance.now() + 42;
    net.send({ input: [x * c - z * s, x * s + z * c, y, +!!attack] });
  }
  if (!netMap || netMap.id !== f.id || netMap.seed !== f.seed)
    netMap = {
      ...Progress.layout(f.id, f.seed, f.dungeon),
      id: f.id,
      seed: f.seed,
    };
  v.arena = netMap;
  v.prefs = prefs;
  v.elapsed = dt;
  v.kick = attack ? 0.52 : 0;
  p.set(f.buddy[0], 0, f.buddy[1]);
  const m = companion();
  m.position.set(f.player[0], 0, f.player[1]);
  m.rotation.y = Math.PI - f.player[2];
  pose(m, clock, dt);
  const seen = new Set();
  for (const [
    id,
    role,
    x,
    z,
    rotation,
    stride,
    wind,
    duration,
    take,
  ] of f.foes) {
    if (
      ![
        "imp",
        "tank",
        "swift",
        "boss",
        "mage",
        "archer",
        "giant",
        "warden",
        "duelist",
      ].includes(role)
    )
      continue;
    seen.add(id);
    if (!remoteActors.has(id)) remoteActors.set(id, enemy(role, x, z));
    const a = remoteActors.get(id);
    a.position.set(x, 0, z);
    a.rotation.y = rotation;
    Object.assign(a, { stride, wind, duration, take, gait: 0.6 });
    pose(a, clock, dt);
  }
  for (const [id, a] of remoteActors)
    if (!seen.has(id)) {
      remove(enemies, a);
      remoteActors.delete(id);
    }
  $("life").textContent = "♥ " + Math.ceil(f.health);
  $("wave").textContent = "DALGA " + f.level;
  $("brief").textContent = "2P · J / RT · Esc";
  $("score").textContent = "✦ " + f.kills;
  $("guide").hidden = $("radar").hidden = true;
  draw(clock, false, p.x, p.z, 0, v);
}

async function useGPU() {
  if (!window.korGPU) return;
  if ((await window.korGPU(profile.gpu)) === false) {
    profile.gpu = false;
    save();
    if (state === "lodge") {
      lodge(selection);
      $("detail").textContent = "WebGPU kullanılamıyor · WebGL etkin";
    }
  }
}
menu();
if (profile.gpu) useGPU();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const input = $("net").open ? [] : controls();
  if (guestMode) {
    guestFrame(dt, input);
    window.presentGPU?.(canvas);
    requestAnimationFrame(frame);
    return;
  }
  team(dt);
  if (state === "photo") photoMove(dt);
  const cycle = clock % 68;
  v.timeOfDay = stats?.seconds || 0;
  v.arena = arena();
  v.rain =
    Number(v.arena.rain) *
    Math.min(1, Math.max(0, 0.52 + 0.74 * Math.cos((cycle * tau) / 68)));

  v.lightning = 0;
  if (
    state === "run" &&
    clock > 6 &&
    v.rain > 0.62 &&
    clock >= (v.stormAt ?? 8)
  ) {
    v.stormAt = clock + 18 + Math.random() * 14;
    v.lightAt = clock;
    spatial?.thunder?.();
  }
  if (v.lightAt != null && clock - v.lightAt < 0.6)
    v.lightning = 0.87 * Math.exp(-(clock - v.lightAt) * 6);
  spatial?.score?.(
    state === "run",
    profile.music,
    stats?.hp / (stats?.max || 1),
    stamina,
    enemies.length,
    bossWave(),
    v.arena.id ?? Progress.arenas.indexOf(v.arena),
  );
  spatial?.weather?.(v.rain, state === "run");
  v.prefs = prefs;
  v.elapsed = Math.max(0.001, (now - (v.previous || now - 16)) / 1000);
  v.previous = now;
  if (state === "run" && input.length >= 6) update(dt, input);
  if (state === "run") {
    const foe = enemies.find(
      (m) => m.wind > 0 && !m.ranged && distance(m) < 3.7,
    );
    $("stance").textContent =
      (foe ? ["→", "←", "↑"][foe.take] + "  " : "") +
      (v.direction === 2
        ? "↑"
        : v.direction === 1
          ? "→"
          : v.direction === -1
            ? "←"
            : "");
  }
  if (state === "home" || state === "run") {
    clock += dt;
    hero.body.position.y = 0.977 + Math.sin(clock * 2) * 0.008;
    for (const m of enemies) {
      if (state === "home")
        m.rotation.y = Math.atan2(-m.position.x, -m.position.z);
      const dist = distance(m),
        q = prefs.quality;
      const skip = dist < [6, 9, 12, 17][q] ? 1 : dist < 16 ? 2 : 4;
      m.setDetail?.(dist > [6, 9, 13, 19][q]);
      m.renderTick = (m.renderTick ?? m.id) + 1;
      if (
        skip > 1 &&
        m.renderTick % skip &&
        !m.wind &&
        m.gait != null &&
        m.posed
      )
        continue;
      m.posed = true;
      m.groundAt = v.groundAt;
      m.cover = v.arena.cover;
      m.position.y = v.groundAt?.(m.position.x, m.position.z) || 0;
      pose(m, clock, dt);
      m.updateGear?.(clock, dt * skip);
      playReaction(m);
    }
  }
  equipmentTick();
  if (calibration > 0) {
    calibration -= v.elapsed;
    framesSeen++;
    if (calibration <= 0) {
      prefs.quality =
        framesSeen > 280 ? 3 : framesSeen > 210 ? 2 : framesSeen > 125 ? 1 : 0;
      persist();
      $("homeCopy").textContent =
        "Grafik testi · " +
        Math.round(framesSeen / 5) +
        " FPS · " +
        ["Düşük", "Orta", "Yüksek", "Ultra"][prefs.quality];
    }
  }
  draw(clock, hero.visible, p.x, p.z, profile.quiet ? 0 : shake, v);
  try {
    window.presentGPU?.(canvas);
  } catch {
    profile.gpu = false;
    save();
    window.korGPU?.(false);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
