const authSection = document.getElementById("authSection");
const notesSection = document.getElementById("notesSection");
const toast = document.getElementById("toast");

const langRuBtn = document.getElementById("langRuBtn");
const langEnBtn = document.getElementById("langEnBtn");
const showLoginBtn = document.getElementById("showLoginBtn");
const showRegisterBtn = document.getElementById("showRegisterBtn");
const authForm = document.getElementById("authForm");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const usernameInput = document.getElementById("usernameInput");
const passwordInput = document.getElementById("passwordInput");
const welcomeText = document.getElementById("welcomeText");
const logoutBtn = document.getElementById("logoutBtn");
const noteForm = document.getElementById("noteForm");
const noteTitle = document.getElementById("noteTitle");
const noteDescription = document.getElementById("noteDescription");
const notesList = document.getElementById("notesList");

const translations = {
  ru: {
    app_title: "Smart Notes",
    subtitle: "Проект для портфолио",
    login_tab: "Вход",
    register_tab: "Регистрация",
    username_label: "Имя пользователя",
    password_label: "Пароль",
    your_notes: "Ваши заметки",
    logout_btn: "Выйти",
    title_placeholder: "Заголовок заметки",
    description_placeholder: "Описание заметки",
    create_note: "Создать заметку",
    no_notes: "Пока нет заметок.",
    raise_priority: "Повысить приоритет",
    lower_priority: "Понизить приоритет",
    delete_btn: "Удалить",
    priority_label: "Приоритет",
    created_label: "Создано",
    raise_failed: "Не удалось повысить приоритет",
    lower_failed: "Не удалось понизить приоритет",
    delete_failed: "Не удалось удалить заметку",
    load_failed: "Не удалось загрузить заметки",
    auth_failed: "Ошибка авторизации",
    create_failed: "Не удалось создать заметку",
    priority_increased: "Приоритет повышен",
    priority_decreased: "Приоритет понижен",
    note_deleted: "Заметка удалена",
    logged_in: "Вход выполнен",
    registered: "Регистрация выполнена",
    logged_out: "Вы вышли из аккаунта",
    note_created: "Заметка создана",
    welcome: "Привет",
    username_too_short: "Имя пользователя должно быть минимум 3 символа.",
    password_too_short: "Пароль должен быть минимум 6 символов.",
    username_exists: "Пользователь с таким именем уже существует.",
    auth_required_fields: "Нужно заполнить имя пользователя и пароль.",
    invalid_credentials: "Неверный логин или пароль.",
    unauthorized: "Нужна авторизация.",
    note_title_empty: "Заголовок заметки не может быть пустым.",
    note_description_empty: "Описание заметки не может быть пустым.",
    note_title_too_long: "Слишком длинный заголовок (максимум 120 символов).",
    note_description_too_long: "Слишком длинное описание (максимум 1000 символов).",
    note_not_found: "Заметка не найдена.",
  },
  en: {
    app_title: "Smart Notes",
    subtitle: "Project for portfolio",
    login_tab: "Login",
    register_tab: "Register",
    username_label: "Username",
    password_label: "Password",
    your_notes: "Your notes",
    logout_btn: "Logout",
    title_placeholder: "Note title",
    description_placeholder: "Write note description...",
    create_note: "Create note",
    no_notes: "No notes yet.",
    raise_priority: "Raise priority",
    lower_priority: "Lower priority",
    delete_btn: "Delete",
    priority_label: "Priority",
    created_label: "Created",
    raise_failed: "Raise failed",
    lower_failed: "Lower failed",
    delete_failed: "Delete failed",
    load_failed: "Failed to load notes",
    auth_failed: "Auth failed",
    create_failed: "Failed to create note",
    priority_increased: "Priority increased",
    priority_decreased: "Priority decreased",
    note_deleted: "Note deleted",
    logged_in: "Logged in",
    registered: "Registered",
    logged_out: "Logged out",
    note_created: "Note created",
    welcome: "Hi",
    username_too_short: "Username must be at least 3 characters.",
    password_too_short: "Password must be at least 6 characters.",
    username_exists: "Username already exists.",
    auth_required_fields: "Username and password are required.",
    invalid_credentials: "Invalid credentials.",
    unauthorized: "Unauthorized.",
    note_title_empty: "Note title cannot be empty.",
    note_description_empty: "Note description cannot be empty.",
    note_title_too_long: "Title is too long (max 120 characters).",
    note_description_too_long: "Description is too long (max 1000 characters).",
    note_not_found: "Note not found.",
  },
};

let lang = localStorage.getItem("lang") || "ru";
let mode = "login";
let user = "";
let notesData = [];

function t(key) {
  return translations[lang][key] || key;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 2500);
}

function getErrorText(data, fallbackKey) {
  if (data && data.error_code && translations[lang][data.error_code]) {
    return t(data.error_code);
  }
  if (data && data.error) {
    return data.error;
  }
  return t(fallbackKey);
}

function setMode(newMode) {
  mode = newMode;
  showLoginBtn.classList.toggle("active", newMode === "login");
  showRegisterBtn.classList.toggle("active", newMode === "register");
  if (newMode === "login") {
    authSubmitBtn.textContent = t("login_tab");
  } else {
    authSubmitBtn.textContent = t("register_tab");
  }
}

