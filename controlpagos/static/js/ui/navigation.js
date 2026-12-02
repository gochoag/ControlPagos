function toggleMobileMenu() {
  document.getElementById("mobile-menu")?.classList.add("hidden");
}

function toggleMoreMenu() {
  setQuickAdd(false);
  document.getElementById("mobile-menu")?.classList.toggle("hidden");
}

function setQuickAdd(open) {
  const menu = document.getElementById("quick-add-menu");
  if (!menu) return;
  menu.classList.toggle("hidden", !open);
  document.getElementById("quick-add-btn")?.setAttribute("aria-expanded", String(open));
}

function toggleQuickAdd() {
  document.getElementById("mobile-menu")?.classList.add("hidden");
  const menu = document.getElementById("quick-add-menu");
  if (!menu) return;
  setQuickAdd(menu.classList.contains("hidden"));
}

function quickAdd(type) {
  setQuickAdd(false);
  app.openModal(type);
}

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    setQuickAdd(false);
    document.getElementById("mobile-menu")?.classList.add("hidden");
    const dd = document.getElementById("theme-dropdown");
    if (dd && !dd.classList.contains("hidden")) {
      dd.classList.add("hidden");
      const ch = document.getElementById("theme-chevron");
      if (ch) ch.style.transform = "";
      document.getElementById("theme-dropdown-btn")?.setAttribute("aria-expanded", "false");
    }
  }
  if (window.app && typeof window.app.handleDialogKeys === "function") {
    window.app.handleDialogKeys(e);
  }
});

function toggleSidebar() {
  const shell = document.getElementById("app-shell");
  if (shell) shell.classList.toggle("sidebar-collapsed");
}

function toggleThemeDropdown() {
  const dropdown = document.getElementById("theme-dropdown");
  const chevron = document.getElementById("theme-chevron");
  const btn = document.getElementById("theme-dropdown-btn");
  if (!dropdown) return;
  const willOpen = dropdown.classList.contains("hidden");
  dropdown.classList.toggle("hidden", !willOpen);
  if (chevron) chevron.style.transform = willOpen ? "rotate(180deg)" : "";
  if (btn) btn.setAttribute("aria-expanded", String(willOpen));
}

function toggleBackupMenu() {
  if (window.app && typeof window.app.toggleBackupMenu === "function") {
    window.app.toggleBackupMenu();
  }
}

document.addEventListener("click", function (e) {
  const btn = document.getElementById("theme-dropdown-btn");
  const dropdown = document.getElementById("theme-dropdown");
  if (btn && dropdown && !btn.contains(e.target) && !dropdown.contains(e.target)) {
    dropdown.classList.add("hidden");
    const ch = document.getElementById("theme-chevron");
    if (ch) ch.style.transform = "";
    btn.setAttribute("aria-expanded", "false");
  }

  const quickBtn = document.getElementById("quick-add-btn");
  const quickMenu = document.getElementById("quick-add-menu");
  if (quickBtn && quickMenu && !quickBtn.contains(e.target) && !quickMenu.contains(e.target)) {
    setQuickAdd(false);
  }

  const moreBtn = document.getElementById("mobile-more-btn");
  const moreMenu = document.getElementById("mobile-menu");
  if (moreBtn && moreMenu && !moreBtn.contains(e.target) && !moreMenu.contains(e.target)) {
    moreMenu.classList.add("hidden");
  }

  const backupBtn = document.getElementById("backup-menu-btn");
  const backupMenu = document.getElementById("backup-actions");
  if (backupBtn && backupMenu && !backupBtn.contains(e.target) && !backupMenu.contains(e.target)) {
    if (window.app && typeof window.app.closeBackupMenu === "function") {
      window.app.closeBackupMenu();
    }
  }
});
