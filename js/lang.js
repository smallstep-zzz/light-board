// 접속한 브라우저의 언어로 화면의 글, 숫자, 속도 단위를 맞춘다. ?lang=ja 로 바꿔 볼 수 있다.
import { STAGES } from "./acts.js";
import { WORDS, choose, miles } from "./words.js";
const ask = new URLSearchParams(location.search).get("lang"), { key, tag } = choose([...(ask ? [ask] : []), ...(navigator.languages ?? [navigator.language])]), T = WORDS[key];
/** 언어 설정에서 짐작한 나라 부호. 순위에 남길 국기의 첫 값이고, 사람이 바꿀 수 있다 */
export const guess = (() => { const at = (f) => { for (const x of [tag, ...(navigator.languages ?? [])]) try { const c = f(new Intl.Locale(x)).region; if (c) return c; } catch { /* 모르는 꼴은 건너뛴다 */ } }; return at((l) => l) ?? at((l) => l.maximize()) ?? ""; })();
export const KO = key === "ko", MPH = miles(tag);
export const t = (k, v) => T[k].replace("{}", v);
const num = (n, d) => { const o = { minimumFractionDigits: d, maximumFractionDigits: d }; try { return n.toLocaleString(tag, o); } catch { return n.toLocaleString(key, o); } };
export const secs = (n, d) => t("sec", num(n, d));
const lands = new Intl.DisplayNames([key], { type: "region" });
/** 스테이지 q가 시작하고(0) 끝나는(1) 세상의 곳: [이름, 나라]. 섬 나라처럼 둘이 같으면 이름만 */
export const place = (q, end) => { const k = STAGES.filter((x) => x.lands).indexOf(q), a = T.places.split("|")[k * 2 + end], b = lands.of(q.lands[end]); return a === b ? [a, ""] : [a, b]; };
export const land = (code) => lands.of(code), byName = new Intl.Collator(key).compare;
document.documentElement.lang = key;
if (!KO) STAGES.forEach((q, k) => { const [name, ...acts] = T.names[k].split("|"); q.name = name; q.to = t("next", name); q.acts.forEach((a, i) => { a.name = acts[i]; }); });
for (const e of document.querySelectorAll("[data-t]")) e.textContent = T[e.dataset.t];
for (const e of document.querySelectorAll("[data-l]")) e.setAttribute("aria-label", T[e.dataset.l]);
for (const e of document.querySelectorAll("[data-ko]")) e.style.display = KO ? "" : "none";
