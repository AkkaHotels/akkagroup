(function () {
  const base = document.body.dataset.base || "";
  const prefix = base ? `${base}/` : "";
  const resultsEl = document.getElementById("search-results");
  const summaryEl = document.getElementById("search-summary");
  const emptyEl = document.getElementById("search-empty");
  const searchInput = document.getElementById("search-page-input");

  if (!resultsEl) return;

  const categoryLabels = {
    construction: { tr: "İnşaat", en: "Construction" },
    tourism: { tr: "Turizm", en: "Tourism" },
    retail: { tr: "Perakende", en: "Retail" },
  };

  function getLang() {
    return localStorage.getItem("akka_lang") || "tr";
  }

  function normalizeSearchText(value) {
    return String(value || "")
      .toLocaleLowerCase("tr")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function matchesQuery(searchText, q) {
    const normalized = normalizeSearchText(searchText);
    const terms = normalizeSearchText(q).split(/\s+/).filter(Boolean);
    if (!terms.length) return false;

    return terms.every((term) => normalized.includes(term));
  }

  function projectSearchText(project) {
    const bodyTr = Array.isArray(project.body) ? project.body.join(" ") : "";
    const bodyEn = Array.isArray(project.bodyEn) ? project.bodyEn.join(" ") : "";
    return [
      project.title,
      project.slug.replace(/-/g, " "),
      project.shortDesc,
      project.shortDescEn,
      project.categoryLabel,
      project.categoryLabelEn,
      bodyTr,
      bodyEn,
    ].join(" ");
  }

  function buildProjectItems(projects) {
    const lang = getLang();
    return projects.map((project) => {
      const category =
        lang === "en"
          ? project.categoryLabelEn || categoryLabels[project.category]?.en
          : project.categoryLabel || categoryLabels[project.category]?.tr;

      return {
        title: project.title,
        href: `${prefix}pages/project.html?slug=${encodeURIComponent(project.slug)}`,
        type: lang === "en" ? "Project" : "Proje",
        meta: category || "",
        snippet: lang === "en" ? project.shortDescEn || project.shortDesc : project.shortDesc,
        searchText: projectSearchText(project),
      };
    });
  }

  function buildPageItems() {
    const lang = getLang();
    return (window.AKKA_SEARCH_PAGES || []).map((page) => ({
      title: lang === "en" ? page.titleEn : page.titleTr,
      href: `${prefix}${page.href}`,
      type: lang === "en" ? page.typeEn : page.typeTr,
      meta: "",
      snippet: "",
      searchText: lang === "en" ? `${page.titleEn} ${page.textEn}` : `${page.titleTr} ${page.textTr}`,
    }));
  }

  function makeSnippet(text, q) {
    if (!text) return "";
    const normalized = normalizeSearchText(text);
    const terms = normalizeSearchText(q).split(/\s+/).filter(Boolean);
    const term = terms.find((t) => normalized.includes(t));
    if (!term) return text.length > 140 ? `${text.slice(0, 140).trim()}…` : text;

    const idx = normalized.indexOf(term);
    const start = Math.max(0, idx - 50);
    const excerpt = text.slice(start, start + 160).trim();
    return `${start > 0 ? "…" : ""}${excerpt}${excerpt.length >= 160 ? "…" : ""}`;
  }

  function renderResults(items, q) {
    resultsEl.innerHTML = "";

    items.forEach((item) => {
      const li = document.createElement("li");
      li.className = "search-results__item";

      const row = document.createElement("a");
      row.className = "search-results__row";
      row.href = item.href;

      const title = document.createElement("span");
      title.className = "search-results__title";
      title.textContent = item.title;

      const type = document.createElement("span");
      type.className = "search-results__type";
      type.textContent = item.meta ? `${item.type} · ${item.meta}` : item.type;

      row.append(title, type);
      li.appendChild(row);

      const snippetText = makeSnippet(item.snippet || item.searchText, q);
      if (snippetText) {
        const snippet = document.createElement("p");
        snippet.className = "search-results__snippet";
        snippet.textContent = snippetText;
        li.appendChild(snippet);
      }

      resultsEl.appendChild(li);
    });
  }

  function updateSummary(count, q, lang) {
    if (!summaryEl) return;
    if (!q) {
      summaryEl.hidden = true;
      return;
    }

    summaryEl.hidden = false;
    summaryEl.textContent =
      lang === "en"
        ? `${count} result${count === 1 ? "" : "s"} for “${q}”`
        : `“${q}” için ${count} sonuç bulundu`;
  }

  function runSearch(q) {
    const lang = getLang();
    const query = q.trim();

    if (!query) {
      resultsEl.innerHTML = "";
      if (emptyEl) emptyEl.hidden = true;
      updateSummary(0, "", lang);
      return;
    }

    const allItems = [...buildPageItems(), ...buildProjectItems(window.__searchProjects || [])];
    const matches = allItems.filter((item) => matchesQuery(item.searchText, query));

    renderResults(matches, query);
    updateSummary(matches.length, query, lang);

    if (emptyEl) {
      emptyEl.hidden = matches.length > 0;
      emptyEl.textContent =
        lang === "en"
          ? `No results found for “${query}”.`
          : `“${query}” ile eşleşen sonuç bulunamadı.`;
    }
  }

  function loadProjects() {
    return fetch(`${prefix}data/projects.json`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("projects.json");
        return res.json();
      })
      .catch(() => window.AKKA_PROJECTS || { projects: [] })
      .then((data) => {
        window.__searchProjects = data.projects || [];
      });
  }

  function initFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") || "";

    if (searchInput) {
      searchInput.value = q;
    }

    const headerInput = document.querySelector("[data-search-input]");
    if (headerInput && q) {
      headerInput.value = q;
    }

    runSearch(q);
  }

  const form = searchInput?.closest("form");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = searchInput.value.trim();
      const url = new URL(window.location.href);
      if (q) {
        url.searchParams.set("q", q);
      } else {
        url.searchParams.delete("q");
      }
      window.history.replaceState({}, "", url);
      runSearch(q);
    });
  }

  document.addEventListener("akka:languagechange", () => {
    initFromUrl();
  });

  loadProjects().then(initFromUrl);
})();
