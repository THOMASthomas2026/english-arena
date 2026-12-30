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
    removeInstallAction();
  }

  function isEligiblePage() {
    const isPublicHome = document.body?.classList.contains("public-home");
    const isHomePath = /(?:^|\/)index\.html$|(?:^|\/)$/i.test(window.location.pathname);
    const loginDialog = document.getElementById("login-dialog");
    const storage = window.EnglishArena?.storage;
    const authenticated = typeof storage?.getUser === "function" && Boolean(storage.getUser());
    return isPublicHome && isHomePath && !authenticated && !loginDialog?.open;
  }

  function getInstallMount() {
    return isEligiblePage() ? document.querySelector(".header-actions") : null;
  }

  function removeInstallAction() {
    document.querySelectorAll("[data-pwa-install]").forEach((action) => action.remove());
  }

  function showInstallPrompt() {
    if (!deferredPrompt || !isEligiblePage() || isStandalone() || isDismissed()) {
      if (!isEligiblePage() || isStandalone()) removeInstallAction();
      return;
    }
    const mount = getInstallMount();
    if (!mount || mount.querySelector("[data-pwa-install]")) return;

    const action = document.createElement("button");
    action.type = "button";
    action.className = "pwa-install-action";
    action.setAttribute("data-pwa-install", "true");
    action.setAttribute("aria-label", "Install English Arena app");
    action.title = "Install English Arena app";
    action.innerHTML = `
      <svg class="pwa-install-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0 4-4m-4 4-4-4M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"/></svg>
      <span class="pwa-install-label">Install App</span>
    `;
    mount.insertBefore(action, mount.firstChild);

    action.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      action.remove();
      const result = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (result.outcome !== "accepted") dismiss();
    });
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    showInstallPrompt();
  });
  window.addEventListener("appinstalled", () => { deferredPrompt = null; removeInstallAction(); });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("/service-worker.js", { scope: "/" }).catch(() => {}));
  }
  window.addEventListener("load", () => {
    showInstallPrompt();
    document.querySelectorAll("[data-open-login]").forEach((button) => {
      button.addEventListener("click", removeInstallAction, { once: true });
    });
    document.getElementById("login-dialog")?.addEventListener("close", showInstallPrompt);
  });
})();
