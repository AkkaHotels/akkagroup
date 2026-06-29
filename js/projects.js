(function () {
  const base = document.body.dataset.base || "";
  const prefix = base ? `${base}/` : "";
  const grid = document.getElementById("projects-grid");
  const searchInput = document.getElementById("projects-search");
  const filters = document.querySelectorAll(".projects-filter");

  if (!grid) return;

  let allProjects = [];
  let cards = [];
  let activeFilter = "all";

  const categoryLabels = {
    construction: { tr: "İnşaat", en: "Construction" },
    tourism: { tr: "Turizm", en: "Tourism" },
    retail: { tr: "Perakende", en: "Retail" },
  };

  function getLang() {
    return localStorage.getItem("akka_lang") || "tr";
  }

  function projectImagePath(slug, filename) {
    const file = encodeURIComponent(filename || "");
    return `${prefix}assets/images/projects/${slug}/${file}`;
  }

  function normalizeSearchText(value) {
    return String(value || "")
      .toLocaleLowerCase("tr")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function cardMatchesSearch(card, q) {
    if (!q) return true;

    const title = card.dataset.searchTitle || "";
    const slug = card.dataset.searchSlug || "";
    const desc = card.dataset.searchDesc || "";
    const terms = q.split(/\s+/).filter(Boolean);

    return terms.every((term) => {
      if (title.includes(term) || slug.includes(term)) return true;
      if (term.length < 2) return false;
      return desc.includes(term);
    });
  }

  function createCard(project) {
    const lang = getLang();
    const tag =
      lang === "en"
        ? project.categoryLabelEn || categoryLabels[project.category]?.en
        : project.categoryLabel || categoryLabels[project.category]?.tr;
    const desc = lang === "en" ? project.shortDescEn : project.shortDesc;
    const imgSrc = projectImagePath(project.slug, project.cover || "cover.jpg");

    const article = document.createElement("article");
    article.className = "project-card";
    article.dataset.category = project.category;
    article.dataset.slug = project.slug;
    article.dataset.searchTitle = normalizeSearchText(project.title);
    article.dataset.searchSlug = normalizeSearchText(project.slug.replace(/-/g, " "));
    article.dataset.searchDesc = normalizeSearchText(
      `${project.shortDesc || ""} ${project.shortDescEn || ""}`
    );

    article.innerHTML = `
      <a href="project.html?slug=${project.slug}" class="project-card__link">
        <div class="project-card__image-wrap">
          <img
            src="${imgSrc}"
            alt="${project.title}"
            class="project-card__image"
            width="400"
            height="260"
            loading="lazy"
            onerror="this.closest('.project-card__image-wrap').classList.add('project-card__image-wrap--placeholder')"
          >
        </div>
        <div class="project-card__meta">
          <h2 class="project-card__title">${project.title}</h2>
          <span class="project-card__tag">${tag}</span>
        </div>
        <p class="project-card__desc">${desc}</p>
      </a>
    `;

    return article;
  }

  function applyVisibility() {
    const q = normalizeSearchText(searchInput?.value.trim() || "");
    let visibleCount = 0;

    cards.forEach((card) => {
      const matchCategory =
        activeFilter === "all" || card.dataset.category === activeFilter;
      const matchSearch = cardMatchesSearch(card, q);
      const visible = matchCategory && matchSearch;
      card.classList.toggle("is-hidden", !visible);
      if (visible) visibleCount += 1;
    });

    let emptyEl = document.getElementById("projects-grid-empty");
    if (visibleCount === 0 && cards.length > 0) {
      if (!emptyEl) {
        emptyEl = document.createElement("p");
        emptyEl.id = "projects-grid-empty";
        emptyEl.className = "projects-grid__empty";
        emptyEl.textContent = "Aramanızla eşleşen proje bulunamadı.";
        grid.appendChild(emptyEl);
      }
      emptyEl.hidden = false;
    } else if (emptyEl) {
      emptyEl.hidden = true;
    }
  }

  function setActiveFilter(category) {
    const valid = ["all", "construction", "tourism", "retail"];
    if (!valid.includes(category)) return;

    filters.forEach((b) => {
      const isActive = b.dataset.filter === category;
      b.classList.toggle("projects-filter--active", isActive);
      b.setAttribute("aria-selected", isActive ? "true" : "false");
    });
    activeFilter = category;
    applyVisibility();
  }

  function initFilters() {
    filters.forEach((btn) => {
      btn.addEventListener("click", () => {
        setActiveFilter(btn.dataset.filter);
      });
    });
  }

  function applyFilterFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const category = params.get("filter");
    if (category) {
      setActiveFilter(category);
    }
  }

  function applySearchFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    if (!q) return false;

    window.location.replace(
      `${prefix}pages/search.html?q=${encodeURIComponent(q)}`
    );
    return true;
  }

  function initSearch() {
    if (!searchInput) return;

    const form = searchInput.closest("form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (!q) return;
        window.location.href = `${prefix}pages/search.html?q=${encodeURIComponent(q)}`;
      });
    }

    searchInput.addEventListener("input", applyVisibility);
    searchInput.addEventListener("search", applyVisibility);
  }

  function loadProjectsData() {
    return fetch(`${prefix}data/projects.json`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("projects.json");
        return res.json();
      })
      .catch(() => {
        if (window.AKKA_PROJECTS?.projects?.length) {
          return window.AKKA_PROJECTS;
        }
        throw new Error("projects.json");
      });
  }

  loadProjectsData()
    .then((data) => {
      allProjects = data.projects || [];
      grid.innerHTML = "";
      allProjects.forEach((project) => {
        const card = createCard(project);
        grid.appendChild(card);
      });
      cards = Array.from(grid.querySelectorAll(".project-card"));
      initFilters();
      initSearch();
      applyFilterFromUrl();
      if (applySearchFromUrl()) return;
      applyVisibility();
    })
    .catch(() => {
      grid.innerHTML =
        '<p class="projects-grid__empty">Projeler yüklenemedi. Yerel sunucu kullanın.</p>';
    });
})();
