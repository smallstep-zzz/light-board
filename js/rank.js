// 순위: 서버와 주고받기, 이름 남기기, 순위 창. 서버가 없어도 게임은 그대로 된다.
import { STAGES } from "./acts.js";
import { RULES } from "./run.js";
import { FLAGS, emoji } from "./flags.js";
import { KO, byName, guess, land, secs, t } from "./lang.js";
const API = ["localhost", "127.0.0.1"].includes(location.hostname) ? "http://localhost:4361" : "https://light-board.softandsweet.workers.dev";
const $ = (q) => document.querySelector(q), el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
const keep = { get: (k) => { try { return localStorage.getItem("light-board-" + k) || ""; } catch { return ""; } }, set: (k, v) => { try { localStorage.setItem("light-board-" + k, v); } catch { /* 저장이 막혀도 된다 */ } } };
async function call(path, body) {
  let r; try { r = await fetch(API + path, body === undefined ? {} : { method: "POST", body, signal: AbortSignal.timeout(15000) }); } catch { throw new Error(t("offline")); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error((KO && d.error) || t({ 429: "busy", 409: "stale", 404: "late", 400: "bad", 422: "badname" }[r.status] ?? "offline")); return d;
}

// 표: 달리기 전에 미리 받아 둔다. 서버가 배치를 정해야 기록을 다시 돌려 볼 수 있다
let next = null;
const book = () => call("/run", "").then((t) => { next = { ...t, till: Date.now() + 3 * 3600e3 }; }, () => { next = null; });
export function ticket() { const t = next?.till > Date.now() ? next : null; next = null; book(); return t; }
book();
/** 끝난 판의 기록을 보낸다 → { id, ms } */
export async function finished(run, stage, hard, log) {
  if (!run) throw new Error(t("missed")); if (!log) throw new Error("");
  return { id: run.id, ...(await call(`/finish?id=${run.id}&stage=${stage}&level=${hard ? "hard" : "easy"}&rules=${RULES}`, Uint8Array.from(log))) };
}

// 동네
const flat = (s) => s.replace(/[\d·.,\s]/g, ""); let dongs = null, home = KO ? keep.get("dong") : "", homeName = KO ? keep.get("dong-name") : "";   // '대치동'으로 '대치1동'을 찾는다
const loadDongs = () => (dongs ??= fetch("./regions.json").then((r) => r.json()).then((a) => a.flatMap(([code, si, gu, names]) => names.split(",").map((n) => { const at = [si, gu, n.slice(3)].filter(Boolean).join(" "); return { code: code + n.slice(0, 3), at, key: flat(at), name: flat(n.slice(3)) }; }))).catch((e) => { dongs = null; throw e; }));
const find = (all, q) => { const w = q.split(/\s+/).map(flat).filter(Boolean); return w.length ? all.filter((d) => w.every((x) => d.key.includes(x))).sort((a, b) => b.name.startsWith(w.at(-1)) - a.name.startsWith(w.at(-1))).slice(0, 30) : []; };

const TABS = [["dong", "동"], ["si", "시"], ["world", t("world")]], tail = (at, n) => at.split(" ").slice(n).join(" "), siOf = (at) => (/^(서울|부산|대구|인천|대전|울산|세종|광주) /.test(at) ? at.split(" ")[0] : at.split(" ").slice(0, 2).join(" "));
const label = (k) => (k === "world" ? t("world") : k === "si" ? siOf(homeName) : homeName.split(" ").at(-1)), sec = (ms) => secs(ms / 1000, 2);
const BY = { ms: "bytime", score: "score" }, val = (k, v) => (k === "ms" ? sec(v) : v.toLocaleString("en-US")), rows = (k, where) => (k === "ms" ? data : data.score)[where];
let stage = 0, hard = false, tab = "world", by = "ms", data = null, done = null, me = null, turn = 0, mode = "view";   // mode: view 순위 보기, save 이름 남기기(고르는 단추 없이 탄 그대로), saved 막 남긴 뒤. done: 아직 이름을 남기지 않은 판, me: 방금 남긴 줄, by: 시간(ms) 순위인지 점수(score) 순위인지

/** 이번 판이 들 순위들. 100위 밖은 뺀다 */
const places = (k) => TABS.filter(([w]) => w === "world" || home).map(([w]) => [w, rows(k, w).filter((r) => (k === "ms" ? r.ms < done.ms : r.score > done.score)).length + 1]).filter(([, n]) => n <= 100);
function line() {
  const boxes = [$("#place"), $("#where")]; if (!done || done.hard !== hard || done.stage !== stage) return; if (!data) { for (const b of boxes) b.textContent = ""; return; }
  const all = Object.keys(BY).map((k) => [k, places(k)]).filter(([, a]) => a.length);   // 시간 한 줄, 점수 한 줄
  for (const box of boxes) box.replaceChildren(...(all.length ? all.map(([k, a]) => { const row = el("div", "", "places"); row.append(el("i", t(BY[k])), ...a.map(([w, n]) => { const plain = box.id === "where" && mode === "save", b = el(plain ? "span" : "button", ""); b.append(el("span", label(w)), el("b", " " + t("place", n))); if (!plain) b.onclick = () => { tab = w; by = k; if (box.id === "where") draw(); else board.open(stage, hard, "same"); }; return b; })); return row; }) : [el("span", t("out"))]));
}
/** 전세계 순위에서는 이름 앞에 국기를 단다 */
function who(r) { const b = el("b", r.name); if (tab === "world" && FLAGS.includes(r.flag)) { const f = el("span", emoji(r.flag), "flag"); f.title = land(r.flag); f.setAttribute("role", "img"); f.setAttribute("aria-label", f.title); b.prepend(f); } return b; }
function draw() {
  $("#board h2").textContent = t("ranking", STAGES[stage].name); const mineHere = done?.stage === stage && done.hard === hard, view = mode === "view", saving = mode === "save";
  $("#who").hidden = !saving; $("#keep").hidden = !view || !mineHere; $("#where").hidden = $("#both").hidden = view; $("#town").hidden = mode === "saved"; if (mode === "saved") $("#pick").hidden = true;
  $("#lv").hidden = !view; $("#by").hidden = $("#list").hidden = $("#note").hidden = saving; $("#tabs").hidden = saving;   // 남길 때는 고를 것이 없다: 난이도는 탄 대로, 시간과 점수와 모든 범위에 한 번에
  $("#both").textContent = view ? "" : t(saving ? "both" : "kept", [t(hard ? "hard" : "easy"), ...(KO ? [TABS.filter(([w]) => w === "world" || home).map(([w]) => label(w)).join(", ")] : [])].join(" · "));
  $("#mine").textContent = done ? t("mine", `${t(done.hard ? "hard" : "easy")} · ${sec(done.ms)} · ${t("score")} ${val("score", done.score)}`) : ""; $("#home-name").textContent = homeName || (saving ? "고르면 동과 시 순위에도 함께 남습니다" : "아직 고르지 않았습니다"); $("#dong-open").textContent = home ? "바꾸기" : "고르기"; $("#dong-none").hidden = !home;
  $("#lv").replaceChildren(...["easy", "hard"].map((k) => { const b = el("button", t(k)); b.type = "button"; b.setAttribute("aria-pressed", (k === "hard") === hard); b.onclick = () => { if ((k === "hard") === hard) return; hard = !hard; load(); }; return b; }));
  $("#by").replaceChildren(...Object.entries(BY).map(([k, n]) => { const b = el("button", t(n)); b.type = "button"; b.setAttribute("aria-pressed", k === by); b.onclick = () => { by = k; draw(); }; return b; }));
  $("#tabs").replaceChildren(...TABS.map(([k, n]) => { const b = el("button", k === "world" || !home ? n : label(k)); b.type = "button"; b.setAttribute("aria-pressed", k === tab); b.onclick = () => { tab = k; draw(); }; return b; }));
  const list = $("#list"), note = $("#note"); list.replaceChildren(); note.textContent = "";
  if (tab !== "world" && !home) { note.textContent = "동네를 고르면 동과 시 순위를 볼 수 있습니다."; return; }
  if (!data) { note.textContent = t("load"); return; }
  const all = rows(by, tab); if (!all.length) { note.textContent = t("empty"); return; }
  let rank = 0, last = -1; list.append(...all.map((r, i) => { if (r[by] !== last) rank = i + 1; last = r[by]; const li = document.createElement("li"); if (me && r.name === me.name && r.at === me.at && (r.flag ?? "") === me.flag) li.className = "me"; li.append(el("i", rank, "num"), who(r), el("small", tab === "world" ? r.at && (KO ? siOf(r.at) : r.flag ? "" : land("KR")) : tab === "si" ? tail(r.at, siOf(r.at).split(" ").length) : ""), el("span", val(by, r[by]), "num")); return li; }));
  list.querySelector(".me")?.scrollIntoView({ block: "center" });
}
/** 제목 화면의 소개: 떠나는 곳과 닿는 곳, 전세계 시간과 점수 순위의 앞 세 사람. 잠깐 스친 스테이지는 묻지 않고, 받은 것은 1분 동안 다시 쓴다 */
const tops = new Map(); let asking = 0;
export async function intro(k, h, trip, still) {
  const n = ++asking, box = $("#intro"), key = `${k}${h}`, show = (d) => {
    const cols = d ? [["ms", d.world], ["score", d.score.world]] : [];
    box.replaceChildren(...(trip ? [el("p", trip)] : []), ...(d && !d.world.length ? [el("small", t("empty"))] : cols.map(([by, a]) => { const c = el("div", ""), ol = el("ol", ""); ol.append(...a.slice(0, 3).map((r) => { const li = el("li", ""); li.append(el("b", r.name), el("span", val(by, r[by]), "num")); return li; })); c.append(el("small", t(BY[by])), ol); return c; })));
  };
  const old = tops.get(key); show(old?.d); if (old?.till > Date.now()) return;
  await new Promise((r) => setTimeout(r, 300)); if (n !== asking || !still()) return;
  try { const d = await call(`/ranks?stage=${k}&level=${h ? "hard" : "easy"}&dong=`); tops.set(key, { d, till: Date.now() + 6e4 }); if (n === asking) show(d); } catch { /* 순위가 없어도 고를 수 있다 */ }
}
async function load() { const n = ++turn; data = null; draw(); line(); try { const d = await call(`/ranks?stage=${stage}&level=${hard ? "hard" : "easy"}&dong=${home}`); if (n !== turn) return; data = d; draw(); line(); } catch (e) { if (n === turn) $("#note").textContent = e.message; } }
function settle(code, name) { home = code; homeName = name; keep.set("dong", code); keep.set("dong-name", name); $("#pick").hidden = true; $("#dong").value = ""; $("#found").replaceChildren(); load(); }

export const board = {
  open(k, h, how) { const same = how === "same", other = k !== stage || h !== hard; if (!same || !data || other) { if (other) data = null; stage = k; hard = h; mode = how === "save" && done ? "save" : "view"; if (!same) tab = home ? "dong" : "world"; if (!data) load(); } else mode = "view"; draw(); line(); if (!$("#board").open) $("#board").showModal(); },
  /** 판이 끝났을 때. sent: finished()의 약속 */
  async result(k, h, sent) {
    const n = ++turn; stage = k; hard = h; data = done = me = null; const box = $("#place"), save = $("#save"); save.hidden = true; box.textContent = t("check");
    try { const d = await sent; if (n !== turn) return; done = { ...d, stage: k, hard: h }; save.hidden = false; box.textContent = ""; await load(); } catch (e) { if (n === turn) box.textContent = e.message; }
  },
};
$("#board").addEventListener("click", (e) => { if (e.target === $("#board")) $("#board").close(); }); $("#close").onclick = () => $("#board").close();
$("#keep").onclick = () => { mode = "save"; line(); draw(); };
$("#name").value = keep.get("name");
$("#flag").append(new Option(t("noflag"), ""), ...FLAGS.map((c) => [c, land(c)]).sort((a, b) => byName(a[1], b[1])).map(([c, n]) => new Option(`${emoji(c)} ${n}`, c))); $("#flag").value = keep.get("flag") || guess; if (keep.get("flag") === "none" || $("#flag").selectedIndex < 0) $("#flag").value = "";
$("#dong-open").onclick = async () => { const box = $("#pick"); box.hidden = !box.hidden; if (box.hidden) return; $("#dong").focus(); try { await loadDongs(); } catch { $("#found").replaceChildren(el("li", "동네 목록을 불러오지 못했습니다.")); } };
$("#dong-none").onclick = () => settle("", "");
$("#dong").oninput = async (e) => { const q = e.target.value, all = await loadDongs().catch(() => null); if (!all || q !== e.target.value) return; const a = find(all, q); $("#found").replaceChildren(...(a.length ? a.map((d) => { const li = document.createElement("li"), b = el("button", d.at); b.type = "button"; b.onclick = () => settle(d.code, d.at); li.append(b); return li; }) : q.trim() ? [el("li", "찾지 못했습니다. 주민센터 이름의 동으로 적어 보세요.")] : [])); };
$("#dong").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); $("#found button")?.click(); } };
$("#who").onsubmit = async (e) => {
  e.preventDefault(); const b = $("#send"), name = $("#name").value.trim(), said = $("#said"); if (!done || b.disabled) return; said.textContent = "";
  if (!name) { said.textContent = t("noname"); return; } if ([...name].length > 15) { said.textContent = t("long"); return; }
  b.disabled = true; try { const at = homeName, flag = $("#flag").value, d = await call("/name?id=" + done.id, JSON.stringify({ name, dong: home, flag })); turn++; keep.set("name", name); keep.set("flag", flag || "none"); me = { name: d.name, at, flag }; data = d; tops.clear(); mode = "saved"; tab = home ? "dong" : "world"; line(); done = null; $("#save").hidden = true; document.activeElement?.blur(); draw(); } catch (x) { said.textContent = x.message; } b.disabled = false;
};
