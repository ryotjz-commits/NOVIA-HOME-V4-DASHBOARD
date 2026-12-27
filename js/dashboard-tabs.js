/* NOVIA HOME tab navigation */
(() => {
  "use strict";
  function init() {
    const tabs = [...document.querySelectorAll(".main-tab[data-tab]")];
    const links = [...document.querySelectorAll("[data-target-tab]")];
    function activate(tabId) {
      const tab = document.getElementById(tabId);
      if (!tab) return;
      tabs.forEach(item => {
        const active = item === tab;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });
      document.querySelectorAll(".tab-panel").forEach(panel => {
        const active = panel.id === tab.dataset.tab;
        panel.hidden = !active;
        panel.classList.toggle("is-active", active);
      });
      links.forEach(link => {
        const active = link.dataset.targetTab === tabId;
        link.classList.toggle("is-current", active);
        if (link.classList.contains("floating-nav-item")) link.setAttribute("aria-current", active ? "page" : "false");
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    tabs.forEach(tab => tab.addEventListener("click", () => activate(tab.id)));
    links.forEach(link => link.addEventListener("click", () => activate(link.dataset.targetTab)));
    const initial = tabs.find(t => t.classList.contains("is-active")) || tabs[0];
    if (initial) activate(initial.id);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true }); else init();
})();
