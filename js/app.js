/* =====================================================================
   BUILD. SOLVE. GROW. — 화면과 기능
   - 데이터는 Store(js/store.js)로만 읽고 써요.
   - 프로젝트 한 개의 모양은 아래 BLANK에 정리돼 있어요. 칸을 늘리고 싶으면
     BLANK와 FORM(입력 화면), 상세 화면(renderDetail)에 같은 이름으로 추가하면 돼요.
   ===================================================================== */
{
const BLANK = {
  id: "", title: "", summary: "", description: "", period: "", date: "", status: "작성 필요", category: "",
  stack: [], aiTools: [],
  why: "", problem: "", pain: "",
  challenges: "", constraints: "",
  solution: "", process: "", aiUsage: "", decisions: "",
  prompts: [],            // { purpose, prompt, initial, followup, final }
  features: [],           // { name, desc, img }
  result: "", tests: "", solved: "", learned: "", next: "",
  demo: "", repo: "", readme: "", demoNote: "",
  cover: "", screenshots: [] // { src, caption }
};
const STATUSES = ["완료", "진행 중", "기획", "작성 필요"];
const STATUS_CLASS = { "완료": "s-done", "진행 중": "s-wip", "기획": "s-plan", "작성 필요": "s-draft" };

/* ---------- 작은 도구들 ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const norm = (p) => Object.assign(clone(BLANK), p || {});
const lines = (t) => String(t || "").split("\n").map((s) => s.replace(/^\s*[-•·]\s*/, "").trim()).filter(Boolean);
const isUrl = (u) => /^https?:\/\/[^\s]+$/i.test(String(u || "").trim());
const safeUrl = (u) => (isUrl(u) ? String(u).trim() : "");
const sameRepo = (a, b) => String(a || "").replace(/\/+$/, "").toLowerCase() === String(b || "").replace(/\/+$/, "").toLowerCase();
const canFrame = /(^|\.)github\.io$/.test(location.hostname) || ["localhost", "127.0.0.1"].includes(location.hostname);
const PENDING = '<span class="pending">입력 대기</span>';

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
async function copyText(text, btn) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
    try { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); ta.remove(); } catch (e2) { ok = false; }
  }
  if (btn) { const old = btn.textContent; btn.textContent = ok ? "복사됨 ✓" : "직접 선택해 복사하세요"; setTimeout(() => (btn.textContent = old), 1800); }
  return ok;
}
function textBlock(t) {
  const ls = lines(t);
  if (!ls.length) return "";
  if (ls.length === 1) return `<p>${esc(ls[0])}</p>`;
  return `<ul>${ls.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`;
}
function coverHtml(p) {
  if (p.cover) return `<img src="${esc(p.cover)}" alt="${esc(p.title)} 대표 이미지" loading="lazy">`;
  return `<div class="gen" aria-hidden="true"><b>${esc(p.title.length > 22 ? p.title.slice(0, 21) + "…" : p.title)}</b></div>`;
}
const badge = (s) => `<span class="badge ${STATUS_CLASS[s] || "s-draft"}">${esc(s || "작성 필요")}</span>`;
const tagsHtml = (arr) => (arr || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("");

/* ---------- 레이어(창) ---------- */
const layers = [];
function openLayer(html, cls = "ov") {
  const el = document.createElement("div");
  el.className = cls; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  el.innerHTML = html;
  $("#layer").appendChild(el); layers.push(el);
  document.body.style.overflow = "hidden";
  el.addEventListener("click", (e) => { if (e.target === el) closeLayer(); });
  setTimeout(() => { const f = el.querySelector("input:not([type=file]),textarea,select,button"); if (f) f.focus(); }, 30);
  return el;
}
function closeLayer() {
  const el = layers.pop(); if (el) el.remove();
  if (!layers.length) document.body.style.overflow = "";
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && layers.length) closeLayer(); });
function confirmBox(title, msg, okText = "확인", danger = false) {
  return new Promise((resolve) => {
    const el = openLayer(`<div class="dialog"><h3>${esc(title)}</h3><p>${esc(msg)}</p>
      <div class="row" style="justify-content:flex-end"><button class="btn" type="button" data-no>취소</button>
      <button class="btn ${danger ? "danger" : "pri"}" type="button" data-yes>${esc(okText)}</button></div></div>`, "ov");
    el.querySelector("[data-no]").onclick = () => { closeLayer(); resolve(false); };
    el.querySelector("[data-yes]").onclick = () => { closeLayer(); resolve(true); };
  });
}

/* ---------- INTRO ---------- */
function renderIntro() {
  const pf = Store.profile();
  const field = (label, v) => (v ? `<div><dt>${label}</dt><dd>${esc(v)}</dd></div>` : "");
  $("#who").innerHTML = `<div class="name">${esc(pf.name || "이름")}<small>${esc([pf.school, pf.role].filter(Boolean).join(" · "))}</small></div>
    <dl>${field("소개", pf.intro)}${field("나의 개발 철학", pf.philosophy)}${field("바이브코딩을 시작한 이유", pf.whyVibe)}</dl>`;
  const gh = pf.github ? `https://github.com/${encodeURIComponent(pf.github)}` : "https://github.com";
  $("#ghLink").href = gh; $("#ghProfileLink").href = gh;
  if (!$("#ghUser").value) $("#ghUser").value = pf.github || "";
  $("#footName").textContent = pf.name || "";
  const list = Store.list().slice(0, 3);
  $("#showcase").innerHTML = list.length
    ? `<div class="lbl">최근 프로젝트</div>` + list.map((p) => `<a class="mini" href="#project-${esc(p.id)}">
        <div class="cv">${coverHtml(norm(p))}</div>
        <div><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>${badge(p.status)}</div></a>`).join("")
    : `<div class="mini" style="grid-template-columns:1fr"><div><h3>아직 프로젝트가 없어요</h3><p>＋ 프로젝트 추가로 첫 프로젝트를 등록해 보세요.</p></div></div>`;
}

