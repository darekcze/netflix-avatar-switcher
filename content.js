(() => {
  const SOURCE = "https://update.greasyfork.org/scripts/568836/Bring%20Back%20Netflix%20Icons.user.js";
  const HISTORIC_SOURCE = "https://gist.githubusercontent.com/ZenithRogue/684ee751c8dea52ba0a54492ef584563/raw/Netflix%20Profile%20Icons%20-%20en-us%20-%202024-10-18.md";
  const CATALOG_VERSION = 4;
  const state = { catalog: [], images: {}, selected: null, mode: "catalog", search: "", activeGroup: null, catalogUpdatedAt: null };
  const EXTRA_CATALOG = {
    "BTS: THE RETURN": [
      { name: "RM", key: "AVATAR|868010f0-221a-11f1-9eed-0eeabd561157|en|US|82157128" },
      { name: "Jin", key: "AVATAR|866a17f0-221a-11f1-b552-12980821e0db|en|US|82157128" },
      { name: "Suga", key: "AVATAR|866a6610-221a-11f1-ae19-120a67f64111|en|US|82157128" },
      { name: "j-hope", key: "AVATAR|866a17f0-221a-11f1-8fb1-0afffb8d9f1d|en|CH|82157128" },
      { name: "Jimin", key: "AVATAR|866a6610-221a-11f1-a258-0ecee36bd0e5|en|CA|82157128" },
      { name: "V", key: "AVATAR|866a3f00-221a-11f1-8616-126330ccac6d|en|PH|82157128" },
      { name: "Jungkook", key: "AVATAR|866a17f2-221a-11f1-b552-12980821e0db|en|US|82157128" }
    ]
  };
  // Public Netflix announcement graphic.  Each entry below crops its own official
  // portrait; it is deliberately not used as one repeated image for every card.
  const BTS_SHEET = "https://images.gmanews.tv/webpics/2026/03/bts%282%29_2026_03_21_13_28_34.jpg";
  const BTS_CROPS = {
    RM: "9% 0%", Jin: "37% 0%", Suga: "65% 0%", "j-hope": "93% 0%",
    Jimin: "22% 96%", V: "50% 96%", Jungkook: "78% 96%"
  };
  // Aliasy są oddzielone od nazwy widocznej na karcie: użytkownik może szukać
  // po lokalnej nazwie, a katalog pozostaje zgodny z nazwą Netflixa.
  const SEARCH_ALIASES = {
    groups: {
      "The Witcher": ["Wiedźmin", "Wiedzmin", "El Brujo", "Le Sorceleur", "O Bruxo", "The Witcher"]
    },
    characters: {
      Jaskier: ["Dandelion", "Jaskier"],
      Geralt: ["Geralt of Rivia", "Geralt de Rivia", "Geralt z Rivii", "Geralt de Rive"],
      Ciri: ["Cirilla", "Princesa Cirilla"],
      Yennefer: ["Yennefer de Vengerberg", "Yennefer de Vengerbergu"]
    }
  };

  const normalize = (value) => value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const avatarId = (key) => key.split("|")[1];
  const escapeHTML = (value) => String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
  const parseObject = (source, name) => {
    const start = source.indexOf(`const ${name} = `);
    if (start < 0) throw new Error(`Nie znaleziono ${name}`);
    const raw = source.slice(start + `const ${name} = `.length, source.indexOf(";", start));
    return JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/([,{]\s*)(name|key):/g, '$1"$2":').replace(/,\s*([}\]])/g, "$1"));
  };
  const parseMarkdownCatalog = (markdown) => {
    let group = "Community collection";
    const items = [];
    for (const line of markdown.split(/\r?\n/)) {
      const heading = line.match(/^(.+):\s*$/);
      const item = line.match(/^\s*\*\s+(.+?)\s+-\s+(AVATAR\|[^\s]+)/);
      if (heading) group = heading[1].trim();
      if (item) items.push({ name: item[1].trim(), key: item[2], group });
    }
    return items;
  };
  const toast = (message) => { const el = document.querySelector("#nac-toast"); el.textContent = message; el.classList.add("visible"); setTimeout(() => el.classList.remove("visible"), 3500); };

  async function loadCatalog() {
    const cached = await chrome.storage.local.get("nacCatalog");
    if (cached.nacCatalog?.version === CATALOG_VERSION && cached.nacCatalog?.at > Date.now() - 86400000) {
      state.catalog = cached.nacCatalog.items; state.images = cached.nacCatalog.images;
      state.catalogUpdatedAt = cached.nacCatalog.at;
      addExtras();
      dedupeCatalog();
      return;
    }
    const [response, historicResponse] = await Promise.all([fetch(SOURCE), fetch(HISTORIC_SOURCE)]);
    if (!response.ok) throw new Error("Nie udało się pobrać głównego katalogu");
    const raw = await response.text();
    const groups = parseObject(raw, "ICON_DATABASE");
    const images = parseObject(raw, "AVATAR_IMAGE_URLS");
    state.catalog = Object.entries(groups).flatMap(([group, items]) => items.map((item) => ({ ...item, group })));
    state.images = images;
    if (historicResponse.ok) state.catalog.push(...parseMarkdownCatalog(await historicResponse.text()));
    addExtras();
    dedupeCatalog();
    state.catalogUpdatedAt = Date.now();
    chrome.storage.local.set({ nacCatalog: { version: CATALOG_VERSION, at: state.catalogUpdatedAt, items: state.catalog, images } });
  }

  function addExtras() {
    const existing = new Set(state.catalog.map((item) => item.key));
    for (const [group, items] of Object.entries(EXTRA_CATALOG)) {
      for (const item of items) if (!existing.has(item.key)) state.catalog.push({ ...item, group });
    }
  }

  function dedupeCatalog() {
    const known = new Set();
    state.catalog = state.catalog.filter((item) => {
      if (known.has(item.key)) return false;
      known.add(item.key);
      return true;
    });
  }

  function avatarMarkup(item) {
    const image = state.images[avatarId(item.key)];
    const btsPosition = item.group === "BTS: THE RETURN" && BTS_CROPS[item.name];
    if (btsPosition) return `<div class="nac-bts-preview" role="img" aria-label="${escapeHTML(item.name)}" style="background-position:${btsPosition}"></div>`;
    const fallback = `<div class="nac-fallback">${escapeHTML(item.name.slice(0, 2).toUpperCase())}</div>`;
    return typeof image === "string" && image.startsWith("https://") ? `<img src="${escapeHTML(image)}" alt="">` : fallback;
  }

  function matchingItems() {
    const q = normalize(state.search);
    const inGroup = state.activeGroup ? state.catalog.filter((item) => item.group === state.activeGroup) : state.catalog;
    if (!q) return inGroup;
    return inGroup.filter((item) => normalize(`${item.name} ${item.group} ${(SEARCH_ALIASES.characters[item.name] || []).join(" ")} ${(SEARCH_ALIASES.groups[item.group] || []).join(" ")}`).includes(q));
  }

  function filteredItems() {
    return matchingItems().slice(0, 150);
  }

  function renderCatalogMeta() {
    const date = state.catalogUpdatedAt ? new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium", timeStyle: "short" }).format(new Date(state.catalogUpdatedAt)) : "nieznana";
    document.querySelector("#nac-catalog-meta").textContent = `Pełny katalog: ${state.catalog.length} avatarów · ostatnia aktualizacja: ${date}`;
  }

  function groupsForSearch() {
    const q = normalize(state.search);
    const groups = new Map();
    for (const item of state.catalog) groups.set(item.group, (groups.get(item.group) || 0) + 1);
    return [...groups.entries()]
      .filter(([group]) => !q || normalize(`${group} ${(SEARCH_ALIASES.groups[group] || []).join(" ")}`).includes(q))
      .sort(([a], [b]) => a.localeCompare(b, "pl"));
  }

  async function actorSearch(query) {
    const search = normalize(query);
    if (!search) return;
    const status = document.querySelector("#nac-status"); status.textContent = "Szukam filmografii…";
    try {
      const people = await fetch(`https://api.tvmaze.com/search/people?q=${encodeURIComponent(query)}`).then((r) => r.json());
      const person = people.find((match) => normalize(match.person?.name || "") === normalize(query))?.person || people[0]?.person;
      if (!person) throw new Error("Nie znaleziono osoby");
      const credits = await fetch(`https://api.tvmaze.com/people/${person.id}/castcredits?embed=show`).then((r) => r.json());
      const shows = credits.map((x) => x._embedded?.show?.name).filter(Boolean);
      const names = new Set(shows.map(normalize));
      const found = state.catalog.filter((item) => [...names].some((show) => show.includes(normalize(item.group)) || normalize(item.group).includes(show))).slice(0, 150);
      renderResults(found, `Wyniki dla: ${person.name}`);
    } catch (error) { status.textContent = error.message || "Wyszukiwanie osoby nie powiodło się"; }
  }

  function renderResults(items = filteredItems(), heading = null) {
    const results = document.querySelector("#nac-results");
    const status = document.querySelector("#nac-status");
    const total = heading ? null : matchingItems().length;
    status.textContent = heading || `Pokazano ${items.length} z ${total} avatarów${items.length < total ? " (limit widoku)" : ""}`;
    results.innerHTML = items.map((item, index) => `<button class="nac-card ${state.selected?.key === item.key ? "active" : ""}" data-index="${index}">${avatarMarkup(item)}<span>${escapeHTML(item.name)}</span><small>${escapeHTML(item.group)}</small></button>`).join("");
    results.querySelectorAll("button").forEach((button) => button.onclick = () => select(items[Number(button.dataset.index)]));
  }

  function renderGroups() {
    const groups = groupsForSearch();
    const results = document.querySelector("#nac-results");
    document.querySelector("#nac-status").textContent = `${groups.length} grup / tytułów`;
    results.innerHTML = groups.map(([group, count], index) => `<button class="nac-group-card" data-group-index="${index}"><strong>${escapeHTML(group)}</strong><span>${count} ${count === 1 ? "avatar" : "avatarów"}</span><small>Otwórz wszystkie postaci →</small></button>`).join("");
    results.querySelectorAll("button").forEach((button) => button.onclick = () => {
      state.activeGroup = groups[Number(button.dataset.groupIndex)][0];
      state.mode = "catalog";
      state.search = "";
      document.querySelector("#nac-query").value = "";
      document.querySelectorAll(".nac-tabs button").forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === "catalog"));
      renderResults(undefined, `${state.activeGroup} — ${filteredItems().length} avatarów`);
    });
  }

  function select(item) {
    state.selected = item;
    document.querySelector("#nac-selected").innerHTML = `${avatarMarkup(item)}<div><strong>${escapeHTML(item.name)}</strong><span>${escapeHTML(item.group)}</span></div>`;
    document.querySelector("#nac-arm").disabled = false;
    renderResults();
  }

  function mount() {
    if (document.querySelector("#netflix-avatar-catalog")) return;
    const host = document.createElement("section"); host.id = "netflix-avatar-catalog";
    host.innerHTML = `<style>
      #netflix-avatar-catalog{position:fixed;z-index:2147483647;right:16px;top:16px;width:min(430px,calc(100vw - 32px));color:#fff;font:14px/1.35 Arial,sans-serif}#nac-panel{box-sizing:border-box;background:#181818;border:1px solid #4a4a4a;border-radius:14px;box-shadow:0 12px 44px #000;padding:14px;display:none;max-height:calc(100vh - 32px);overflow:hidden}#netflix-avatar-catalog.open #nac-panel{display:flex;flex-direction:column}.nac-head{display:flex;justify-content:space-between;gap:12px;align-items:center;flex:none}.nac-head h2{font-size:17px;margin:0}.nac-head button,#nac-open{background:#e50914;color:#fff;border:0;border-radius:7px;padding:9px 12px;font-weight:bold;cursor:pointer}#nac-open{float:right}#nac-close{background:transparent!important;font-size:20px!important;padding:0!important}#nac-query{width:100%;box-sizing:border-box;margin:13px 0 8px;padding:11px;border:1px solid #555;border-radius:7px;background:#252525;color:#fff;flex:none}.nac-tabs{display:flex;gap:7px;flex:none}.nac-tabs button{background:#333;color:#eee;border:0;border-radius:6px;padding:6px 9px;cursor:pointer}.nac-tabs .active{background:#666}.nac-person-button{display:none;margin:0 0 8px;background:#dedede;color:#151515;border:0;border-radius:6px;padding:8px 10px;font-weight:bold;cursor:pointer}.nac-note,#nac-status,#nac-catalog-meta{color:#bcbcbc;font-size:12px;margin:9px 0;flex:none}#nac-catalog-meta{color:#d5d5d5;background:#242424;border-radius:6px;padding:7px 8px;margin-top:0}.nac-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;overflow:auto;padding:2px;min-height:70px;flex:1}.nac-card,.nac-group-card{min-width:0;background:#282828;color:#fff;border:1px solid transparent;border-radius:8px;padding:6px;text-align:left;cursor:pointer}.nac-card:hover,.nac-card.active,.nac-group-card:hover{border-color:#e50914}.nac-card img,.nac-fallback,.nac-bts-preview,#nac-selected img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:5px;background:#444}.nac-bts-preview{background-image:url('${BTS_SHEET}');background-size:514% 257%;background-repeat:no-repeat}.nac-fallback{display:grid;place-items:center;font-weight:bold}.nac-card span,.nac-card small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nac-card span{font-size:11px;margin-top:4px}.nac-card small{font-size:10px;color:#aaa}.nac-group-card{grid-column:span 2;min-height:76px;padding:11px}.nac-group-card strong,.nac-group-card span,.nac-group-card small{display:block}.nac-group-card strong{font-size:13px}.nac-group-card span{margin-top:5px;color:#eee}.nac-group-card small{margin-top:4px;color:#aaa}.nac-selected{display:flex;gap:10px;align-items:center;margin:10px 0;flex:none}.nac-selected img,.nac-selected .nac-fallback,.nac-selected .nac-bts-preview{width:42px}.nac-selected span{display:block;color:#bbb;font-size:12px}.nac-actions{display:flex;gap:8px;flex:none}.nac-actions button{border:0;border-radius:7px;padding:9px 11px;cursor:pointer}.nac-actions #nac-arm{background:#e50914;color:#fff;font-weight:bold}.nac-actions #nac-arm:disabled{opacity:.4}.nac-actions #nac-copy{background:#eee;color:#171717;font-weight:bold}.nac-toast{display:none;background:#058527;padding:10px;border-radius:7px;margin-top:9px;flex:none}.nac-toast.visible{display:block}@media(max-height:620px){.nac-note{display:none}.nac-selected{margin:6px 0}.nac-selected img,.nac-selected .nac-fallback,.nac-selected .nac-bts-preview{width:34px}.nac-actions button{padding:7px 9px}}</style>
      <button id="nac-open">Avatar Switcher</button><div id="nac-panel"><div class="nac-head"><h2>Netflix Avatar Switcher</h2><button id="nac-close" aria-label="Zamknij">×</button></div><p class="nac-note">Znajdź avatar i zastosuj go bezpośrednio w edycji profilu Netflixa.</p><p id="nac-catalog-meta">Ładowanie metadanych katalogu…</p><div class="nac-tabs"><button class="active" data-mode="catalog">Wyszukaj</button><button data-mode="groups">Grupy / seriale</button><button data-mode="actor">Aktor / osoba</button></div><input id="nac-query" placeholder="Postać, serial lub film"><button id="nac-actor-search" class="nac-person-button">Szukaj osoby</button><p id="nac-status">Ładowanie katalogu…</p><div id="nac-results" class="nac-grid"></div><div id="nac-selected" class="nac-selected">Nie wybrano avatara</div><div class="nac-actions"><button id="nac-arm" disabled>Zastosuj avatar</button><button id="nac-copy">Kopiuj avatarId</button></div><div id="nac-toast" class="nac-toast"></div></div>`;
    document.documentElement.append(host);
    document.querySelector("#nac-open").onclick = () => host.classList.add("open");
    document.querySelector("#nac-close").onclick = () => host.classList.remove("open");
    document.querySelectorAll(".nac-tabs button").forEach((button) => button.onclick = () => { state.mode = button.dataset.mode; state.activeGroup = null; document.querySelectorAll(".nac-tabs button").forEach((x) => x.classList.toggle("active", x === button)); document.querySelector("#nac-query").placeholder = state.mode === "actor" ? "Np. Jenna Ortega" : state.mode === "groups" ? "Filtruj tytuły" : "Postać, serial lub film"; document.querySelector("#nac-actor-search").style.display = state.mode === "actor" ? "block" : "none"; if (state.mode === "groups") renderGroups(); else if (state.mode === "catalog") renderResults(); });
    document.querySelector("#nac-query").oninput = (event) => { state.search = event.target.value; if (state.mode === "catalog") renderResults(); if (state.mode === "groups") renderGroups(); };
    document.querySelector("#nac-query").onkeydown = (event) => { if (event.key === "Enter" && state.mode === "actor") actorSearch(event.target.value); };
    document.querySelector("#nac-actor-search").onclick = () => actorSearch(document.querySelector("#nac-query").value);
    document.querySelector("#nac-arm").onclick = () => { window.postMessage({ source: "netflix-avatar-catalog", type: "apply-avatar", key: state.selected.key }, "*"); toast("Netflix zapisuje avatar…"); };
    document.querySelector("#nac-copy").onclick = async () => { if (!state.selected) return toast("Najpierw wybierz avatar."); await navigator.clipboard.writeText(state.selected.key); toast("AvatarId skopiowany."); };
    window.addEventListener("message", (event) => {
      if (event.source !== window || event.data?.source !== "netflix-avatar-catalog") return;
      if (event.data.type === "avatar-applied") toast("Avatar zapisany w Netflixie. Odśwież stronę, aby zobaczyć zmianę.");
      if (event.data.type === "avatar-error") toast(`Błąd Netflixa: ${event.data.message}`);
      if (event.data.type === "avatar-images" && event.data.images) { Object.assign(state.images, event.data.images); renderResults(); if (state.selected) select(state.selected); }
    });
  }

  async function start() { mount(); try { await loadCatalog(); renderCatalogMeta(); renderResults(); window.postMessage({ source: "netflix-avatar-catalog", type: "load-avatar-images" }, "*"); } catch (error) { document.querySelector("#nac-status").textContent = `Błąd katalogu: ${error.message}`; } }
  start();
})();
