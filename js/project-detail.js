(function () {
  const base = document.body.dataset.base || "";
  const prefix = base ? `${base}/` : "";
  const container = document.getElementById("project-detail");

  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const slug = params.get("slug");

  if (!slug) {
    container.innerHTML =
      '<p class="project-detail__error">Proje bulunamadı.</p>';
    return;
  }

  function getLang() {
    return localStorage.getItem("akka_lang") || "tr";
  }

  function imagePath(projectSlug, filename) {
    const file = encodeURIComponent(filename || "");
    return `${prefix}assets/images/projects/${projectSlug}/${file}`;
  }

  function render(project, allProjects, index) {
    const lang = getLang();
    const category =
      lang === "en" ? project.categoryLabelEn : project.categoryLabel;
    const body = lang === "en" ? project.bodyEn : project.body;
    const homeLabel = lang === "en" ? "Home" : "Ana Sayfa";
    const nextLabel = lang === "en" ? "Next Project" : "Sıradaki Proje";
    const pageTitle = lang === "en" ? "Our Projects" : "Projelerimiz";

    const gallery = project.gallery?.length
      ? project.gallery
      : [project.cover || "cover.jpg"];
    const nextProject = allProjects[(index + 1) % allProjects.length];

    const bodyHtml = (body || [])
      .map((p) => `<p>${p}</p>`)
      .join("");

    const dotsHtml = gallery
      .map(
        (_, i) =>
          `<button type="button" class="project-detail__dot${i === 0 ? " project-detail__dot--active" : ""}" data-index="${i}" aria-label="Fotoğraf ${i + 1}"></button>`
      )
      .join("");

    container.innerHTML = `
      <header class="project-detail__header">
        <h1 class="page-title project-detail__page-title">${pageTitle}</h1>
        <p class="project-detail__category">${category}</p>
        <nav class="project-detail__breadcrumb" aria-label="Breadcrumb">
          <a href="${prefix}index.html">${homeLabel}</a>
          / ${category}
          / ${project.title}
        </nav>
      </header>

      <div class="project-detail__layout">
        <div class="project-detail__content">
          <div class="project-detail__body">${bodyHtml}</div>
        </div>

        <div class="project-detail__visual">
          <h2 class="project-detail__project-title">${project.title}</h2>
          <div class="project-detail__gallery" id="project-gallery">
            <img
              src="${imagePath(project.slug, gallery[0])}"
              alt="${project.title}"
              class="project-detail__gallery-image"
              id="project-gallery-image"
              onerror="this.parentElement.classList.add('project-detail__gallery--placeholder'); this.style.display='none'; this.parentElement.insertAdjacentHTML('beforeend','<span>Fotoğraf eklemek için assets/images/projects/${project.slug}/ klasörüne görsel yükleyin</span>')"
            >
          </div>
          ${gallery.length > 1 ? `<div class="project-detail__dots" id="project-dots">${dotsHtml}</div>` : ""}
          <a href="project.html?slug=${nextProject.slug}" class="project-detail__next">${nextLabel} →</a>
        </div>
      </div>
    `;

    document.title = `${project.title} | AKKA GROUP`;

    if (gallery.length > 1) {
      const imgEl = document.getElementById("project-gallery-image");
      const dots = container.querySelectorAll(".project-detail__dot");

      dots.forEach((dot) => {
        dot.addEventListener("click", () => {
          const idx = Number(dot.dataset.index);
          imgEl.src = imagePath(project.slug, gallery[idx]);
          imgEl.style.display = "";
          container
            .querySelector(".project-detail__gallery")
            ?.classList.remove("project-detail__gallery--placeholder");
          dots.forEach((d) => d.classList.remove("project-detail__dot--active"));
          dot.classList.add("project-detail__dot--active");
        });
      });
    }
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
      const projects = data.projects || [];
      const index = projects.findIndex((p) => p.slug === slug);

      if (index === -1) {
        container.innerHTML =
          '<p class="project-detail__error">Proje bulunamadı.</p>';
        return;
      }

      render(projects[index], projects, index);
    })
    .catch(() => {
      container.innerHTML =
        '<p class="project-detail__error">Proje yüklenemedi. Yerel sunucu kullanın.</p>';
    });
})();