/* ---------- PROJECT ARCHIVE ---------- */
const filt = { q: "", cat: "전체", stack: "전체" };
function renderArchive() {
  const all = Store.list().map(norm);
  const cats = ["전체", ...new Set(all.map((p) => p.category).filter(Boolean))];
  const stacks = ["전체", ...new Set(all.flatMap((p) => p.stack).filter(Boolean))];
  if (!cats.includes(filt.cat)) filt.cat = "전체";
  if (!stacks.includes(filt.stack)) filt.stack = "전체";
  $("#fCat").innerHTML = `<span class="gl">카테고리</span>` + cats.map((c) => `<button class="chip" type="button" data-cat="${esc(c)}" aria-pressed="${c === filt.cat}">${esc(c)}</button>`).join("");
  $("#fStack").innerHTML = `<span class="gl">기술 스택</span>` + stacks.map((c) => `<button class="chip" type="button" data-stack="${esc(c)}" aria-pressed="${c === filt.stack}">${esc(c)}</button>`).join("");
  const q = filt.q.trim().toLowerCase();
  const shown = all.filter((p) =>
    (filt.cat === "전체" || p.category === filt.cat) &&
    (filt.stack === "전체" || p.stack.includes(filt.stack)) &&
    (!q || [p.title, p.summary, p.description, p.category, ...p.stack, ...p.aiTools].join(" ").toLowerCase().includes(q)));
  $("#count").textContent = `전체 ${all.length}개 중 ${shown.length}개`;
  if (!all.length) {
    $("#grid").innerHTML = `<div class="empty" style="grid-column:1/-1"><h3>등록된 프로젝트가 없어요</h3><p>＋ 프로젝트 추가를 누르거나 아래 GitHub에서 저장소를 불러와 등록하세요.</p></div>`;
    return;
  }
  $("#grid").innerHTML = shown.length ? shown.map((p) => `<article class="card">
      <div class="cv">${coverHtml(p)}<span class="st">${badge(p.status)}</span></div>
      <div class="bd"><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
        ${p.stack.length ? `<div class="tags">${tagsHtml(p.stack)}</div>` : ""}
        <div class="row"><a class="btn sm pri" href="#project-${esc(p.id)}">상세 보기</a>
        ${safeUrl(p.demo) ? `<a class="btn sm" href="${esc(safeUrl(p.demo))}" target="_blank" rel="noopener">Live Demo ↗</a>` : `<span class="btn sm off">데모 준비 중</span>`}</div>
      </div></article>`).join("")
    : `<div class="empty" style="grid-column:1/-1"><h3>조건에 맞는 프로젝트가 없어요</h3><p>검색어나 필터를 바꿔 보세요.</p><button class="btn sm" type="button" id="clearFilter" style="margin-top:12px">필터 초기화</button></div>`;
}
$("#q").addEventListener("input", (e) => { filt.q = e.target.value; renderArchive(); });
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-cat]"); if (c) { filt.cat = c.dataset.cat; renderArchive(); return; }
  const s = e.target.closest("[data-stack]"); if (s) { filt.stack = s.dataset.stack; renderArchive(); return; }
  if (e.target.closest("#clearFilter")) { filt.q = ""; filt.cat = "전체"; filt.stack = "전체"; $("#q").value = ""; renderArchive(); return; }
  const cp = e.target.closest("[data-copy]"); if (cp) { copyText(cp.closest(".code").querySelector("pre").textContent, cp); }
});

/* ---------- AI & PROMPT ENGINEERING ---------- */
function promptLog(p, x, i) {
  const step = (k, v) => (v ? `<div><b>${k}</b>${esc(v)}</div>` : "");
  return `<article class="plog">
    <div class="ph"><div><h3>${esc(x.purpose || "프롬프트 " + (i + 1))}</h3><p>${esc(p.title)}</p></div>
      <a class="btn sm" href="#project-${esc(p.id)}">프로젝트 보기</a></div>
    <div class="pb">
      ${x.prompt ? `<div class="code"><span class="cl">PROMPT</span><button class="cp" type="button" data-copy>복사</button><pre>${esc(x.prompt)}</pre></div>` : ""}
      ${(x.initial || x.followup || x.final) ? `<div class="steps5">${step("AI의 초기 결과", x.initial)}${step("추가 수정 요청", x.followup)}${step("최종 개선 결과", x.final)}</div>` : ""}
    </div></article>`;
}
function renderAI() {
  const all = Store.list().map(norm);
  const items = all.flatMap((p) => p.prompts.map((x, i) => promptLog(p, x, i)));
  $("#aiList").innerHTML = items.length ? items.join("")
    : `<div class="empty"><h3>아직 기록한 프롬프트가 없어요</h3><p>프로젝트 수정 화면의 AI PROMPT LOG에 실제로 쓴 프롬프트를 남기면 여기에 모여요.</p></div>`;
}

