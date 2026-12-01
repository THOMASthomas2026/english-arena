// Student name + shared class password login for English Arena
(() => {
  const CLASS_PASSWORD = "thomas123";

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

  form.addEventListener("submit", (event) => {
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

    if (enteredPassword !== CLASS_PASSWORD) {
      showError("Incorrect password. Please check your class password and try again.");
      passwordInput.focus();
      return;
    }

    window.EnglishArena.storage.setUser(cleanedName);
    window.location.href = "pages/dashboard.html";
  });
})();
