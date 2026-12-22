// Student name + shared class password login for English Arena
(() => {

  const form = document.querySelector(".login-form");
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const errorBox = document.getElementById("login-error");
  const storage = window.EnglishArena && window.EnglishArena.storage;

  function syncLoginThemeButtons() {
    if (!storage) return;
    const current = storage.getTheme();
    document.querySelectorAll("[data-login-theme]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.loginTheme === current);
    });
  }

  document.querySelectorAll("[data-login-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!storage) return;
      storage.setTheme(btn.dataset.loginTheme);
      syncLoginThemeButtons();
    });
  });
  syncLoginThemeButtons();

  if (!form || !usernameInput || !passwordInput) return;

  function showError(message) {
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  function clearError() {
    if (!errorBox) return;
    errorBox.textContent = "";
    errorBox.hidden = true;
  }

  usernameInput.addEventListener("input", clearError);
  passwordInput.addEventListener("input", clearError);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const cleanedName = usernameInput.value.trim().replace(/\s+/g, " ");
    const enteredPassword = passwordInput.value;

    if (!cleanedName) {
      showError("Please enter your full name.");
      usernameInput.focus();
      return;
    }

    if (cleanedName.replace(/[^a-zA-Z\u1200-\u137F]/g, "").length < 2) {
      showError("Please enter a valid student name (at least 2 letters).");
      usernameInput.focus();
      return;
    }

    if (!enteredPassword) {
      showError("Please enter the class password.");
      passwordInput.focus();
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton && submitButton.disabled) return;
    if (submitButton) submitButton.disabled = true;
    form.setAttribute("aria-busy", "true");

    try {
      let response;
      try {
        response = await fetch("/api/validate-class-password", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ password: enteredPassword }),
          cache: "no-store",
          credentials: "omit"
        });
      } catch (error) {
        showError("Unable to reach the class login service. Check your connection and try again.");
        passwordInput.focus();
        return;
      }

      if (response.status === 401) {
        showError("Incorrect password. Please check your class password and try again.");
        passwordInput.focus();
        return;
      }
      if (response.status === 429) {
        showError("Too many failed attempts. Please wait before trying again.");
        passwordInput.focus();
        return;
      }
      if (response.status === 503) {
        showError("Class login is temporarily unavailable. Please contact your teacher.");
        passwordInput.focus();
        return;
      }
      if (!response.ok) {
        showError("Unable to verify your class password right now. Please try again.");
        passwordInput.focus();
        return;
      }

      let result;
      try {
        result = await response.json();
      } catch (error) {
        showError("Unable to verify your class password right now. Please try again.");
        passwordInput.focus();
        return;
      }

      if (!result || result.success !== true) {
        showError("Unable to verify your class password right now. Please try again.");
        passwordInput.focus();
        return;
      }

      window.EnglishArena.storage.setUser(cleanedName);
      const requestedReturn = new URLSearchParams(window.location.search).get("returnTo");
      const safeReturn = requestedReturn && /^pages\/[a-z0-9_-]+\.html(?:[?#].*)?$/i.test(requestedReturn)
        ? requestedReturn
        : "pages/dashboard.html";
      window.location.href = safeReturn;
    } finally {
      if (submitButton) submitButton.disabled = false;
      form.removeAttribute("aria-busy");
    }
  });
})();