/* ---------- GITHUB ---------- */
function repoCard(r) {
  const added = Store.list().find((p) => sameRepo(p.repo, r.url));
  return `<article class="repo">
    <h3>${esc(r.name)}${r.fork ? ' <span class="tag">fork</span>' : ""}</h3>
    <p>${r.description ? esc(r.description) : "설명 없음"}</p>
    <div class="meta"><span>언어: ${esc(r.language || "—")}</span><span>업데이트: ${esc(r.updated || "—")}</span>${r.pages ? "<span>Pages 배포됨</span>" : ""}</div>
    <div class="row">
      <a class="btn sm" href="${esc(r.url)}" target="_blank" rel="noopener">저장소 ↗</a>
      <a class="btn sm" href="${esc(r.url)}#readme" target="_blank" rel="noopener">README ↗</a>
      ${added ? `<a class="added" href="#project-${esc(added.id)}">등록됨 ✓</a>` : `<button class="btn sm pri admin-only" type="button" data-addrepo="${esc(r.name)}">포트폴리오에 추가</button>`}
    </div></article>`;
}
let repoCache = [];
function showRepos(list, msg, isErr) {
  const hide = (window.GITHUB_HIDE || []).map((x) => x.toLowerCase());
  const hidden = list.filter((r) => hide.includes(String(r.name).toLowerCase())).length;
  list = list.filter((r) => !hide.includes(String(r.name).toLowerCase()));
  if (hidden && msg) msg += ` (겹치는 저장소와 이 포트폴리오 저장소 ${hidden}개는 숨겼어요.)`;
  repoCache = list;
  $("#ghOut").innerHTML = (msg ? `<p class="gh-msg${isErr ? " err" : ""}" role="status">${msg}</p>` : "") +
    (list.length ? `<div class="repos">${list.map(repoCard).join("")}</div>` : "");
}
async function loadRepos(user) {
  user = String(user || "").trim().replace(/^@/, "");
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(user)) { showRepos([], "GitHub 사용자명을 확인해 주세요. 영문, 숫자, - 만 쓸 수 있어요.", true); return; }
  $("#ghOut").innerHTML = `<p class="gh-msg" role="status">@${esc(user)}의 공개 저장소를 불러오는 중…</p>`;
  $("#ghProfileLink").href = `https://github.com/${encodeURIComponent(user)}`;
  let res;
  try {
    res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=updated`, { headers: { Accept: "application/vnd.github+json" } });
  } catch (e) {
    const snap = window.GITHUB_SNAPSHOT;
    if (snap && snap.user.toLowerCase() === user.toLowerCase()) {
      showRepos(snap.repos.map((r) => ({ name: r.name, description: "", language: "", updated: r.updated, url: `https://github.com/${snap.user}/${r.name}`, pages: false })),
        `지금 화면에서는 GitHub에 연결할 수 없어서, ${esc(snap.checked)}에 확인한 저장소 목록을 보여 드려요. (설명·언어는 GitHub Pages 배포본에서 실시간으로 불러와져요.)`, true);
    } else showRepos([], "GitHub에 연결할 수 없어요. 인터넷 연결을 확인하거나, GitHub Pages에 배포한 사이트에서 다시 시도해 주세요.", true);
    return;
  }
  if (res.status === 404) { showRepos([], `@${esc(user)} 사용자를 찾을 수 없어요.`, true); return; }
  if (res.status === 403 || res.status === 429) {
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    const when = reset ? new Date(reset * 1000).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) : "잠시 뒤";
    showRepos([], `GitHub API 요청 한도를 넘었어요. ${esc(when)}에 다시 시도해 주세요.`, true); return;
  }
  if (!res.ok) { showRepos([], `GitHub에서 오류가 났어요 (코드 ${res.status}). 잠시 뒤 다시 시도해 주세요.`, true); return; }
  let data = [];
  try { data = await res.json(); } catch (e) { data = null; }
  if (!Array.isArray(data)) { showRepos([], "GitHub 응답을 읽지 못했어요. 다시 시도해 주세요.", true); return; }
  if (!data.length) { showRepos([], `@${esc(user)}에게 공개 저장소가 없어요.`, false); return; }
  const list = data.map((r) => ({
    name: String(r.name || ""), description: String(r.description || ""), language: String(r.language || ""),
    updated: String(r.pushed_at || r.updated_at || "").slice(0, 10), url: String(r.html_url || ""), fork: !!r.fork,
    pages: !!r.has_pages,
    pagesUrl: r.has_pages ? (String(r.name).toLowerCase() === `${user.toLowerCase()}.github.io` ? `https://${user.toLowerCase()}.github.io/` : `https://${user.toLowerCase()}.github.io/${r.name}/`) : ""
  })).filter((r) => isUrl(r.url));
  showRepos(list, `공개 저장소를 불러왔어요.`, false);
}
$("#ghForm").addEventListener("submit", (e) => { e.preventDefault(); loadRepos($("#ghUser").value); });
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-addrepo]"); if (!b) return;
  const r = repoCache.find((x) => x.name === b.dataset.addrepo); if (!r) return;
  openForm(null, {
    title: r.name, summary: r.description, stack: r.language ? [r.language] : [], status: "작성 필요",
    repo: r.url, readme: r.url + "#readme", demo: r.pagesUrl || ""
  });
});

