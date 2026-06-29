(function () {
  const root = document.getElementById("projects-map-root");
  if (!root) return;

  const base = document.body.dataset.base || "";
  const prefix = base ? `${base}/` : "";
  const langKey = "akka_lang";

  const slugOverrides = {
    "kutahya-citosan": {
      titleTr: "Kütahya Çitosan Kümaş Laboratuar ve Araştırma Merkezi",
      titleEn: "Kütahya Çitosan Fabric Laboratory and Research Centre",
      slug: "ozel-konutlar-2",
    },
    "kutahya-ticaret-lisesi": {
      titleTr: "Kütahya'da 20 Derslik Ticaret Lisesi",
      titleEn: "20-Classroom Trade High School in Kütahya",
      slug: "ozel-konutlar-2",
    },
    "ozel-konutlar-2-konya": {
      titleTr: "Selçuk Üniversitesi",
      titleEn: "Selçuk University",
      slug: "ozel-konutlar-2",
    },
  };

  function getLang() {
    return localStorage.getItem(langKey) || "tr";
  }

  function getLocations() {
    return window.AKKA_MAP_LOCATIONS?.locations || [];
  }

  function projectBySlug(slug) {
    const list = window.AKKA_PROJECTS?.projects || [];
    return list.find((item) => item.slug === slug) || null;
  }

  function resolveProject(slug) {
    const override = slugOverrides[slug];
    if (override) return override;

    const project = projectBySlug(slug);
    if (!project) return { titleTr: slug, titleEn: slug, slug };

    return {
      titleTr: project.title,
      titleEn: project.title,
      slug: project.slug,
    };
  }

  function buildPopupHtml(location) {
    const lang = getLang();
    const cityName = lang === "en" ? location.nameEn : location.nameTr;

    const items = location.slugs
      .map((slug) => {
        const project = resolveProject(slug);
        const title = lang === "en" ? project.titleEn : project.titleTr;
        return `<li class="projects-map__popup-item"><a class="projects-map__popup-link" href="${prefix}pages/project.html?slug=${encodeURIComponent(project.slug)}">${title}</a></li>`;
      })
      .join("");

    return `
      <div class="projects-map__popup-inner">
        <h3 class="projects-map__popup-city">${cityName}</h3>
        <ul class="projects-map__popup-list">${items}</ul>
      </div>
    `;
  }

  function closeAllMarkers(markersLayer, svg, activeIds) {
    markersLayer.querySelectorAll(".projects-map__marker.is-open").forEach((marker) => {
      marker.classList.remove("is-open");
      marker.setAttribute("aria-expanded", "false");
    });
    if (svg && activeIds) {
      setMapFocus(svg, activeIds, null);
    }
  }

  function renderMarkers(locations, viewBox, svg, activeIds) {
    const layer = document.createElement("div");
    layer.className = "projects-map__markers";

    locations.forEach((location) => {
      const lang = getLang();
      const cityName = lang === "en" ? location.nameEn : location.nameTr;
      const left = (location.marker.x / viewBox.width) * 100;
      const top = (location.marker.y / viewBox.height) * 100;
      const popupBelow = location.marker.y < 90;

      const marker = document.createElement("button");
      marker.type = "button";
      marker.className = `projects-map__marker${popupBelow ? " projects-map__marker--popup-below" : ""}`;
      marker.style.left = `${left}%`;
      marker.style.top = `${top}%`;
      marker.dataset.locationId = location.id;
      marker.setAttribute("aria-label", cityName);
      marker.setAttribute("aria-expanded", "false");

      marker.innerHTML = `
        <span class="projects-map__marker-pin" aria-hidden="true"></span>
        <div class="projects-map__popup" role="tooltip">${buildPopupHtml(location)}</div>
      `;

      marker.addEventListener("mouseenter", () => {
        closeAllMarkers(layer, svg, activeIds);
        marker.classList.add("is-open");
        marker.setAttribute("aria-expanded", "true");
        setMapFocus(svg, activeIds, location);
      });

      marker.addEventListener("mouseleave", () => {
        marker.classList.remove("is-open");
        marker.setAttribute("aria-expanded", "false");
        setMapFocus(svg, activeIds, null);
      });

      marker.addEventListener("click", (event) => {
        event.stopPropagation();
        const isOpen = marker.classList.contains("is-open");
        closeAllMarkers(layer, svg, activeIds);
        if (!isOpen) {
          marker.classList.add("is-open");
          marker.setAttribute("aria-expanded", "true");
          setMapFocus(svg, activeIds, location);
        }
      });

      marker.addEventListener("focus", () => {
        closeAllMarkers(layer, svg, activeIds);
        marker.classList.add("is-open");
        marker.setAttribute("aria-expanded", "true");
        setMapFocus(svg, activeIds, location);
      });

      marker.addEventListener("blur", () => {
        marker.classList.remove("is-open");
        marker.setAttribute("aria-expanded", "false");
        setMapFocus(svg, activeIds, null);
      });

      layer.appendChild(marker);
    });

    layer.addEventListener("click", (event) => event.stopPropagation());

    return layer;
  }

  let docClickBound = false;

  function bindDocumentClose() {
    if (docClickBound) return;
    docClickBound = true;
    document.addEventListener("click", () => {
      const layer = root.querySelector(".projects-map__markers");
      const svg = root.querySelector(".projects-map__svg-wrap svg");
      const activeIds = new Set(getLocations().flatMap((item) => item.provinceIds));
      if (layer) closeAllMarkers(layer, svg, activeIds);
    });
  }

  function paintMap(svg, activeIds) {
    svg.querySelectorAll("#features path").forEach((path) => {
      path.classList.add("map-province");
      if (activeIds.has(path.id)) {
        path.classList.add("is-active");
      }
    });

    svg.querySelector("#points")?.setAttribute("display", "none");
    svg.querySelector("#label_points")?.setAttribute("display", "none");
  }

  function setMapFocus(svg, activeIds, focusedLocation) {
    const focusIds = focusedLocation
      ? new Set(focusedLocation.provinceIds)
      : activeIds;

    svg.querySelectorAll("#features path").forEach((path) => {
      const inPortfolio = activeIds.has(path.id);
      path.classList.toggle("is-active", inPortfolio && focusIds.has(path.id));
      path.classList.toggle("is-dimmed", Boolean(focusedLocation) && inPortfolio && !focusIds.has(path.id));
    });
  }

  function parseSvgMarkup(markup) {
    const cleaned = markup.replace(/<\?xml[\s\S]*?\?>/gi, "").trim();
    const parser = new DOMParser();
    const doc = parser.parseFromString(cleaned, "image/svg+xml");
    const parsed = doc.documentElement?.tagName === "svg" ? doc.documentElement : doc.querySelector("svg");
    if (parsed && !doc.querySelector("parsererror")) {
      return document.importNode(parsed, true);
    }

    const wrap = document.createElement("div");
    wrap.innerHTML = cleaned;
    return wrap.querySelector("svg");
  }

  function loadSvgFromEmbedded() {
    const markup = window.AKKA_TURKEY_MAP_SVG;
    if (!markup) return Promise.reject(new Error("No embedded map"));
    const svg = parseSvgMarkup(markup);
    if (!svg) return Promise.reject(new Error("Invalid map"));
    return Promise.resolve(svg);
  }

  function loadSvgFromFetch() {
    return fetch(`${prefix}assets/maps/turkey-provinces.svg`)
      .then((res) => {
        if (!res.ok) throw new Error("Map not found");
        return res.text();
      })
      .then((markup) => {
        const svg = parseSvgMarkup(markup);
        if (!svg) throw new Error("Invalid map");
        return svg;
      });
  }

  function loadSvg() {
    return loadSvgFromEmbedded().catch(() => loadSvgFromFetch());
  }

  function showError() {
    root.innerHTML = `<p class="projects-map__desc">Harita yüklenemedi.</p>`;
    root.removeAttribute("aria-busy");
  }

  function renderMap(locations, svg) {
    const activeIds = new Set(locations.flatMap((item) => item.provinceIds));
    const viewBox = { width: 1000, height: 422 };

    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Türkiye yatırım haritası");
    if (!svg.getAttribute("viewBox")) {
      svg.setAttribute("viewBox", "0 0 1000 422");
    }
    paintMap(svg, activeIds);

    const canvas = document.createElement("div");
    canvas.className = "projects-map__canvas";

    const mapCell = document.createElement("div");
    mapCell.className = "projects-map__map-cell";

    const svgWrap = document.createElement("div");
    svgWrap.className = "projects-map__svg-wrap";
    svgWrap.appendChild(svg);

    mapCell.appendChild(svgWrap);
    mapCell.appendChild(renderMarkers(locations, viewBox, svg, activeIds));

    const hint = document.createElement("p");
    hint.className = "projects-map__hint";
    hint.textContent = "Yatırım yapılan şehirlerin üzerine gelerek projeleri görüntüleyebilirsiniz.";

    canvas.append(mapCell, hint);
    root.replaceChildren(canvas);
    root.removeAttribute("aria-busy");
    bindDocumentClose();
  }

  function initMap() {
    const locations = getLocations();
    if (!locations.length) {
      root.innerHTML = `<p class="projects-map__desc">Harita verisi yüklenemedi.</p>`;
      root.removeAttribute("aria-busy");
      return;
    }

    loadSvg()
      .then((svg) => renderMap(locations, svg))
      .catch(showError);
  }

  initMap();
  document.addEventListener("akka:languagechange", initMap);
})();
