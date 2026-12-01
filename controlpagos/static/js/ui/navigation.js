      function toggleMobileMenu() {
        document.getElementById("mobile-menu").classList.add("hidden");
      }

      function toggleMoreMenu() {
        setQuickAdd(false);
        document.getElementById("mobile-menu").classList.toggle("hidden");
      }

      function setQuickAdd(open) {
        const menu = document.getElementById("quick-add-menu");
        if (!menu) return;
        menu.classList.toggle("hidden", !open);
        document.getElementById("quick-add-btn").setAttribute("aria-expanded", String(open));
      }

      function toggleQuickAdd() {
        document.getElementById("mobile-menu").classList.add("hidden");
        setQuickAdd(document.getElementById("quick-add-menu").classList.contains("hidden"));
      }

      function quickAdd(type) {
        setQuickAdd(false);
        app.openModal(type);
      }

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") setQuickAdd(false);
        if (window.app && typeof window.app.handleDialogKeys === "function") window.app.handleDialogKeys(e);
      });

      function toggleSidebar() {
        const sidebar = document.getElementById("sidebar");
        sidebar.classList.toggle("hidden");
        sidebar.classList.toggle("flex");
      }

      function toggleThemeDropdown() {
        const dropdown = document.getElementById("theme-dropdown");
        const chevron = document.getElementById("theme-chevron");
        const isHidden = dropdown.classList.contains("hidden");
        dropdown.classList.toggle("hidden");
        chevron.style.transform = isHidden ? "rotate(180deg)" : "";
      }

      function toggleBackupMenu() {
        if (window.app && typeof window.app.toggleBackupMenu === "function") {
          window.app.toggleBackupMenu();
        }
      }

      // Close theme dropdown when clicking outside
      document.addEventListener("click", function (e) {
        const btn = document.getElementById("theme-dropdown-btn");
        const dropdown = document.getElementById("theme-dropdown");
        if (!btn || !dropdown) return;
        if (!btn.contains(e.target) && !dropdown.contains(e.target)) {
          dropdown.classList.add("hidden");
          document.getElementById("theme-chevron").style.transform = "";
        }

        const quickBtn = document.getElementById("quick-add-btn");
        const quickMenu = document.getElementById("quick-add-menu");
        if (quickBtn && quickMenu && !quickBtn.contains(e.target) && !quickMenu.contains(e.target)) {
          setQuickAdd(false);
        }

        const backupBtn = document.getElementById("backup-menu-btn");
        const backupMenu = document.getElementById("backup-actions");
        if (backupBtn && backupMenu && !backupBtn.contains(e.target) && !backupMenu.contains(e.target)) {
          if (window.app && typeof window.app.closeBackupMenu === "function") {
            window.app.closeBackupMenu();
          }
        }
      });