/* ---------- 상세 페이지 ---------- */
function sec(id, en, ko, body) {
  if (!String(body || "").trim()) return "";
  return `<section class="sec" id="${id}"><div class="wrap"><div class="g"><div><div class="k en">${en}</div><h2>${ko}</h2></div><div class="fields">${body}</div></div></div></section>`;
}
const fld = (label, t) => { const b = textBlock(t); return b ? `<div class="f"><h4>${label}</h4>${b}</div>` : ""; };
function renderDetail(id) {
  const raw = Store.get(id);
  const el = $("#detail");
  if (!raw) {
    el.innerHTML = `<div class="wrap band"><div class="empty"><h3>프로젝트를 찾을 수 없어요</h3><p>삭제되었거나 주소가 바뀌었어요.</p><a class="btn pri" href="#projects" style="margin-top:14px">프로젝트 목록으로</a></div></div>`;
    return;
  }
  const p = norm(raw);
  const demo = safeUrl(p.demo), repo = safeUrl(p.repo), readme = safeUrl(p.readme);
  const linkBtns = (cls = "") =>
    (demo ? `<a class="btn ${cls || "pri"}" href="${esc(demo)}" target="_blank" rel="noopener">Live Demo ↗</a>` : `<span class="btn off">데모 준비 중</span>`) +
    (repo ? `<a class="btn" href="${esc(repo)}" target="_blank" rel="noopener">GitHub Repository ↗</a>` : "") +
    (readme ? `<a class="btn" href="${esc(readme)}" target="_blank" rel="noopener">README ↗</a>` : "");
  const ovItem = (k, v) => (v ? `<div><h4>${k}</h4>${v}</div>` : "");
  const inline = (arr) => (arr.length ? `<div class="tags">${tagsHtml(arr)}</div>` : "");

  const overview = `<div class="ov-grid">
      ${ovItem("프로젝트명", esc(p.title))}${ovItem("한 줄 소개", esc(p.summary))}
      ${ovItem("개발 기간", esc(p.period))}${ovItem("개발 상태", badge(p.status))}
      ${ovItem("사용 기술", inline(p.stack))}${ovItem("사용 AI 도구", inline(p.aiTools))}</div>
    ${fld("프로젝트 설명", p.description)}`;
  const stepD = (k, v) => (v ? `<div><b>${k}</b>${esc(v)}</div>` : "");
  const prompts = p.prompts.map((x, i) => `<div class="f"><h4>${esc(x.purpose || "프롬프트 " + (i + 1))}</h4>
      ${x.prompt ? `<div class="code"><span class="cl">PROMPT</span><button class="cp" type="button" data-copy>복사</button><pre>${esc(x.prompt)}</pre></div>` : ""}
      ${(x.initial || x.followup || x.final) ? `<div class="steps5" style="margin-top:10px">${stepD("AI의 초기 결과", x.initial)}${stepD("추가 수정 요청", x.followup)}${stepD("최종 개선 결과", x.final)}</div>` : ""}</div>`).join("");
  const feats = p.features.length ? `<div class="feats">${p.features.map((f) => `<div class="feat">
      ${f.img ? `<div class="im"><img src="${esc(f.img)}" alt="${esc(f.name)} 화면" loading="lazy"></div>` : ""}
      <div class="tx"><h4>${esc(f.name || "기능")}</h4>${f.desc ? `<p>${esc(f.desc)}</p>` : ""}</div></div>`).join("")}</div>` : "";
  const shots = p.screenshots.length ? `<div class="f"><h4>프로젝트 스크린샷</h4><div class="shots">${p.screenshots.map((s) => `<figure><img src="${esc(s.src)}" alt="${esc(s.caption || p.title + " 스크린샷")}" loading="lazy">${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ""}</figure>`).join("")}</div></div>` : "";
  const done = p.features.map((f) => f.name).filter(Boolean).join("\n");
  const demoBlock = demo
    ? (canFrame
        ? `<div class="demo"><div class="bar"><span>${esc(demo)}</span><button class="btn sm" type="button" id="loadDemo">미리보기 열기</button></div><div id="demoBox"><p class="note" style="padding:16px">‘미리보기 열기’를 누르면 실제 배포된 화면이 여기에 열려요. 화면이 비어 있으면 그 사이트가 미리보기를 막은 것이니 Live Demo 버튼으로 새 탭에서 열어 주세요.</p></div></div>`
        : `<p class="note">이 화면에서는 다른 사이트를 페이지 안에 띄울 수 없어서 Live Demo는 새 탭으로 열려요. GitHub Pages로 배포한 포트폴리오에서는 여기에서 바로 미리보기가 보여요.</p>`)
    : `<p class="note">아직 배포 주소가 없어서 데모 준비 중이에요.</p>`;

  el.innerHTML = `
  <div class="hero"><div class="wrap">
    <a class="back" href="#projects">← 프로젝트 목록</a>
    <div class="g"><div>${badge(p.status)}<h1 style="margin-top:12px">${esc(p.title)}</h1><p class="lead">${esc(p.summary)}</p>
      <div class="row">${linkBtns("lem")}</div></div>
      <div class="cv">${coverHtml(p)}</div></div>
  </div></div>
  <nav class="toc" aria-label="상세 목차"><div class="wrap">
    ${[["d-overview", "OVERVIEW"], ["d-why", "WHY I STARTED"], ["d-problem", "PROBLEM"], ["d-solution", "SOLUTION"], ["d-prompt", "AI PROMPT LOG"], ["d-features", "KEY FEATURES"], ["d-result", "RESULT"], ["d-demo", "DEMO & SOURCE"]]
      .map(([h, t]) => `<a class="en" href="#project-${esc(p.id)}" data-jump="${h}">${t}</a>`).join("")}
  </div></nav>
  ${sec("d-overview", "OVERVIEW", "한눈에 보기", overview)}
  ${sec("d-why", "WHY I STARTED", "시작한 이유", fld("프로젝트를 시작한 이유", p.why) + fld("해결하고 싶었던 문제", p.problem) + fld("기존 방식의 불편함", p.pain))}
  ${sec("d-problem", "PROBLEM", "마주한 문제", fld("실제로 마주한 문제 · 개발 중 어려움", p.challenges) + fld("요구사항과 제약 조건", p.constraints))}
  ${sec("d-solution", "SOLUTION", "해결 방법", fld("선택한 방법", p.solution) + fld("기능을 구현한 과정", p.process) + fld("AI를 활용한 해결 방식", p.aiUsage) + fld("직접 판단하고 수정한 부분", p.decisions))}
  ${sec("d-prompt", "AI PROMPT LOG", "프롬프트 기록", prompts)}
  ${sec("d-features", "KEY FEATURES", "주요 기능", feats + shots)}
  ${sec("d-result", "RESULT", "결과", fld("최종 결과물", p.result) + fld("테스트 결과", p.tests) + fld("구현 완료 기능", done) + fld("해결한 문제", p.solved) + fld("프로젝트를 통해 배운 점", p.learned) + fld("다음 개선 계획", p.next))}
  ${sec("d-demo", "DEMO & SOURCE", "데모와 코드", `${p.demoNote ? `<p class="note">${esc(p.demoNote)}</p>` : ""}${demoBlock}<div class="row">${linkBtns()}</div>`)}
  <div class="wrap danger-zone admin-only"><button class="btn" type="button" id="editP">수정하기</button><button class="btn danger" type="button" id="delP">삭제하기</button></div>`;

  $("#editP").onclick = () => openForm(Store.get(id));
  $("#delP").onclick = async () => {
    if (!(await confirmBox("프로젝트 삭제", `‘${p.title}’을(를) 삭제할까요? 되돌릴 수 없어요.`, "삭제", true))) return;
    const r = await Store.remove(id);
    if (!r.ok) { toast("저장하지 못했어요. 브라우저 저장이 막혀 있는지 확인해 주세요."); return; }
    toast("삭제했어요"); renderHome(); location.hash = "projects";
  };
  const ld = $("#loadDemo");
  if (ld) ld.onclick = () => {
    $("#demoBox").innerHTML = `<iframe src="${esc(demo)}" title="${esc(p.title)} 실제 화면" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"></iframe>`;
    ld.remove();
  };
  $$(".toc [data-jump]").forEach((a) => { if (!document.getElementById(a.dataset.jump)) a.remove(); });
  $$(".toc [data-jump]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); document.getElementById(a.dataset.jump).scrollIntoView({ behavior: "smooth" }); }));
}

/* ---------- 이미지 줄이기 (저장 공간 아끼기) ---------- */
function shrinkImage(file, max = 1280) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) { reject(new Error("이미지 파일만 올릴 수 있어요.")); return; }
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("파일을 읽지 못했어요."));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("이미지를 열지 못했어요."));
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.82));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* ---------- 프로젝트 등록 / 수정 화면 ---------- */
const T = (name, label, hint = "", rows = 0, req = false, v = "") =>
  `<label>${label}${req ? " *" : ""}${hint ? `<span class="h">${hint}</span>` : ""}${rows
    ? `<textarea name="${name}" rows="${rows}">${esc(v)}</textarea>`
    : `<input name="${name}" value="${esc(v)}"${req ? " required" : ""}>`}</label>`;
