/* SOTA Training Log — gamified workout tracker (vanilla JS, localStorage) */
(() => {
  "use strict";

  // ---------- data ----------
  const KEY = "sota-training-log-v1";
  const PARTS = ["胸", "背中", "脚", "肩", "腕", "腹"];
  const BASE_EX = [
    { n: "ベンチプレス", p: "胸", e: "🏋️" },
    { n: "ダンベルフライ", p: "胸", e: "🦋" },
    { n: "腕立て伏せ", p: "胸", e: "🤸" },
    { n: "インクラインプレス", p: "胸", e: "📐" },
    { n: "デッドリフト", p: "背中", e: "⚡" },
    { n: "懸垂", p: "背中", e: "🧗" },
    { n: "ラットプルダウン", p: "背中", e: "⬇️" },
    { n: "ベントオーバーロウ", p: "背中", e: "🚣" },
    { n: "スクワット", p: "脚", e: "🦵" },
    { n: "レッグプレス", p: "脚", e: "🦿" },
    { n: "ランジ", p: "脚", e: "🚶" },
    { n: "カーフレイズ", p: "脚", e: "🦶" },
    { n: "ショルダープレス", p: "肩", e: "🙌" },
    { n: "サイドレイズ", p: "肩", e: "🕊️" },
    { n: "アームカール", p: "腕", e: "💪" },
    { n: "トライセプス", p: "腕", e: "🔱" },
    { n: "クランチ", p: "腹", e: "🍫" },
    { n: "プランク(秒)", p: "腹", e: "🧱" },
  ];
  const TITLES = [
    [1, "ルーキー"], [3, "見習いリフター"], [5, "ジム常連"], [8, "鉄の戦士"],
    [12, "筋肉の探究者"], [16, "パワーハウス"], [20, "マッスルマスター"], [30, "伝説のビルダー"],
  ];
  const QUEST_POOL = [
    { id: "sets5", i: "✅", t: "5セット完了", goal: 5, xp: 40, f: (d) => d.sets },
    { id: "sets12", i: "🔥", t: "12セット完了", goal: 12, xp: 80, f: (d) => d.sets },
    { id: "ex3", i: "🎨", t: "3種目をこなす", goal: 3, xp: 50, f: (d) => d.ex },
    { id: "vol2k", i: "🏗️", t: "ボリューム2,000kg", goal: 2000, xp: 60, f: (d) => d.vol },
    { id: "vol5k", i: "🏔️", t: "ボリューム5,000kg", goal: 5000, xp: 100, f: (d) => d.vol },
    { id: "pr1", i: "🥇", t: "自己ベストを更新", goal: 1, xp: 70, f: (d) => d.pr },
    { id: "reps50", i: "🔁", t: "合計50レップ", goal: 50, xp: 40, f: (d) => d.reps },
    { id: "parts2", i: "🧩", t: "2部位を鍛える", goal: 2, xp: 45, f: (d) => d.parts },
  ];
  const ACH = [
    { id: "first", i: "🐣", t: "はじめの一歩", d: "初セット完了", f: (s) => s.totalSets >= 1 },
    { id: "s10", i: "🗓️", t: "習慣化", d: "10回トレーニング", f: (s) => s.sessions >= 10 },
    { id: "set100", i: "💯", t: "100セット", d: "累計100セット", f: (s) => s.totalSets >= 100 },
    { id: "st3", i: "🔥", t: "三日坊主卒業", d: "3日連続", f: (s) => s.streak >= 3 },
    { id: "st7", i: "☄️", t: "鉄の意志", d: "7日連続", f: (s) => s.streak >= 7 },
    { id: "pr1", i: "🥇", t: "自己ベスト", d: "初PR", f: (s) => s.prs >= 1 },
    { id: "pr10", i: "👑", t: "記録破り", d: "PR10回", f: (s) => s.prs >= 10 },
    { id: "vol10t", i: "🏋️", t: "10トン", d: "累計10,000kg", f: (s) => s.vol >= 10000 },
    { id: "vol100t", i: "🐘", t: "100トン", d: "累計100,000kg", f: (s) => s.vol >= 100000 },
    { id: "lv5", i: "⭐", t: "Lv.5", d: "レベル5到達", f: (s) => s.level >= 5 },
    { id: "lv10", i: "🌟", t: "Lv.10", d: "レベル10到達", f: (s) => s.level >= 10 },
    { id: "combo5", i: "⚡", t: "コンボ職人", d: "コンボx5", f: (s) => s.maxCombo >= 5 },
    { id: "owl", i: "🦉", t: "夜型", d: "22時以降に記録", f: (s) => s.night },
    { id: "bird", i: "🐓", t: "朝活", d: "7時前に記録", f: (s) => s.early },
  ];

  const blank = () => ({
    xp: 0, sessions: [], customEx: [], active: null, achievements: {},
    quests: { date: "", claimed: [] }, maxCombo: 0,
    settings: { rest: 90, sound: true, vibe: true },
  });
  let S;
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { S = blank(); }
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));

  // ---------- helpers ----------
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const today = () => dayKey(Date.now());
  const fmt = (n) => Math.round(n).toLocaleString("ja-JP");
  const mmss = (sec) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  const e1rm = (w, r) => (w > 0 ? w * (1 + r / 30) : r);
  const allEx = () => [...BASE_EX, ...S.customEx];
  const exInfo = (n) => allEx().find((e) => e.n === n) || { n, p: "?", e: "🏋️" };
  const allSets = () => {
    const out = [];
    S.sessions.forEach((s) => s.sets.forEach((x) => out.push(x)));
    if (S.active) S.active.sets.forEach((x) => out.push(x));
    return out;
  };

  const xpNeed = (lv) => 100 + (lv - 1) * 60;
  function levelOf(xp) {
    let lv = 1;
    while (xp >= xpNeed(lv)) { xp -= xpNeed(lv); lv++; }
    return { lv, cur: xp, need: xpNeed(lv) };
  }
  const titleOf = (lv) => TITLES.filter((t) => lv >= t[0]).pop()[1];

  function streak() {
    const days = new Set(allSets().map((x) => dayKey(x.t)));
    let n = 0;
    const d = new Date();
    if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
    while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ---------- audio / haptics ----------
  let ac;
  function tone(freqs, dur = 0.09, type = "triangle") {
    if (!S.settings.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.value = f;
        const t0 = ac.currentTime + i * dur;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.02);
      });
    } catch {}
  }
  const vibe = (p) => S.settings.vibe && navigator.vibrate && navigator.vibrate(p);
  const SFX = {
    tap: () => tone([660], 0.04, "sine"),
    set: () => { tone([523, 659, 784], 0.07); vibe(30); },
    pr: () => { tone([784, 988, 1175, 1568], 0.09, "square"); vibe([40, 40, 80]); },
    lv: () => { tone([523, 659, 784, 1047, 1319], 0.12, "square"); vibe([60, 50, 60, 50, 150]); },
    rest: () => { tone([880, 880, 1320], 0.15, "sine"); vibe([200, 100, 200]); },
  };

  // ---------- FX ----------
  const fx = $("#fx");
  function floatText(text, x, y, color) {
    const el = document.createElement("div");
    el.className = "float-xp"; el.textContent = text;
    el.style.left = x + "px"; el.style.top = y + "px";
    if (color) el.style.color = color;
    fx.appendChild(el); setTimeout(() => el.remove(), 1200);
  }
  function burst(x, y, n = 18, colors = ["#7c5cff", "#00e0b8", "#ffc94d", "#ff5c7a"]) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.className = "particle";
      p.style.left = x + "px"; p.style.top = y + "px";
      p.style.background = colors[i % colors.length];
      const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120;
      p.animate(
        [
          { transform: "translate(0,0) rotate(0) scale(1)", opacity: 1 },
          { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v + 60}px) rotate(${Math.random() * 720}deg) scale(0.3)`, opacity: 0 },
        ],
        { duration: 700 + Math.random() * 500, easing: "cubic-bezier(.2,.8,.3,1)" }
      ).onfinish = () => p.remove();
      fx.appendChild(p);
    }
  }
  function confetti() {
    for (let i = 0; i < 6; i++) setTimeout(() => burst(Math.random() * innerWidth, innerHeight * (0.2 + Math.random() * 0.3), 22), i * 120);
  }
  function toast(icon, title, sub = "") {
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<span class="ti">${icon}</span><div><b>${esc(title)}</b><small>${esc(sub)}</small></div>`;
    $("#toasts").appendChild(el); setTimeout(() => el.remove(), 3300);
  }
  const centerOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // ---------- XP ----------
  function addXp(n, origin) {
    const before = levelOf(S.xp).lv;
    S.xp = Math.max(0, S.xp + n);
    const after = levelOf(S.xp).lv;
    if (origin && n > 0) floatText(`+${n} XP`, origin[0], origin[1] - 10);
    $("#avatar").classList.remove("bump"); void $("#avatar").offsetWidth; $("#avatar").classList.add("bump");
    if (after > before) setTimeout(() => levelUp(after), 500);
    renderTop();
  }
  function levelUp(lv) {
    SFX.lv(); confetti();
    const el = document.createElement("div");
    el.className = "levelup";
    el.innerHTML = `<div class="box"><p>LEVEL UP!</p><div class="big">Lv.${lv}</div><p>称号: <b style="color:var(--gold)">${titleOf(lv)}</b></p><p style="font-size:.8rem">タップして続ける</p></div>`;
    el.onclick = () => el.remove();
    document.body.appendChild(el);
    setTimeout(() => el.isConnected && el.remove(), 3500);
  }

  // ---------- stats aggregation ----------
  function dayStats(key) {
    const sets = allSets().filter((x) => dayKey(x.t) === key);
    return {
      sets: sets.length,
      ex: new Set(sets.map((x) => x.ex)).size,
      parts: new Set(sets.map((x) => exInfo(x.ex).p)).size,
      vol: sets.reduce((a, x) => a + x.w * x.r, 0),
      reps: sets.reduce((a, x) => a + x.r, 0),
      pr: sets.filter((x) => x.pr).length,
    };
  }
  function globalStats() {
    const sets = allSets();
    const hours = sets.map((x) => new Date(x.t).getHours());
    return {
      totalSets: sets.length,
      sessions: S.sessions.length,
      prs: sets.filter((x) => x.pr).length,
      vol: sets.reduce((a, x) => a + x.w * x.r, 0),
      streak: streak(),
      level: levelOf(S.xp).lv,
      maxCombo: S.maxCombo,
      night: hours.some((h) => h >= 22),
      early: hours.some((h) => h >= 4 && h < 7),
    };
  }
  function checkAchievements() {
    const st = globalStats();
    ACH.forEach((a, i) => {
      if (!S.achievements[a.id] && a.f(st)) {
        S.achievements[a.id] = Date.now();
        setTimeout(() => { toast(a.i, `実績解除: ${a.t}`, a.d); SFX.pr(); }, 300 + i * 50);
      }
    });
  }

  // ---------- quests ----------
  function todaysQuests() {
    const k = today();
    if (S.quests.date !== k) S.quests = { date: k, claimed: [] };
    let seed = [...k].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
    const pool = [...QUEST_POOL], out = [];
    while (out.length < 3) {
      seed = (seed * 1103515245 + 12345) >>> 0;
      out.push(pool.splice(seed % pool.length, 1)[0]);
    }
    return out;
  }
  function checkQuests(origin) {
    const d = dayStats(today());
    todaysQuests().forEach((q) => {
      if (!S.quests.claimed.includes(q.id) && q.f(d) >= q.goal) {
        S.quests.claimed.push(q.id);
        setTimeout(() => { toast(q.i, `クエスト達成: ${q.t}`, `+${q.xp} XP`); addXp(q.xp, origin); }, 700);
      }
    });
  }

  // ---------- render: top/home ----------
  function renderTop() {
    const L = levelOf(S.xp);
    $("#level").textContent = L.lv;
    $("#rankTitle").textContent = titleOf(L.lv);
    $("#xpNow").textContent = L.cur;
    $("#xpNext").textContent = L.need;
    $("#xpFill").style.width = (L.cur / L.need) * 100 + "%";
    const s = streak();
    $("#streak").textContent = s;
    $("#streakBox").classList.toggle("off", s === 0);
  }
  function renderHome() {
    const h = new Date().getHours();
    $("#greeting").textContent = h < 5 ? "夜更かしトレーニー" : h < 11 ? "おはよう！" : h < 18 ? "こんにちは！" : "おつかれさま！";
    const live = !!S.active;
    $("#heroTitle").textContent = live ? "セッション進行中" : dayStats(today()).sets ? "もう一本いく？" : "トレーニング開始";
    $("#heroSub").textContent = live ? `${S.active.sets.length}セット記録済み — 続きから再開` : "セットを記録してXPを稼ごう";
    $("#startBtn").textContent = live ? "▶ 再開する" : "▶ スタート";

    const d = dayStats(today());
    $("#quests").innerHTML = todaysQuests().map((q) => {
      const v = Math.min(q.f(d), q.goal), done = S.quests.claimed.includes(q.id);
      return `<li class="quest ${done ? "done" : ""}"><span class="qi">${done ? "🏅" : q.i}</span>
        <div><div class="qt">${q.t}</div><div class="qbar"><i style="width:${(v / q.goal) * 100}%"></i></div></div>
        <span class="qr">${done ? "CLEAR" : `+${q.xp}XP`}</span></li>`;
    }).join("");

    const wkAgo = Date.now() - 7 * 864e5;
    const wk = allSets().filter((x) => x.t >= wkAgo);
    $("#wkSets").textContent = wk.length;
    $("#wkVol").textContent = fmt(wk.reduce((a, x) => a + x.w * x.r, 0));
    $("#prCount").textContent = allSets().filter((x) => x.pr).length;

    const counts = {};
    allSets().forEach((x) => { const k = dayKey(x.t); counts[k] = (counts[k] || 0) + 1; });
    const start = new Date(); start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - start.getDay() - 7 * 11);
    let html = "";
    for (let i = 0; i < 84; i++) {
      const d2 = new Date(start); d2.setDate(start.getDate() + i);
      const k = dayKey(d2), c = counts[k] || 0;
      const l = c === 0 ? 0 : c <= 5 ? 1 : c <= 12 ? 2 : 3;
      const future = d2 > new Date();
      html += `<i data-l="${l}" class="${k === today() ? "today" : ""}" style="${future ? "opacity:.2" : ""}" title="${d2.getMonth() + 1}/${d2.getDate()} ${c}セット"></i>`;
    }
    $("#heatmap").innerHTML = html;
  }

  // ---------- workout ----------
  let curPart = PARTS[0], curEx = null, lastSetAt = 0, combo = 0;
  function startSession() {
    if (!S.active) { S.active = { id: Date.now(), start: Date.now(), sets: [], xp: 0 }; save(); }
    go("workout");
    syncWakeLock();
  }
  function renderWorkout() {
    const parts = [...PARTS, ...new Set(S.customEx.map((e) => e.p).filter((p) => !PARTS.includes(p)))];
    $("#partTabs").innerHTML = parts.map((p) => `<button class="${p === curPart ? "active" : ""}" data-part="${esc(p)}">${esc(p)}</button>`).join("");
    const exs = allEx().filter((e) => e.p === curPart);
    const cnt = {};
    (S.active?.sets || []).forEach((x) => (cnt[x.ex] = (cnt[x.ex] || 0) + 1));
    $("#exGrid").innerHTML = exs.map((e, i) =>
      `<button class="ex ${e.n === curEx ? "active" : ""}" data-ex="${esc(e.n)}" style="animation-delay:${i * 30}ms">
        ${cnt[e.n] ? `<em class="cnt">${cnt[e.n]}</em>` : ""}<span>${e.e}</span>${esc(e.n)}</button>`).join("");
    renderLogger();
    renderSessionHead();
  }
  function bestFor(ex, excludeT) {
    let b = null;
    allSets().forEach((x) => { if (x.ex === ex && x.t !== excludeT && (!b || e1rm(x.w, x.r) > e1rm(b.w, b.r))) b = x; });
    return b;
  }
  function renderLogger() {
    const L = $("#logger");
    L.classList.toggle("empty", !curEx);
    $("#doneSetBtn").disabled = !curEx || !S.active;
    $("#curExName").textContent = curEx ? `${exInfo(curEx).e} ${curEx}` : "種目を選択してください";
    const b = curEx && bestFor(curEx);
    $("#curPr").textContent = b ? `PR ${b.w > 0 ? b.w + "kg×" : ""}${b.r}` : "";
    const sets = (S.active?.sets || []).filter((x) => x.ex === curEx);
    $("#setList").innerHTML = sets.map((x) =>
      `<li><span class="v">${x.w > 0 ? `${x.w} kg × ${x.r}` : `${x.r} 回`}</span>${x.pr ? '<span class="pr">🥇 PR</span>' : ""}
      <span class="pr" style="color:var(--muted)">+${x.xp}</span><button class="x" data-del="${x.t}" aria-label="削除">✕</button></li>`).join("");
  }
  function renderSessionHead() {
    const a = S.active;
    $("#sessSets").textContent = a ? a.sets.length : 0;
    $("#sessXp").textContent = a ? a.xp : 0;
    $("#combo").textContent = "x" + Math.max(1, combo);
    $("#tabbar").classList.toggle("live", !!a);
  }
  function pickEx(name) {
    curEx = name; SFX.tap();
    const last = allSets().filter((x) => x.ex === name).pop();
    if (last) { $("#wInput").value = last.w; $("#rInput").value = last.r; }
    renderWorkout();
    $("#doneSetBtn").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function completeSet() {
    if (!curEx || !S.active) return;
    const w = Math.max(0, parseFloat($("#wInput").value) || 0);
    const r = Math.max(1, parseInt($("#rInput").value) || 0);
    const now = Date.now();
    combo = now - lastSetAt < 5 * 60e3 ? combo + 1 : 1;
    lastSetAt = now;
    S.maxCombo = Math.max(S.maxCombo, combo);
    const prev = bestFor(curEx);
    const isPr = !!prev && e1rm(w, r) > e1rm(prev.w, prev.r);
    const base = 10 + Math.min(30, Math.floor((w * r) / 80)) + (w === 0 ? Math.min(10, r) : 0);
    const xp = Math.round(base * (1 + Math.min(combo - 1, 5) * 0.1)) + (isPr ? 30 : 0);
    S.active.sets.push({ ex: curEx, w, r, t: now, pr: isPr, xp });
    S.active.xp += xp;

    const btn = $("#doneSetBtn"), o = centerOf(btn);
    burst(o[0], o[1], isPr ? 36 : 16);
    if (isPr) {
      SFX.pr(); toast("🥇", "自己ベスト更新！", `${curEx} ${w > 0 ? w + "kg × " : ""}${r}`);
      const f = document.createElement("div"); f.className = "flash"; document.body.appendChild(f); setTimeout(() => f.remove(), 700);
      floatText("NEW RECORD!", o[0], o[1] - 50, "#ff5c7a");
    } else SFX.set();
    if (combo >= 2) { const c = $("#comboBox"); c.classList.remove("hot"); void c.offsetWidth; c.classList.add("hot"); }
    addXp(xp, o);
    checkQuests(o);
    checkAchievements();
    save();
    renderWorkout();
    startRest(S.settings.rest);
    requestAnimationFrame(() => $("#doneSetBtn").scrollIntoView({ behavior: "smooth", block: "nearest" }));
  }
  function deleteSet(t) {
    const a = S.active; if (!a) return;
    const i = a.sets.findIndex((x) => x.t === t); if (i < 0) return;
    const [x] = a.sets.splice(i, 1);
    a.xp -= x.xp; addXp(-x.xp); save(); renderWorkout();
  }
  function finishSession() {
    const a = S.active; if (!a) return go("home");
    stopRest();
    if (!a.sets.length) { S.active = null; save(); toast("👋", "セッションを破棄しました", "記録はありません"); return go("home"); }
    a.end = Date.now();
    const bonus = 20 + Math.min(40, a.sets.length * 2);
    a.xp += bonus;
    S.sessions.push(a); S.active = null; combo = 0; lastSetAt = 0; syncWakeLock();
    const vol = a.sets.reduce((s, x) => s + x.w * x.r, 0), prs = a.sets.filter((x) => x.pr).length;
    const mins = Math.max(1, Math.round((a.end - a.start) / 60e3));
    addXp(bonus);
    checkAchievements(); save();
    modal(`<div class="summary-big">🏆</div><h3 style="text-align:center">おつかれさま！</h3>
      <div class="summary-grid">
        <div class="stat"><small>時間</small><b>${mins}</b><em>分</em></div>
        <div class="stat"><small>セット</small><b>${a.sets.length}</b></div>
        <div class="stat"><small>ボリューム</small><b>${fmt(vol)}</b><em>kg</em></div>
        <div class="stat"><small>獲得XP</small><b style="color:var(--gold)">${a.xp}</b></div>
      </div>
      ${prs ? `<p style="text-align:center;color:var(--gold);margin:0">🥇 自己ベスト ${prs} 件更新！</p>` : ""}
      <p class="muted" style="text-align:center">完走ボーナス +${bonus} XP</p>
      <div class="acts"><button class="btn-primary full" value="ok">ホームへ</button></div>`);
    confetti(); SFX.lv();
    go("home");
  }

  // ---------- rest timer ----------
  let restEnd = 0, restTotal = 0, restTick = null;
  function startRest(sec) {
    restTotal = sec; restEnd = Date.now() + sec * 1000;
    $("#rest").hidden = false;
    clearInterval(restTick); restTick = setInterval(updateRest, 250); updateRest();
  }
  function updateRest() {
    const left = Math.max(0, Math.ceil((restEnd - Date.now()) / 1000));
    $("#restTime").textContent = left;
    $("#ringFg").style.strokeDashoffset = 326.7 * (1 - left / Math.max(1, restTotal));
    $("#rest").classList.toggle("urgent", left <= 5);
    if (left <= 0) { SFX.rest(); toast("⏰", "レスト終了！", "次のセットへ"); stopRest(); }
  }
  function stopRest() { clearInterval(restTick); $("#rest").hidden = true; }

  // ---------- history ----------
  function renderHistory() {
    const list = [...S.sessions].reverse();
    if (!list.length) {
      $("#historyList").innerHTML = `<div class="empty-state"><div>🏋️</div><p>まだ記録がありません<br>最初のセッションを始めよう！</p></div>`;
      return;
    }
    $("#historyList").innerHTML = list.map((s, i) => {
      const d = new Date(s.start);
      const vol = s.sets.reduce((a, x) => a + x.w * x.r, 0);
      const byEx = {};
      s.sets.forEach((x) => (byEx[x.ex] = byEx[x.ex] || []).push(x));
      const mins = Math.max(1, Math.round(((s.end || s.start) - s.start) / 60e3));
      return `<div class="card hcard" style="animation-delay:${Math.min(i, 8) * 40}ms">
        <div class="hd"><b>${d.getMonth() + 1}/${d.getDate()}（${"日月火水木金土"[d.getDay()]}）${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}</b><span>+${s.xp} XP</span></div>
        <div class="meta">⏱ ${mins}分 ・ ${s.sets.length}セット ・ ${fmt(vol)}kg${s.sets.some((x) => x.pr) ? " ・ 🥇PR" : ""}</div>
        <div class="exs">${Object.keys(byEx).map((e) => `<span>${exInfo(e).e} ${esc(e)} ×${byEx[e].length}</span>`).join("")}</div>
        <details><summary>詳細</summary>${Object.entries(byEx).map(([e, xs]) =>
          `<div><b>${esc(e)}</b>: ${xs.map((x) => (x.w > 0 ? `${x.w}×${x.r}` : `${x.r}回`) + (x.pr ? "🥇" : "")).join(" / ")}</div>`).join("")}
          <button class="del" data-delsess="${s.id}">このセッションを削除</button></details>
      </div>`;
    }).join("");
  }

  // ---------- stats ----------
  function renderStats() {
    const used = [...new Set(allSets().map((x) => x.ex))];
    const sel = $("#statEx"), prev = sel.value;
    sel.innerHTML = used.length ? used.map((e) => `<option>${esc(e)}</option>`).join("") : "<option>データなし</option>";
    if (used.includes(prev)) sel.value = prev;
    drawChart(sel.value);

    const got = ACH.filter((a) => S.achievements[a.id]).length;
    $("#achCount").textContent = `${got}/${ACH.length}`;
    $("#badges").innerHTML = ACH.map((a) =>
      `<div class="badge ${S.achievements[a.id] ? "got" : "locked"}"><span class="bi">${a.i}</span>${a.t}<small>${a.d}</small></div>`).join("");

    $("#setRest").value = S.settings.rest;
    $("#setSound").checked = S.settings.sound;
    $("#setVibe").checked = S.settings.vibe;
  }
  function drawChart(ex) {
    const svg = $("#chart");
    const sets = allSets().filter((x) => x.ex === ex);
    const days = {};
    sets.forEach((x) => { const k = dayKey(x.t); days[k] = Math.max(days[k] || 0, e1rm(x.w, x.r)); });
    const pts = Object.values(days);
    const maxW = sets.reduce((a, x) => Math.max(a, x.w), 0);
    $("#stMax").textContent = sets.length ? (maxW > 0 ? maxW + "kg" : Math.max(...sets.map((x) => x.r)) + "回") : "-";
    $("#st1rm").textContent = sets.length && maxW > 0 ? Math.round(Math.max(...pts)) + "kg" : "-";
    $("#stSets").textContent = sets.length || "-";
    const W = 320, H = 180, P = 14;
    let g = `<defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00e0b8" stop-opacity=".45"/><stop offset="1" stop-color="#00e0b8" stop-opacity="0"/></linearGradient></defs>`;
    for (let i = 0; i < 4; i++) g += `<line class="grid" x1="0" x2="${W}" y1="${P + i * ((H - 2 * P) / 3)}" y2="${P + i * ((H - 2 * P) / 3)}"/>`;
    if (pts.length < 2) {
      svg.innerHTML = g + `<text x="${W / 2}" y="${H / 2}" text-anchor="middle">2日分以上の記録でグラフ表示</text>`;
      return;
    }
    const mn = Math.min(...pts) * 0.95, mx = Math.max(...pts) * 1.05;
    const xy = pts.map((v, i) => [P + (i / (pts.length - 1)) * (W - 2 * P), H - P - ((v - mn) / (mx - mn || 1)) * (H - 2 * P)]);
    const d = xy.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join("");
    g += `<path class="area" d="${d}L${xy[xy.length - 1][0]},${H}L${xy[0][0]},${H}Z" style="opacity:0;animation:appear .8s .4s forwards"/>`;
    g += `<path class="line draw" d="${d}"/>`;
    xy.forEach((p, i) => (g += `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#00e0b8" style="opacity:0;animation:appear .3s ${0.3 + i * 0.05}s forwards"/>`));
    g += `<text x="${W - P}" y="10" text-anchor="end">推定1RM ${Math.round(Math.max(...pts))}</text>`;
    svg.innerHTML = g;
    svg.querySelectorAll("[style*=animation]").forEach((el) => el.addEventListener("animationend", () => (el.style.opacity = 1)));
  }

  // ---------- modal ----------
  function modal(html, onSubmit) {
    const dlg = $("#modal"), form = $("#modalForm");
    form.innerHTML = html;
    form.onsubmit = (e) => {
      if (onSubmit && e.submitter?.value === "ok") { if (onSubmit(new FormData(form)) === false) { e.preventDefault(); return; } }
    };
    dlg.showModal();
  }

  // ---------- navigation ----------
  const ORDER = ["home", "workout", "history", "stats"];
  function go(view) {
    $$(".view").forEach((v) => v.classList.toggle("active", v.dataset.view === view));
    $$("#tabbar button").forEach((b) => b.classList.toggle("active", b.dataset.go === view));
    $("#tabbar").classList.toggle("live", !!S.active);
    $("#tabInd").style.transform = `translateX(${ORDER.indexOf(view) * 100}%)`;
    ({ home: renderHome, workout: renderWorkout, history: renderHistory, stats: renderStats })[view]();
    scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- events ----------
  $("#tabbar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    SFX.tap();
    if (b.dataset.go === "workout" && !S.active) return startSession();
    go(b.dataset.go);
  });
  $("#startBtn").onclick = startSession;
  $("#partTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-part]"); if (b) { curPart = b.dataset.part; SFX.tap(); renderWorkout(); } });
  $("#exGrid").addEventListener("click", (e) => { const b = e.target.closest("[data-ex]"); if (b) pickEx(b.dataset.ex); });
  // ステッパー: タップで1回、長押しで連続増減（スマホ向け）
  function bumpStep(b) {
    const inp = b.dataset.t === "w" ? $("#wInput") : $("#rInput");
    const v = Math.max(0, (parseFloat(inp.value) || 0) + parseFloat(b.dataset.d));
    inp.value = Math.round(v * 100) / 100;
    inp.animate([{ transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 220, easing: "cubic-bezier(.34,1.56,.64,1)" });
    SFX.tap(); vibe(8);
  }
  $$(".step").forEach((b) => {
    let hold = null, rep = null;
    const stop = () => { clearTimeout(hold); clearInterval(rep); hold = rep = null; };
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault(); bumpStep(b);
      hold = setTimeout(() => (rep = setInterval(() => bumpStep(b), 90)), 400);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, stop));
    b.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); bumpStep(b); } });
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  });
  // 入力欄はタップで全選択（すぐ打ち直せる）
  ["#wInput", "#rInput"].forEach((id) => $(id).addEventListener("focus", (e) => setTimeout(() => e.target.select(), 0)));

  // トレーニング中は画面を消灯させない（対応ブラウザのみ）
  let wakeLock = null;
  async function syncWakeLock() {
    try {
      if (S.active && document.visibilityState === "visible" && "wakeLock" in navigator) {
        if (!wakeLock) { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => (wakeLock = null)); }
      } else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch {}
  }
  document.addEventListener("visibilitychange", () => { syncWakeLock(); if (!$("#rest").hidden) updateRest(); });

  $("#doneSetBtn").onclick = completeSet;
  $("#setList").addEventListener("click", (e) => { const b = e.target.closest("[data-del]"); if (b) deleteSet(+b.dataset.del); });
  $("#finishBtn").onclick = () => {
    if (!S.active?.sets.length) return finishSession();
    modal(`<h3>トレーニングを終了しますか？</h3><p class="muted">${S.active.sets.length}セットを記録して完走ボーナスを獲得します。</p>
      <div class="acts"><button class="btn-ghost" value="cancel">続ける</button><button class="btn-primary" value="ok">終了する</button></div>`,
      () => { setTimeout(finishSession, 50); });
  };
  $("#restSkip").onclick = stopRest;
  $("#restPlus").onclick = () => { restEnd += 15e3; restTotal += 15; updateRest(); };
  $("#restMinus").onclick = () => { restEnd -= 15e3; updateRest(); };
  $("#addExBtn").onclick = () => modal(
    `<h3>種目を追加</h3>
     <input name="n" placeholder="種目名（例: ケーブルクロス）" required maxlength="20" />
     <select name="p">${PARTS.map((p) => `<option ${p === curPart ? "selected" : ""}>${p}</option>`).join("")}</select>
     <input name="e" placeholder="絵文字（任意）" maxlength="4" />
     <div class="acts"><button class="btn-ghost" value="cancel" formnovalidate>キャンセル</button><button class="btn-primary" value="ok">追加</button></div>`,
    (fd) => {
      const n = fd.get("n").trim(); if (!n) return false;
      if (allEx().some((e) => e.n === n)) { toast("⚠️", "同名の種目があります"); return false; }
      S.customEx.push({ n, p: fd.get("p"), e: fd.get("e").trim() || "⭐" });
      curPart = fd.get("p"); save(); pickEx(n); toast("✨", "種目を追加しました", n);
    });
  $("#historyList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-delsess]"); if (!b) return;
    modal(`<h3>セッションを削除しますか？</h3><p class="muted">記録は元に戻せません（獲得XPは残ります）。</p>
      <div class="acts"><button class="btn-ghost" value="cancel">キャンセル</button><button class="btn-primary" value="ok" style="background:var(--hot)">削除</button></div>`,
      () => { S.sessions = S.sessions.filter((s) => s.id !== +b.dataset.delsess); save(); renderHistory(); renderTop(); });
  });
  $("#statEx").onchange = (e) => drawChart(e.target.value);
  $("#setRest").onchange = (e) => { S.settings.rest = Math.max(15, +e.target.value || 90); save(); };
  $("#setSound").onchange = (e) => { S.settings.sound = e.target.checked; save(); };
  $("#setVibe").onchange = (e) => { S.settings.vibe = e.target.checked; save(); };
  $("#exportBtn").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: "application/json" }));
    a.download = `sota-training-log-${today()}.json`; a.click();
  };
  $("#importFile").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.sessions)) throw 0;
      S = Object.assign(blank(), d); save(); toast("📥", "インポート完了", `${S.sessions.length}セッション`); renderTop(); go("stats");
    } catch { toast("⚠️", "読み込みに失敗しました", "JSON形式を確認してください"); }
    e.target.value = "";
  };
  $("#resetBtn").onclick = () => modal(
    `<h3>全データを削除しますか？</h3><p class="muted">レベル・履歴・実績がすべて消えます。この操作は取り消せません。</p>
     <div class="acts"><button class="btn-ghost" value="cancel">キャンセル</button><button class="btn-primary" value="ok" style="background:var(--hot)">削除する</button></div>`,
    () => { S = blank(); save(); stopRest(); curEx = null; renderTop(); go("home"); document.body.classList.add("shake"); setTimeout(() => document.body.classList.remove("shake"), 500); });

  // keyboard: Enter = complete set
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && $(".view.active")?.dataset.view === "workout" && !$("#modal").open) { e.preventDefault(); completeSet(); }
  });

  // session clock
  setInterval(() => {
    if (S.active) $("#sessionTimer").textContent = mmss(Math.floor((Date.now() - S.active.start) / 1000));
  }, 1000);

  // ---------- init ----------
  renderTop();
  go("home");
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
