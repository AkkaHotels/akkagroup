/**
 * Mobilde dokununca panel açılır (masaüstünde yalnızca CSS hover)
 */
(function () {
  const track = document.getElementById("hero-acc-track");
  if (!track) return;

  const mq = window.matchMedia("(max-width: 768px)");
  const panels = Array.from(track.querySelectorAll(".home-hero-acc__panel"));

  function onPanelTap(panel, e) {
    if (!mq.matches) return;
    if (e.target.closest(".home-hero-acc__btn")) return;

    const wasActive = panel.classList.contains("is-active");
    panels.forEach((p) => p.classList.remove("is-active"));
    if (!wasActive) panel.classList.add("is-active");
  }

  panels.forEach((panel) => {
    panel.addEventListener("click", (e) => onPanelTap(panel, e));
  });

  mq.addEventListener("change", () => {
    panels.forEach((p) => p.classList.remove("is-active"));
  });
})();