function promptRow(x = {}) {
  return `<div class="rep" data-rep="prompt"><div class="rh">프롬프트 기록<button class="btn sm danger" type="button" data-delrow>삭제</button></div>
    <label>프롬프트를 작성한 목적 · AI에게 준 역할<input data-k="purpose" value="${esc(x.purpose || "")}"></label>
    <label>실제 사용한 프롬프트<textarea data-k="prompt" rows="5">${esc(x.prompt || "")}</textarea></label>
    <label>AI의 초기 결과<textarea data-k="initial" rows="2">${esc(x.initial || "")}</textarea></label>
    <label>추가 수정 요청<textarea data-k="followup" rows="2">${esc(x.followup || "")}</textarea></label>
    <label>최종 개선 결과<textarea data-k="final" rows="2">${esc(x.final || "")}</textarea></label></div>`;
}
function featRow(x = {}) {
  return `<div class="rep" data-rep="feat"><div class="rh">기능<button class="btn sm danger" type="button" data-delrow>삭제</button></div>
    <div class="two"><label>기능 이름<input data-k="name" value="${esc(x.name || "")}"></label>
    <label>화면 이미지<span class="h">선택</span><input type="file" accept="image/*" data-img></label></div>
    <label>설명 · 실제 작동 방식<textarea data-k="desc" rows="2">${esc(x.desc || "")}</textarea></label>
    <div class="thumbs" data-imgbox>${x.img ? thumb(x.img) : ""}</div></div>`;
}
const thumb = (src, cap) => `<div class="thumb" data-src="${esc(src)}"><img src="${esc(src)}" alt=""><button type="button" data-delimg aria-label="이미지 빼기">×</button>${cap !== undefined ? `<input data-cap value="${esc(cap)}" placeholder="설명" aria-label="스크린샷 설명">` : ""}</div>`;

