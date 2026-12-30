(function () {
  "use strict";

  const INSTALL_DISMISSED_KEY = "english-arena:pwa-install-dismissed";
  let deferredPrompt = null;

  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }

  function isDismissed() {
    try { return localStorage.getItem(INSTALL_DISMISSED_KEY) === "1"; } catch { return false; }
  }

  function dismiss() {
    try { localStorage.setItem(INSTALL_DISMISSED_KEY, "1"); } catch { /* optional storage */ }
  }

  function showInstallPrompt() {
    if (isStandalone() || isDismissed() || document.querySelector("[data-pwa-install]") || document.querySelector("[data-pwa-installed]")) return;

    const banner = document.createElement("aside");
    banner.className = "pwa-install-banner";
    banner.setAttribute("data-pwa-install", "true");
    banner.setAttribute("aria-label", "Install English Arena");
    banner.innerHTML = `
      <div class="pwa-install-copy"><strong>Install English Arena</strong><span>Keep your study space one tap away.</span></div>
      <div class="pwa-install-actions"><button type="button" class="pwa-install-button" data-pwa-install-action>Install</button><button type="button" class="pwa-install-dismiss" data-pwa-dismiss aria-label="Dismiss install suggestion">Not now</button></div>
    `;
    document.body.appendChild(banner);

    banner.querySelector("[data-pwa-install-action]").addEventListener("click", async () => {
      if (!deferredPrompt) {
        banner.querySelector(".pwa-install-copy span").textContent = "Use your browser menu and choose Add to Home screen.";
        return;
      }
      deferredPrompt.prompt();
      const result = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (result.outcome === "accepted") banner.remove();
      else dismiss();
    });
    banner.querySelector("[data-pwa-dismiss]").addEventListener("click", () => { dismiss(); banner.remove(); });
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    showInstallPrompt();
  });
  window.addEventListener("appinstalled", () => { deferredPrompt = null; document.querySelector("[data-pwa-install]")?.remove(); });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("/service-worker.js", { scope: "/" }).catch(() => {}));
  }
  window.addEventListener("load", showInstallPrompt);
})();
