/* 오픽 데일리 · 오픽 질문, 예시 스크립트, 표현, 타이머 연습 (서버 없음, 기록은 이 기기의 브라우저에만 저장) */
(function () {
  "use strict";

  /* ---------- 데이터 ---------- */
  const TOPICS = window.OD_TOPICS || [];
  const EXPR = window.OD_EXPR || [];
  const GUIDE = window.OD_GUIDE || {};
  const TOPIC = Object.fromEntries(TOPICS.map(t => [t.id, t]));
  const QS = TOPICS.flatMap(t => t.qs.map((q, k) => Object.assign({ tid: t.id, k }, q)));
  const Q = Object.fromEntries(QS.map(q => [q.id, q]));
  const XS = EXPR.flatMap(c => c.items.map((x, k) => ({ id: c.id + "-" + k, cat: c.id, fix: !!c.fix, e: x[0], k: x[1], x: x[2] })));
  const X = Object.fromEntries(XS.map(x => [x.id, x]));
  const TY = { intro: "자기소개", desc: "묘사", rout: "루틴", past: "경험", comp: "비교·변화", ask: "질문하기", solve: "문제 해결", rexp: "관련 경험", issue: "이슈", news: "뉴스·화제" };
  const GROUPS = [["intro", "자기소개"], ["survey", "설문 주제"], ["role", "롤플레이"], ["surprise", "돌발 주제"], ["al", "AL 고난도 (14·15번)"]];
  const KEY = "opic-daily-v1";

  /* ---------- 저장 ---------- */
  function fresh() {
    return { v: 1, q: {}, star: {}, xstar: {}, day: {}, mocks: [],
      set: { theme: "system", exam: "", rate: 0.9, fs: "m", view: "full", hideQ: false, lastBackup: "", xcat: "start", xhide: false } };
  }
  function merge(s) { const f = fresh(); return Object.assign(f, s, { v: 1, set: Object.assign(f.set, s.set || {}) }); }
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return merge(s); } catch (e) { /* 새로 시작 */ } return fresh(); }
  let S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("기록을 저장하지 못했어요"); } }

  /* ---------- 도우미 ---------- */
  const $ = sel => document.querySelector(sel);
  const app = () => $("#app");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ds = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = () => ds(new Date());
  const addDays = (s, n) => { const d = new Date(s + "T00:00:00"); d.setDate(d.getDate() + n); return ds(d); };
  const daysBetween = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const dayT = () => (S.day[today()] = S.day[today()] || { q: 0, m: 0 });
  function streak() {
    let n = 0, d = today();
    if (!(S.day[d] && (S.day[d].q || S.day[d].m))) d = addDays(d, -1);
    while (S.day[d] && (S.day[d].q || S.day[d].m)) { n++; d = addDays(d, -1); }
    return n;
  }
  const famCount = list => list.filter(q => S.q[q.id] && S.q[q.id].fam).length;
  // 스크립트의 **표현**{뜻} 을 굵게 바꾸고, 핵심 표현 목록을 뽑아요
  const keyList = a => [...a.matchAll(/\*\*(.+?)\*\*\{(.+?)\}/g)].map(m => [m[1], m[2]]);
  const plain = a => a.replace(/\*\*(.+?)\*\*\{(.+?)\}/g, "$1");
  const scriptHtml = a => esc(a).replace(/\*\*(.+?)\*\*\{(.+?)\}/g, '<b class="key">$1</b>');

  /* ---------- 아이콘과 쌀 (노란 갈색 햄스터) ---------- */
  const ic = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    quote: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    play: '<path d="M7 5l12 7-12 7z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>'
  };
  const svg = (name, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[name]}</svg>`;
  // 쌀은 어두운 화면에서도 색이 그대로입니다
  const H = { ink: "var(--h-ink)", edge: "var(--h-edge)", pt: "var(--h-point)", pa: "var(--h-paper)", fur: "var(--h-fur)", fur2: "var(--h-fur2)" };
  function hamster(mood, cls) {
    // 둥근 몸, 얇은 윤곽, 배 위에 모은 두 손. 보카 데일리 보리, 토익 데일리 콩이와 색만 달라요
    const E = H.edge, EY = H.ink, PT = H.pt, PA = H.pa, FUR = H.fur, FUR2 = H.fur2;
    const ln = `stroke="${E}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;
    const eyes = {
      happy: `<ellipse cx="46" cy="64" rx="4.3" ry="5" fill="${EY}"/><ellipse cx="74" cy="64" rx="4.3" ry="5" fill="${EY}"/><circle cx="47.6" cy="62" r="1.6" fill="#fff"/><circle cx="75.6" cy="62" r="1.6" fill="#fff"/>`,
      cheer: `<path d="M41 65q5-7 10 0M69 65q5-7 10 0" stroke="${EY}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`,
      sleep: `<path d="M41 63q5 5 10 0M69 63q5 5 10 0" stroke="${EY}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`,
      sad: `<ellipse cx="46" cy="65" rx="4" ry="4.6" fill="${EY}"/><ellipse cx="74" cy="65" rx="4" ry="4.6" fill="${EY}"/><circle cx="47.4" cy="63.4" r="1.4" fill="#fff"/><circle cx="75.4" cy="63.4" r="1.4" fill="#fff"/><path d="M40 57.5l8-3M80 57.5l-8-3" ${ln}/>`
    }[mood];
    const mouth = {
      happy: `<path d="M54 75q3 4 6 0q3 4 6 0" ${ln} fill="none"/>`,
      cheer: `<path d="M54 74q6 10 12 0z" fill="${PT}" ${ln}/>`,
      sleep: `<ellipse cx="60" cy="77" rx="2.4" ry="2" fill="${E}"/>`,
      sad: `<path d="M55 79q5-4 10 0" ${ln} fill="none"/>`
    }[mood];
    const deco = mood === "cheer"
      ? `<path d="M10 20l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="${PT}"/><path d="M108 14l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="${PT}"/>`
      : mood === "sleep" ? `<text x="96" y="24" font-size="15" font-family="Jua, sans-serif" fill="${E}">z</text><text x="106" y="13" font-size="11" font-family="Jua, sans-serif" fill="${E}">z</text>`
      : mood === "sad" ? `<path d="M86 69q3 5 0 8.5q-3-3.5 0-8.5z" fill="#fff" ${ln} stroke-width="1.6"/>` : "";
    return `<svg class="${cls || "mascot"}" viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="32" cy="36" rx="11" ry="10.5" fill="${FUR2}" ${ln}/><ellipse cx="32" cy="37" rx="5.5" ry="5" fill="${PT}" opacity=".45"/>
      <ellipse cx="88" cy="36" rx="11" ry="10.5" fill="${FUR2}" ${ln}/><ellipse cx="88" cy="37" rx="5.5" ry="5" fill="${PT}" opacity=".45"/>
      <ellipse cx="42" cy="110" rx="8.5" ry="5" fill="${FUR2}" ${ln}/><ellipse cx="78" cy="110" rx="8.5" ry="5" fill="${FUR2}" ${ln}/>
      <ellipse cx="60" cy="70" rx="44" ry="41" fill="${FUR}" ${ln}/>
      <path d="M60 60c19 0 32 11 32 26s-14 22-32 22-32-7-32-22 13-26 32-26z" fill="${PA}"/>
      <ellipse cx="32" cy="77" rx="7" ry="4.5" fill="${PT}" opacity=".35"/><ellipse cx="88" cy="77" rx="7" ry="4.5" fill="${PT}" opacity=".35"/>
      ${eyes}<ellipse cx="60" cy="71" rx="3" ry="2.2" fill="${PT}"/>${mouth}
      <ellipse cx="51" cy="94" rx="6" ry="5" fill="${FUR2}" ${ln}/><ellipse cx="69" cy="94" rx="6" ry="5" fill="${FUR2}" ${ln}/>
      ${deco}</svg>`;
  }
  // 작은 손그림: 해바라기씨(연속), 도장(익숙한 질문), 말풍선(모의고사)
  const INK = "var(--edge)", PT = "var(--point)", PA = "var(--paper)";
  const art = {
    seed: `<path d="M24 6c8 6 11 18 7 28-2 5-5 8-7 8s-5-3-7-8C13 24 16 12 24 6z" fill="${INK}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 12v25M19.5 17q-1.5 9 1 18M28.5 17q1.5 9-1 18" stroke="${PA}" stroke-width="2.2" fill="none" stroke-linecap="round"/><ellipse cx="21" cy="15" rx="1.6" ry="3" fill="${PT}" opacity=".9"/>`,
    stamp: `<circle cx="24" cy="24" r="17" fill="${PT}" stroke="${INK}" stroke-width="2.6"/><circle cx="24" cy="24" r="12" fill="none" stroke="${PA}" stroke-width="2" stroke-dasharray="3 3"/><path d="M17 24.5l5 5 9-10" stroke="${PA}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    talk: `<path d="M8 10h32v21H22l-9 7v-7H8z" fill="${PA}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="17" cy="20.5" r="2.4" fill="${PT}"/><circle cx="24" cy="20.5" r="2.4" fill="${PT}"/><circle cx="31" cy="20.5" r="2.4" fill="${PT}"/>`
  };
  const drawn = (name, cls = "art") => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${art[name]}</svg>`;
  const PIX = ["...##...", "..#..#..", ".#.##.#.", ".#.##.#.", ".#.##.#.", ".#.##.#.", "..#..#..", "...##..."];
  const pixel = (cls = "pix") => `<svg class="${cls}" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${PIX.map((row, y) =>
    [...row].map((ch, x) => ch === "#" ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : "").join("")).join("")}</svg>`;

  /* ---------- 공통 UI ---------- */
  let toastTimer;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 1900); }
  function sheet(html) { const sh = $("#sheet"); sh.innerHTML = `<div class="scrim" data-act="close-sheet"></div><div class="panel" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`; sh.classList.add("open"); }
  function closeSheet() { const sh = $("#sheet"); sh.classList.remove("open"); sh.innerHTML = ""; }
  function nav(active) {
    const items = [["home", "홈", "home"], ["topics", "질문", "list"], ["mock", "실전", "clock"], ["exprs", "표현", "quote"]];
    return `<nav class="tabbar"><div class="rail-logo">${hamster("happy", "rail-ham")}</div>${items.map(([r, label, icon]) => `<a href="#${r}" class="${active === r ? "on" : ""}">${svg(icon)}<span>${label}</span></a>`).join("")}
      <button class="rail-gear" data-act="settings" aria-label="설정">${svg("gear")}<span>설정</span></button></nav>`;
  }
  function page(active, inner, cls = "") { app().innerHTML = `<main class="page ${cls}">${inner}</main>${nav(active)}`; window.scrollTo(0, 0); }
  const bar = p => `<div class="bar"><i style="width:${p}%"></i></div>`;
  const seg = (act, cur, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-act="${act}" data-v="${v}" class="${String(cur) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
  function applyTheme() {
    const t = S.set.theme, root = document.documentElement;
    if (t === "system") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", t);
    root.setAttribute("data-fs", S.set.fs || "m");
  }

  /* ---------- 읽어 주기 (기기의 영어 음성) ---------- */
  const TTS = "speechSynthesis" in window;
  let voice = null;
  function pickVoice() {
    if (!TTS) return;
    const vs = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
    voice = vs.find(v => /en[-_]US/i.test(v.lang) && /Google|Samantha|Jenny|Aria|Natural/i.test(v.name)) || vs.find(v => /en[-_]US/i.test(v.lang)) || vs[0] || null;
  }
  if (TTS) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  let speakingBtn = null;
  function stopSpeak() { if (TTS) speechSynthesis.cancel(); if (speakingBtn) { speakingBtn.classList.remove("on"); speakingBtn = null; } }
  function speak(text, btn, onend) {
    if (!TTS) { toast("이 기기에서는 읽어 주기를 쓸 수 없어요"); if (onend) onend(); return; }
    const again = btn && btn === speakingBtn; stopSpeak(); if (again) return;
    const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = S.set.rate || 0.9; if (voice) u.voice = voice;
    if (btn) { speakingBtn = btn; btn.classList.add("on"); }
    u.onend = u.onerror = () => { if (btn && speakingBtn === btn) { btn.classList.remove("on"); speakingBtn = null; } if (onend) onend(); };
    speechSynthesis.speak(u);
  }

  /* ---------- 타이머 (1분 30초 ~ 2분 목표) ---------- */
  const TM = { acc: 0, t0: 0, run: false, id: null, onTick: null };
  const tmSec = () => Math.floor((TM.acc + (TM.run ? Date.now() - TM.t0 : 0)) / 1000);
  function tmReset() { clearInterval(TM.id); TM.acc = 0; TM.run = false; TM.t0 = 0; TM.onTick = null; }
  function tmStart() { if (TM.run) return; TM.run = true; TM.t0 = Date.now(); clearInterval(TM.id); TM.id = setInterval(tmPaint, 250); tmPaint(); }
  function tmPause() { if (!TM.run) return; TM.acc += Date.now() - TM.t0; TM.run = false; clearInterval(TM.id); tmPaint(); }
  function tmMsg(s) { return s === 0 ? "시작을 누르고 소리 내어 답해 보세요" : s < 60 ? "조금 더 이어 가요" : s < 90 ? "좋아요, 1분 30초까지!" : s <= 120 ? "딱 좋은 길이예요" : "2분이 넘었어요. 마무리해요"; }
  function tmPaint() {
    const el = $("#tm"); if (!el) { clearInterval(TM.id); return; }
    const s = tmSec();
    el.querySelector(".tm-num").textContent = mmss(s);
    el.querySelector(".tm-msg").textContent = tmMsg(s);
    el.querySelector(".tm-bar i").style.width = Math.min(100, s / 150 * 100) + "%";
    el.classList.toggle("good", s >= 90 && s <= 120); el.classList.toggle("over", s > 120);
    const b = el.querySelector("[data-act=tm-toggle]"); if (b) b.innerHTML = TM.run ? svg("pause") + " 멈춤" : svg("play") + (s ? " 계속" : " 시작");
    if (TM.onTick) TM.onTick(s);
  }
  const timerHtml = (extra = "") => `<section class="card timer" id="tm"><div class="tm-num">0:00</div><p class="tm-msg small muted">시작을 누르고 소리 내어 답해 보세요</p>
    <div class="tm-bar"><i></i><span style="left:40%"></span><span style="left:60%"></span><span style="left:80%"></span></div>
    <div class="tm-lbl tiny muted"><span style="left:40%">1:00</span><span style="left:60%">1:30</span><span style="left:80%">2:00</span></div>
    <div class="btns2"><button class="btn primary" data-act="tm-toggle">${svg("play")} 시작</button><button class="btn" data-act="tm-reset">${svg("reset")} 처음부터</button></div>${extra}</section>`;
  // 20초 넘게 말하면 연습 1회로 기록해요
  function recordPractice(id, s) {
    if (s < 20) return false;
    const r = S.q[id] = S.q[id] || { n: 0 }; r.n++; r.last = today(); r.sec = s;
    dayT().q++; save(); return true;
  }

  /* ---------- 홈 ---------- */
  function todayQ() {
    const pool = QS.filter(q => q.ty !== "intro");
    // 같은 날에는 같은 질문이 나오도록 날짜로 섞어요
    const h = str => { let x = 0; for (const ch of str) x = (x * 31 + ch.charCodeAt(0)) % 100003; return x / 100003; };
    const sc = q => { const r = S.q[q.id]; return (r && r.fam ? -5 : 0) - (r && r.last !== today() ? r.n : 0) * 1.5 + (S.star[q.id] ? 1 : 0) + h(q.id + today()) * 2; };
    return pool.map(q => [sc(q), q]).sort((a, b) => b[0] - a[0])[0][1];
  }
  function dayExprs(n) {
    let seed = Number(today().replace(/-/g, "")); const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const pool = XS.filter(x => !x.fix), out = [];
    while (out.length < n && out.length < pool.length) { const x = pool[Math.floor(rnd() * pool.length)]; if (!out.includes(x)) out.push(x); }
    return out;
  }
  function viewHome() {
    const td = S.day[today()] || { q: 0, m: 0 }, st = streak(), fam = famCount(QS);
    const dd = S.set.exam ? daysBetween(today(), S.set.exam) : null;
    const ddText = dd === null ? "" : dd > 0 ? `오픽까지 D-${dd}` : dd === 0 ? "오늘은 오픽 날!" : "시험이 끝났어요. 다음 시험일을 정해 주세요";
    let mood = "happy", msg = "쌀이랑 오늘도 한마디!";
    if (td.q >= 5 || td.m) { mood = "cheer"; msg = td.m ? "모의고사까지 했어요!" : "오늘 5문제 넘게 말했어요!"; }
    else if (td.q) msg = "좋아요, 한 문제 더 말해 봐요!";
    else if (st) msg = `연속 ${st}일째! 이어가요`;
    else if (Object.keys(S.q).length) { mood = "sleep"; msg = "쌀을 깨워 주세요…"; }
    const week = [];
    for (let i = 6; i >= 0; i--) { const k = addDays(today(), -i), d = new Date(k + "T00:00:00"), x = S.day[k] || {}; week.push({ n: (x.q || 0) + (x.m || 0) * 5, m: x.m || 0, label: "일월화수목금토"[d.getDay()], today: i === 0 }); }
    const mx = Math.max(5, ...week.map(x => x.n));
    const tq = todayQ();
    page("home", `
      <header class="top"><h1>오픽 데일리</h1><a class="iconbtn" href="#guide" aria-label="시험 안내">${svg("book")}</a><button class="iconbtn only-phone" data-act="settings" aria-label="설정">${svg("gear")}</button></header>
      <div class="home-grid"><div class="col">
      <section class="card hero">
        <div class="hero-txt"><div class="bubble">${msg}</div>
        ${ddText ? `<div class="ddline">${ddText}</div>` : `<button class="ddline link" data-act="settings">시험일 정하기</button>`}
        <div class="hero-num"><div><b>${td.q}</b><span>오늘 말한 질문</span></div><div><b>${fam}<small>/${QS.length}</small></b><span>익숙한 질문</span></div></div></div>
        <a class="todayq" href="#q/${tq.id}"><span class="tiny muted">오늘의 질문 · ${esc(TOPIC[tq.tid].t)} · ${TY[tq.ty]}</span><b>${esc(tq.q)}</b></a>
        <a class="btn block primary" href="#q/${tq.id}">이 질문 말해 보기</a>
        ${hamster(mood, "mascot bob")}
      </section>
      <div class="stats">
        <div class="stat">${drawn("seed")}<b>${st}</b><span>연속 학습일</span></div>
        <div class="stat">${drawn("stamp")}<b>${fam}</b><span>익숙한 질문</span></div>
        <a class="stat" href="#mock">${drawn("talk")}<b>${S.mocks.length}</b><span>모의고사</span></a>
      </div>
      <section class="card">
        <h2>최근 7일</h2>
        <div class="week">${week.map(x => `<div class="wk ${x.today ? "today" : ""}"><em>${x.m ? pixel() : ""}${x.n ? x.n : ""}</em><div class="wkbar"><i style="height:${pct(x.n, mx)}%"></i></div><span>${x.label}</span></div>`).join("")}</div>
        <p class="tiny muted" style="margin-top:8px">말해 본 질문 수예요. 모의고사는 5문제로 쳐요. 모의고사를 본 날은 ${pixel("pix inl")} 도장!</p>
      </section>
      </div><div class="col">
      <section class="card">
        <h2>주제별 진행</h2>
        <ul class="plist">${GROUPS.filter(([g]) => g !== "intro").map(([g, name]) => { const list = QS.filter(q => TOPIC[q.tid].g === g), f = famCount(list); return `<li><a href="#topics"><div class="row-between"><span>${name}</span><span class="small muted">${f} / ${list.length}</span></div>${bar(pct(f, list.length))}</a></li>`; }).join("")}</ul>
        <a class="btn block" href="#mock">실전 모의고사 15문제</a>
      </section>
      <section class="card">
        <div class="row-between"><h2 style="margin:0">오늘의 표현</h2><a class="small muted" href="#exprs">모두 보기</a></div>
        <ul class="xlist">${dayExprs(4).map(xRow).join("")}</ul>
      </section>
      </div></div>`);
  }

  /* ---------- 질문 목록 ---------- */
  function viewTopics() {
    const stars = QS.filter(q => S.star[q.id]);
    page("topics", `
      <header class="top"><h1>질문</h1></header>
      <a class="card guide-link" href="#guide"><div>${drawn("talk", "art")}</div><div><b>처음이라면: 시험 안내와 설문 고르기</b><span class="small muted">문제 흐름, 추천 설문 조합, 난이도 선택</span></div>${svg("next")}</a>
      ${stars.length ? `<a class="btn block" href="#topic/star" style="margin:0 0 6px">별표한 질문 ${stars.length}개</a>` : ""}
      ${GROUPS.map(([g, name]) => { const ts = TOPICS.filter(t => t.g === g); return `<div class="stagehead">${name} <i>${ts.length}개 주제 · ${ts.reduce((s, t) => s + t.qs.length, 0)}문제</i></div>
        <div class="umap">${ts.map(t => { const f = famCount(t.qs); return `<a class="utile ${f === t.qs.length ? "all" : ""}" href="#topic/${t.id}"><b>${esc(t.t)}</b><span class="tiny muted">${esc(t.d)}</span><span class="st">${f === t.qs.length ? "모두 익숙" : `익숙 ${f} / ${t.qs.length}`}</span></a>`; }).join("")}</div>`; }).join("")}`);
  }
  function topicList(tid) { return tid === "star" ? QS.filter(q => S.star[q.id]) : (TOPIC[tid] ? TOPIC[tid].qs.map(q => Q[q.id]) : []); }
  function viewTopic(tid) {
    const list = topicList(tid); if (!list.length) { location.hash = "#topics"; return; }
    const t = TOPIC[tid], title = t ? t.t : "별표한 질문";
    page("topics", `
      <header class="top"><a class="iconbtn" href="#topics" aria-label="뒤로">${svg("back")}</a><h1>${esc(title)}</h1><span style="width:44px"></span></header>
      ${t ? `<p class="muted center" style="margin:0 0 12px">${esc(t.d)}</p>` : ""}
      <section class="card"><ul class="qlist">${list.map((q, i) => { const r = S.q[q.id]; return `<li><a class="qitem" href="#q/${q.id}${tid === "star" ? "/star" : ""}"><i class="tag">${TY[q.ty]}</i><span>${esc(q.q)}<br><span class="tiny muted">${r && r.fam ? "익숙해요" : r && r.n ? `${r.n}번 말해 봄` : "아직 안 해 봄"}</span></span>${r && r.fam ? `<span class="tick">${svg("check")}</span>` : ""}</a></li>`; }).join("")}</ul></section>
      <a class="btn block primary" href="#q/${list[0].id}${tid === "star" ? "/star" : ""}">첫 질문부터 이어서</a>`);
  }

  /* ---------- 질문 하나 ---------- */
  let QREVEAL = false;
  function viewQ(id, from) {
    const q = Q[id]; if (!q) { location.hash = "#topics"; return; }
    const list = from === "star" ? topicList("star") : topicList(q.tid), i = list.findIndex(x => x.id === id);
    const prev = list[i - 1], nextQ = list[i + 1], suf = from === "star" ? "/star" : "";
    const r = S.q[id] || {}, view = S.set.view, keys = keyList(q.a);
    const hideQ = S.set.hideQ && !QREVEAL;
    if (CURQ !== id) tmReset();
    const scriptBody = view === "keys" ? `<div class="chips keys">${keys.map(([e]) => `<span class="chip">${esc(e)}</span>`).join("")}</div><p class="tiny muted">이 표현들만 보고 내 말로 이어서 말해 보세요.</p>`
      : view === "hide" ? `<p class="small muted center">먼저 말해 보고 스크립트를 열어 보세요.</p>`
      : `<div class="script">${scriptHtml(q.a)}</div>`;
    page("topics", `
      <header class="top"><a class="iconbtn" href="#topic/${from === "star" ? "star" : q.tid}" aria-label="목록">${svg("back")}</a>
        <div class="prog"><span class="small muted">${esc(from === "star" ? "별표한 질문" : TOPIC[q.tid].t)} · ${i + 1} / ${list.length}</span></div>
        <button class="iconbtn star ${S.star[id] ? "on" : ""}" data-act="star" data-v="${id}" aria-label="별표">${svg("star")}</button></header>
      <div class="two"><div class="col">
      <section class="card qcard">
        <div class="row-between"><span class="tag">${TY[q.ty]}</span><button class="btn small sound" data-act="say-q" data-v="${id}">${svg("sound")} 질문 듣기</button></div>
        ${hideQ ? `<button class="qhidden" data-act="reveal-q">질문 글 보기 (시험에서는 듣기만 해요)</button>` : `<p class="qtext">${esc(q.q)}</p>`}
      </section>
      ${timerHtml()}
      ${q.tip ? `<div class="tip"><span class="lbl">답하는 틀</span>${esc(q.tip)}</div>` : ""}
      </div><div class="col">
      <section class="card">
        <div class="row-between" style="margin-bottom:10px"><h2 style="margin:0">예시 스크립트</h2><button class="btn small sound" data-act="say-a" data-v="${id}">${svg("sound")} 듣기</button></div>
        ${seg("view", view, [["full", "전체"], ["keys", "핵심 표현만"], ["hide", "가리기"]])}
        <div style="margin-top:12px">${scriptBody}</div>
      </section>
      ${keys.length ? `<section class="card"><h2>핵심 표현</h2><ul class="klist">${keys.map(([e, k]) => `<li><b>${esc(e)}</b><span class="muted">${esc(k)}</span></li>`).join("")}</ul></section>` : ""}
      <button class="btn block ${r.fam ? "" : "primary"}" data-act="fam" data-v="${id}">${r.fam ? svg("check") + " 익숙해요 (취소하려면 누르기)" : "이 질문은 익숙해요"}</button>
      <div class="btns2">${prev ? `<a class="btn" href="#q/${prev.id}${suf}">${svg("back")} 이전</a>` : `<span></span>`}${nextQ ? `<a class="btn" href="#q/${nextQ.id}${suf}">다음 ${svg("next")}</a>` : `<a class="btn" href="#topic/${from === "star" ? "star" : q.tid}">목록으로</a>`}</div>
      <p class="tiny muted center" style="margin-top:10px">${r.n ? `${r.n}번 말해 봤어요${r.sec ? ` · 지난번 ${mmss(r.sec)}` : ""}` : "타이머를 20초 넘게 쓰면 '말해 봄'으로 기록돼요"}</p>
      </div></div>`);
    CURQ = id;
    tmPaint(); if (TM.run) { clearInterval(TM.id); TM.id = setInterval(tmPaint, 250); }
  }
  let CURQ = null;

  /* ---------- 실전 모의고사 ---------- */
  function buildMock() {
    const pick = (arr, n) => shuffle(arr).slice(0, n);
    const survey = pick(TOPICS.filter(t => t.g === "survey"), 3);
    const three = t => { const qs = t.qs; return qs.length <= 3 ? qs : [qs[0]].concat(pick(qs.slice(1), 2).sort((a, b) => a.k - b.k)); };
    const role = pick(TOPICS.filter(t => t.g === "role"), 1)[0];
    const sur = pick(TOPICS.filter(t => t.g === "surprise"), 1)[0];
    const al = pick(TOPICS.filter(t => t.g === "al"), 1)[0];
    // 1 자기소개 · 2~7 설문 2개 · 8~10 돌발(2) + 설문 1 · 11~13 롤플레이 · 14~15 AL 고난도
    return [Q.q001].concat(three(survey[0]), three(survey[1]), sur.qs.slice(0, 2), [survey[2].qs[0]], role.qs, al.qs.slice(0, 2)).map(q => Q[q.id]).slice(0, 15);
  }
  let MK = null;
  function viewMock() {
    const last = S.mocks.slice(-5).reverse();
    page("mock", `
      <header class="top"><h1>실전</h1></header>
      <div class="two"><div class="col">
      <section class="card hero mock-hero">
        <div class="hero-txt"><h2>실전 모의고사</h2>
        <p class="small">실제 시험처럼 15문제를 이어서 풀어요. 질문을 영어 음성으로 듣고, 끝나면 바로 타이머가 시작돼요. 스크립트는 다 끝난 뒤에 볼 수 있어요.</p>
        <p class="tiny muted">자기소개 1 · 설문 7 · 돌발 2 · 롤플레이 3 · AL 고난도 2 · 약 30분</p></div>
        <button class="btn block primary" data-act="mock-start">모의고사 시작</button>
        ${hamster("happy", "mascot")}
      </section>
      <section class="card"><h2>주제 한 세트만</h2><p class="small muted">한 주제의 질문을 실전처럼 연달아 말해요. 스크립트는 끝나고 봐요.</p>
        <div class="chips">${TOPICS.filter(t => t.g !== "intro").map(t => `<button class="chip" data-act="set-start" data-v="${t.id}">${esc(t.t)}</button>`).join("")}</div></section>
      </div><div class="col">
      <section class="card"><h2>지난 기록</h2>${last.length ? `<ul class="statlist">${last.map(m => `<li><div class="row-between"><span>${m.date} · ${esc(m.title || "모의고사")}</span><span class="small muted">${m.n}문제 · ${mmss(m.sec)}</span></div><span class="tiny muted">한 문제 평균 ${mmss(Math.round(m.avg || 0))}</span></li>`).join("")}</ul>` : `<div class="empty">${hamster("sleep")}아직 본 모의고사가 없어요.</div>`}</section>
      <div class="tip"><span class="lbl">실전처럼</span>질문 글은 가려져 있어요. 실제 시험처럼 듣고 바로 답해 보세요. 못 알아들으면 '다시 듣기'를 한 번 쓸 수 있어요.</div>
      </div></div>`);
  }
  function startMock(items, title) {
    stopSpeak(); MK = { items, title, i: 0, times: [], start: Date.now(), replay: 1, reveal: false };
    if (location.hash === "#mrun") viewMrun(); else location.hash = "#mrun";
  }
  function viewMrun() {
    if (!MK) { location.hash = "#mock"; return; }
    if (MK.i >= MK.items.length) return viewMresult();
    const q = MK.items[MK.i], n = MK.items.length;
    tmReset();
    app().innerHTML = `<main class="page run">
      <header class="top"><button class="iconbtn" data-act="mock-quit" aria-label="그만하기">${svg("x")}</button>
        <div class="prog">${bar(pct(MK.i, n))}<span class="tiny muted">${MK.i + 1} / ${n} · ${esc(TOPIC[q.tid].t)}</span></div><span style="width:44px"></span></header>
      <section class="card qcard mq">
        ${hamster("happy", "mq-ham")}
        <p class="small muted" id="mq-state">질문을 듣는 중…</p>
        ${MK.reveal ? `<p class="qtext">${esc(q.q)}</p>` : `<button class="qhidden" data-act="mq-reveal">질문 글 보기</button>`}
        <div class="btns2"><button class="btn small" data-act="mq-replay" ${MK.replay ? "" : "disabled"}>${svg("sound")} 다시 듣기 ${MK.replay ? "(1번)" : "(다 씀)"}</button><button class="btn small" data-act="mq-skip-listen">바로 답하기</button></div>
      </section>
      ${timerHtml()}
      <button class="btn block primary" data-act="mq-next">${MK.i + 1 < n ? "다음 문제" : "끝내고 결과 보기"}</button>
    </main>`;
    window.scrollTo(0, 0);
    const go = () => { const st = $("#mq-state"); if (st) st.textContent = "답할 시간이에요. 1분 30초~2분 말해 보세요."; tmStart(); };
    MK.go = go;
    setTimeout(() => speak(q.q, null, () => { if (MK && MK.items[MK.i] === q && !TM.run && !tmSec()) go(); }), 350);
  }
  function mockNext() {
    const q = MK.items[MK.i], s = tmSec(); tmPause(); stopSpeak();
    MK.times.push(s); recordPractice(q.id, s);
    MK.i++; MK.replay = 1; MK.reveal = false; viewMrun();
  }
  function viewMresult() {
    tmReset(); stopSpeak();
    const sec = Math.round((Date.now() - MK.start) / 1000), spoken = MK.times.reduce((a, b) => a + b, 0), avg = MK.times.length ? spoken / MK.times.length : 0;
    if (!MK.saved) { S.mocks.push({ date: today(), title: MK.title, n: MK.items.length, sec, avg }); if (S.mocks.length > 50) S.mocks.shift(); if (MK.items.length >= 10) dayT().m++; save(); MK.saved = true; }
    const short = MK.times.filter(t => t < 60).length;
    app().innerHTML = `<main class="page run">
      <header class="top"><h1>${esc(MK.title)} 끝!</h1></header>
      <section class="card result pop">${hamster(short <= 2 ? "cheer" : "happy", "mascot bob")}
        <div class="big-score">${mmss(sec)}</div>
        <p class="muted">${MK.items.length}문제 · 한 문제 평균 ${mmss(Math.round(avg))}${short ? ` · 1분 안 된 답 ${short}개` : ""}</p>
        <p class="small">${short > 3 ? "짧게 끝난 답이 많아요. 경험 질문은 '언제 → 무슨 일 → 해결 → 느낌'으로 늘려 보세요." : "좋아요! 이제 스크립트를 보면서 쓸 만한 표현을 챙겨 가요."}</p></section>
      <section class="card"><h2>문제별로 다시 보기</h2><ul class="qlist">${MK.items.map((q, i) => `<li><button class="qitem" data-act="peek" data-v="${q.id}"><i class="tag ${MK.times[i] < 60 ? "bad" : ""}">${mmss(MK.times[i] || 0)}</i><span>${i + 1}. ${esc(q.q)}<br><span class="tiny muted">${esc(TOPIC[q.tid].t)} · ${TY[q.ty]} · 눌러서 스크립트 보기</span></span></button></li>`).join("")}</ul></section>
      <button class="btn block" data-act="go" data-v="#mock">돌아가기</button></main>`;
    window.scrollTo(0, 0);
  }
  function peek(id) {
    const q = Q[id]; if (!q) return;
    const keys = keyList(q.a);
    sheet(`<p class="qtag">${esc(TOPIC[q.tid].t)} · ${TY[q.ty]}</p><p class="qtext">${esc(q.q)}</p>
      <div class="row-between" style="margin:8px 0"><b>예시 스크립트</b><button class="btn small sound" data-act="say-a" data-v="${id}">${svg("sound")} 듣기</button></div>
      <div class="script">${scriptHtml(q.a)}</div>
      ${keys.length ? `<ul class="klist" style="margin-top:12px">${keys.map(([e, k]) => `<li><b>${esc(e)}</b><span class="muted">${esc(k)}</span></li>`).join("")}</ul>` : ""}
      <div class="btns2"><a class="btn" href="#q/${id}">이 질문 연습하기</a><button class="btn" data-act="close-sheet">닫기</button></div>`);
  }

  /* ---------- 표현 ---------- */
  function xRow(x) {
    if (x.fix) return `<li class="xrow fix"><div class="xmain"><span class="good">${svg("check")} ${esc(x.e)}</span><span class="bad">${esc(x.k)}</span><span class="tiny muted">${esc(x.x)}</span></div>
      <button class="iconbtn sound-ic" data-act="say-x" data-v="${x.id}" aria-label="듣기">${svg("sound")}</button></li>`;
    return `<li class="xrow"><div class="xmain"><b class="xe">${esc(x.e)}</b><span class="xk">${esc(x.k)}</span><span class="tiny muted">${esc(x.x)}</span></div>
      <button class="iconbtn sound-ic" data-act="say-x" data-v="${x.id}" aria-label="듣기">${svg("sound")}</button>
      <button class="iconbtn star ${S.xstar[x.id] ? "on" : ""}" data-act="xstar" data-v="${x.id}" aria-label="별표">${svg("star")}</button></li>`;
  }
  function viewExprs(cat) {
    cat = cat === "star" || EXPR.some(c => c.id === cat) ? cat : S.set.xcat || "start";
    S.set.xcat = cat; save();
    const c = EXPR.find(e => e.id === cat), list = cat === "star" ? XS.filter(x => S.xstar[x.id]) : XS.filter(x => x.cat === cat);
    const nstar = XS.filter(x => S.xstar[x.id]).length;
    page("exprs", `
      <header class="top"><h1>표현</h1></header>
      <div class="chips cats">${EXPR.map(e => `<a class="chip ${e.id === cat ? "on" : ""}" href="#exprs/${e.id}">${esc(e.t)}</a>`).join("")}<a class="chip ${cat === "star" ? "on" : ""}" href="#exprs/star">${svg("star", "tiny-ic")} 별표 ${nstar}</a></div>
      <section class="card">
        <div class="row-between"><h2 style="margin:0">${c ? esc(c.t) : "별표한 표현"}</h2>${c && c.fix ? "" : `<label class="switch" style="margin:0"><input type="checkbox" data-act="xhide" ${S.set.xhide ? "checked" : ""}> 뜻 가리기</label>`}</div>
        ${c ? `<p class="small muted">${esc(c.d)}</p>` : ""}
        ${list.length ? `<ul class="xlist ${S.set.xhide ? "hide-k" : ""} ${c && c.fix ? "" : "cols"}">${list.map(xRow).join("")}</ul>` : `<div class="empty">${hamster("sleep")}별표한 표현이 없어요.</div>`}
      </section>
      ${c && c.fix ? `<div class="tip"><span class="lbl">왜 이 묶음이 있나요</span>be동사와 일반동사를 겹치는 실수(I'm have, It's makes)는 말할 때 가장 잘 나오는 실수예요. 소리 내어 바른 문장을 여러 번 읽어 두면 입이 먼저 기억해요.</div>` : ""}`);
  }

  /* ---------- 시험 안내 ---------- */
  function viewGuide() {
    const row = ([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`;
    page("topics", `
      <header class="top"><a class="iconbtn" href="#topics" aria-label="뒤로">${svg("back")}</a><h1>시험 안내</h1><span style="width:44px"></span></header>
      <div class="two"><div class="col">
      <section class="card"><h2>오픽은 이렇게 봐요</h2><ul class="glist">${(GUIDE.test || []).map(row).join("")}</ul></section>
      <section class="card"><h2>난이도 선택</h2><p class="small">${esc(GUIDE.level || "")}</p></section>
      ${GUIDE.al ? `<section class="card"><h2>AL을 노린다면</h2><ul class="glist">${GUIDE.al.map(row).join("")}</ul><a class="btn block" href="#topics" style="margin-top:10px">AL 고난도 질문 보기</a></section>` : ""}
      </div><div class="col">
      <section class="card"><h2>추천 설문 조합</h2><ul class="glist">${(GUIDE.survey || []).map(row).join("")}</ul><div class="tip" style="margin-top:10px">${esc(GUIDE.surveyTip || "")}</div></section>
      <section class="card"><h2>점수 올리는 습관</h2><ul class="tips">${(GUIDE.tips || []).map(t => `<li>${esc(t)}</li>`).join("")}</ul></section>
      </div></div>`);
  }

  /* ---------- 설정 ---------- */
  let resetArm = false;
  function openSettings() {
    const s = S.set;
    sheet(`<h2>설정</h2>
      <div class="field">화면 ${seg("theme", s.theme, [["system", "시스템"], ["light", "밝게"], ["dark", "어둡게"]])}</div>
      <label class="field">오픽 시험일<input type="date" class="search" data-act="exam" value="${esc(s.exam)}" style="margin-top:6px"></label>
      <div class="field">읽어 주는 속도 ${seg("rate", s.rate, [[0.8, "느리게"], [0.9, "보통"], [1, "빠르게"]])}</div>
      <div class="field">글자 크기 ${seg("fs", s.fs || "m", [["s", "작게"], ["m", "보통"], ["l", "크게"]])}</div>
      <label class="switch"><input type="checkbox" data-act="hideq-t" ${s.hideQ ? "checked" : ""}> 질문 연습에서도 질문 글 가리기 (시험처럼 듣기만)</label>
      ${TTS ? "" : `<p class="small muted">이 브라우저는 읽어 주기를 지원하지 않아요.</p>`}
      <section class="card" style="margin-top:14px"><b>백업</b><p class="small muted">기록은 이 기기의 브라우저에만 저장돼요.${s.lastBackup ? ` 마지막 백업 ${s.lastBackup}.` : ""}</p>
        <div class="btns2"><button class="btn" data-act="export">파일로 저장</button><button class="btn" data-act="import">파일 불러오기</button></div></section>
      <button class="btn block danger" data-act="reset">${resetArm ? "한 번 더 누르면 모든 기록이 지워져요" : "기록 초기화"}</button>
      <p class="tiny muted center" style="margin-top:12px">주제 ${TOPICS.length}개 · 질문 ${QS.length}개 · 표현 ${XS.length}개<br>모든 질문과 스크립트는 이 앱을 위해 새로 쓴 것이에요.</p>`);
  }
  function exportData() {
    const name = "opic-daily-backup-" + today() + ".json";
    const blob = new Blob([JSON.stringify({ app: "opic-daily", v: 1, date: today(), data: S })], { type: "application/json" });
    const done = () => { S.set.lastBackup = today(); save(); toast("백업 파일을 만들었어요"); closeSheet(); };
    const file = typeof File === "function" ? new File([blob], name, { type: "application/json" }) : null;
    if (file && /Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).then(done).catch(() => {}); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); done();
  }
  function importFile(f) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result), d = j && j.data;
        if (!d || d.v !== 1 || typeof d.q !== "object") throw new Error("bad");
        if (!confirm(`${j.date || ""} 백업을 불러올까요? 지금 기록은 백업 내용으로 바뀌어요.`)) return;
        S = merge(d); save(); applyTheme(); closeSheet(); toast("백업을 불러왔어요"); route();
      } catch (e) { toast("오픽 데일리 백업 파일이 아니에요"); }
    };
    r.readAsText(f);
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    if (el.tagName === "INPUT") return;
    const a = el.dataset.act, v = el.dataset.v;
    switch (a) {
      case "close-sheet": closeSheet(); break;
      case "go": closeSheet(); if (location.hash === v) route(); else location.hash = v; break;
      case "settings": resetArm = false; openSettings(); break;
      case "theme": S.set.theme = v; applyTheme(); save(); openSettings(); break;
      case "rate": S.set.rate = +v; save(); openSettings(); break;
      case "fs": S.set.fs = v; applyTheme(); save(); openSettings(); break;
      case "export": exportData(); break;
      case "import": $("#file-in").click(); break;
      case "reset": if (!resetArm) { resetArm = true; openSettings(); break; } resetArm = false; S = fresh(); save(); applyTheme(); closeSheet(); toast("기록을 초기화했어요"); location.hash = "#home"; route(); break;
      case "reload": location.reload(); break;
      case "star": if (S.star[v]) delete S.star[v]; else S.star[v] = Date.now(); save(); el.classList.toggle("on", !!S.star[v]); break;
      case "xstar": if (S.xstar[v]) delete S.xstar[v]; else S.xstar[v] = Date.now(); save(); el.classList.toggle("on", !!S.xstar[v]); break;
      case "say-q": speak(Q[v].q, el); break;
      case "say-a": speak(plain(Q[v].a), el); break;
      case "say-x": speak(X[v].e.replace(/\+.*$/, "").replace(/\.\.\./g, ","), el); break;
      case "reveal-q": QREVEAL = true; { const h = el; h.outerHTML = `<p class="qtext">${esc(Q[CURQ].q)}</p>`; } break;
      case "view": S.set.view = v; save(); { const y = window.scrollY; viewQ(CURQ, (location.hash.split("/")[2] || "")); window.scrollTo(0, y); } break;
      case "fam": { const r = S.q[v] = S.q[v] || { n: 0 }; r.fam = !r.fam; if (r.fam) toast("익숙한 질문에 넣었어요"); save(); const y = window.scrollY; viewQ(v, (location.hash.split("/")[2] || "")); window.scrollTo(0, y); break; }
      case "tm-toggle": if (TM.run) { tmPause(); if (CURQ && location.hash.startsWith("#q/") && recordPractice(CURQ, tmSec())) toast(`${mmss(tmSec())} 말했어요. 기록했어요`); } else tmStart(); break;
      case "tm-reset": tmReset(); tmPaint(); break;
      case "mock-start": startMock(buildMock(), "실전 모의고사"); break;
      case "set-start": startMock(TOPIC[v].qs.map(q => Q[q.id]), TOPIC[v].t + " 세트"); break;
      case "mq-replay": if (MK && MK.replay) { MK.replay = 0; el.disabled = true; el.innerHTML = svg("sound") + " 다시 듣기 (다 씀)"; tmPause(); speak(MK.items[MK.i].q, null, () => tmStart()); } break;
      case "mq-skip-listen": stopSpeak(); if (MK && MK.go && !TM.run) MK.go(); break;
      case "mq-reveal": if (MK) { MK.reveal = true; el.outerHTML = `<p class="qtext">${esc(MK.items[MK.i].q)}</p>`; } break;
      case "mq-next": if (MK) mockNext(); break;
      case "mock-quit":
        if (!MK || !MK.i) { tmReset(); stopSpeak(); MK = null; location.hash = "#mock"; break; }
        sheet(`<h2>그만할까요?</h2><p class="small">${MK.i}문제까지 말했어요. 지금 그만두면 결과는 저장되지 않아요.</p>
          <div class="btns2"><button class="btn" data-act="mock-quit-yes">그만하기</button><button class="btn primary" data-act="close-sheet">계속하기</button></div>`); break;
      case "mock-quit-yes": closeSheet(); tmReset(); stopSpeak(); MK = null; location.hash = "#mock"; break;
      case "mock-end-early": if (MK) { MK.items = MK.items.slice(0, MK.i); viewMresult(); } break;
      case "peek": peek(v); break;
    }
  });
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.id === "file-in" && el.files[0]) { importFile(el.files[0]); el.value = ""; }
    else if (el.dataset.act === "hideq-t") { S.set.hideQ = el.checked; save(); }
    else if (el.dataset.act === "xhide") { S.set.xhide = el.checked; save(); const l = $(".xlist"); if (l) l.classList.toggle("hide-k", el.checked); }
    else if (el.dataset.act === "exam") { S.set.exam = el.value; save(); route(); }
  });
  document.addEventListener("click", e => { const k = e.target.closest(".hide-k .xk"); if (k) k.classList.toggle("shown"); });
  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === "INPUT" || $("#sheet.open")) return;
    if (e.key === " " && $("#tm")) { e.preventDefault(); const b = $("[data-act=tm-toggle]"); if (b) b.click(); }
    else if (e.key === "Enter" && MK && location.hash === "#mrun") { e.preventDefault(); mockNext(); }
  });

  /* ---------- 라우터 ---------- */
  function route() {
    const [r, a, b] = (location.hash.slice(1) || "home").split("/");
    stopSpeak(); if (r !== "q") QREVEAL = false;
    if (r !== "q" && r !== "mrun") { tmReset(); CURQ = null; }
    switch (r) {
      case "topics": viewTopics(); break;
      case "topic": viewTopic(a); break;
      case "q": viewQ(a, b); break;
      case "mock": viewMock(); break;
      case "mrun": viewMrun(); break;
      case "exprs": viewExprs(a); break;
      case "guide": viewGuide(); break;
      default: viewHome();
    }
  }
  /* ---------- 뒤로가기 (안드로이드): 홈에서 두 번 연속 누르면 앱이 닫혀요 ----------
     기록마다 번호(i)를 붙여 앞으로 간 건지 뒤로 간 건지 구분합니다.
     홈 위에는 '가드' 기록(g)을 하나 얹어 두고, 뒤로가기로 가드가 빠지면 안내만 띄워요.
     2초 안에 한 번 더 누르면 남은 기록이 없어 앱이 닫히고, 2초가 지나면 가드를 다시 얹습니다.
     다른 화면에서 홈으로 갈 때는 가드까지 기록을 되감아서, 홈에서 뒤로가기 두 번이면 늘 닫히게 해요. */
  const isHome = () => ((location.hash.slice(1) || "home").split("/")[0] || "home") === "home";
  let lastI = null, guardAt = -1, homeAt = -1, jumpTo = -1, rearm = null;
  function guard() {
    if (!isHome() || (history.state && history.state.g)) return;
    const i = (history.state && history.state.i != null ? history.state.i : -1) + 1;
    history.pushState({ i, g: 1 }, ""); lastI = guardAt = i; homeAt = i - 1;
  }
  // 0: 할 일 없음, 1: 화면 그리기 + 가드, 2: 화면만 그리기
  function sync() {
    const s = history.state;
    if (!s || s.i == null) {                       // 앞으로 이동해서 새로 생긴 기록
      const i = lastI == null ? 0 : lastI + 1;
      history.replaceState({ i }, ""); lastI = i;
      if (guardAt >= i) guardAt = -1;
      if (homeAt >= i) homeAt = -1;
      const to = guardAt >= 0 ? guardAt : homeAt;
      if (isHome() && to >= 0) { jumpTo = to; history.go(to - i); return 2; }   // 홈까지 되감기
      return 1;
    }
    if (s.i === lastI) return 0;                   // 같은 이동을 두 번 받은 경우 (popstate + hashchange)
    const back = lastI != null && s.i < lastI; lastI = s.i;
    if (jumpTo >= 0 && s.i === jumpTo) { jumpTo = -1; return 1; }     // 되감기가 끝났어요
    if (s.g) { guardAt = s.i; return 1; }
    if (back && isHome()) {                        // 가드를 지나 홈 맨 아래로 왔어요
      guardAt = -1; closeSheet(); toast("한 번 더 누르면 앱이 닫혀요");
      clearTimeout(rearm); rearm = setTimeout(guard, 2000);
      return 2;
    }
    return 1;
  }
  function onNav() { const r = sync(); if (!r) return; closeSheet(); route(); if (r === 1) guard(); }
  window.addEventListener("popstate", onNav);
  window.addEventListener("hashchange", onNav);
  applyTheme(); sync(); route(); guard();
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    const hadSW = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {});
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadSW || $("#upd")) return;
      const b = document.createElement("div"); b.id = "upd";
      b.innerHTML = `<span>새 버전이 있어요</span><button data-act="reload">새로고침</button>`;
      document.body.appendChild(b);
    });
  }
})();