function openForm(existing, prefill) {
  const isNew = !existing;
  const p = norm(existing || prefill || {});
  const cats = [...new Set(Store.list().map((x) => x.category).filter(Boolean).concat(["웹 서비스", "AI 서비스", "시험·실습", "팀 프로젝트"]))];
  const el = openLayer(`<div class="panel"><header><div><h2>${isNew ? "프로젝트 등록" : "프로젝트 수정"}</h2><p>* 표시만 필수예요. 확인되지 않은 내용은 비워 두면 ‘입력 대기’로 보여요.</p></div><button class="x" type="button" data-x aria-label="닫기">×</button></header>
  <form id="pform" novalidate><div class="pbody">
    <fieldset><legend class="en">OVERVIEW</legend>
      <div class="two">${T("title", "프로젝트명", "", 0, true, p.title)}${T("summary", "한 줄 소개", "", 0, true, p.summary)}</div>
      ${T("description", "프로젝트 상세 설명", "", 3, false, p.description)}
      <div class="two">${T("period", "개발 기간", "예: 2026.10.14 ~ 2026.10.21", 0, false, p.period)}
        <label>최근 작업 날짜<span class="h">프로젝트 목록이 이 날짜의 최신순으로 정렬돼요</span><input type="date" name="date" value="${esc(p.date || (isNew ? new Date().toISOString().slice(0, 10) : ""))}"></label></div>
      <div class="two"><label>개발 상태<select name="status">${STATUSES.map((s) => `<option${s === p.status ? " selected" : ""}>${s}</option>`).join("")}</select></label>
        <label>카테고리<input name="category" list="catList" value="${esc(p.category)}"><datalist id="catList">${cats.map((c) => `<option value="${esc(c)}">`).join("")}</datalist></label></div>
      ${T("stack", "사용한 기술 스택", "쉼표로 구분", 0, false, p.stack.join(", "))}
      ${T("aiTools", "사용한 AI 도구", "쉼표로 구분 (예: Claude Code, ChatGPT)", 0, false, p.aiTools.join(", "))}
    </fieldset>
    <fieldset><legend class="en">WHY I STARTED</legend>
      ${T("why", "프로젝트를 시작한 이유", "", 2, false, p.why)}${T("problem", "해결하고자 한 문제", "", 2, false, p.problem)}${T("pain", "기존 방식의 불편함", "", 2, false, p.pain)}</fieldset>
    <fieldset><legend class="en">PROBLEM</legend>
      ${T("challenges", "실제로 마주한 문제 · 개발 중 어려움", "한 줄에 하나씩", 3, false, p.challenges)}${T("constraints", "요구사항과 제약 조건", "한 줄에 하나씩", 3, false, p.constraints)}</fieldset>
    <fieldset><legend class="en">SOLUTION</legend>
      ${T("solution", "해결 방법", "", 2, false, p.solution)}${T("process", "개발 과정", "한 줄에 하나씩", 4, false, p.process)}
      ${T("aiUsage", "AI를 활용한 해결 방식", "", 2, false, p.aiUsage)}${T("decisions", "직접 판단하고 수정한 부분", "한 줄에 하나씩", 3, false, p.decisions)}</fieldset>
    <fieldset><legend class="en">AI PROMPT LOG</legend><div id="prompts" style="display:grid;gap:12px">${p.prompts.map(promptRow).join("")}</div>
      <button class="btn sm" type="button" data-addrow="prompt">＋ 프롬프트 기록 추가</button></fieldset>
    <fieldset><legend class="en">KEY FEATURES</legend><div id="feats" style="display:grid;gap:12px">${p.features.map(featRow).join("")}</div>
      <button class="btn sm" type="button" data-addrow="feat">＋ 기능 추가</button></fieldset>
    <fieldset><legend class="en">RESULT</legend>
      ${T("result", "최종 결과", "", 2, false, p.result)}${T("tests", "테스트 결과", "한 줄에 하나씩", 2, false, p.tests)}
      ${T("solved", "해결한 문제", "한 줄에 하나씩", 2, false, p.solved)}${T("learned", "배운 점", "", 2, false, p.learned)}${T("next", "다음 개선 계획", "한 줄에 하나씩", 2, false, p.next)}</fieldset>
    <fieldset><legend class="en">IMAGES</legend>
      <label>대표 이미지<input type="file" accept="image/*" id="coverIn"></label><div class="thumbs" id="coverBox">${p.cover ? thumb(p.cover) : ""}</div>
      <label>프로젝트 스크린샷<span class="h">여러 장 고를 수 있어요</span><input type="file" accept="image/*" multiple id="shotIn"></label>
      <div class="thumbs" id="shotBox">${p.screenshots.map((s) => thumb(s.src, s.caption || "")).join("")}</div></fieldset>
    <fieldset><legend class="en">DEMO &amp; SOURCE</legend>
      <div class="two">${T("repo", "GitHub 주소", "https://github.com/...", 0, false, p.repo)}${T("demo", "Live Demo 주소", "배포된 https 주소", 0, false, p.demo)}</div>
      <div class="two">${T("readme", "README 주소", "", 0, false, p.readme)}${T("demoNote", "데모 안내 문구", "선택", 0, false, p.demoNote)}</div></fieldset>
    <p class="err-msg" id="formErr" role="alert"></p>
  </div>
  <div class="formbar"><button class="btn" type="button" data-x>취소</button><button class="btn pri" type="submit">${isNew ? "등록하기" : "저장하기"}</button></div></form></div>`);

  const form = $("#pform", el);
  $$("[data-x]", el).forEach((b) => (b.onclick = closeLayer));
  el.addEventListener("click", (e) => {
    const add = e.target.closest("[data-addrow]");
    if (add) { const box = add.dataset.addrow === "prompt" ? $("#prompts", el) : $("#feats", el); box.insertAdjacentHTML("beforeend", add.dataset.addrow === "prompt" ? promptRow() : featRow()); box.lastElementChild.querySelector("input,textarea").focus(); return; }
    const del = e.target.closest("[data-delrow]"); if (del) { del.closest(".rep").remove(); return; }
    const di = e.target.closest("[data-delimg]"); if (di) di.closest(".thumb").remove();
  });
  el.addEventListener("change", async (e) => {
    const t = e.target; if (t.type !== "file" || !t.files.length) return;
    try {
      if (t.id === "coverIn") $("#coverBox", el).innerHTML = thumb(await shrinkImage(t.files[0]));
      else if (t.id === "shotIn") for (const f of t.files) $("#shotBox", el).insertAdjacentHTML("beforeend", thumb(await shrinkImage(f), ""));
      else if (t.hasAttribute("data-img")) t.closest(".rep").querySelector("[data-imgbox]").innerHTML = thumb(await shrinkImage(t.files[0]));
    } catch (err) { toast(err.message); }
    t.value = "";
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form), g = (k) => String(fd.get(k) || "").trim();
    const csv = (k) => g(k).split(",").map((s) => s.trim()).filter(Boolean);
    const err = (m, name) => { $("#formErr", el).textContent = m; const f = name && form.elements[name]; if (f) f.focus(); };
    if (!g("title")) return err("프로젝트명을 입력해 주세요.", "title");
    if (!g("summary")) return err("한 줄 소개를 입력해 주세요.", "summary");
    for (const [k, n] of [["repo", "GitHub 주소"], ["demo", "Live Demo 주소"], ["readme", "README 주소"]])
      if (g(k) && !isUrl(g(k))) return err(`${n}는 http:// 또는 https://로 시작해야 해요.`, k);
    const rows = (sel) => $$(sel, el).map((r) => Object.fromEntries($$("[data-k]", r).map((i) => [i.dataset.k, i.value.trim()])));
    const prompts = rows('[data-rep="prompt"]').filter((x) => Object.values(x).some(Boolean));
    const features = $$('[data-rep="feat"]', el).map((r) => {
      const o = Object.fromEntries($$("[data-k]", r).map((i) => [i.dataset.k, i.value.trim()]));
      const th = r.querySelector("[data-imgbox] .thumb"); o.img = th ? th.dataset.src : ""; return o;
    }).filter((x) => x.name || x.desc || x.img);
    const cover = $("#coverBox .thumb", el);
    const next = Object.assign(norm(existing || {}), {
      title: g("title"), summary: g("summary"), description: g("description"), period: g("period"), date: g("date"), status: g("status"), category: g("category"),
      stack: csv("stack"), aiTools: csv("aiTools"), why: g("why"), problem: g("problem"), pain: g("pain"),
      challenges: g("challenges"), constraints: g("constraints"), solution: g("solution"), process: g("process"), aiUsage: g("aiUsage"), decisions: g("decisions"),
      prompts, features, result: g("result"), tests: g("tests"), solved: g("solved"), learned: g("learned"), next: g("next"),
      repo: g("repo"), demo: g("demo"), readme: g("readme"), demoNote: g("demoNote"),
      cover: cover ? cover.dataset.src : "",
      screenshots: $$("#shotBox .thumb", el).map((t) => ({ src: t.dataset.src, caption: (t.querySelector("[data-cap]") || {}).value || "" }))
    });
    next.edited = true; // 직접 수정한 표시 (기본 내용으로 덮어쓰지 않음)
    if (isNew) next.id = Store.newId(next.title);
    const r = await Store.save(next);
    if (!r.ok) return err(r.reason === "full" ? "저장 공간이 꽉 찼어요. 이미지 수를 줄이거나 작은 이미지로 바꿔 주세요." : "이 브라우저에서는 저장할 수 없어요. (사생활 보호 모드 등)");
    closeLayer(); renderHome();
    toast(isNew ? "프로젝트를 등록했어요" : "저장했어요");
    if (location.hash === "#project-" + next.id) renderDetail(next.id); else location.hash = "project-" + next.id;
  });
}

