/* =====================================================================
   저장소 (Store)
   화면 코드는 아래 Store의 함수(list, get, save, remove, ...)만 써요.
   나중에 데이터베이스(Supabase, Firebase 등)로 옮길 때는
   LocalAdapter와 같은 함수를 가진 어댑터를 하나 더 만들어
   맨 아래 `window.Store = createStore(새어댑터)`만 바꾸면 돼요.
   ===================================================================== */
(function () {
  const KEY_PROJECTS = "bsg-portfolio:projects:v1";
  const KEY_PROFILE = "bsg-portfolio:profile:v1";
  const KEY_KNOWN = "bsg-portfolio:known-seed:v1"; // 이미 본 기본 프로젝트 id (새로 추가된 기본 프로젝트만 합치려고)

  function safeGet(key) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function safeSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return { ok: true }; }
    catch (e) {
      const full = e && (e.name === "QuotaExceededError" || e.code === 22);
      return { ok: false, reason: full ? "full" : "blocked" };
    }
  }

  // localStorage 어댑터: 모든 함수가 Promise를 돌려줘서 DB 어댑터와 모양이 같아요.
  const LocalAdapter = {
    async loadProjects() { return safeGet(KEY_PROJECTS); },
    async saveProjects(list) { const r = safeSet(KEY_PROJECTS, list); if (r.ok) safeSet(KEY_KNOWN, (window.PORTFOLIO_SEED || []).map((p) => p.id)); return r; },
    async loadKnownSeed() { return safeGet(KEY_KNOWN) || []; },
    async loadProfile() { return safeGet(KEY_PROFILE); },
    async saveProfile(p) { return safeSet(KEY_PROFILE, p); },
    async clear() { try { localStorage.removeItem(KEY_PROJECTS); localStorage.removeItem(KEY_PROFILE); localStorage.removeItem(KEY_KNOWN); } catch (e) {} return { ok: true }; }
  };

  const clone = (o) => JSON.parse(JSON.stringify(o));

  function createStore(adapter) {
    let projects = null, profile = null;
    async function ready() {
      if (projects) return;
      const saved = await adapter.loadProjects();
      if (saved) {
        // 저장된 목록이 있어도, 그 뒤에 새로 추가된 기본 프로젝트는 뒤에 붙여 줘요 (지운 것은 다시 안 생김)
        const known = new Set(await adapter.loadKnownSeed());
        const fresh = (window.PORTFOLIO_SEED || []).filter((p) => !known.has(p.id) && !saved.some((x) => x.id === p.id));
        // 직접 수정하지 않은 기본 프로젝트는 항상 최신 기본 내용으로 바꿔요 (사진·글이 바뀌면 바로 보이게)
        const seed = window.PORTFOLIO_SEED || [];
        const refreshed = saved.map((x) => (!x.edited && seed.some((s) => s.id === x.id)) ? clone(seed.find((s) => s.id === x.id)) : x);
        projects = refreshed.concat(clone(fresh));
        if (fresh.length) await adapter.saveProjects(projects);
      } else projects = clone(window.PORTFOLIO_SEED || []);
      profile = Object.assign(clone(window.PORTFOLIO_PROFILE || {}), (await adapter.loadProfile()) || {});
    }
    return {
      ready,
      // 최근 작업 날짜(date) 순서로. 날짜가 없으면 마지막 수정 시각으로 정렬해요.
      list: () => projects.slice().sort((a, b) => String(b.date || b.updatedAt || "").localeCompare(String(a.date || a.updatedAt || ""))),
      get: (id) => projects.find((p) => p.id === id) || null,
      async save(p) {
        const i = projects.findIndex((x) => x.id === p.id);
        const before = clone(projects);
        p.updatedAt = new Date().toISOString();
        if (i >= 0) projects[i] = p; else projects.unshift(p);
        const r = await adapter.saveProjects(projects);
        if (!r.ok) projects = before;
        return r;
      },
      async remove(id) {
        const before = clone(projects);
        projects = projects.filter((p) => p.id !== id);
        const r = await adapter.saveProjects(projects);
        if (!r.ok) projects = before;
        return r;
      },
      profile: () => clone(profile),
      async saveProfile(p) { profile = p; return adapter.saveProfile(p); },
      async replaceAll(list) { const r = await adapter.saveProjects(list); if (r.ok) projects = list; return r; },
      async reset() { await adapter.clear(); projects = null; await ready(); },
      newId(title) {
        const base = String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "project";
        let id = base, n = 2;
        while (projects.some((p) => p.id === id)) id = base + "-" + n++;
        return id;
      }
    };
  }

  window.Store = createStore(LocalAdapter);
})();