function applyLang() {
  document.documentElement.lang = lang;
  langRuBtn.classList.toggle("active", lang === "ru");
  langEnBtn.classList.toggle("active", lang === "en");

  const textNodes = document.querySelectorAll("[data-i18n]");
  for (let i = 0; i < textNodes.length; i++) {
    const el = textNodes[i];
    el.textContent = t(el.dataset.i18n);
  }

  const placeholderNodes = document.querySelectorAll("[data-i18n-placeholder]");
  for (let i = 0; i < placeholderNodes.length; i++) {
    const el = placeholderNodes[i];
    el.placeholder = t(el.dataset.i18nPlaceholder);
  }

  if (mode === "login") {
    authSubmitBtn.textContent = t("login_tab");
  } else {
    authSubmitBtn.textContent = t("register_tab");
  }
  if (user) {
    welcomeText.textContent = `${t("welcome")}, ${user}`;
  }
}

function setLanguage(newLang) {
  lang = newLang;
  localStorage.setItem("lang", lang);
  applyLang();
  if (!notesSection.classList.contains("hidden")) {
    renderNotes(notesData);
  }
}

function showNotes(username) {
  user = username;
  authSection.classList.add("hidden");
  notesSection.classList.remove("hidden");
  welcomeText.textContent = `${t("welcome")}, ${username}`;
}

function showAuth() {
  user = "";
  notesSection.classList.add("hidden");
  authSection.classList.remove("hidden");
}

async function loadNotes() {
  const response = await fetch("/api/notes");
  const data = await response.json();
  if (!response.ok) {
    showToast(getErrorText(data, "load_failed"));
    return;
  }
  notesData = data.notes;
  renderNotes(data.notes);
}

function renderNotes(notes) {
  notesList.innerHTML = "";

  if (!notes.length) {
    notesList.innerHTML = `<li>${t("no_notes")}</li>`;
    return;
  }

  for (let i = 0; i < notes.length; i++) {
    const note = notes[i];
    const li = document.createElement("li");
    li.className = "note-item";

    const textWrap = document.createElement("div");
    const title = document.createElement("div");
    title.className = "note-title";
    title.textContent = note.title;
    const description = document.createElement("div");
    description.className = "note-description";
    description.textContent = note.description;
    const meta = document.createElement("div");
    meta.className = "note-meta";
    meta.textContent = `${t("priority_label")}: ${note.priority} | ${t("created_label")}: ${note.created_at}`;
    textWrap.appendChild(title);
    textWrap.appendChild(description);
    textWrap.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "note-actions";

    const raiseBtn = document.createElement("button");
    raiseBtn.className = "raise-note";
    raiseBtn.textContent = t("raise_priority");
    raiseBtn.addEventListener("click", async () => {
      const response = await fetch(`/api/notes/${note.id}/raise`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) {
        showToast(getErrorText(data, "raise_failed"));
        return;
      }
      await loadNotes();
      showToast(t("priority_increased"));
    });

    const lowerBtn = document.createElement("button");
    lowerBtn.className = "lower-note";
    lowerBtn.textContent = t("lower_priority");
    lowerBtn.addEventListener("click", async () => {
      const response = await fetch(`/api/notes/${note.id}/lower`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) {
        showToast(getErrorText(data, "lower_failed"));
        return;
      }
      await loadNotes();
      showToast(t("priority_decreased"));
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-note";
    deleteBtn.textContent = t("delete_btn");
    deleteBtn.addEventListener("click", async () => {
      const response = await fetch(`/api/notes/${note.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) {
        showToast(getErrorText(data, "delete_failed"));
        return;
      }
      await loadNotes();
      showToast(t("note_deleted"));
    });

    actions.appendChild(raiseBtn);
    actions.appendChild(lowerBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(textWrap);
    li.appendChild(actions);
    notesList.appendChild(li);
  }
}

langRuBtn.addEventListener("click", () => setLanguage("ru"));
langEnBtn.addEventListener("click", () => setLanguage("en"));
showLoginBtn.addEventListener("click", () => setMode("login"));
showRegisterBtn.addEventListener("click", () => setMode("register"));

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = {
    username: usernameInput.value.trim(),
    password: passwordInput.value.trim(),
  };

  const endpoint = mode === "login" ? "/api/login" : "/api/register";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    showToast(getErrorText(data, "auth_failed"));
    return;
  }

  showNotes(data.username);
  await loadNotes();
  authForm.reset();
  if (mode === "login") {
    showToast(t("logged_in"));
  } else {
    showToast(t("registered"));
  }
});

logoutBtn.addEventListener("click", async () => {
  await fetch("/api/logout", { method: "POST" });
  showAuth();
  setMode("login");
  showToast(t("logged_out"));
});

noteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = {
    title: noteTitle.value.trim(),
    description: noteDescription.value.trim(),
  };

  const response = await fetch("/api/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    showToast(getErrorText(data, "create_failed"));
    return;
  }

  noteForm.reset();
  await loadNotes();
  showToast(t("note_created"));
});

async function boot() {
  applyLang();
  const response = await fetch("/api/me");
  const data = await response.json();
  if (data.authenticated) {
    showNotes(data.username);
    await loadNotes();
  } else {
    showAuth();
  }
}

boot();