/* ---------- 소개 수정 ---------- */
$("#editProfile").addEventListener("click", () => {
  const pf = Store.profile();
  const el = openLayer(`<div class="panel"><header><div><h2>소개 수정</h2><p>비워 둔 칸은 ‘입력 대기’로 보여요.</p></div><button class="x" type="button" data-x aria-label="닫기">×</button></header>
    <form id="pfForm"><div class="pbody"><fieldset><legend class="en">INTRO</legend>
      <div class="two">${T("name", "이름", "", 0, true, pf.name)}${T("github", "GitHub 사용자명", "", 0, false, pf.github)}</div>
      <div class="two">${T("school", "학교", "", 0, false, pf.school)}${T("role", "전공 · 역할", "", 0, false, pf.role)}</div>
      ${T("intro", "간단한 자기소개", "", 2, false, pf.intro)}${T("philosophy", "나의 개발 철학", "", 2, false, pf.philosophy)}${T("whyVibe", "바이브코딩을 시작한 이유", "", 3, false, pf.whyVibe)}
    </fieldset></div><div class="formbar"><button class="btn" type="button" data-x>취소</button><button class="btn pri" type="submit">저장하기</button></div></form></div>`);
  $$("[data-x]", el).forEach((b) => (b.onclick = closeLayer));
  $("#pfForm", el).addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target), g = (k) => String(fd.get(k) || "").trim();
    if (!g("name")) { toast("이름을 입력해 주세요"); return; }
    const r = await Store.saveProfile({ name: g("name"), github: g("github").replace(/^@/, ""), school: g("school"), role: g("role"), intro: g("intro"), philosophy: g("philosophy"), whyVibe: g("whyVibe") });
    if (!r.ok) { toast("이 브라우저에서는 저장할 수 없어요"); return; }
    $("#ghUser").value = g("github"); closeLayer(); renderIntro(); toast("소개를 저장했어요");
  });
});

