const app = {
  data: {
    receivables: [],
    receivableContacts: [],
    payables: [],
    classes: [],
    memberships: [],
    savings: [],
  },
  currentView: "dashboard",
  themes: [
    { id: "green-cascade", name: "Green Cascade" },
    { id: "musgo", name: "Musgo" },
    { id: "arena", name: "Arena" },
    { id: "niebla", name: "Niebla" },
  ],
  currentThemeIndex: 0,
  reportFormatter: window.ControlPagosReportFormatter,
  receiptImage: window.ControlPagosReceiptImage,
  receivableData: window.ControlPagosReceivableData,
  backupMenuOpen: false,
  searchState: {},
  filterState: { receivables: "all", payables: "all", classes: "all", savings: "all", memberships: "all" },
  sortState: { receivables: "amount", payables: "amount", classes: "amount", savings: "amount" },
  currentAccordionState: {},
  inlineNoteMode: {},
  waPreviewState: {}, // `${type}:${name}` -> 'text' | 'image' | null
  _pcReminderShown: false,

  toggleBackupMenu() {
    this.backupMenuOpen = !this.backupMenuOpen;
    const menu = document.getElementById("backup-actions");
    const chevron = document.getElementById("backup-chevron");
    const btn = document.getElementById("backup-menu-btn");
    if (menu) menu.classList.toggle("hidden", !this.backupMenuOpen);
    if (chevron) chevron.style.transform = this.backupMenuOpen ? "rotate(180deg)" : "";
    if (btn) btn.setAttribute("aria-expanded", String(this.backupMenuOpen));
  },

  closeBackupMenu() {
    this.backupMenuOpen = false;
    const menu = document.getElementById("backup-actions");
    const chevron = document.getElementById("backup-chevron");
    const btn = document.getElementById("backup-menu-btn");
    if (menu) menu.classList.add("hidden");
    if (chevron) chevron.style.transform = "";
    if (btn) btn.setAttribute("aria-expanded", "false");
  },

  // Preferencias locales de recordatorios de membresías (1 día antes)
  areMembershipAlertsEnabled() {
    try {
      return localStorage.getItem("cp_mem_alerts_enabled") !== "false";
    } catch {
      return true;
    }
  },

  toggleMembershipAlerts() {
    const next = !this.areMembershipAlertsEnabled();
    try {
      localStorage.setItem("cp_mem_alerts_enabled", String(next));
    } catch {}
    this.navigate(this.currentView);
    this.showToast(next ? "Recordatorios activados (1 día antes)" : "Recordatorios pausados");
  },

  getMutedMembershipIds() {
    try {
      const raw = JSON.parse(localStorage.getItem("cp_mem_muted_ids") || "[]");
      return new Set(Array.isArray(raw) ? raw.map(String) : []);
    } catch {
      return new Set();
    }
  },

  isMembershipAlertMuted(mem) {
    if (!mem || mem.active === false || !mem.nextPayment) return true;
    return this.getMutedMembershipIds().has(String(mem.id));
  },

  toggleMembershipBell(index) {
    const mem = (this.data.memberships || [])[index];
    if (!mem) return;
    const muted = this.getMutedMembershipIds();
    const idKey = String(mem.id);
    if (muted.has(idKey)) {
      muted.delete(idKey);
      this.showToast(`Aviso activado 1 día antes para ${mem.name}`);
    } else {
      muted.add(idKey);
      this.showToast(`Aviso silenciado para ${mem.name}`);
    }
    try {
      localStorage.setItem("cp_mem_muted_ids", JSON.stringify([...muted]));
    } catch {}
    this.navigate(this.currentView);
  },

  daysUntilDate(yyyyMmDd) {
    if (!yyyyMmDd) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(`${yyyyMmDd}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    return Math.round((target - today) / 86400000);
  },

  getMembershipDueInfo(yyyyMmDd, active) {
    if (active === false) return { text: "Inactiva", urgency: "inactive" };
    const diff = this.daysUntilDate(yyyyMmDd);
    if (diff === null) return { text: "Sin fecha", urgency: "normal" };
    if (diff < 0) return { text: `Venció hace ${Math.abs(diff)} d`, urgency: "overdue" };
    if (diff === 0) return { text: "Vence hoy", urgency: "soon" };
    if (diff === 1) return { text: "Vence mañana", urgency: "soon" };
    if (diff <= 5) return { text: `En ${diff} días`, urgency: "soon" };
    const shortDate = new Date(`${yyyyMmDd}T00:00:00`).toLocaleDateString("es-EC", { day: "numeric", month: "short" });
    return { text: `${shortDate} · en ${diff} d`, urgency: "normal" };
  },

  getAlertScheduleLabel(yyyyMmDd) {
    if (!yyyyMmDd) return "Sin fecha configurada";
    const target = new Date(`${yyyyMmDd}T00:00:00`);
    if (Number.isNaN(target.getTime())) return "Sin fecha configurada";
    target.setDate(target.getDate() - 1);
    const dateTxt = target.toLocaleDateString("es-EC", { day: "numeric", month: "short" });
    return `Aviso 1 día antes (${dateTxt} · 09:00)`;
  },

  getDueSoonMemberships() {
    if (!this.areMembershipAlertsEnabled()) return [];
    return (this.data.memberships || [])
      .filter((m) => m.active !== false && m.nextPayment && !this.isMembershipAlertMuted(m))
      .map((m) => ({ mem: m, diff: this.daysUntilDate(m.nextPayment) }))
      .filter(({ diff }) => diff !== null && diff <= 1)
      .sort((a, b) => a.diff - b.diff);
  },

  // En PC: al ingresar a la app muestra el toast de membresías próximas a vencer (mañana, hoy o vencidas).
  checkMembershipRemindersOnEntry(force = false) {
    const isDesktop = typeof window === "undefined" || !window.innerWidth || window.innerWidth >= 768;
    if (!force && (this._pcReminderShown || !isDesktop)) return false;
    const due = this.getDueSoonMemberships();
    if (!due.length) {
      if (force) this.showToast("No hay membresías próximas a vencer (1 día antes)", "reminder");
      return false;
    }
    this._pcReminderShown = true;
    const { mem, diff } = due[0];
    const when = diff < 0 ? `venció hace ${Math.abs(diff)} d` : diff === 0 ? "vence hoy" : "vence mañana";
    const extra = due.length > 1 ? ` (+${due.length - 1} más)` : "";
    this.showToast(
      `Membresía: ${mem.name} (${this.formatMoney(mem.cost)}) ${when}${extra}. Revisa si renuevas o cancelas.`,
      "reminder",
      5500
    );
    return true;
  },

  navigate(view) {
    const viewChanged = this.currentView !== view || !this._hasRendered;
    this._hasRendered = true;
    this.currentView = view;

    document.querySelectorAll(".nav-item").forEach((el) => {
      el.classList.remove("is-active");
    });
    const activeNav = document.getElementById(`nav-${view}`);
    if (activeNav) activeNav.classList.add("is-active");

    document.querySelectorAll(".mobile-nav-item").forEach((el) => el.classList.remove("is-active"));
    (document.getElementById(`mobile-nav-${view}`) || document.getElementById("mobile-more-btn"))?.classList.add("is-active");
    document.getElementById("mobile-menu")?.classList.add("hidden");
    document.getElementById("quick-add-menu")?.classList.add("hidden");
    document.getElementById("quick-add-btn")?.setAttribute("aria-expanded", "false");
    document.getElementById("sidebar-balance-card")?.classList.toggle("hidden", view === "dashboard");

    const main = document.getElementById("main-view");
    main.innerHTML = "";
    main.classList.remove("opacity-0");

    if (this._loadError && !this._serverData) {
      this.renderLoadError(main);
      return;
    }

    switch (view) {
      case "dashboard":
        this.renderDashboard(main);
        break;
      case "receivables":
        this.renderGenericList(main, "receivables", "Por Cobrar (Deben)");
        break;
      case "payables":
        this.renderGenericList(main, "payables", "Por Pagar (Debo)");
        break;
      case "classes":
        this.renderClasses(main);
        break;
      case "savings":
        this.renderGenericList(main, "savings", "Ahorros");
        break;
      case "memberships":
        this.renderMemberships(main);
        break;
    }

    this.updateNavBadges();

    const reduceMotion = window.matchMedia?.(
      "(max-width: 767px), (prefers-reduced-motion: reduce)"
    )?.matches;
    if (viewChanged && !reduceMotion && typeof main.animate === "function") {
      main.animate(
        [
          { opacity: 0, transform: "translateY(6px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 180, easing: "cubic-bezier(0.25, 1, 0.5, 1)" }
      );
    }
  },

  updateNavBadges() {
    const setBadge = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    const recCount = this.getPendingPeople("receivables").length;
    const payCount = this.getPendingPeople("payables").length;
    const hours = (this.data.classes || []).reduce((sum, i) => sum + Number(i.hours || 0), 0);
    const activeMem = (this.data.memberships || []).filter((m) => m.active !== false).length;

    setBadge("nav-badge-receivables", recCount ? String(recCount) : "");
    setBadge("nav-badge-payables", payCount ? String(payCount) : "");
    setBadge("nav-badge-classes", hours ? this.formatHours(hours) : "");
    setBadge("nav-badge-memberships", activeMem ? String(activeMem) : "");
  },

  updateSidebarBalance() {
    const totalReceivable = (this.data.receivables || []).reduce(
      (sum, item) => sum + (item.isNote ? 0 : Number(item.amount || 0)),
      0
    );
    const totalPayable = (this.data.payables || []).reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );
    const balance = totalReceivable - totalPayable;

    const el = document.getElementById("sidebar-balance");
    if (el) {
      el.textContent = this.formatMoney(balance);
      el.classList.remove("amt-pos", "amt-neg", "amt-zero", "text-emerald-400", "text-rose-400", "text-white");
      if (balance > 0.005) el.classList.add("amt-pos");
      else if (balance < -0.005) el.classList.add("amt-neg");
      else el.classList.add("amt-zero");
    }
    this.updateNavBadges();
  },

  sanitizeEntityName(name) {
    return this.receivableData.sanitizeEntityName(name);
  },

  syncReceivableContacts() {
    this.data.receivableContacts = this.receivableData.buildReceivableContacts(
      this.data.receivableContacts,
      this.data.receivables
    );
  },

  getReceivableContact(name) {
    const cleanName = this.sanitizeEntityName(name);
    return (this.data.receivableContacts || []).find((contact) => contact.name === cleanName) || null;
  },

  upsertReceivableContact(name) {
    const cleanName = this.sanitizeEntityName(name);
    if (!cleanName) return null;
    const existing = this.getReceivableContact(cleanName);
    if (existing) return existing;
    const contact = { id: Date.now(), name: cleanName };
    this.data.receivableContacts.push(contact);
    this.syncReceivableContacts();
    return contact;
  },

  renameReceivableContact(oldName, newName) {
    const cleanOldName = this.sanitizeEntityName(oldName);
    const cleanNewName = this.sanitizeEntityName(newName);
    if (!cleanNewName) return false;

    const currentContact = this.getReceivableContact(cleanOldName);
    const duplicateContact = this.getReceivableContact(cleanNewName);

    this.data.receivables.forEach((item) => {
      if ((item.name || "") === cleanOldName) item.name = cleanNewName;
      if ((item.name || "") === cleanNewName) delete item.phone;
    });

    if (duplicateContact && duplicateContact !== currentContact) {
      this.data.receivableContacts = this.data.receivableContacts.filter((c) => c !== currentContact);
    } else if (currentContact) {
      currentContact.name = cleanNewName;
    } else {
      this.data.receivableContacts.push({ id: Date.now(), name: cleanNewName });
    }

    this.syncReceivableContacts();
    return true;
  },

  getGroupedCollection(type) {
    const sourceItems = (this.data[type] || []).map((item, originalIndex) => ({
      ...item,
      originalIndex,
    }));
    const grouped = {};

    if (type === "receivables") {
      this.syncReceivableContacts();
      (this.data.receivableContacts || []).forEach((contact) => {
        grouped[contact.name] = { total: 0, debtCount: 0, noteCount: 0, items: [] };
      });
    }

    sourceItems.forEach((item) => {
      const name = item.name || item.student || "Desconocido";
      if (!grouped[name]) {
        grouped[name] = { total: 0, debtCount: 0, noteCount: 0, items: [] };
      }
      grouped[name].items.push(item);
      if (item.isNote) {
        grouped[name].noteCount += 1;
      } else {
        grouped[name].debtCount += 1;
        grouped[name].total += Number(type === "classes" ? item.hours : item.amount);
      }
    });

    return grouped;
  },

  getPendingPeople(type) {
    return Object.entries(this.getGroupedCollection(type))
      .filter(([, group]) => group.total > 0.005)
      .map(([name, group]) => ({ name, total: group.total }))
      .sort((a, b) => b.total - a.total);
  },

  escapeHtml(value) {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value ?? "").replace(/[&<>"']/g, (char) => entities[char]);
  },

  groupDomId(name) {
    const base = String(name || "").replace(/[^a-zA-Z0-9]/g, "");
    let hash = 0;
    for (let i = 0; i < String(name || "").length; i += 1) {
      hash = (hash * 31 + String(name).charCodeAt(i)) >>> 0;
    }
    return `${base || "g"}_${hash.toString(36)}`;
  },

  // --- RENDERERS ---

  renderLoadError(container) {
    container.innerHTML = `
      <div role="alert" class="state-panel state-panel--error">
        <i class="fa-solid fa-triangle-exclamation amt-neg text-2xl" aria-hidden="true"></i>
        <h1 class="mt-3 text-lg font-bold text-white">No se pudieron cargar tus datos</h1>
        <p id="load-error-message" class="mt-2 text-sm text-gray-300"></p>
        <p class="confirm-desc">Los saldos aparecen cuando se carguen, para no mostrarte cifras equivocadas.</p>
        <button type="button" onclick="app.retryLoad(this)" class="btn-primary">Reintentar</button>
      </div>
    `;
    const msgEl = container.querySelector?.("#load-error-message");
    if (msgEl) msgEl.textContent = this._loadError;
  },

  renderDashboard(container) {
    const sum = (items, key) =>
      (items || []).reduce((total, item) => total + (item.isNote ? 0 : Number(item[key] || 0)), 0);
    const totalReceivable = sum(this.data.receivables, "amount");
    const totalPayable = sum(this.data.payables, "amount");
    const net = totalReceivable - totalPayable;
    const netColor = net > 0.005 ? "amt-pos" : net < -0.005 ? "amt-neg" : "amt-zero";

    const sumAbs = Math.max(0, totalReceivable) + Math.max(0, totalPayable);
    const posPct = sumAbs > 0 ? Math.round((Math.max(0, totalReceivable) / sumAbs) * 100) : 50;
    const negPct = sumAbs > 0 ? 100 - posPct : 50;

    const owingMe = this.getPendingPeople("receivables");
    const iOwe = this.getPendingPeople("payables");
    const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
    const people = (count) => plural(count, "persona", "personas");

    const totalHours = sum(this.data.classes, "hours");
    const students = this.getPendingPeople("classes").length;
    const totalSavings = sum(this.data.savings, "amount");
    const savers = this.getPendingPeople("savings").length;
    const activeMemberships = [...(this.data.memberships || [])]
      .filter((m) => m.active !== false)
      .sort((a, b) => String(a.nextPayment || "9").localeCompare(String(b.nextPayment || "9")));
    const nextMem = activeMemberships[0] || null;
    const alertsOn = this.areMembershipAlertsEnabled();

    const renderSectionRows = (type, title, total, amtClass, list, summary, canCopy) => `
      <section aria-labelledby="panel-${type}-title">
        <div class="way-section-head">
          <div>
            <h2 id="panel-${type}-title" class="way-section-title">${title}</h2>
            <span class="way-section-sub">${summary}</span>
          </div>
          <div class="flex items-center gap-3">
            <span class="font-bold tabular ${total > 0.005 ? amtClass : "amt-zero"}">${this.formatMoney(total)}</span>
            <button type="button" onclick="app.navigate('${type}')" class="link-btn">Ver detalle</button>
          </div>
        </div>
        ${list.length ? `
          <ul class="way-list">
            ${list.slice(0, 5).map(({ name, total: amount }) => {
              const safeName = this.escapeHtml(name);
              const jsName = this.escapeHtml(JSON.stringify(name));
              return `
                <li class="way-row">
                  <button type="button" onclick="app.jumpToPerson('${type}', ${jsName})" class="way-row-main">
                    <span class="way-row-name" title="${safeName}">${safeName}</span>
                    <span class="way-row-val tabular ${type === "payables" ? "amt-neg" : "amt-zero"}">${this.formatMoney(amount)}</span>
                  </button>
                  ${canCopy ? `
                    <button type="button" onclick="app.copyGroupDetails(${jsName}, '${type}')" class="copy-mini" aria-label="Copiar reporte de ${safeName}" title="Copiar reporte para WhatsApp">
                      <i class="fa-regular fa-copy" aria-hidden="true"></i><span>Copiar</span>
                    </button>
                  ` : ""}
                </li>`;
            }).join("")}
          </ul>
        ` : ""}
      </section>
    `;

    container.innerHTML = `
      <div class="dash-wrap">
        <div class="dash-top-grid">
          <div class="dash-primary">
            <section class="balance-hero" aria-labelledby="net-balance-title">
              <div class="balance-hero-top">
                <div>
                  <p id="net-balance-title" class="balance-title">Balance neto</p>
                  <h1 class="balance-figure tabular ${netColor}">${this.formatMoney(net)}</h1>
                </div>
                <div class="hidden md:flex gap-2 flex-wrap">
                  <button type="button" onclick="app.openModal('receivables')" class="btn-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i>Me deben</button>
                  <button type="button" onclick="app.openModal('payables')" class="btn-secondary"><i class="fa-solid fa-plus" aria-hidden="true"></i>Debo</button>
                  <button type="button" onclick="app.openModal('classes')" class="btn-secondary"><i class="fa-solid fa-chalkboard-user" aria-hidden="true"></i>Clase</button>
                </div>
              </div>
              <div class="proportion-wrap">
                <div class="proportion-bar" aria-hidden="true">
                  <div class="proportion-pos" style="width:${posPct}%"></div>
                  <div class="proportion-neg" style="width:${negPct}%"></div>
                </div>
                <div class="proportion-legend">
                  <span class="legend-item"><span class="cp-dot cp-dot--pos"></span>Me deben <strong class="tabular ${totalReceivable > 0.005 ? "amt-pos" : "amt-zero"}">${this.formatMoney(totalReceivable)}</strong> (${posPct}%)</span>
                  <span class="legend-item"><span class="cp-dot cp-dot--neg"></span>Debo <strong class="tabular ${totalPayable > 0.005 ? "amt-neg" : "amt-zero"}">${this.formatMoney(totalPayable)}</strong> (${negPct}%)</span>
                </div>
              </div>
            </section>

            ${renderSectionRows(
              "receivables",
              "Me deben",
              totalReceivable,
              "amt-pos",
              owingMe,
              owingMe.length ? `Te deben ${people(owingMe.length)}` : "Nadie te debe",
              true
            )}

            ${renderSectionRows(
              "payables",
              "Debo",
              totalPayable,
              "amt-neg",
              iOwe,
              iOwe.length ? `Les debes a ${people(iOwe.length)}` : "No debes nada",
              false
            )}
          </div>

          <aside class="dash-shoulder" aria-label="Próximos pagos de membresías">
            <section>
              <div class="shoulder-head">
                <h2 class="shoulder-title">Próximos pagos</h2>
                <button type="button" onclick="app.navigate('memberships')" class="link-btn">Ver todos</button>
              </div>
              ${activeMemberships.length ? `
                <ul class="shoulder-list">
                  ${activeMemberships.slice(0, 4).map((m) => {
                    const due = this.getMembershipDueInfo(m.nextPayment, true);
                    const cls = due.urgency === "overdue" ? "due-tag--overdue" : due.urgency === "soon" ? "due-tag--soon" : "due-tag--normal";
                    const bell = alertsOn && !this.isMembershipAlertMuted(m);
                    return `
                      <li class="shoulder-item">
                        <button type="button" onclick="app.navigate('memberships')" class="shoulder-item-btn">
                          <span class="min-w-0">
                            <span class="block font-medium text-gray-100 truncate">${this.escapeHtml(m.name)}</span>
                            <span class="due-tag ${cls}">
                              ${bell ? `<i class="fa-regular fa-bell" aria-hidden="true"></i>` : ""}
                              ${this.escapeHtml(due.text)}
                            </span>
                          </span>
                          <strong class="tabular text-white shrink-0">${this.formatMoney(m.cost)}</strong>
                        </button>
                      </li>`;
                  }).join("")}
                </ul>
              ` : `<p class="mt-3 text-sm text-gray-400">Sin membresías activas.</p>`}
            </section>
          </aside>
        </div>

        <section class="telemetry-strip" aria-label="Otros registros">
          <button type="button" onclick="app.navigate('classes')" class="telemetry-cell">
            <span class="telemetry-label"><span>Horas Clases</span><i class="fa-solid fa-arrow-right desktop-only" aria-hidden="true"></i></span>
            <span class="telemetry-right">
              <span class="telemetry-val tabular">${this.formatHours(totalHours)}</span>
              <span class="telemetry-meta">${students ? plural(students, "alumno", "alumnos") : "Sin clases registradas"}</span>
            </span>
          </button>
          <button type="button" onclick="app.navigate('savings')" class="telemetry-cell">
            <span class="telemetry-label"><span>Ahorros</span><i class="fa-solid fa-arrow-right desktop-only" aria-hidden="true"></i></span>
            <span class="telemetry-right">
              <span class="telemetry-val tabular">${this.formatMoney(totalSavings)}</span>
              <span class="telemetry-meta">${savers ? people(savers) : "Sin ahorros"}</span>
            </span>
          </button>
          <button type="button" onclick="app.navigate('memberships')" class="telemetry-cell">
            <span class="telemetry-label"><span>Membresías</span><i class="fa-solid fa-arrow-right desktop-only" aria-hidden="true"></i></span>
            <span class="telemetry-right">
              <span class="telemetry-val tabular">${plural(activeMemberships.length, "activa", "activas")}</span>
              <span class="telemetry-meta">${nextMem ? `${this.escapeHtml(nextMem.name)} · ${this.escapeHtml(this.getMembershipDueInfo(nextMem.nextPayment, true).text)}` : "Sin pagos próximos"}</span>
            </span>
          </button>
        </section>
      </div>
    `;
  },

  jumpToPerson(type, name) {
    const cleanId = this.groupDomId(name);
    this.currentAccordionState = this.currentAccordionState || {};
    this.currentAccordionState[cleanId] = true;
    this.navigate(type);
  },

  getSectionMeta(type) {
    const map = {
      receivables: { supportsNotes: true, supportsContacts: true, positiveClass: "amt-pos", totalClass: "amt-pos", clearTitle: "Borrar deuda pendiente", personLabel: "cliente" },
      payables: { supportsNotes: false, supportsContacts: false, positiveClass: "amt-zero", totalClass: "amt-neg", clearTitle: "Limpiar historial de deuda", personLabel: "persona" },
      classes: { supportsNotes: false, supportsContacts: false, positiveClass: "amt-accent", totalClass: "amt-accent", clearTitle: "Limpiar horas pendientes", personLabel: "alumno" },
      savings: { supportsNotes: true, supportsContacts: false, positiveClass: "amt-accent", totalClass: "amt-accent", clearTitle: "Limpiar movimientos de ahorro", personLabel: "persona" },
    };
    return map[type] || map.receivables;
  },

  getFilteredGroupEntries(type) {
    const searchTerm = ((this.searchState && this.searchState[type]) || "").trim().toLowerCase();
    const filter = (this.filterState && this.filterState[type]) || "all";
    const sort = (this.sortState && this.sortState[type]) || "amount";
    let entries = Object.entries(this.getGroupedCollection(type));

    if (searchTerm) {
      entries = entries.filter(([name, group]) => {
        const descBlob = group.items.map((item) => item.desc || "").join(" ").toLowerCase();
        return name.toLowerCase().includes(searchTerm) || descBlob.includes(searchTerm);
      });
    }
    if (filter === "pending") entries = entries.filter(([, g]) => Math.abs(g.total) > 0.005);
    if (filter === "notes") entries = entries.filter(([, g]) => g.noteCount > 0);

    if (sort === "alpha") {
      entries.sort(([a], [b]) => a.localeCompare(b, "es"));
    } else {
      entries.sort(([, a], [, b]) => b.total - a.total);
    }
    return entries;
  },

  renderGenericList(container, type, title) {
    const meta = this.getSectionMeta(type);
    const total = (this.data[type] || []).reduce(
      (sum, item) => sum + (item.isNote ? 0 : Number(type === "classes" ? item.hours : item.amount || 0)),
      0
    );
    const totalColor = total > 0.005 ? meta.totalClass : total < -0.005 ? "amt-neg" : "amt-zero";
    const currentFilter = (this.filterState && this.filterState[type]) || "all";
    const currentSort = (this.sortState && this.sortState[type]) || "amount";
    const filterButtons = [
      ["all", "Todos"],
      ["pending", "Con saldo"],
      ...(meta.supportsNotes ? [["notes", "Con notas"]] : []),
    ];

    container.innerHTML = `
      <div class="ledger-shell">
        <div class="ledger-header list-toolbar">
          <div class="ledger-title-wrap">
            <h1 class="ledger-title">${this.escapeHtml(title)}</h1>
            <span class="ledger-total tabular ${totalColor}">${type === "classes" ? this.formatHours(total) : this.formatMoney(total)}</span>
          </div>
          <button type="button" onclick="app.openModal('${type}')" class="add-record-btn btn-primary">
            <i class="fa-solid fa-plus" aria-hidden="true"></i>
            <span>Agregar nuevo</span>
          </button>
        </div>

        <div class="ledger-controls">
          <div class="search-wrap">
            <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            <input
              type="search"
              oninput="app.updateSearch('${type}', this.value)"
              value="${this.escapeHtml((this.searchState && this.searchState[type]) || "")}"
              class="input-field"
              placeholder="Buscar por nombre o descripción..."
              autocomplete="off"
            />
          </div>
          ${filterButtons.map(([id, label]) => `
            <button type="button" onclick="app.setListFilter('${type}', '${id}')" class="chip ${currentFilter === id ? "is-active" : ""}">${label}</button>
          `).join("")}
          <button type="button" onclick="app.toggleListSort('${type}')" class="chip">
            <i class="fa-solid fa-arrow-down-wide-short mr-1" aria-hidden="true"></i>${currentSort === "alpha" ? "A–Z" : "Mayor saldo"}
          </button>
        </div>

        <div class="voucher-list" id="voucher-list">
          ${this.buildVoucherListHtml(type, meta)}
        </div>
      </div>
    `;

    this.drawVisibleReceiptCanvases(container);
  },

  buildVoucherListHtml(type, meta) {
    const entries = this.getFilteredGroupEntries(type);
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

    if (!entries.length) {
      const hasAny = (this.data[type] || []).length > 0 || (type === "receivables" && (this.data.receivableContacts || []).length > 0);
      return `
        <div class="state-panel">
          <i class="fa-solid fa-wallet amt-accent text-2xl" aria-hidden="true"></i>
          <h2 class="mt-3 text-base font-bold text-white">${hasAny ? "Sin coincidencias" : "Aún no hay registros"}</h2>
          <p class="confirm-desc">${hasAny ? "Prueba con otro nombre o borra el filtro activo." : "Registra el primer movimiento para llevar tu control al día."}</p>
          ${!hasAny ? `<button type="button" onclick="app.openModal('${type}')" class="btn-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i>Agregar nuevo</button>` : ""}
        </div>
      `;
    }

    return entries.map(([key, group]) => {
      const cleanId = this.groupDomId(key);
      const safeKey = this.escapeHtml(key);
      const jsKey = this.escapeHtml(JSON.stringify(key));
      const stateKey = `${type}:${key}`;
      const isOpen = Boolean(this.currentAccordionState && this.currentAccordionState[cleanId]);
      const hasDebt = group.debtCount > 0;
      const settled = Math.abs(group.total) <= 0.005;
      const noteOn = Boolean(this.inlineNoteMode && this.inlineNoteMode[stateKey]);
      const waMode = (this.waPreviewState && this.waPreviewState[stateKey]) || null;
      const waText = hasDebt ? this.buildGroupDetailsText(key, type) : "";
      const groupAmtCls = group.total < -0.005 ? "amt-neg" : settled ? "amt-zero" : meta.totalClass;

      // Orden cronológico por fecha
      const orderedItems = [...group.items].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

      const deleteAction = type === "receivables"
        ? (hasDebt ? `app.confirmDeleteGroup('${type}', ${jsKey})` : `app.confirmDeleteReceivableContact(${jsKey})`)
        : `app.confirmDeleteGroup('${type}', ${jsKey})`;
      const deleteTitle = hasDebt ? meta.clearTitle : `Eliminar ${meta.personLabel}`;
      const deleteIcon = hasDebt ? "fa-solid fa-fire" : "fa-solid fa-user-xmark";
      const deleteBtnClass = hasDebt ? "icon-btn--warn" : "icon-btn--danger";

      const inlineFormClass = !meta.supportsNotes
        ? "inline-entry no-notes"
        : noteOn
          ? "inline-entry is-note-mode"
          : "inline-entry";

      const canvasId = `wa-canvas-${cleanId}`;

      return `
        <section class="voucher-group ${isOpen ? "is-open" : ""} ${settled ? "is-settled" : ""}">
          <div class="group-header">
            <button type="button" onclick="app.toggleAccordion('${cleanId}')" class="voucher-head-trigger" aria-expanded="${isOpen}">
              <i id="icon-${cleanId}" class="fa-solid fa-chevron-right voucher-chevron" aria-hidden="true"></i>
              <span class="voucher-identity">
                <span class="voucher-name" title="${safeKey}">${safeKey}</span>
                <span class="voucher-meta">${plural(group.debtCount, "movimiento", "movimientos")}${group.noteCount ? ` · ${plural(group.noteCount, "nota", "notas")}` : ""}${settled ? " · Al día" : ""}</span>
              </span>
              <span class="voucher-amount tabular ${groupAmtCls}">${type === "classes" ? this.formatHours(group.total) : this.formatMoney(group.total)}</span>
            </button>

            <div class="group-tools">
              <button type="button" onclick="app.copyGroupDetails(${jsKey}, '${type}')" class="group-copy icon-btn icon-btn--accent" ${hasDebt ? "" : "disabled"} title="${hasDebt ? "Copiar texto para WhatsApp" : "No hay saldo pendiente para copiar"}" aria-label="Copiar texto de ${safeKey}">
                <i class="fa-regular fa-copy" aria-hidden="true"></i>
              </button>
              ${hasDebt ? `
                <button type="button" onclick="app.toggleWaPreview('${type}', ${jsKey}, 'image', '${cleanId}')" class="icon-btn icon-btn--accent" title="Ver o copiar recibo en imagen" aria-label="Imagen recibo de ${safeKey}">
                  <i class="fa-regular fa-image" aria-hidden="true"></i>
                </button>
              ` : ""}
              ${meta.supportsContacts ? `
                <button type="button" onclick="app.openReceivableContactModal(${jsKey})" class="group-edit icon-btn" title="Editar cliente" aria-label="Editar cliente ${safeKey}">
                  <i class="fa-solid fa-user-pen" aria-hidden="true"></i>
                </button>
              ` : ""}
              <button type="button" onclick="${deleteAction}" class="group-delete icon-btn ${deleteBtnClass}" title="${deleteTitle}" aria-label="${deleteTitle} de ${safeKey}">
                <i class="${deleteIcon}" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <div id="body-${cleanId}" class="voucher-drawer ${isOpen ? "" : "hidden"}">
            <!-- Arriba: con muchos registros, registrar uno nuevo no exige bajar hasta el final. -->
            <div class="inline-capture-box">
              <span class="sr-only">Agregar nuevo registro a ${safeKey}</span>
              <div class="${inlineFormClass}">
                ${!noteOn ? `
                  <input
                    type="number"
                    step="${type === "classes" ? "0.5" : "0.01"}"
                    id="inline-amount-${cleanId}"
                    oninput="app.updateInlineHint('${cleanId}', ${meta.supportsNotes})"
                    onkeyup="if(event.key === 'Enter') app.saveInlineItem('${type}', ${jsKey}, '${cleanId}')"
                    class="input-field inline-amt-input tabular"
                    placeholder="${type === "classes" ? "Horas" : "Monto ($)"}"
                  />
                ` : ""}
                <input
                  type="text"
                  maxlength="160"
                  id="inline-desc-${cleanId}"
                  onkeyup="if(event.key === 'Enter') app.saveInlineItem('${type}', ${jsKey}, '${cleanId}')"
                  class="input-field inline-desc-input"
                  placeholder="${noteOn ? "Escribe la nota (no suma al saldo)..." : "Descripción del movimiento..."}"
                />
                ${meta.supportsNotes ? `
                  <button type="button" onclick="app.toggleInlineNote('${type}', ${jsKey}, '${cleanId}')" class="note-chip ${noteOn ? "is-on" : ""}" aria-pressed="${noteOn}">
                    <i class="fa-regular fa-note-sticky" aria-hidden="true"></i>Nota
                  </button>
                ` : ""}
                <button type="button" onclick="app.saveInlineItem('${type}', ${jsKey}, '${cleanId}')" class="btn-primary inline-submit-btn">Agregar</button>
              </div>
              <p id="inline-hint-${cleanId}" class="inline-hint">${noteOn ? "Modo nota activo: no suma al total." : (meta.supportsNotes ? "Usa un número negativo para abonos (en rojo), o 0 / botón Nota para guardar una nota." : "Usa un número negativo para registrar un abono (en rojo).")}</p>
            </div>

            ${waMode && waText ? `
              <div class="wa-box">
                <div class="wa-box-head">
                  <div class="wa-tabs" role="tablist">
                    <button type="button" role="tab" onclick="app.toggleWaPreview('${type}', ${jsKey}, 'text', '${cleanId}')" class="wa-tab ${waMode === "text" ? "is-active" : ""}">
                      <i class="fa-regular fa-message" aria-hidden="true"></i>Texto WhatsApp
                    </button>
                    <button type="button" role="tab" onclick="app.toggleWaPreview('${type}', ${jsKey}, 'image', '${cleanId}')" class="wa-tab ${waMode === "image" ? "is-active" : ""}">
                      <i class="fa-regular fa-image" aria-hidden="true"></i>Imagen recibo
                    </button>
                  </div>
                  <button type="button" onclick="app.closeWaPreview('${type}', ${jsKey})" class="icon-btn" aria-label="Cerrar comprobante">
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                  </button>
                </div>
                <div class="wa-box-body">
                  ${waMode === "text" ? `
                    <pre class="wa-pre">${this.escapeHtml(waText)}</pre>
                    <div class="wa-actions">
                      <span class="text-xs text-gray-400">Orden cronológico · textos largos sin distorsión</span>
                      <button type="button" onclick="app.copyGroupDetails(${jsKey}, '${type}')" class="btn-primary">
                        <i class="fa-regular fa-copy" aria-hidden="true"></i>Copiar texto
                      </button>
                    </div>
                  ` : `
                    <div class="wa-canvas-wrap">
                      <canvas id="${canvasId}" class="wa-canvas-preview" data-receipt-canvas data-r-name="${safeKey}" data-r-type="${type}"></canvas>
                      <div class="wa-actions w-full">
                        <span class="text-xs text-gray-400">Fondo blanco de alto contraste</span>
                        <div class="flex gap-2 flex-wrap">
                          <button type="button" onclick="app.shareReceiptCanvas('${canvasId}', ${jsKey})" class="btn-secondary">
                            <i class="fa-solid fa-share-nodes" aria-hidden="true"></i>Descargar / Compartir
                          </button>
                          <button type="button" onclick="app.copyReceiptCanvas('${canvasId}', ${jsKey})" class="btn-primary">
                            <i class="fa-regular fa-copy" aria-hidden="true"></i>Copiar imagen
                          </button>
                        </div>
                      </div>
                    </div>
                  `}
                </div>
              </div>
            ` : ""}

            <div class="ledger-entries">
              ${orderedItems.length === 0 ? `
                <p class="mt-4 mb-2 text-sm text-gray-400">Sin movimientos pendientes. Usa el campo de arriba para registrar uno.</p>
              ` : orderedItems.map((subItem) => {
                if (subItem.isNote) {
                  return `
                    <div class="record-row record-row--note">
                      <span class="entry-date-col">${this.formatShortDate(subItem.date)}</span>
                      <div class="entry-desc-col"><span class="entry-tag entry-tag--note"><i class="fa-regular fa-note-sticky" aria-hidden="true"></i>Nota</span><span class="entry-desc-text">${this.escapeHtml(subItem.desc)}</span></div>
                      <div class="record-actions">
                        <button type="button" onclick="app.editItem('${type}', ${subItem.originalIndex})" class="icon-btn" title="Editar nota" aria-label="Editar nota">
                          <i class="fa-solid fa-pen" aria-hidden="true"></i>
                        </button>
                        <button type="button" onclick="app.deleteItem('${type}', ${subItem.originalIndex})" class="record-delete icon-btn icon-btn--danger" title="Quitar nota" aria-label="Quitar nota">
                          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                        </button>
                      </div>
                    </div>
                  `;
                }
                const rawVal = Number(type === "classes" ? subItem.hours : subItem.amount || 0);
                const isNeg = rawVal < 0;
                const amtCls = isNeg ? "amt-neg" : rawVal === 0 ? "amt-zero" : meta.positiveClass;
                return `
                  <div class="record-row">
                    <span class="entry-date-col">${this.formatShortDate(subItem.date)} · ${this.formatTime(subItem.date)}</span>
                    <span class="entry-desc-col">${isNeg ? `<span class="entry-tag entry-tag--abono">${type === "savings" ? "Retiro" : "Abono"}</span>` : ""}<span class="entry-desc-text">${this.escapeHtml(subItem.desc || "Sin descripción")}</span></span>
                    <span class="entry-val-col tabular ${amtCls}">${type === "classes" ? this.formatHours(rawVal) : this.formatMoney(rawVal)}</span>
                    <div class="record-actions">
                      <button type="button" onclick="app.editItem('${type}', ${subItem.originalIndex})" class="icon-btn" title="Editar" aria-label="Editar movimiento">
                        <i class="fa-solid fa-pen" aria-hidden="true"></i>
                      </button>
                      <button type="button" onclick="app.deleteItem('${type}', ${subItem.originalIndex})" class="record-delete icon-btn icon-btn--danger" title="Quitar movimiento" aria-label="Quitar movimiento">
                        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                      </button>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>

            ${hasDebt ? `
              <div class="drawer-foot">
                <div class="flex gap-2 flex-wrap">
                  <button type="button" onclick="app.toggleWaPreview('${type}', ${jsKey}, '${waMode === "text" ? "close" : "text"}', '${cleanId}')" class="btn-ghost">
                    <i class="fa-regular fa-message" aria-hidden="true"></i>${waMode === "text" ? "Ocultar texto" : "Vista previa texto"}
                  </button>
                  <button type="button" onclick="app.toggleWaPreview('${type}', ${jsKey}, '${waMode === "image" ? "close" : "image"}', '${cleanId}')" class="btn-ghost">
                    <i class="fa-regular fa-image" aria-hidden="true"></i>${waMode === "image" ? "Ocultar imagen" : "Generar recibo PNG"}
                  </button>
                </div>
                <button type="button" onclick="app.copyGroupDetails(${jsKey}, '${type}')" class="btn-secondary" style="height:34px">
                  <i class="fa-regular fa-copy" aria-hidden="true"></i>Copiar reporte
                </button>
              </div>
            ` : ""}
          </div>
        </section>
      `;
    }).join("");
  },

  drawVisibleReceiptCanvases(root) {
    if (!this.receiptImage || !root || typeof root.querySelectorAll !== "function") return;
    root.querySelectorAll("[data-receipt-canvas]").forEach((canvas) => {
      const name = canvas.dataset.rName;
      const type = canvas.dataset.rType;
      const group = this.getGroupedCollection(type)[name];
      if (group) {
        this.receiptImage.renderReceiptCanvas(canvas, name, type, group.items, { locale: "es-EC" });
      }
    });
  },

  toggleWaPreview(type, name, mode, cleanId) {
    this.waPreviewState = this.waPreviewState || {};
    this.currentAccordionState = this.currentAccordionState || {};
    const stateKey = `${type}:${name}`;
    if (mode === "close") {
      this.waPreviewState[stateKey] = null;
    } else {
      this.currentAccordionState[cleanId] = true;
      this.waPreviewState[stateKey] = mode;
    }
    this.navigate(this.currentView);
  },

  closeWaPreview(type, name) {
    this.waPreviewState = this.waPreviewState || {};
    this.waPreviewState[`${type}:${name}`] = null;
    this.navigate(this.currentView);
  },

  async copyReceiptCanvas(canvasId, name) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !this.receiptImage) return;
    try {
      const result = await this.receiptImage.copyCanvasImage(canvas, name);
      if (result === "copied") this.showToast(`Imagen del recibo de ${name} copiada — pégala en WhatsApp`);
      else if (result === "shared") this.showToast(`Recibo de ${name} abierto para compartir`);
      else this.showToast(`Recibo PNG de ${name} descargado`);
    } catch (err) {
      console.error(err);
      this.showToast("No se pudo copiar la imagen del recibo", "error");
    }
  },

  async shareReceiptCanvas(canvasId, name) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !this.receiptImage) return;
    try {
      const result = await this.receiptImage.shareOrDownloadCanvas(canvas, name);
      this.showToast(result === "shared" ? `Recibo de ${name} listo para compartir` : `Recibo PNG de ${name} descargado`);
    } catch (err) {
      console.error(err);
      this.showToast("No se pudo exportar la imagen del recibo", "error");
    }
  },

  setListFilter(type, filterId) {
    this.filterState = this.filterState || {};
    this.filterState[type] = filterId;
    this.navigate(this.currentView);
  },

  toggleListSort(type) {
    this.sortState = this.sortState || {};
    this.sortState[type] = this.sortState[type] === "alpha" ? "amount" : "alpha";
    this.navigate(this.currentView);
  },

  toggleInlineNote(type, name, cleanId) {
    this.inlineNoteMode = this.inlineNoteMode || {};
    const key = `${type}:${name}`;
    this.inlineNoteMode[key] = !this.inlineNoteMode[key];
    this.currentAccordionState = this.currentAccordionState || {};
    this.currentAccordionState[cleanId] = true;
    this.navigate(this.currentView);
    setTimeout(() => document.getElementById(`inline-desc-${cleanId}`)?.focus(), 0);
  },

  updateInlineHint(cleanId, supportsNotes) {
    const input = document.getElementById(`inline-amount-${cleanId}`);
    const hint = document.getElementById(`inline-hint-${cleanId}`);
    if (!input || !hint) return;
    const raw = input.value.trim();
    const num = raw === "" ? null : Number(raw);
    hint.className = "inline-hint";
    if (supportsNotes && num === 0) {
      hint.classList.add("inline-hint--note");
      hint.textContent = "Valor 0: se guardará automáticamente como nota (no suma al saldo).";
    } else if (num !== null && num < 0) {
      hint.classList.add("inline-hint--abono");
      hint.textContent = "Abono detectado: reducirá el saldo y aparecerá en rojo.";
    } else {
      hint.textContent = supportsNotes
        ? "Usa un número negativo para abonos (en rojo), o 0 / botón Nota para guardar una nota."
        : "Usa un número negativo para registrar un abono (en rojo).";
    }
  },

  toggleAccordion(id) {
    const body = document.getElementById(`body-${id}`);
    if (!body) return;
    const group = body.closest?.(".voucher-group");
    const willOpen = body.classList.contains("hidden");
    body.classList.toggle("hidden", !willOpen);
    if (group) {
      group.classList.toggle("is-open", willOpen);
      group.querySelector(".voucher-head-trigger")?.setAttribute("aria-expanded", String(willOpen));
    }
    this.currentAccordionState = this.currentAccordionState || {};
    this.currentAccordionState[id] = willOpen;
  },

  renderClasses(container) {
    this.renderGenericList(container, "classes", "Horas Clases");
  },

  renderMemberships(container) {
    const all = this.data.memberships || [];
    const currentFilter = (this.filterState && this.filterState.memberships) || "all";
    const filtered = all.filter((m) =>
      currentFilter === "active" ? m.active !== false : currentFilter === "inactive" ? m.active === false : true
    );
    const activeList = all.filter((m) => m.active !== false);
    const activeTotal = activeList.reduce((sum, m) => sum + Number(m.cost || 0), 0);
    const alertsOn = this.areMembershipAlertsEnabled();
    const activeAlerts = activeList.filter((m) => m.nextPayment && !this.isMembershipAlertMuted(m)).length;
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

    container.innerHTML = `
      <div class="ledger-shell">
        <div class="ledger-header membership-toolbar">
          <div>
            <h1 class="ledger-title">Membresías</h1>
            <p class="mt-1 text-sm text-gray-400 tabular">${this.formatMoney(activeTotal)} / mes en ${plural(activeList.length, "suscripción activa", "suscripciones activas")}</p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            ${[["all", "Todas"], ["active", "Activas"], ["inactive", "Inactivas"]].map(([id, label]) => `
              <button type="button" onclick="app.setListFilter('memberships', '${id}')" class="chip ${currentFilter === id ? "is-active" : ""}">${label}</button>
            `).join("")}
            <button type="button" onclick="app.openModal('memberships')" class="add-record-btn btn-primary">
              <i class="fa-solid fa-plus" aria-hidden="true"></i>
              <span>Nueva membresía</span>
            </button>
          </div>
        </div>

        <section class="alert-banner" aria-label="Recordatorios de renovación">
          <div class="alert-banner-info">
            <span class="alert-bell-badge" aria-hidden="true"><i class="fa-solid ${alertsOn ? "fa-bell" : "fa-bell-slash"}"></i></span>
            <div>
              <p class="alert-banner-title">${alertsOn ? "Recordatorios activos (1 día antes)" : "Recordatorios pausados"}</p>
              <p class="alert-banner-sub">${alertsOn ? `En PC: aviso toast al ingresar a la app en ${plural(activeAlerts, "membresía", "membresías")} con fecha próxima.` : "Actívalos para recibir aviso antes de renovar o cancelar."}</p>
            </div>
          </div>
          <div class="flex gap-2 flex-wrap">
            <button type="button" onclick="app.checkMembershipRemindersOnEntry(true)" class="btn-secondary">
              <i class="fa-regular fa-bell" aria-hidden="true"></i>Probar aviso
            </button>
            <button type="button" onclick="app.toggleMembershipAlerts()" class="btn-ghost">${alertsOn ? "Pausar" : "Activar"}</button>
          </div>
        </section>

        ${filtered.length === 0 ? `
          <div class="state-panel">
            <i class="fa-solid fa-id-card amt-accent text-2xl" aria-hidden="true"></i>
            <h2 class="mt-3 text-base font-bold text-white">Sin membresías en esta vista</h2>
            <p class="confirm-desc">Registra tus servicios recurrentes para ver cuánto suman y recibir aviso antes del pago.</p>
            <button type="button" onclick="app.openModal('memberships')" class="btn-primary"><i class="fa-solid fa-plus" aria-hidden="true"></i>Agregar membresía</button>
          </div>
        ` : `
          <div class="memberships-grid">
            ${filtered.map((item) => {
              const index = all.indexOf(item);
              const isActive = item.active !== false;
              const due = this.getMembershipDueInfo(item.nextPayment, isActive);
              const pillCls = due.urgency === "overdue" ? "due-pill--overdue" : due.urgency === "soon" ? "due-pill--soon" : "";
              const muted = this.isMembershipAlertMuted(item);
              const hasAlert = alertsOn && isActive && !muted && Boolean(item.nextPayment);

              return `
                <article class="mem-card ${isActive ? "" : "is-inactive"}">
                  <div class="mem-card-body">
                    <div class="mem-top">
                      <h2 class="mem-name">${this.escapeHtml(item.name)}</h2>
                      <span class="due-pill ${pillCls}">${this.escapeHtml(due.text)}</span>
                    </div>
                    <div class="mem-price-row">
                      <span class="mem-cost tabular">${this.formatMoney(item.cost)}</span>
                      <span class="mem-status"><span class="cp-dot ${isActive ? "cp-dot--pos" : "cp-dot--muted"}"></span>${isActive ? "Activa" : "Inactiva"}</span>
                    </div>
                    <p class="mem-desc">${this.escapeHtml(item.desc || "Sin descripción")}</p>
                    <div class="mem-alert-line ${hasAlert ? "" : "is-off"}">
                      <i class="fa-regular ${hasAlert ? "fa-bell" : "fa-bell-slash"}" aria-hidden="true"></i>
                      <span>${hasAlert ? this.escapeHtml(this.getAlertScheduleLabel(item.nextPayment)) : (isActive ? (item.nextPayment ? "Aviso silenciado" : "Sin fecha de pago") : "Alerta desactivada (inactiva)")}</span>
                    </div>
                  </div>
                  <div class="mem-foot">
                    ${isActive && item.nextPayment ? `
                      <button type="button" onclick="app.toggleMembershipBell(${index})" class="btn-ghost">
                        <i class="fa-regular ${!muted ? "fa-bell" : "fa-bell-slash"}" aria-hidden="true"></i>${!muted ? "Aviso activo" : "Avisar 1 d antes"}
                      </button>
                    ` : `<span></span>`}
                    <div class="flex gap-1">
                      <button type="button" onclick="app.editItem('memberships', ${index})" class="btn-ghost">
                        <i class="fa-solid fa-pen" aria-hidden="true"></i>Editar
                      </button>
                      <button type="button" onclick="app.deleteItem('memberships', ${index})" class="btn-ghost amt-neg">
                        <i class="fa-solid fa-xmark" aria-hidden="true"></i>Eliminar
                      </button>
                    </div>
                  </div>
                </article>
              `;
            }).join("")}
          </div>
        `}
      </div>
    `;
  },

  // --- MODALES & FORMULARIOS ---

  openModal(type, prefillName = "", options = {}) {
    const { isEditing = false } = options;
    if (!isEditing) this.editingIndex = null;

    const modal = document.getElementById("modal-container");
    const title = document.getElementById("modal-title");
    const body = document.getElementById("modal-body");
    const saveBtn = document.getElementById("modal-save-btn");
    saveBtn.textContent = isEditing ? "Actualizar" : "Guardar";

    this.rememberFocus(modal);
    modal.classList.remove("hidden");
    requestAnimationFrame(() => {
      modal.querySelector("#modal-content")?.classList.remove("scale-95", "opacity-0");
      modal.querySelector("#modal-body input, #modal-body textarea, #modal-body select")?.focus();
    });

    const safePrefill = this.escapeHtml(prefillName);
    let formHtml = "";

    if (type === "receivable-contact") {
      const contact = this.getReceivableContact(prefillName);
      this.editingContactOriginalName = contact ? contact.name : prefillName;
      title.textContent = "Editar cliente";
      formHtml = `
        <div class="field-group">
          <label class="field-label" for="input-contact-name">Nombre del cliente</label>
          <input type="text" id="input-contact-name" maxlength="160" value="${this.escapeHtml(contact?.name || prefillName || "")}" class="input-field" placeholder="Ej. Jimmy" />
        </div>
      `;
      saveBtn.onclick = () => this.saveReceivableContact();
    } else if (type === "receivables" || type === "payables" || type === "savings") {
      const titles = {
        receivables: "Registrar lo que me deben",
        payables: "Registrar lo que debo",
        savings: "Registrar ahorro",
      };
      const supportsNotes = type === "receivables" || type === "savings";
      title.textContent = titles[type];
      formHtml = `
        <div class="field-group">
          <label class="field-label" for="input-name">${type === "savings" ? "Nombre (dueño del dinero)" : "Nombre (persona o entidad)"}</label>
          <input type="text" id="input-name" maxlength="160" value="${safePrefill}" class="input-field" placeholder="Ej. Juan, Tienda..." />
        </div>
        <div class="field-group">
          <label class="field-label" for="input-amount">Monto ($) · negativo = abono${supportsNotes ? " · 0 = nota" : ""}</label>
          <input type="number" step="0.01" id="input-amount" class="input-field tabular" placeholder="0,00" />
        </div>
        <div class="field-group">
          <label class="field-label" for="input-desc">Descripción</label>
          <textarea id="input-desc" rows="3" maxlength="160" class="input-field" style="height:auto;padding:0.6rem 0.8rem" placeholder="Motivo, abono o nota..."></textarea>
        </div>
      `;
      saveBtn.onclick = () => this.saveItem(type);
    } else if (type === "classes") {
      title.textContent = "Registrar horas de clase";
      formHtml = `
        <div class="field-group">
          <label class="field-label" for="input-student">Estudiante</label>
          <input type="text" id="input-student" maxlength="160" value="${safePrefill}" class="input-field" placeholder="Ej. Juan" />
        </div>
        <div class="field-group">
          <label class="field-label" for="input-hours">Horas (negativo para abono)</label>
          <input type="number" step="0.5" id="input-hours" class="input-field tabular" placeholder="1,5" />
        </div>
        <div class="field-group">
          <label class="field-label" for="input-desc">Detalles</label>
          <textarea id="input-desc" rows="2" maxlength="160" class="input-field" style="height:auto;padding:0.6rem 0.8rem"></textarea>
        </div>
      `;
      saveBtn.onclick = () => this.saveItem(type);
    } else if (type === "memberships") {
      title.textContent = "Nueva membresía";
      formHtml = `
        <div class="field-group">
          <label class="field-label" for="input-name">Servicio</label>
          <input type="text" id="input-name" maxlength="160" class="input-field" placeholder="Ej. ChatGPT Plus" />
        </div>
        <div class="field-group">
          <label class="field-label" for="input-cost">Costo ($)</label>
          <input type="number" step="0.01" id="input-cost" class="input-field tabular" placeholder="0,00" />
        </div>
        <div class="field-group">
          <label class="field-label" for="input-date">Próximo pago</label>
          <input type="date" id="input-date" class="input-field" />
        </div>
        <div class="field-group">
          <label class="field-label" for="input-desc">Descripción</label>
          <input type="text" id="input-desc" maxlength="160" class="input-field" />
        </div>
        <label class="flex items-center gap-2 text-sm text-gray-200 cursor-pointer">
          <input type="checkbox" id="input-active" checked />
          <span>Membresía activa</span>
        </label>
      `;
      saveBtn.onclick = () => this.saveItem(type);
    }

    body.innerHTML = formHtml;
  },

  openReceivableContactModal(name) {
    this.openModal("receivable-contact", name, { isEditing: true });
  },

  closeModal() {
    const modal = document.getElementById("modal-container");
    document.getElementById("modal-save-btn").onclick = null;
    modal.querySelector("#modal-content")?.classList.add("scale-95", "opacity-0");
    this.restoreFocus(modal);
    setTimeout(() => {
      modal.classList.add("hidden");
    }, 180);
  },

  rememberFocus(modal) {
    if (modal.classList.contains("hidden")) modal._returnFocus = document.activeElement;
  },

  restoreFocus(modal) {
    modal._returnFocus?.focus?.();
    modal._returnFocus = null;
  },

  handleDialogKeys(event) {
    const modal = ["confirm-modal", "modal-container"]
      .map((id) => document.getElementById(id))
      .find((el) => el && !el.classList.contains("hidden"));
    if (!modal) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (modal.id === "confirm-modal") this.closeConfirmModal();
      else this.closeModal();
      return;
    }
    if (event.key !== "Tab") return;
    const items = [...modal.querySelectorAll("button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])")]
      .filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (!modal.contains(active) || (event.shiftKey && active === first) || (!event.shiftKey && active === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  },

  saveReceivableContact() {
    const oldName = this.sanitizeEntityName(this.editingContactOriginalName || "");
    const newName = this.sanitizeEntityName(document.getElementById("input-contact-name")?.value || "");
    if (!newName) return this.showToast("El nombre del cliente es obligatorio", "error");

    this.renameReceivableContact(oldName || newName, newName);
    this.saveData();
    this.closeModal();
    this.navigate(this.currentView);
    this.showToast("Cliente actualizado");
  },

  saveItem(type) {
    const newItem = { id: Date.now(), date: new Date().toISOString() };

    if (type === "receivables" || type === "payables" || type === "savings") {
      const supportsNotes = type === "receivables" || type === "savings";
      newItem.name = this.sanitizeEntityName(document.getElementById("input-name").value);
      const rawAmount = String(document.getElementById("input-amount").value || "").trim();
      newItem.desc = document.getElementById("input-desc").value;
      const numAmount = rawAmount === "" ? null : Number(rawAmount);
      const isNote = supportsNotes && (numAmount === null || numAmount === 0);

      if (!newItem.name) return this.showToast("El nombre es obligatorio", "error");
      if (isNote) {
        if (!newItem.desc.trim()) return this.showToast("Escribe una descripción para la nota o un monto", "error");
        newItem.amount = "";
        newItem.isNote = true;
      } else {
        if (rawAmount === "" || Number.isNaN(numAmount)) return this.showToast("Nombre y monto requeridos", "error");
        newItem.amount = rawAmount;
        if (supportsNotes) newItem.isNote = false;
      }
    } else if (type === "classes") {
      newItem.student = this.sanitizeEntityName(document.getElementById("input-student").value);
      newItem.hours = document.getElementById("input-hours").value;
      newItem.desc = document.getElementById("input-desc").value;
      if (!newItem.student || newItem.hours === "") return this.showToast("Estudiante y horas requeridos", "error");
    } else if (type === "memberships") {
      newItem.name = this.sanitizeEntityName(document.getElementById("input-name").value);
      newItem.cost = document.getElementById("input-cost").value;
      newItem.desc = document.getElementById("input-desc").value;
      newItem.nextPayment = document.getElementById("input-date").value;
      const activeBox = document.getElementById("input-active");
      newItem.active = activeBox
        ? Boolean(activeBox.checked)
        : this.editingIndex != null
          ? this.data.memberships[this.editingIndex].active !== false
          : true;
      if (!newItem.name || newItem.cost === "") return this.showToast("Nombre y costo requeridos", "error");
    }

    if (this.editingIndex != null) {
      const previousItem = this.data[type][this.editingIndex];
      newItem.id = previousItem.id;
      newItem.date = previousItem.date;
      this.data[type][this.editingIndex] = newItem;
      if (type === "receivables") this.renameReceivableContact(previousItem.name, newItem.name);
      this.showToast("Registro actualizado");
      this.editingIndex = null;
    } else {
      this.data[type].push(newItem);
      if (type === "receivables") this.upsertReceivableContact(newItem.name);
      this.showToast(newItem.isNote ? "Nota guardada" : "Registro guardado correctamente");
    }

    this.saveData();
    this.closeModal();
    this.navigate(this.currentView);
  },

  editItem(type, index) {
    this.editingIndex = index;
    this.openModal(type, "", { isEditing: true });
    const item = this.data[type][index];
    document.getElementById("modal-title").textContent = type === "memberships" ? "Editar membresía" : "Editar registro";

    setTimeout(() => {
      if (document.getElementById("input-name")) document.getElementById("input-name").value = item.name || item.student || "";
      if (document.getElementById("input-amount")) document.getElementById("input-amount").value = item.isNote ? "" : (item.amount ?? "");
      if (document.getElementById("input-hours")) document.getElementById("input-hours").value = item.hours ?? "";
      if (document.getElementById("input-cost")) document.getElementById("input-cost").value = item.cost ?? "";
      if (document.getElementById("input-desc")) document.getElementById("input-desc").value = item.desc || "";
      if (document.getElementById("input-student")) document.getElementById("input-student").value = item.student || "";
      if (document.getElementById("input-date") && item.nextPayment) document.getElementById("input-date").value = item.nextPayment;
      if (document.getElementById("input-active")) document.getElementById("input-active").checked = item.active !== false;
    }, 30);
  },

  openConfirmModal(title, message, onConfirm, options = {}) {
    const modal = document.getElementById("confirm-modal");
    const content = document.getElementById("confirm-modal-content");
    const confirmBtn = document.getElementById("confirm-delete-btn");
    const iconEl = document.getElementById("confirm-icon");

    document.getElementById("confirm-title").textContent = title;
    document.getElementById("confirm-message").textContent = message;
    if (iconEl) iconEl.className = `fa-solid ${options.icon || "fa-fire"} text-xl`;
    this.setConfirmButtonVariant("danger", options.label || "Eliminar");
    confirmBtn.onclick = () => {
      confirmBtn.onclick = null;
      onConfirm();
    };

    this.rememberFocus(modal);
    modal.classList.remove("hidden");
    requestAnimationFrame(() => {
      content.classList.remove("scale-95", "opacity-0");
      content.classList.add("scale-100", "opacity-100");
      document.getElementById("confirm-cancel-btn")?.focus();
    });
  },

  deleteItem(type, index) {
    this.openConfirmModal(
      "¿Quitar este registro?",
      "Esta acción eliminará el movimiento permanentemente.",
      () => this.executeDelete(type, index),
      { icon: "fa-xmark", label: "Quitar" }
    );
  },

  confirmDeleteGroup(type, name) {
    if (type === "receivables") {
      this.openConfirmModal(
        `¿Borrar deuda de ${name}?`,
        "Se eliminarán solo los movimientos de deuda. El cliente quedará guardado en $0,00.",
        () => this.executeDeleteGroup(type, name),
        { icon: "fa-fire", label: "Borrar deuda" }
      );
    } else {
      this.openConfirmModal(
        `¿Limpiar historial de ${name}?`,
        `Se borrarán todos los registros de ${name}. Esta acción no se puede deshacer.`,
        () => this.executeDeleteGroup(type, name),
        { icon: "fa-fire", label: "Limpiar" }
      );
    }
  },

  confirmDeleteReceivableContact(name) {
    this.openConfirmModal(
      `¿Eliminar cliente ${name}?`,
      "Se eliminará la persona y su contacto guardado. Esta acción no se puede deshacer.",
      () => this.executeDeleteReceivableContact(name),
      { icon: "fa-user-xmark", label: "Eliminar cliente" }
    );
  },

  executeDeleteGroup(type, name) {
    this.data[type] = this.data[type].filter((item) => (item.name || item.student || "Desconocido") !== name);
    this.saveData();
    this.closeConfirmModal();
    this.navigate(this.currentView);
    this.showToast(type === "receivables" ? `Deuda de ${name} eliminada` : `Historial de ${name} eliminado`);
  },

  executeDeleteReceivableContact(name) {
    const hasDebt = this.data.receivables.some((item) => (item.name || "Desconocido") === name && !item.isNote);
    if (hasDebt) {
      this.closeConfirmModal();
      this.showToast(`No se puede borrar ${name} porque todavía tiene registros`, "error");
      return;
    }
    this.data.receivableContacts = (this.data.receivableContacts || []).filter((c) => c.name !== name);
    this.data.receivables = this.data.receivables.filter((item) => (item.name || "Desconocido") !== name);
    this.saveData();
    this.closeConfirmModal();
    this.navigate(this.currentView);
    this.showToast(`Cliente ${name} eliminado`);
  },

  setConfirmButtonVariant(variant = "danger", label = "Eliminar", disabled = false) {
    const confirmBtn = document.getElementById("confirm-delete-btn");
    if (!confirmBtn) return;
    confirmBtn.disabled = disabled;
    confirmBtn.textContent = label;
    confirmBtn.className = variant === "success" ? "btn-primary" : "btn-danger";
  },

  resetConfirmModalState() {
    const modal = document.getElementById("confirm-modal");
    const confirmBtn = document.getElementById("confirm-delete-btn");
    if (!modal || !confirmBtn) return;
    document.getElementById("confirm-title").textContent = "¿Estás seguro?";
    document.getElementById("confirm-message").textContent = "Esta acción eliminará el registro permanentemente.";
    this.setConfirmButtonVariant("danger", "Eliminar");
    confirmBtn.onclick = null;
  },

  closeConfirmModal() {
    const modal = document.getElementById("confirm-modal");
    const content = document.getElementById("confirm-modal-content");
    document.getElementById("confirm-delete-btn").onclick = null;
    content.classList.remove("scale-100", "opacity-100");
    content.classList.add("scale-95", "opacity-0");
    this.restoreFocus(modal);
    setTimeout(() => {
      modal.classList.add("hidden");
      this.resetConfirmModalState();
    }, 200);
  },

  copyGroupDetails(name, type) {
    const text = this.buildGroupDetailsText(name, type);
    if (!text) {
      this.showToast("No hay deuda pendiente para copiar", "error");
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => this.showToast("Reporte copiado al portapapeles"),
      (err) => {
        console.error(err);
        this.showToast("Error al copiar", "error");
      }
    );
  },

  executeDelete(type, index) {
    const item = this.data[type][index];
    let cleanId = null;
    if (item) {
      const name = item.name || item.student || "Desconocido";
      cleanId = this.groupDomId(name);
    }
    this.data[type].splice(index, 1);
    this.saveData();
    if (cleanId) {
      this.currentAccordionState = this.currentAccordionState || {};
      this.currentAccordionState[cleanId] = true;
    }
    this.closeConfirmModal();
    this.navigate(this.currentView);
    this.showToast("Registro eliminado");
  },

  // --- UTILS ---
  formatMoney(amount) {
    if (this.reportFormatter && typeof this.reportFormatter.formatMoney === "function") {
      return this.reportFormatter.formatMoney(amount);
    }
    const num = Number(amount || 0);
    const safe = Math.abs(num) < 0.0005 ? 0 : num;
    const sign = safe < 0 ? "-" : "";
    const [intPart, decPart] = Math.abs(safe).toFixed(2).split(".");
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${sign}$${grouped},${decPart}`;
  },

  formatHours(hours) {
    if (this.reportFormatter && typeof this.reportFormatter.formatHours === "function") {
      return this.reportFormatter.formatHours(hours);
    }
    const num = Number(hours || 0);
    const safe = Math.abs(num) < 0.0005 ? 0 : num;
    const str = Number.isInteger(safe) ? String(safe) : safe.toFixed(1).replace(".", ",");
    return `${str} h`;
  },

  formatShortDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("es-EC", { day: "numeric", month: "short" });
  },

  formatTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" });
  },

  buildGroupDetailsText(name, type) {
    const items = (this.data[type] || []).filter((i) => (i.name || i.student) === name && !i.isNote);
    if (!items.length || !this.reportFormatter || typeof this.reportFormatter.buildGroupReportMessage !== "function") {
      return "";
    }
    return this.reportFormatter.buildGroupReportMessage(name, type, items, { locale: "es-EC" });
  },

  saveInlineItem(type, name, cleanId) {
    const meta = this.getSectionMeta(type);
    const stateKey = `${type}:${name}`;
    const descInput = document.getElementById(`inline-desc-${cleanId}`);
    const amountInput = document.getElementById(`inline-amount-${cleanId}`);

    const desc = (descInput?.value || "").trim();
    const rawAmount = (amountInput?.value || "").trim();
    const numAmount = rawAmount === "" ? null : Number(rawAmount);
    const noteModeActive = Boolean(this.inlineNoteMode && this.inlineNoteMode[stateKey]);

    // En Por Cobrar y Ahorros: botón Nota, monto vacío con texto, o valor "0" se guarda automáticamente como nota.
    const isNote = meta.supportsNotes && (noteModeActive || numAmount === null || numAmount === 0);

    if (isNote) {
      if (!desc) return this.showToast("Escribe el texto de la nota", "error");
    } else if (rawAmount === "" || Number.isNaN(numAmount)) {
      return this.showToast(meta.supportsNotes ? "Digita un monto o una nota" : "Digita un monto válido", "error");
    }

    const newItem = {
      id: Date.now(),
      desc,
      date: new Date().toISOString(),
    };

    if (type === "classes") {
      newItem.student = name;
      newItem.hours = rawAmount;
    } else {
      newItem.name = name;
      if (isNote) {
        newItem.amount = "";
        newItem.isNote = true;
      } else {
        newItem.amount = rawAmount;
        if (meta.supportsNotes) newItem.isNote = false;
      }
      if (type === "receivables") this.upsertReceivableContact(name);
    }

    this.data[type].push(newItem);
    this.saveData();

    if (this.inlineNoteMode) this.inlineNoteMode[stateKey] = false;
    this.currentAccordionState = this.currentAccordionState || {};
    this.currentAccordionState[cleanId] = true;

    this.navigate(this.currentView);
    this.showToast(isNote ? "Nota agregada" : numAmount < 0 ? "Abono registrado" : "Agregado correctamente");
  },

  showToast(msg, type = "success", duration = 3000) {
    const toast = document.getElementById("toast");
    const toastMsg = document.getElementById("toast-message");
    const icon = document.getElementById("toast-icon");
    if (!toast || !toastMsg) return;
    toastMsg.textContent = msg;
    if (icon) {
      icon.className =
        type === "error"
          ? "fa-solid fa-circle-exclamation amt-neg"
          : type === "reminder"
            ? "fa-solid fa-bell amt-accent"
            : "fa-solid fa-circle-check amt-pos";
    }
    toast.classList.remove("translate-y-20", "opacity-0");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.add("translate-y-20", "opacity-0");
    }, duration);
  },

  updateSearch(type, value) {
    this.searchState = this.searchState || {};
    this.searchState[type] = value;
    const listEl = document.getElementById("voucher-list");
    if (listEl) {
      listEl.innerHTML = this.buildVoucherListHtml(type, this.getSectionMeta(type));
      this.drawVisibleReceiptCanvases(listEl);
    } else {
      this.navigate(this.currentView);
    }
  },

  loadTheme() {
    const savedThemeIndex = parseInt(localStorage.getItem("themeIndex"), 10);
    this.currentThemeIndex = this.themes[savedThemeIndex] ? savedThemeIndex : 0;
    this.applyTheme();
  },

  applyTheme() {
    const theme = this.themes[this.currentThemeIndex];
    document.documentElement.setAttribute("data-theme", theme.id);
    const themeColor = getComputedStyle(document.documentElement).getPropertyValue("--theme-bg-900").trim();
    if (themeColor) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColor);
    const themeNameEl = document.getElementById("current-theme-name");
    if (themeNameEl) themeNameEl.textContent = theme.name;
    const swatchEl = document.getElementById("current-theme-swatch");
    if (swatchEl) swatchEl.setAttribute("data-theme", theme.id);
    this.themes.forEach((_, i) => {
      const opt = document.getElementById(`theme-opt-${i}`);
      if (opt) opt.classList.toggle("is-current", i === this.currentThemeIndex);
    });
  },

  setTheme(index) {
    this.currentThemeIndex = index;
    localStorage.setItem("themeIndex", this.currentThemeIndex);
    this.applyTheme();
    this.showToast(`Tema: ${this.themes[index].name}`);
  },

  cycleTheme() {
    this.setTheme((this.currentThemeIndex + 1) % this.themes.length);
  },
};

window.app = app;
