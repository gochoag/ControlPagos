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
  _reminderShown: false,
  showAllPeople: false,

  // Secciones que se registran en la hoja: [título, pestaña]
  captureSections: {
    receivables: ["Registrar lo que me deben", "Me deben"],
    payables: ["Registrar lo que debo", "Debo"],
    classes: ["Registrar horas de clase", "Clase"],
    savings: ["Registrar ahorro", "Ahorro"],
  },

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
    this.showToast(next ? "Recordatorios activados" : "Recordatorios pausados");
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
      this.showToast(`Aviso activado para ${mem.name}`);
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

  // Texto completo para la tarjeta; null si falta la fecha.
  getMembershipCardDue(mem) {
    if (mem.active === false) return { text: "Inactiva", cls: "due-tag--normal" };
    const diff = this.daysUntilDate(mem.nextPayment);
    if (diff === null) return null;
    const date = this.formatShortDate(`${mem.nextPayment}T00:00:00`);
    if (diff < 0) return { text: `Venció el ${date}, hace ${-diff} ${diff === -1 ? "día" : "días"}`, cls: "due-tag--overdue" };
    if (diff === 0) return { text: "Vence hoy", cls: "due-tag--soon" };
    if (diff === 1) return { text: `Vence mañana, ${date}`, cls: "due-tag--soon" };
    return { text: `Vence el ${date}, en ${diff} días`, cls: diff <= 5 ? "due-tag--soon" : "due-tag--normal" };
  },

  getDueSoonMemberships() {
    if (!this.areMembershipAlertsEnabled()) return [];
    return (this.data.memberships || [])
      .filter((m) => m.active !== false && m.nextPayment && !this.isMembershipAlertMuted(m))
      .map((m) => ({ mem: m, diff: this.daysUntilDate(m.nextPayment) }))
      .filter(({ diff }) => diff !== null && diff <= 1)
      .sort((a, b) => a.diff - b.diff);
  },

  // Al ingresar a la app muestra una sola vez el aviso de membresías próximas a vencer (mañana, hoy o vencidas).
  checkMembershipRemindersOnEntry() {
    if (this._reminderShown) return false;
    const due = this.getDueSoonMemberships();
    if (!due.length) return false;
    this._reminderShown = true;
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
    const countNonZero = (type) =>
      Object.values(this.getGroupedCollection(type)).filter((g) => Math.abs(g.total) > 0.005).length;
    const recCount = countNonZero("receivables");
    const payCount = countNonZero("payables");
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

  // Saldos negativos: personas que pagaron de más.
  getOverpaidPeople(type) {
    return Object.entries(this.getGroupedCollection(type))
      .filter(([, group]) => group.total < -0.005)
      .map(([name, group]) => ({ name, total: group.total }))
      .sort((a, b) => a.total - b.total);
  },

  // Personas con el movimiento más reciente primero.
  getRecentPeople(type) {
    const last = (group) => group.items.reduce((max, item) => (String(item.date) > max ? String(item.date) : max), "");
    return Object.entries(this.getGroupedCollection(type))
      .sort(([, a], [, b]) => last(b).localeCompare(last(a)))
      .map(([name, group]) => ({ name, total: group.total }));
  },

  formatValue(type, value) {
    return type === "classes" ? this.formatHours(value) : this.formatMoney(value);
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

    const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
    const people = (count) => plural(count, "persona", "personas");

    const totalHours = sum(this.data.classes, "hours");
    const students = this.getPendingPeople("classes").length;
    const totalSavings = sum(this.data.savings, "amount");
    const savers = this.getPendingPeople("savings").length;
    const activeMemberships = [...(this.data.memberships || [])]
      .filter((m) => m.active !== false)
      .sort((a, b) => String(a.nextPayment || "9").localeCompare(String(b.nextPayment || "9")));
    const nextMem = activeMemberships.find((m) => Boolean(m.nextPayment)) || null;
    const alertsOn = this.areMembershipAlertsEnabled();

    // Cada renglón se lee como frase: "Casa te debe $230,00". Sin signos ni totales repetidos.
    const rowsOf = (list, type, label, tone) => list.map((person) => ({ ...person, type, label, tone }));
    const accountGroups = [
      rowsOf(this.getPendingPeople("receivables"), "receivables", "te debe", "amt-pos"),
      rowsOf(this.getPendingPeople("payables"), "payables", "le debes", "amt-neg"),
      [
        ...rowsOf(this.getOverpaidPeople("receivables"), "receivables", "pagó de más", "is-over"),
        ...rowsOf(this.getOverpaidPeople("payables"), "payables", "le pagaste de más", "is-over"),
      ],
    ];
    const accountCount = accountGroups.flat().length;
    const hasMoreAccounts = accountGroups.some((group) => group.length > 5);
    const copyLabel = `<i class="fa-regular fa-copy" aria-hidden="true"></i><span>Copiar</span>`;

    const renderAccountRow = ({ name, total: amount, type, label, tone }, startsGroup) => {
      const safeName = this.escapeHtml(name);
      const jsName = this.escapeHtml(JSON.stringify(name));
      return `
        <li class="way-row acc-row ${startsGroup ? "acc-row--first" : ""}">
          <button type="button" onclick="app.jumpToPerson('${type}', ${jsName})" class="way-row-main">
            <span class="acc-who"><span class="way-row-name" title="${safeName}">${safeName}</span><span class="acc-label">${label}</span></span>
            <span class="way-row-val tabular ${tone}">${this.formatMoney(Math.abs(amount))}</span>
          </button>
          ${type === "receivables"
            ? `<button type="button" onclick="app.copyGroupDetails(${jsName}, '${type}')" class="copy-mini" aria-label="Copiar reporte de ${safeName}" title="Copiar reporte para WhatsApp">${copyLabel}</button>`
            : `<span class="copy-mini acc-gap" aria-hidden="true">${copyLabel}</span>`}
        </li>`;
    };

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

            <section aria-labelledby="accounts-title">
              <div class="way-section-head"><h2 id="accounts-title" class="way-section-title">Cuentas pendientes</h2></div>
              ${accountCount ? `
                <ul class="way-list">
                  ${accountGroups.map((group, groupIndex) =>
                    (this.showAllPeople ? group : group.slice(0, 5))
                      .map((person, index) => renderAccountRow(person, groupIndex > 0 && index === 0)).join("")
                  ).join("")}
                </ul>
              ` : `<p class="acc-empty">Nadie te debe y no debes nada.</p>`}
              ${hasMoreAccounts ? `
                <button type="button" id="accounts-toggle" onclick="app.toggleAllPeople()" class="link-btn" aria-expanded="${this.showAllPeople}">${this.showAllPeople ? "Ver menos" : `Ver las ${accountCount} personas`}</button>
              ` : ""}
            </section>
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

  toggleAllPeople() {
    this.showAllPeople = !this.showAllPeople;
    this.renderDashboard(document.getElementById("main-view"));
    document.getElementById("accounts-toggle")?.focus({ preventScroll: true });
  },

  jumpToPerson(type, name) {
    const cleanId = this.groupDomId(name);
    this.currentAccordionState = this.currentAccordionState || {};
    this.currentAccordionState[cleanId] = true;
    this.navigate(type);
  },

  getSectionMeta(type) {
    const map = {
      receivables: { owedText: "Te deben", creditText: "que pagaron de más", creditMeta: "pagó de más", supportsNotes: true, supportsContacts: true, positiveClass: "amt-pos", totalClass: "amt-pos", clearTitle: "Borrar deuda pendiente", personLabel: "cliente" },
      payables: { owedText: "Debes", creditText: "que pagaste de más", creditMeta: "le pagaste de más", supportsNotes: false, supportsContacts: false, positiveClass: "amt-zero", totalClass: "amt-neg", clearTitle: "Limpiar historial de deuda", personLabel: "persona" },
      classes: { owedText: "Por cobrar", creditText: "pagadas por adelantado", creditMeta: "pagó por adelantado", supportsNotes: false, supportsContacts: false, positiveClass: "amt-accent", totalClass: "amt-accent", clearTitle: "Limpiar horas pendientes", personLabel: "alumno" },
      savings: { owedText: "Guardado", creditText: "en negativo", creditMeta: "en negativo", supportsNotes: true, supportsContacts: false, positiveClass: "amt-accent", totalClass: "amt-accent", clearTitle: "Limpiar movimientos de ahorro", personLabel: "persona" },
    };
    return map[type] || map.receivables;
  },

  // Orden de saldos: 1) positivos de mayor a menor, 2) negativos de mayor magnitud a menor, 3) ceros al fondo (A-Z).
  compareBalanceEntries([nameA, groupA], [nameB, groupB]) {
    const bucket = (total) => (total > 0.005 ? 0 : total < -0.005 ? 1 : 2);
    const bA = bucket(groupA.total);
    const bB = bucket(groupB.total);
    if (bA !== bB) return bA - bB;
    if (bA === 0) {
      const diff = groupB.total - groupA.total;
      if (Math.abs(diff) > 0.0005) return diff;
    } else if (bA === 1) {
      const diff = Math.abs(groupB.total) - Math.abs(groupA.total);
      if (Math.abs(diff) > 0.0005) return diff;
    }
    return nameA.localeCompare(nameB, "es", { sensitivity: "base" });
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
      entries.sort(([a], [b]) => a.localeCompare(b, "es", { sensitivity: "base" }));
    } else {
      entries.sort((a, b) => this.compareBalanceEntries(a, b));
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
    const balances = Object.values(this.getGroupedCollection(type)).map((group) => group.total);
    const credit = balances.reduce((sum, value) => (value < -0.005 ? sum - value : sum), 0);
    const currentFilter = (this.filterState && this.filterState[type]) || "all";
    const currentSort = (this.sortState && this.sortState[type]) || "amount";
    const filterButtons = [
      ["all", "Todos"],
      ["pending", "Con saldo"],
      ...(meta.supportsNotes ? [["notes", "Con notas"]] : []),
    ];

    container.innerHTML = `
      <div class="ledger-shell">
        <div class="ledger-header ledger-header--list">
          <div class="ledger-title-wrap">
            <h1 class="ledger-title">${this.escapeHtml(title)}</h1>
            <span class="ledger-total tabular ${totalColor}">${type === "classes" ? this.formatHours(total) : this.formatMoney(total)}</span>
          </div>
          <button type="button" onclick="app.openModal('${type}')" class="add-record-btn btn-primary">
            <i class="fa-solid fa-plus" aria-hidden="true"></i>
            <span>Agregar nuevo</span>
          </button>
          ${credit ? `<p class="ledger-split tabular">${meta.owedText} ${this.formatValue(type, total + credit)}, menos ${this.formatValue(type, credit)} ${meta.creditText}</p>` : ""}
        </div>

        <div class="ledger-controls">
          <div class="search-wrap">
            <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            <input
              type="search"
              oninput="app.updateSearch('${type}', this.value)"
              value="${this.escapeHtml((this.searchState && this.searchState[type]) || "")}"
              class="input-field"
              placeholder="Nombre o detalle"
              aria-label="Buscar por nombre o descripción"
              autocomplete="off"
            />
          </div>
          ${filterButtons.map(([id, label]) => `
            <button type="button" onclick="app.setListFilter('${type}', '${id}')" class="chip ${currentFilter === id ? "is-active" : ""}">${label}</button>
          `).join("")}
          <button type="button" onclick="app.toggleListSort('${type}')" class="chip chip-sort">
            <i class="fa-solid fa-arrow-down-wide-short mr-1" aria-hidden="true"></i>${currentSort === "alpha" ? "A–Z" : "Mayor saldo"}
          </button>
        </div>

        <div class="voucher-list" id="voucher-list">
          ${this.buildVoucherListHtml(type, meta)}
        </div>
      </div>
    `;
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
      const groupAmtCls = group.total < -0.005 ? "amt-neg" : settled ? "amt-zero" : meta.totalClass;

      // Orden cronológico por fecha
      const orderedItems = [...group.items].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

      const deleteAction = type === "receivables"
        ? (hasDebt ? `app.confirmDeleteGroup('${type}', ${jsKey})` : `app.confirmDeleteReceivableContact(${jsKey})`)
        : `app.confirmDeleteGroup('${type}', ${jsKey})`;
      const deleteTitle = hasDebt ? meta.clearTitle : `Eliminar ${meta.personLabel}`;
      const deleteIcon = hasDebt ? "fa-solid fa-fire" : "fa-solid fa-user-xmark";
      const deleteBtnClass = hasDebt ? "icon-btn--warn" : "icon-btn--danger";
      const deleteText = !hasDebt ? deleteTitle : type === "receivables" ? "Borrar deuda" : "Limpiar historial";

      const inlineFormClass = !meta.supportsNotes
        ? "inline-entry no-notes"
        : noteOn
          ? "inline-entry is-note-mode"
          : "inline-entry";

      return `
        <section class="voucher-group ${isOpen ? "is-open" : ""} ${settled ? "is-settled" : ""}">
          <div class="group-header">
            <button type="button" onclick="app.toggleAccordion('${cleanId}')" class="voucher-head-trigger" aria-expanded="${isOpen}">
              <i id="icon-${cleanId}" class="fa-solid fa-chevron-right voucher-chevron" aria-hidden="true"></i>
              <span class="voucher-identity">
                <span class="voucher-name" title="${safeKey}">${safeKey}</span>
                <span class="voucher-meta">${plural(group.debtCount, "movimiento", "movimientos")}${group.noteCount ? ` · ${plural(group.noteCount, "nota", "notas")}` : ""}${settled ? " · Al día" : ""}${group.total < -0.005 ? ` · ${meta.creditMeta}` : ""}</span>
              </span>
              <span class="voucher-amount tabular ${groupAmtCls}">${type === "classes" ? this.formatHours(group.total) : this.formatMoney(group.total)}</span>
            </button>

            <div class="group-tools">
              <button type="button" onclick="app.copyGroupDetails(${jsKey}, '${type}')" class="group-copy icon-btn icon-btn--accent" ${hasDebt ? "" : "disabled"} title="${hasDebt ? "Copiar reporte para WhatsApp" : "No hay saldo pendiente para copiar"}" aria-label="Copiar reporte de ${safeKey}">
                <i class="fa-regular fa-copy" aria-hidden="true"></i>
              </button>
              <span class="group-tools-more">
                ${hasDebt ? `
                  <button type="button" onclick="app.openReceiptModal('${type}', ${jsKey})" class="icon-btn icon-btn--accent" title="Recibo en imagen PNG" aria-label="Ver recibo PNG de ${safeKey}">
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
              </span>
            </div>
          </div>

          <div id="body-${cleanId}" class="voucher-drawer ${isOpen ? "" : "hidden"}">
            <!-- Celular y tablet: se registra en la hoja y las acciones llevan nombre. -->
            <button type="button" onclick="app.openCapture('${type}', { name: ${jsKey} })" class="btn-primary drawer-add"><i class="fa-solid fa-plus" aria-hidden="true"></i>Registrar</button>
            <div class="drawer-actions">
              ${hasDebt ? `<button type="button" onclick="app.openReceiptModal('${type}', ${jsKey})" class="btn-ghost"><i class="fa-regular fa-image" aria-hidden="true"></i>Recibo</button>` : ""}
              ${meta.supportsContacts ? `<button type="button" onclick="app.openReceivableContactModal(${jsKey})" class="btn-ghost"><i class="fa-solid fa-user-pen" aria-hidden="true"></i>Editar cliente</button>` : ""}
              <button type="button" onclick="${deleteAction}" class="drawer-delete btn-ghost"><i class="${deleteIcon}" aria-hidden="true"></i>${deleteText}</button>
            </div>
            <!-- Arriba: con muchos registros, registrar uno nuevo no exige bajar hasta el final. -->
            <div class="inline-capture-box">
              <span class="sr-only">Agregar nuevo registro a ${safeKey}</span>
              <div class="${inlineFormClass}">
                ${!noteOn ? `
                  <input
                    type="number"
                    step="${type === "classes" ? "0.5" : "0.01"}"
                    id="inline-amount-${cleanId}"
                    oninput="app.updateInlineHint('${cleanId}', '${type}', ${jsKey})"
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
              <p id="inline-hint-${cleanId}" aria-live="polite" class="inline-hint ${noteOn ? "inline-hint--note" : ""}">${noteOn ? "Modo nota: no suma al saldo." : ""}</p>
            </div>

            <div class="ledger-entries">
              ${orderedItems.length === 0 ? `
                <p class="mt-4 mb-2 text-sm text-gray-400">Sin movimientos pendientes.</p>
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
          </div>
        </section>
      `;
    }).join("");
  },

  openReceiptModal(type, name) {
    const group = this.getGroupedCollection(type)[name];
    if (!group || !group.debtCount || !this.receiptImage) {
      this.showToast("No hay movimientos para generar el recibo", "error");
      return;
    }
    const modal = document.getElementById("receipt-modal");
    const content = document.getElementById("receipt-modal-content");
    const list = document.getElementById("receipt-pages");
    const copyBtn = document.getElementById("receipt-copy-btn");
    const shareBtn = document.getElementById("receipt-share-btn");
    if (!modal || !list) return;

    const pages = this.receiptImage.buildReceiptPages(name, type, group.items);
    const many = pages.length > 1;
    const canShare = this.receiptImage.canShareImages();
    document.getElementById("receipt-modal-title").textContent = `Recibo · ${name}`;

    list.replaceChildren(...pages.map((canvas, i) => {
      const page = document.createElement("div");
      page.className = "receipt-page";
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", many ? `Recibo de ${name}, imagen ${i + 1} de ${pages.length}` : `Recibo de ${name}`);
      if (many) {
        page.innerHTML = `<div class="receipt-page-bar"><span>Imagen ${i + 1} de ${pages.length}</span><button type="button" class="btn-ghost" aria-label="Copiar imagen ${i + 1}"><i class="fa-regular fa-copy" aria-hidden="true"></i>Copiar</button></div>`;
        page.querySelector("button").onclick = (event) => this.copyReceiptImage(canvas, name, event.currentTarget, i + 1);
      }
      page.append(canvas);
      return page;
    }));

    // Con varias imágenes se copia una a una: el portapapeles solo guarda la última.
    const copyFirst = !canShare && !many;
    copyBtn.className = copyFirst ? "btn-primary" : "btn-secondary";
    copyBtn.style.display = many ? "none" : "";
    copyBtn.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i>Copiar imagen';
    copyBtn.onclick = () => this.copyReceiptImage(pages[0], name, copyBtn);
    shareBtn.className = copyFirst ? "btn-secondary" : "btn-primary";
    shareBtn.innerHTML = `<i class="fa-solid ${canShare ? "fa-share-nodes" : "fa-download"}" aria-hidden="true"></i>${canShare ? "Compartir" : "Descargar"}${many ? ` ${pages.length} imágenes` : canShare ? " imagen" : ""}`;
    shareBtn.onclick = () => this.shareReceiptPages(pages, name, type);

    this.rememberFocus(modal);
    clearTimeout(this._closeReceiptTimer);
    modal.classList.remove("hidden");
    list.parentElement.scrollTop = 0;
    requestAnimationFrame(() => {
      content?.classList.remove("scale-95", "opacity-0");
      content?.classList.add("scale-100", "opacity-100");
      (copyFirst ? copyBtn : shareBtn).focus();
    });
  },

  closeReceiptModal() {
    const modal = document.getElementById("receipt-modal");
    const content = document.getElementById("receipt-modal-content");
    if (!modal) return;
    content?.classList.remove("scale-100", "opacity-100");
    content?.classList.add("scale-95", "opacity-0");
    this.restoreFocus(modal);
    clearTimeout(this._closeReceiptTimer);
    this._closeReceiptTimer = setTimeout(() => modal.classList.add("hidden"), 180);
  },

  async copyReceiptImage(canvas, name, button, number) {
    try {
      await this.receiptImage.copyCanvasImage(canvas, name, number);
      button.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i>Copiada';
      button.classList.add("is-copied");
      this.showToast("Imagen copiada");
    } catch (err) {
      console.error(err);
      this.showToast(`No se pudo copiar la imagen. Usa «${this.receiptImage.canShareImages() ? "Compartir" : "Descargar"}»`, "error");
    }
  },

  async shareReceiptPages(pages, name, type) {
    if (this._sharingReceipt) return; // doble toque
    this._sharingReceipt = true;
    try {
      // Pie de foto: persona y total, las dos primeras líneas del texto.
      const caption = this.buildGroupDetailsText(name, type).split("\n").slice(0, 2).join("\n");
      const result = await this.receiptImage.shareOrDownloadPages(pages, name, caption);
      if (result === "downloaded") {
        this.showToast(pages.length > 1 ? `${pages.length} imágenes descargadas` : "Imagen descargada");
      }
    } catch (err) {
      console.error(err);
      this.showToast("No se pudo exportar la imagen del recibo", "error");
    } finally {
      this._sharingReceipt = false;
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

  // Cómo queda el saldo si se guarda ese monto. El signo decide: 40 es deuda, -40 es abono y 0 es nota.
  describeResult(type, name, raw, previous = 0) {
    const value = raw === "" ? null : Number(raw);
    if (value === null || Number.isNaN(value)) return { text: "", tone: "" };
    if (value === 0 && this.getSectionMeta(type).supportsNotes) return { text: "Se guarda como nota: no cambia el saldo.", tone: "note" };
    const current = this.getGroupedCollection(type)[name]?.total || 0;
    const minus = value < 0 ? (type === "savings" ? "Retiro. " : "Abono. ") : "";
    return {
      text: `${minus}${name ? `${name} queda` : "Queda"} en ${this.formatValue(type, current - previous + value)}`,
      tone: minus ? "abono" : "",
    };
  },

  updateInlineHint(cleanId, type, name) {
    const input = document.getElementById(`inline-amount-${cleanId}`);
    const hint = document.getElementById(`inline-hint-${cleanId}`);
    if (!input || !hint) return;
    const { text, tone } = this.describeResult(type, name, input.value.trim());
    hint.className = tone === "note" ? "inline-hint inline-hint--note" : tone === "abono" ? "inline-hint inline-hint--abono" : "inline-hint";
    hint.textContent = text;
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
    const activeList = all.filter((m) => m.active !== false);
    const activeTotal = activeList.reduce((sum, m) => sum + Number(m.cost || 0), 0);
    const alertsOn = this.areMembershipAlertsEnabled();
    // Activas por fecha de pago; sin fecha y luego inactivas al final.
    const order = (m) => `${m.active === false ? 1 : 0}${m.nextPayment || "9"}`;
    const filtered = all
      .filter((m) => currentFilter === "all" || (currentFilter === "active") === (m.active !== false))
      .sort((a, b) => order(a).localeCompare(order(b)));

    container.innerHTML = `
      <div class="ledger-shell">
        <div class="ledger-header">
          <div class="ledger-title-wrap ledger-title-wrap--stacked">
            <h1 class="ledger-title">Membresías</h1>
            <span class="ledger-total tabular amt-zero">${this.formatMoney(activeTotal)}</span>
            <span class="ledger-total-note">al mes en ${activeList.length} ${activeList.length === 1 ? "activa" : "activas"}</span>
          </div>
          <button type="button" onclick="app.openModal('memberships')" class="add-record-btn btn-primary">
            <i class="fa-solid fa-plus" aria-hidden="true"></i>
            <span>Agregar</span>
          </button>
        </div>

        <div class="ledger-controls mem-controls">
          <div class="mem-filters">
            ${[["all", "Todas"], ["active", "Activas"], ["inactive", "Inactivas"]].map(([id, label]) => `
              <button type="button" onclick="app.setListFilter('memberships', '${id}')" class="chip ${currentFilter === id ? "is-active" : ""}" aria-pressed="${currentFilter === id}">${label}</button>
            `).join("")}
          </div>
          <button type="button" role="switch" aria-checked="${alertsOn}" onclick="app.toggleMembershipAlerts()" class="mem-switch">
            <span>Avisarme al abrir la app, 1 día antes</span><span class="switch-track" aria-hidden="true"></span>
          </button>
        </div>

        ${filtered.length === 0 ? `
          <div class="state-panel">
            <h2 class="text-base font-bold text-white">${all.length ? "Ninguna membresía con este filtro" : "Aún no hay membresías"}</h2>
            <p class="confirm-desc">${all.length ? "Elige Todas para ver la lista completa." : "Agrega un servicio para ver cuánto suman y cuándo se pagan."}</p>
          </div>
        ` : `
          <div class="memberships-grid">
            ${filtered.map((item) => {
              const index = all.indexOf(item);
              const isActive = item.active !== false;
              const safeName = this.escapeHtml(item.name);
              const due = this.getMembershipCardDue(item);
              const bellOn = !this.isMembershipAlertMuted(item);

              return `
                <article class="mem-card ${isActive ? "" : "is-inactive"}">
                  <div class="mem-top">
                    <h2 class="mem-name">${safeName}</h2>
                    <span class="mem-cost tabular">${this.formatMoney(item.cost)}</span>
                  </div>
                  ${item.desc ? `<p class="mem-desc">${this.escapeHtml(item.desc)}</p>` : ""}
                  <div class="mem-line">
                    ${due
                      ? `<span class="due-tag ${due.cls}">${this.escapeHtml(due.text)}</span>`
                      : `<button type="button" onclick="app.editItem('memberships', ${index}); document.getElementById('input-date').focus()" class="link-btn">Poner fecha de pago</button>`}
                    <span class="mem-tools">
                      ${isActive && item.nextPayment && alertsOn ? `
                        <button type="button" onclick="app.toggleMembershipBell(${index})" class="icon-btn ${bellOn ? "is-on" : ""}" aria-pressed="${bellOn}" title="${bellOn ? "Silenciar aviso" : "Activar aviso"}" aria-label="Aviso de ${safeName}">
                          <i class="fa-regular ${bellOn ? "fa-bell" : "fa-bell-slash"}" aria-hidden="true"></i>
                        </button>
                      ` : ""}
                      <button type="button" onclick="app.editItem('memberships', ${index})" class="icon-btn" title="Editar" aria-label="Editar ${safeName}">
                        <i class="fa-solid fa-pen" aria-hidden="true"></i>
                      </button>
                      <button type="button" onclick="app.deleteItem('memberships', ${index})" class="icon-btn icon-btn--danger" title="Eliminar" aria-label="Eliminar ${safeName}">
                        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                      </button>
                    </span>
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

  captureFormHtml(type, isEditing) {
    const isClass = type === "classes";
    // Sin inputmode: en algunos Android el teclado decimal no trae la tecla "-".
    return `
      <div class="cap-person">
        <button type="button" class="cap-picked"><span class="pick-name"></span><span class="cap-balance tabular"></span><span class="cap-change">Cambiar</span></button>
        <input type="text" id="${isClass ? "input-student" : "input-name"}" class="input-field" maxlength="160" autocomplete="off" autocapitalize="words" enterkeyhint="next" placeholder="${isClass ? "Nombre del alumno" : "Nombre"}" aria-label="${isClass ? "Alumno" : "Persona"}" />
        <div class="person-picks" role="group" aria-label="Recientes"></div>
      </div>
      <div class="cap-line">
        <label class="cap-amount"><span aria-hidden="true">${isClass ? "h" : "$"}</span><input type="number" step="${isClass ? "0.5" : "0.01"}" id="${isClass ? "input-hours" : "input-amount"}" enterkeyhint="next" class="input-field tabular" placeholder="${isClass ? "0" : "0,00"}" aria-label="${isClass ? "Horas" : "Monto en dólares"}" aria-describedby="cap-result" /></label>
        <input type="text" id="input-desc" class="input-field" maxlength="160" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" aria-label="Descripción" aria-describedby="cap-result" />
      </div>
      <p id="cap-result" aria-live="polite"></p>
      <div class="cap-foot">
        ${isEditing ? `<button type="button" id="cap-remove" class="btn-ghost amt-neg">Quitar</button>` : ""}
        ${this.getSectionMeta(type).supportsNotes ? `<button type="button" id="cap-note" class="note-chip"><i class="fa-regular fa-note-sticky" aria-hidden="true"></i>Nota</button>` : ""}
        <button type="button" id="cap-save" class="btn-primary">${isEditing ? "Actualizar" : "Guardar"}</button>
      </div>
    `;
  },

  // Hoja única para registrar y editar movimientos.
  // name: persona ya elegida · index: movimiento a editar · targets: pestañas para elegir la sección
  openCapture(type, { name = "", index = null, targets = false } = {}) {
    const editing = index === null ? null : this.data[type][index];
    const currentAmount = editing && !editing.isNote ? Number(editing.amount ?? editing.hours) : 0;
    const draft = {
      type,
      name: editing ? editing.name || editing.student || "" : name,
      note: Boolean(editing?.isNote),
      amount: currentAmount ? String(currentAmount) : "",
      desc: editing?.desc || "",
    };
    const originalName = draft.name;
    draft.picked = Boolean(draft.name);
    this.editingIndex = index;

    const modal = document.getElementById("modal-container");
    const panel = document.getElementById("modal-content");
    const title = document.getElementById("modal-title");
    const tabs = document.getElementById("modal-targets");
    const body = document.getElementById("modal-body");
    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    panel.classList.add("is-capture");
    title.classList.toggle("sr-only", targets);
    tabs.classList.toggle("hidden", !targets);

    const draw = () => {
      const { supportsNotes } = this.getSectionMeta(draft.type);
      const people = this.getRecentPeople(draft.type);
      if (!supportsNotes) draft.note = false;
      title.textContent = editing ? "Editar movimiento" : this.captureSections[draft.type][0];
      tabs.innerHTML = Object.entries(this.captureSections)
        .map(([id, [, label]]) => `<button type="button" data-type="${id}" aria-pressed="${id === draft.type}">${label}</button>`)
        .join("");
      tabs.querySelectorAll("button").forEach((tab) => {
        tab.onclick = () => {
          draft.type = tab.dataset.type;
          draft.picked = draft.picked && Boolean(this.getGroupedCollection(draft.type)[draft.name]);
          draw();
          tabs.querySelector('[aria-pressed="true"]').focus();
        };
      });
      body.innerHTML = this.captureFormHtml(draft.type, Boolean(editing));

      const find = (selector) => body.querySelector(selector);
      const nameInput = find(".cap-person input");
      const amount = find(".cap-amount input");
      const desc = find("#input-desc");
      const result = find("#cap-result");
      const picks = find(".person-picks");
      const noteBtn = find("#cap-note");
      nameInput.value = draft.name;
      amount.value = draft.amount;
      desc.value = draft.desc;

      const paint = () => {
        const group = this.getGroupedCollection(draft.type)[draft.name];
        find(".cap-person").classList.toggle("is-picked", draft.picked);
        find(".cap-picked .pick-name").textContent = draft.name;
        find(".cap-balance").textContent = group ? this.formatValue(draft.type, group.total) : "Nueva persona";
        find(".cap-line").classList.toggle("is-note", draft.note);
        noteBtn?.classList.toggle("is-on", draft.note);
        noteBtn?.setAttribute("aria-pressed", String(draft.note));
        desc.placeholder = draft.note ? "Escribe la nota" : "Descripción";

        const previous = draft.name === originalName ? currentAmount : 0;
        const { text, tone } = draft.note
          ? { text: "Nota. No cambia el saldo", tone: "note" }
          : this.describeResult(draft.type, draft.name, draft.amount, previous);
        result.className = tone === "abono" ? "is-abono" : tone === "note" ? "is-note" : "";
        result.textContent = text;
        amount.classList.toggle("amt-neg", tone === "abono");

        const query = draft.name.trim().toLowerCase();
        const matches = draft.picked ? [] : people.filter((p) => p.name.toLowerCase().includes(query)).slice(0, 6);
        picks.innerHTML = matches
          .map((p) => `<button type="button" class="chip"><span class="pick-name">${this.escapeHtml(p.name)}</span><span class="tabular">${this.formatValue(draft.type, p.total)}</span></button>`)
          .join("");
        picks.querySelectorAll("button").forEach((btn, i) => { btn.onclick = () => pick(matches[i].name); });
      };
      const pick = (chosen) => {
        draft.name = nameInput.value = chosen;
        draft.picked = true;
        paint();
        (draft.note ? desc : amount).focus();
      };
      // "casa" y "Casa" son la misma persona: se adopta el nombre ya registrado.
      const settleName = () => {
        const clean = this.sanitizeEntityName(draft.name);
        const match = people.find((p) => p.name.toLowerCase() === clean.toLowerCase());
        draft.name = nameInput.value = match ? match.name : clean;
      };
      const fail = (message, field) => {
        result.className = "is-error";
        result.textContent = message;
        field.focus();
      };
      const save = () => {
        settleName();
        if (!draft.name) return fail("Elige o escribe un nombre", nameInput);
        if (draft.note && !desc.value.trim()) return fail("Escribe la nota", desc);
        if (!draft.note && draft.amount === "") return fail(draft.type === "classes" ? "Escribe las horas" : "Escribe el monto", amount);
        if (supportsNotes && Number(draft.amount) === 0 && !desc.value.trim()) return fail("Con monto 0 se guarda como nota: escríbela", desc);
        if (draft.note) amount.value = "";
        this.saveItem(draft.type);
      };

      find(".cap-picked").onclick = () => {
        draft.picked = false;
        if (!editing) draft.name = nameInput.value = "";
        paint();
        nameInput.focus();
        nameInput.select();
      };
      nameInput.oninput = () => { draft.name = nameInput.value; paint(); };
      nameInput.onchange = () => { settleName(); paint(); };
      nameInput.onkeydown = (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        settleName();
        if (draft.name) pick(draft.name);
      };
      amount.oninput = () => { draft.amount = amount.value.trim(); paint(); };
      amount.onkeydown = (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        desc.focus();
      };
      desc.oninput = () => { draft.desc = desc.value; };
      desc.onkeydown = (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        save();
      };
      if (noteBtn) noteBtn.onclick = () => {
        draft.note = !draft.note;
        paint();
        (draft.note ? desc : amount).focus();
      };
      if (editing) find("#cap-remove").onclick = () => {
        this.closeModal();
        this.deleteItem(type, index);
      };
      find("#cap-save").onclick = save;
      paint();
    };

    draw();
    this.rememberFocus(modal);
    clearTimeout(this._closeModalTimer);
    // El aviso del registro anterior taparía el monto del siguiente.
    document.getElementById("toast").classList.add("translate-y-20", "opacity-0");
    modal.classList.remove("hidden");
    // Tocar fuera cierra solo si no se pierde nada escrito.
    modal.onclick = (event) => {
      if (event.target === modal && !editing && !draft.amount && !draft.desc) this.closeModal();
    };
    void panel.offsetWidth; // fija el punto de partida de la animación
    panel.classList.remove("scale-95", "opacity-0");
    // El foco va dentro del mismo toque: así Android abre el teclado.
    // Sin persona elegida no se abre en el celular: taparía los nombres recientes.
    const focusTarget = draft.picked
      ? (editing ? ".cap-picked" : ".cap-amount input")
      : isDesktop ? ".cap-person input" : targets ? '[aria-pressed="true"]' : ".person-picks .chip";
    panel.querySelector(focusTarget)?.focus({ preventScroll: true });
  },

  openModal(type, prefillName = "", options = {}) {
    if (this.captureSections[type]) return this.openCapture(type, { name: prefillName });
    const { isEditing = false } = options;
    if (!isEditing) this.editingIndex = null;

    const modal = document.getElementById("modal-container");
    const title = document.getElementById("modal-title");
    const body = document.getElementById("modal-body");
    const saveBtn = document.getElementById("modal-save-btn");
    saveBtn.textContent = isEditing ? "Actualizar" : "Guardar";

    const panel = modal.querySelector("#modal-content");
    panel?.classList.remove("is-capture");
    title.classList.remove("sr-only");
    document.getElementById("modal-targets").classList.add("hidden");
    modal.onclick = null;

    this.rememberFocus(modal);
    clearTimeout(this._closeModalTimer);
    modal.classList.remove("hidden");
    requestAnimationFrame(() => {
      panel?.classList.remove("scale-95", "opacity-0");
      // Si ya se eligió un campo (p. ej. la fecha), se respeta.
      if (!body.contains?.(document.activeElement)) modal.querySelector("#modal-body input, #modal-body textarea, #modal-body select")?.focus();
    });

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
    // Cancelable: al guardar y volver a abrir enseguida, no debe esconder la hoja nueva.
    clearTimeout(this._closeModalTimer);
    this._closeModalTimer = setTimeout(() => modal.classList.add("hidden"), 180);
  },

  rememberFocus(modal) {
    if (modal.classList.contains("hidden")) modal._returnFocus = document.activeElement;
  },

  restoreFocus(modal) {
    modal._returnFocus?.focus?.();
    modal._returnFocus = null;
  },

  handleDialogKeys(event) {
    const modal = ["confirm-modal", "receipt-modal", "modal-container"]
      .map((id) => document.getElementById(id))
      .find((el) => el && !el.classList.contains("hidden"));
    if (!modal) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (modal.id === "confirm-modal") this.closeConfirmModal();
      else if (modal.id === "receipt-modal") this.closeReceiptModal();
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

    let message = this.editingIndex != null ? "Registro actualizado" : "Registro guardado correctamente";
    if (this.editingIndex != null) {
      const previousItem = this.data[type][this.editingIndex];
      newItem.id = previousItem.id;
      newItem.date = previousItem.date;
      this.data[type][this.editingIndex] = newItem;
      if (type === "receivables") this.renameReceivableContact(previousItem.name, newItem.name);
      this.editingIndex = null;
    } else {
      this.data[type].push(newItem);
      if (type === "receivables") this.upsertReceivableContact(newItem.name);
    }
    if (this.captureSections[type]) {
      const who = newItem.name || newItem.student;
      message = newItem.isNote
        ? `Nota guardada en ${who}`
        : `${who} queda en ${this.formatValue(type, this.getGroupedCollection(type)[who].total)}`;
    }
    this.showToast(message);

    this.saveData();
    this.closeModal();
    this.navigate(this.currentView);
  },

  editItem(type, index) {
    if (this.captureSections[type]) return this.openCapture(type, { index });
    this.editingIndex = index;
    this.openModal(type, "", { isEditing: true });
    const item = this.data[type][index];
    document.getElementById("modal-title").textContent = "Editar membresía";
    document.getElementById("input-name").value = item.name || "";
    document.getElementById("input-cost").value = item.cost ?? "";
    document.getElementById("input-date").value = item.nextPayment || "";
    document.getElementById("input-desc").value = item.desc || "";
    document.getElementById("input-active").checked = item.active !== false;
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
        "Se eliminarán solo los movimientos de deuda. El cliente y sus notas se conservarán en $0,00.",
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
      "Se eliminará la persona, su contacto y notas guardadas. Esta acción no se puede deshacer.",
      () => this.executeDeleteReceivableContact(name),
      { icon: "fa-user-xmark", label: "Eliminar cliente" }
    );
  },

  executeDeleteGroup(type, name) {
    if (type === "receivables") {
      // Conserva las notas del cliente, eliminando únicamente movimientos de deuda.
      this.data.receivables = this.data.receivables.filter(
        (item) => (item.name || "Desconocido") !== name || Boolean(item.isNote)
      );
    } else {
      this.data[type] = this.data[type].filter((item) => (item.name || item.student || "Desconocido") !== name);
    }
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

  // Algunos WebView de Android rechazan navigator.clipboard aunque la página sea segura.
  async writeClipboardText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      const previous = document.activeElement;
      const area = document.createElement("textarea");
      area.value = text;
      area.readOnly = true;
      area.style.cssText = "position:fixed;top:0;opacity:0";
      document.body.append(area);
      area.focus({ preventScroll: true });
      area.select();
      const copied = document.execCommand("copy");
      area.remove();
      previous?.focus?.({ preventScroll: true });
      if (!copied) throw err;
    }
  },

  async copyGroupDetails(name, type) {
    const text = this.buildGroupDetailsText(name, type);
    if (!text) {
      this.showToast("No hay deuda pendiente para copiar", "error");
      return;
    }
    try {
      await this.writeClipboardText(text);
      this.showToast("Reporte copiado al portapapeles");
    } catch (err) {
      console.error(err);
      this.showToast("No se pudo copiar el texto", "error");
    }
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
    return this.reportFormatter.buildGroupReportMessage(name, type, items);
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