/* ---------- 데이터 내보내기 / 가져오기 / 초기화 ---------- */
$("#addBtn").addEventListener("click", () => openForm(null));
$("#exportBtn").addEventListener("click", () => {
  const json = JSON.stringify({ exportedAt: new Date().toISOString(), profile: Store.profile(), projects: Store.list() }, null, 2);
  const el = openLayer(`<div class="dialog" style="max-width:640px"><h3>데이터 내보내기</h3>
    <p>지금 브라우저에 저장된 소개와 프로젝트 전체예요. 복사해서 보관하거나, 다른 컴퓨터에서 ‘데이터 가져오기’에 붙여 넣으세요.</p>
    <div class="code"><span class="cl">JSON</span><button class="cp" type="button" data-copy>복사</button><pre>${esc(json)}</pre></div>
    <div class="row" style="justify-content:flex-end"><button class="btn" type="button" id="dl">파일로 저장</button><button class="btn pri" type="button" data-x>닫기</button></div></div>`);
  $("[data-x]", el).onclick = closeLayer;
  $("#dl", el).onclick = () => {
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      a.download = "portfolio-data.json"; document.body.appendChild(a); a.click(); a.remove();
      toast("파일 저장을 시작했어요. 안 되면 복사 버튼을 써 주세요.");
    } catch (e) { toast("이 화면에서는 파일 저장이 안 돼요. 복사 버튼을 써 주세요."); }
  };
});
$("#importBtn").addEventListener("click", () => {
  const el = openLayer(`<div class="dialog" style="max-width:640px"><h3>데이터 가져오기</h3>
    <p>‘데이터 내보내기’로 복사한 내용을 붙여 넣으면 지금 프로젝트 목록을 바꿔요.</p>
    <textarea id="impText" rows="8" placeholder='{"profile": {...}, "projects": [...]}'></textarea><p class="err-msg" id="impErr" role="alert"></p>
    <div class="row" style="justify-content:flex-end"><button class="btn" type="button" data-x>취소</button><button class="btn pri" type="button" id="impGo">가져오기</button></div></div>`);
  $("[data-x]", el).onclick = closeLayer;
  $("#impGo", el).onclick = async () => {
    let d; try { d = JSON.parse($("#impText", el).value); } catch (e) { $("#impErr", el).textContent = "JSON 형식이 아니에요. 내보내기 내용을 그대로 붙여 넣어 주세요."; return; }
    const list = Array.isArray(d) ? d : d && d.projects;
    if (!Array.isArray(list) || !list.every((p) => p && typeof p.title === "string" && typeof p.id === "string")) { $("#impErr", el).textContent = "프로젝트 목록을 찾지 못했어요."; return; }
    if (!(await confirmBox("데이터 가져오기", `프로젝트 ${list.length}개로 바꿀까요? 지금 목록은 사라져요.`, "바꾸기", true))) return;
    const r = await Store.replaceAll(list.map(norm));
    if (r.ok && d.profile) await Store.saveProfile(Object.assign(Store.profile(), d.profile));
    if (!r.ok) { $("#impErr", el).textContent = "저장하지 못했어요. 저장 공간을 확인해 주세요."; return; }
    closeLayer(); renderHome(); toast("가져왔어요"); location.hash = "projects";
  };
});
$("#resetBtn").addEventListener("click", async () => {
  if (!(await confirmBox("처음 상태로 되돌리기", "이 브라우저에서 추가·수정한 내용이 모두 지워지고 처음 등록된 프로젝트로 돌아가요.", "되돌리기", true))) return;
  await Store.reset(); renderHome(); toast("처음 상태로 되돌렸어요"); location.hash = "projects";
});

/* ---------- 화면 전환 ---------- */
function renderHome() { renderIntro(); renderArchive(); renderAI(); if (repoCache.length) showRepos(repoCache, "", false); }
/* 관리 모드: 주소 끝에 #admin → 추가·수정·삭제 버튼이 보여요. #admin-off → 다시 숨겨요. */
function setAdmin(on) { try { on ? localStorage.setItem("bsg-portfolio:admin", "1") : localStorage.removeItem("bsg-portfolio:admin"); } catch (e) {} document.body.classList.toggle("admin", on); }
try { document.body.classList.toggle("admin", localStorage.getItem("bsg-portfolio:admin") === "1"); } catch (e) {}
function route() {
  let h = decodeURIComponent(location.hash.slice(1));
  if (h === "admin" || h === "admin-off") {
    setAdmin(h === "admin"); toast(h === "admin" ? "관리 모드: 추가·수정·삭제 버튼이 보여요" : "관리 모드를 껐어요");
    history.replaceState(null, "", location.pathname + location.search); h = "";
  }
  if (h.startsWith("project-")) {
    $("#home").classList.add("hidden"); $("#detail").classList.remove("hidden");
    renderDetail(h.slice(8)); window.scrollTo(0, 0);
    document.title = (Store.get(h.slice(8)) || { title: "프로젝트" }).title + " · BUILD. SOLVE. GROW.";
  } else {
    const wasDetail = !$("#detail").classList.contains("hidden");
    $("#detail").classList.add("hidden"); $("#home").classList.remove("hidden");
    document.title = "BUILD. SOLVE. GROW. · 최주희 포트폴리오";
    const t = h && document.getElementById(h);
    if (t) t.scrollIntoView(); else if (wasDetail) window.scrollTo(0, 0);
  }
}
window.addEventListener("hashchange", route);

(async () => {
  await Store.ready();
  renderHome(); route();
  loadRepos(Store.profile().github);
})();
}
