const app = {
  data: {
    receivables: [], // Deben (Jimy, Alan, etc)
    receivableContacts: [], // Ficha persistente de clientes por cobrar
    payables: [], // Debo (Tienda, Gualpa)
    classes: [], // Horas Clases (Juan)
    memberships: [], // Membresias (GPT)
  },
  currentView: "dashboard",
  themes: [
    { id: 'green-cascade', name: 'Green Cascade' },
    { id: 'musgo', name: 'Musgo' },
    { id: 'arena', name: 'Arena' },
    { id: 'niebla', name: 'Niebla' }
  ],
  currentThemeIndex: 0,
  reportFormatter: window.ControlPagosReportFormatter,
  receivableData: window.ControlPagosReceivableData,
  backupMenuOpen: false,

    toggleBackupMenu() {
        this.backupMenuOpen = !this.backupMenuOpen;
        const menu = document.getElementById('backup-actions');
        const chevron = document.getElementById('backup-chevron');
        if (menu) {
            menu.classList.toggle('hidden', !this.backupMenuOpen);
        }
        if (chevron) {
            chevron.style.transform = this.backupMenuOpen ? 'rotate(180deg)' : '';
        }
    },

    closeBackupMenu() {
        this.backupMenuOpen = false;
        const menu = document.getElementById('backup-actions');
        const chevron = document.getElementById('backup-chevron');
        if (menu) {
            menu.classList.add('hidden');
        }
        if (chevron) {
            chevron.style.transform = '';
        }
    },

  navigate(view) {
    const viewChanged = this.currentView !== view || !this._hasRendered;
    this._hasRendered = true;
    this.currentView = view;

    // Update styling for nav items
    document.querySelectorAll(".nav-item").forEach((el) => {
      el.classList.remove("bg-brand-600", "text-white");
      el.classList.add("text-gray-300");
    });
    const activeNav = document.getElementById(`nav-${view}`);
    if (activeNav) {
      activeNav.classList.add("bg-brand-600", "text-white");
      activeNav.classList.remove("text-gray-300");
    }
    document.querySelectorAll(".mobile-nav-item").forEach((el) => el.classList.remove("is-active"));
    // Clases, Ahorros y Membresías viven en "Más": se marca "Más" para que el celular muestre dónde estás.
    (document.getElementById(`mobile-nav-${view}`) || document.getElementById("mobile-more-btn"))?.classList.add("is-active");
    document.getElementById("mobile-menu")?.classList.add("hidden");
    document.getElementById("quick-add-menu")?.classList.add("hidden");
    document.getElementById("quick-add-btn")?.setAttribute("aria-expanded", "false");
    // En el Resumen el balance neto ya encabeza la vista; en la barra lateral sería un duplicado.
    document.getElementById("sidebar-balance-card")?.classList.toggle("hidden", view === "dashboard");

    const main = document.getElementById("main-view");
    main.innerHTML = "";
    main.classList.remove("opacity-0");

    // Nunca se cargaron datos reales: mostrar ceros sería mentir sobre los saldos.
    if (this._loadError && !this._serverData) {
      this.renderLoadError(main);
      return;
    }

    // Simple View Router
    switch (view) {
      case "dashboard":
        this.renderDashboard(main);
        break;
      case "receivables":
        this.renderGenericList(
          main,
          "receivables",
          "Cuentas por Cobrar (Deben)",
          "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
        );
        break;
      case "payables":
        this.renderGenericList(
          main,
          "payables",
          "Cuentas por Pagar (Debo)",
          "bg-rose-500/10 text-rose-400 border-rose-500/20"
        );
        break;
      case "classes":
        this.renderClasses(main);
        break;
      case "savings":
        this.renderGenericList(
          main,
          "savings",
          "Ahorros (Terceros)",
          "bg-blue-500/10 text-blue-400 border-blue-500/20"
        );
        break;
      case "memberships":
        this.renderMemberships(main);
        break;
    }

    // En equipos móviles, evitar una animación de toda la pantalla reduce el trabajo
    // de composición cada vez que se vuelve a dibujar el resumen.
    const reduceMotion = window.matchMedia?.(
      "(max-width: 767px), (prefers-reduced-motion: reduce)"
    )?.matches;
    // Solo al cambiar de sección: redibujar la misma vista (búsqueda, guardado) no debe parpadear.
    if (viewChanged && !reduceMotion && typeof main.animate === "function") {
      main.animate(
        [
          { opacity: 0, transform: "translateY(6px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 200, easing: "cubic-bezier(0.25, 1, 0.5, 1)" }
      );
    }
  },

  updateSidebarBalance() {
    const totalReceivable = this.data.receivables.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );
    const totalPayable = this.data.payables.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );
    const balance = totalReceivable - totalPayable;

    const el = document.getElementById("sidebar-balance");
    el.textContent = this.formatMoney(balance);
    el.classList.remove("text-emerald-400", "text-rose-400", "text-white");
    if (balance > 0) el.classList.add("text-emerald-400");
    else if (balance < 0) el.classList.add("text-rose-400");
    else el.classList.add("text-white");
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

    if (existing) {
      return existing;
    }

    const contact = {
      id: Date.now(),
      name: cleanName,
    };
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
      if ((item.name || "") === cleanOldName) {
        item.name = cleanNewName;
      }
      if ((item.name || "") === cleanNewName) delete item.phone;
    });

    if (duplicateContact && duplicateContact !== currentContact) {
      this.data.receivableContacts = this.data.receivableContacts.filter(
        (contact) => contact !== currentContact
      );
    } else if (currentContact) {
      currentContact.name = cleanNewName;
    } else {
      this.data.receivableContacts.push({
        id: Date.now(),
        name: cleanNewName,
      });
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
        grouped[contact.name] = {
          total: 0,
          items: [],
        };
      });
    }

    sourceItems.forEach((item) => {
      const name = item.name || item.student || "Desconocido";
      if (!grouped[name]) {
        grouped[name] = { total: 0, items: [] };
      }

      grouped[name].items.push(item);

      if (!item.isNote) {
        grouped[name].total += Number(type === "classes" ? item.hours : item.amount);
      }
    });

    return grouped;
  },

  // Personas con saldo pendiente, de mayor a menor (> medio centavo, para ignorar restos de coma flotante).
  getPendingPeople(type) {
    return Object.entries(this.getGroupedCollection(type))
      .filter(([, group]) => group.total > 0.005)
      .map(([name, group]) => ({ name, total: group.total }))
      .sort((a, b) => b.total - a.total);
  },

  // Texto del usuario dentro de innerHTML o de un atributo.
  escapeHtml(value) {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value).replace(/[&<>"']/g, (char) => entities[char]);
  },

  // --- RENDERERS ---

  renderLoadError(container) {
    container.innerHTML = `
            <div role="alert" class="mx-auto max-w-md rounded-2xl border border-rose-500/30 bg-gray-800/50 p-6 text-center">
                <i class="fa-solid fa-triangle-exclamation text-2xl text-rose-400" aria-hidden="true"></i>
                <h2 class="mt-3 text-lg font-semibold text-white">No se pudieron cargar tus datos</h2>
                <p id="load-error-message" class="mt-2 text-sm text-gray-300"></p>
                <p class="mt-2 text-sm text-gray-400">Los saldos aparecen cuando se carguen, para no mostrarte cifras equivocadas.</p>
                <button type="button" onclick="app.retryLoad(this)" class="mt-5 rounded-xl bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
                    Reintentar
                </button>
            </div>
        `;
    // textContent: el mensaje viene del servidor o del navegador, nunca como HTML.
    container.querySelector("#load-error-message").textContent = this._loadError;
  },

  renderDashboard(container) {
    const sum = (items, key) =>
      (items || []).reduce((total, item) => total + Number(item[key] || 0), 0);
    const totalReceivable = sum(this.data.receivables, "amount");
    const totalPayable = sum(this.data.payables, "amount");
    const net = totalReceivable - totalPayable;
    const netColor = net > 0.005 ? "text-emerald-400" : net < -0.005 ? "text-rose-400" : "text-white";
    const owingMe = this.getPendingPeople("receivables");
    const iOwe = this.getPendingPeople("payables");
    const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
    const people = (count) => plural(count, "persona", "personas");

    const totalHours = sum(this.data.classes, "hours");
    const students = this.getPendingPeople("classes").length;
    const savers = this.getPendingPeople("savings").length;
    const activeMemberships = this.data.memberships.filter((m) => m.active);
    const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD local, como nextPayment
    const nextPayment = activeMemberships
      .map((m) => m.nextPayment)
      .filter((date) => date && date >= today)
      .sort()[0];

    container.innerHTML = `
            <section aria-labelledby="net-balance-title">
                <h2 id="net-balance-title" class="text-sm font-medium text-gray-400">Balance neto</h2>
                <p class="mt-1 text-4xl md:text-5xl font-bold tracking-tight tabular-nums ${netColor}">${this.formatMoney(net)}</p>
            </section>

            <div class="grid grid-cols-1 lg:grid-cols-2 lg:items-start gap-6">
                ${this.renderPeoplePanel({
                  type: "receivables",
                  title: "Me deben",
                  total: totalReceivable,
                  color: "text-emerald-400",
                  people: owingMe,
                  summary: owingMe.length ? `Te deben ${people(owingMe.length)}` : "Nadie te debe",
                  canCopy: true,
                })}
                ${this.renderPeoplePanel({
                  type: "payables",
                  title: "Debo",
                  total: totalPayable,
                  color: "text-rose-400",
                  people: iOwe,
                  summary: iOwe.length ? `Les debes a ${people(iOwe.length)}` : "No debes nada",
                  canCopy: false,
                })}
            </div>

            <section aria-label="Otros registros" class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                ${this.renderDashboardShortcut(
                  "classes",
                  "Horas de clase",
                  `${totalHours} h`,
                  students ? plural(students, "alumno", "alumnos") : "Sin clases registradas"
                )}
                ${this.renderDashboardShortcut(
                  "savings",
                  "Ahorros",
                  this.formatMoney(sum(this.data.savings, "amount")),
                  savers ? people(savers) : "Sin ahorros"
                )}
                ${this.renderDashboardShortcut(
                  "memberships",
                  "Membresías",
                  plural(activeMemberships.length, "activa", "activas"),
                  nextPayment
                    ? `Próximo pago: ${new Date(nextPayment + "T00:00:00").toLocaleDateString("es-EC", { day: "numeric", month: "short" })}`
                    : "Sin pagos próximos"
                )}
            </section>
        `;
  },

  // Panel "Me deben" / "Debo": las 5 personas con más saldo y el acceso a la lista completa.
  renderPeoplePanel({ type, title, total, color, people, summary, canCopy }) {
    const rows = people.slice(0, 5).map(({ name, total: amount }) => {
      const safeName = this.escapeHtml(name);
      const copyButton = canCopy
        ? `<button type="button" onclick="app.copyGroupDetails(${this.escapeHtml(JSON.stringify(name))}, '${type}')" class="shrink-0 -mr-3 w-10 h-10 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors" aria-label="Copiar reporte de ${safeName}" title="Copiar reporte para WhatsApp">
                            <i class="fa-regular fa-copy" aria-hidden="true"></i>
                        </button>`
        : "";
      return `
                    <li class="flex items-center gap-3 ${canCopy ? "py-1" : "py-2.5"}">
                        <span class="min-w-0 flex-1 truncate text-gray-200" title="${safeName}">${safeName}</span>
                        <span class="shrink-0 font-semibold tabular-nums text-white">${this.formatMoney(amount)}</span>
                        ${copyButton}
                    </li>`;
    }).join("");

    return `
            <section aria-labelledby="panel-${type}-title" class="rounded-2xl border border-gray-700 bg-gray-800 p-5">
                <div class="flex items-baseline justify-between gap-3">
                    <h2 id="panel-${type}-title" class="text-lg font-semibold text-white">${title}</h2>
                    <span class="text-lg font-semibold tabular-nums ${total > 0.005 ? color : "text-white"}">${this.formatMoney(total)}</span>
                </div>
                <p class="text-sm text-gray-400">${summary}</p>
                ${rows ? `<ul class="mt-3 divide-y divide-gray-700">${rows}</ul>` : ""}
                <div class="mt-3 flex items-center justify-between gap-3 border-t border-gray-700 pt-3">
                    <button type="button" onclick="app.navigate('${type}')" class="py-2 text-sm font-medium text-brand-400 hover:text-white transition-colors">
                        Ver detalle
                    </button>
                    <button type="button" onclick="app.openModal('${type}')" class="-mr-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
                        <i class="fa-solid fa-plus mr-1" aria-hidden="true"></i>Agregar
                    </button>
                </div>
            </section>
        `;
  },

  renderDashboardShortcut(view, label, value, detail) {
    return `
            <button type="button" onclick="app.navigate('${view}')" class="flex items-center justify-between gap-3 sm:block rounded-2xl border border-gray-700 bg-gray-800 px-5 py-3 text-left hover:bg-gray-700 transition-colors">
                <span class="text-sm text-gray-400 sm:block">${label}</span>
                <span class="text-right sm:text-left">
                    <span class="block font-semibold tabular-nums text-white sm:mt-1 sm:text-xl">${value}</span>
                    <span class="block text-xs text-gray-400">${detail}</span>
                </span>
            </button>
        `;
  },

    renderGenericList(container, type, title, tagClass, colorClass) { // colorClass added for dynamic coloring
        const searchTerm = (this.searchState && this.searchState[type]) || '';
        const grouped = this.getGroupedCollection(type);
        let groupEntries = Object.entries(grouped);

        if (searchTerm) {
            const lowerTerm = searchTerm.toLowerCase();
            groupEntries = groupEntries.filter(([name, group]) => {
                const descriptionText = group.items.map((item) => item.desc || "").join(" ").toLowerCase();
                return name.toLowerCase().includes(lowerTerm) || descriptionText.includes(lowerTerm);
            });
        }

        let html = `
            <div class="list-toolbar flex justify-between items-center gap-4 mb-6">
                <div>
                    <h2 class="text-2xl font-bold text-white">${title}</h2>
                    <p class="text-gray-400 text-sm mt-1">Gestión por persona/entidad</p>
                </div>
                <button onclick="app.openModal('${type}')" class="add-record-btn bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl flex items-center space-x-2 transition-all active:scale-95">
                    <i class="fa-solid fa-plus"></i>
                    <span>Agregar Nuevo</span>
                </button>
            </div>

            <div class="mb-6">
                <div class="relative">
                    <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <i class="fa-solid fa-magnifying-glass text-gray-500"></i>
                    </div>
                    <input type="text" 
                        oninput="app.updateSearch('${type}', this.value)" 
                        value="${(this.searchState && this.searchState[type]) || ''}"
                        class="block w-full pl-10 pr-3 py-2 border border-gray-700 rounded-xl leading-5 bg-gray-800 text-gray-300 placeholder-gray-500 focus:outline-none focus:bg-gray-700 focus:border-brand-500/50 transition duration-150 ease-in-out sm:text-sm" 
                        placeholder="Buscar por nombre o descripción...">
                </div>
            </div>

            <div class="flex flex-col space-y-4">
        `;

        if (groupEntries.length === 0) {
             html += `<div class="text-center py-20 text-gray-500 bg-gray-800/50 rounded-2xl border border-gray-700/50 border-dashed">No hay registros aún.</div>`;
        } else {
            groupEntries.forEach(([key, group]) => {
                const cleanId = key.replace(/[^a-zA-Z0-9]/g, '');
                const escapedKey = key.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                const showEditContactAction = type === 'receivables';
                const debtItems = group.items.filter(item => !item.isNote);
                const hasDebt = debtItems.length > 0;
                const deleteAction = type === 'receivables'
                    ? (hasDebt
                        ? `app.confirmDeleteGroup('${type}', '${escapedKey}')`
                        : `app.confirmDeleteReceivableContact('${escapedKey}')`)
                    : `app.confirmDeleteGroup('${type}', '${escapedKey}')`;
                const deleteTitle = type === 'receivables'
                    ? (hasDebt ? 'Borrar deuda pendiente' : 'Borrar cliente')
                    : 'Borrar historial completo';
                const deleteIcon = type === 'receivables'
                    ? (hasDebt ? 'fa-solid fa-fire' : 'fa-solid fa-user-xmark')
                    : 'fa-solid fa-fire';
                
                html += `
                <div class="group-card relative z-0 bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden mb-4 shadow-lg shadow-black/20">
                    <!-- Header -->
                    <button onclick="app.toggleAccordion('${cleanId}')" class="group-header w-full flex items-center justify-between p-5 bg-gradient-to-r from-gray-800 to-gray-800/50 hover:from-gray-700 hover:to-gray-700/50 transition-all duration-300 text-left group border-b border-transparent hover:border-gray-600">
                        <div class="group-identity flex items-center space-x-4">
                            <div class="w-10 h-10 rounded-full ${tagClass.split(' ')[0]} flex items-center justify-center text-lg font-bold">
                                ${key.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h3 class="text-lg font-bold text-white group-hover:text-brand-400 transition">${key}</h3>
                                <p class="text-xs text-gray-400">${group.items.length} registro(s)</p>
                            </div>
                        </div>
                        <div class="group-summary flex items-center space-x-4">
                            <span class="text-xl font-bold text-white mr-2">
                                ${type === 'classes' ? group.total + ' hrs' : this.formatMoney(group.total)}
                            </span>
                             <span class="group-tools flex items-center">${showEditContactAction ? `
                             <span onclick="event.stopPropagation(); app.openReceivableContactModal('${escapedKey}')" class="group-edit w-8 h-8 rounded-full bg-gray-700 hover:bg-sky-600 flex items-center justify-center text-gray-300 hover:text-white transition-colors mr-2" title="Editar cliente">
                                <i class="fa-solid fa-user-pen"></i>
                             </span>
                             ` : ''}
                             <!-- Copy Button -->
                             <span onclick="event.stopPropagation(); app.copyGroupDetails('${escapedKey}', '${type}')" class="group-copy w-8 h-8 rounded-full ${hasDebt ? 'bg-gray-700 hover:bg-brand-600 text-gray-300 hover:text-white' : 'bg-gray-700 text-gray-500'} flex items-center justify-center transition-colors mr-2" title="${hasDebt ? 'Copiar detalle' : 'No hay deuda pendiente para copiar'}">
                                <i class="fa-regular fa-copy"></i>
                             </span>
                             <!-- Delete Group Button -->
                             <span onclick="event.stopPropagation(); ${deleteAction}" class="group-delete w-8 h-8 rounded-full bg-gray-700 hover:bg-rose-600 flex items-center justify-center text-gray-300 hover:text-white transition-colors mr-2" title="${deleteTitle}">
                                <i class="${deleteIcon}"></i>
                             </span>
                             </span>
                             <i id="icon-${cleanId}" class="fa-solid fa-chevron-down text-gray-400 transition-transform duration-300 ${this.currentAccordionState && this.currentAccordionState[cleanId] ? 'rotate-180' : ''}"></i>
                        </div>
                    </button>
                    
                    <!-- Body (Collapsed by default unless previously open) -->
                    <div id="body-${cleanId}" class="${this.currentAccordionState && this.currentAccordionState[cleanId] ? '' : 'hidden'} border-t border-gray-700/50 bg-gray-900/50">
                        <div class="p-2 space-y-1">
                            <!-- Arriba: con muchos registros, registrar uno nuevo no debe exigir bajar hasta el final. -->
                            <div class="p-4 mb-2 bg-gray-800/50 rounded-xl border border-dashed border-gray-700">
                                <p class="text-xs text-brand-400 font-bold mb-2 uppercase tracking-wide">Agregar nuevo registro a ${key}</p>
                                <div class="inline-entry flex flex-col md:flex-row gap-2">
                                     <input onkeyup="if(event.key === 'Enter') app.saveInlineItem('${type}', '${escapedKey}', '${cleanId}')" type="number" id="inline-amount-${cleanId}" placeholder="${type === 'classes' ? 'Horas' : 'Monto ($)'}" step="${type === 'classes' ? '0.5' : '0.01'}" class="w-32 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-1 focus:ring-brand-500 outline-none font-bold">
                                    <input onkeyup="if(event.key === 'Enter') app.saveInlineItem('${type}', '${escapedKey}', '${cleanId}')" type="text" id="inline-desc-${cleanId}" placeholder="Descripción..." class="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-1 focus:ring-brand-500 outline-none">
                                    <button onclick="app.saveInlineItem('${type}', '${escapedKey}', '${cleanId}')" class="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm transition">
                                        <i class="fa-solid fa-paper-plane"></i>
                                    </button>
                                </div>
                            </div>
                `;

                // Individual Items
                group.items.forEach(subItem => {
                    if (subItem.isNote) {
                        // NOTE RENDER
                        html += `
                        <div class="record-row relative flex justify-between items-start p-3 m-1 rounded-lg bg-yellow-500/10 border border-yellow-500/20 hover:bg-yellow-500/20 transition group/item">
                            <div class="flex-1">
                                <span class="text-[10px] font-bold text-yellow-500 uppercase tracking-wider mb-1 block"><i class="fa-regular fa-note-sticky mr-1"></i> Nota</span>
                                <p class="text-yellow-200/90 text-sm whitespace-pre-wrap italic">"${subItem.desc}"</p>
                                <span class="text-xs text-yellow-500/50 mt-1 block">${new Date(subItem.date).toLocaleDateString()}</span>
                            </div>
                            <div class="record-actions flex flex-col items-end pl-4 space-y-2">
                                <button onclick="app.editItem('${type}', ${subItem.originalIndex})" class="text-yellow-500 hover:text-white transition text-xs flex items-center bg-yellow-500/10 hover:bg-yellow-500 px-2 py-1 rounded" title="Editar Nota">
                                    <i class="fa-solid fa-pencil"></i>
                                </button>
                                <button onclick="app.deleteItem('${type}', ${subItem.originalIndex})" class="record-delete text-yellow-500 hover:text-white transition text-xs flex items-center bg-yellow-500/10 hover:bg-rose-700 px-2 py-1 rounded">
                                    <i class="fa-solid fa-trash-can"></i>
                                </button>
                            </div>
                        </div>
                        `;
                    } else {
                        // STANDARD ITEM RENDER
                        html += `
                        <div class="record-row relative flex justify-between items-start p-3 rounded-lg hover:bg-white/5 transition group/item">
                            <div class="flex-1">
                                <p class="text-gray-300 text-sm whitespace-pre-wrap">${subItem.desc || 'Sin descripción'}</p>
                                <span class="text-xs text-gray-500 mt-1 block">${new Date(subItem.date).toLocaleDateString()} &bull; ${new Date(subItem.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            </div>
                            <div class="flex flex-col items-end pl-4">
                                <span class="font-bold ${type === 'classes' ? 'text-indigo-400' : (type === 'receivables' ? 'text-emerald-400' : 'text-rose-400')}">
                                    ${type === 'classes' ? subItem.hours + 'h' : this.formatMoney(subItem.amount)}
                                </span>
                                <div class="record-actions flex space-x-1 mt-2 opacity-0 group-hover/item:opacity-100 transition">
                                    <button onclick="app.editItem('${type}', ${subItem.originalIndex})" class="text-brand-400 hover:text-white text-xs flex items-center bg-brand-500/10 hover:bg-brand-700 px-2 py-1 rounded" title="Editar">
                                        <i class="fa-solid fa-pencil"></i>
                                    </button>
                                    <button onclick="app.deleteItem('${type}', ${subItem.originalIndex})" class="record-delete text-rose-500 hover:text-white text-xs flex items-center bg-rose-500/10 hover:bg-rose-700 px-2 py-1 rounded" title="Borrar">
                                        <i class="fa-solid fa-trash-can"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                        `;
                    }
                });

                html += `
                        </div>
                    </div>
                </div>`;
            });
        }

        html += `</div>`;
        container.innerHTML = html;
        // this.currentAccordionState = {}; // Keep state for seamless interactions
    },

    toggleAccordion(id) {
        const body = document.getElementById(`body-${id}`);
        const icon = document.getElementById(`icon-${id}`);
        const willOpen = body.classList.contains('hidden');
        if (willOpen) {
            body.classList.remove('hidden');
            icon.classList.add('rotate-180');
        } else {
            body.classList.add('hidden');
            icon.classList.remove('rotate-180');
        }
        // Keep currentAccordionState in sync with the DOM so re-renders
        // (e.g. after saving a record on another group) don't resurrect
        // accordions the user has manually collapsed.
        this.currentAccordionState = this.currentAccordionState || {};
        this.currentAccordionState[id] = willOpen;
    },

  renderClasses(container) {
    this.renderGenericList(
      container,
      "classes",
      "Control de Horas Clases",
      "bg-indigo-500/10 text-indigo-400 border-indigo-500/20"
    );
  },

  renderMemberships(container) {
    const items = this.data.memberships;
    let html = `
            <div class="membership-toolbar flex justify-between items-center gap-4">
                <h2 class="text-2xl font-bold text-white">Membresías</h2>
                <button onclick="app.openModal('memberships')" class="add-record-btn bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 rounded-xl flex items-center space-x-2 transition-all active:scale-95">
                    <i class="fa-solid fa-plus"></i>
                    <span>Nueva Membresía</span>
                </button>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         `;

    items.forEach((item, index) => {
      html += `
                <div class="bg-gradient-to-br from-amber-500/10 to-transparent border border-amber-500/20 rounded-2xl p-6 relative">
                    <div class="flex justify-between items-start mb-4">
                        <div class="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-400 text-xl">
                            <i class="fa-solid fa-star"></i>
                        </div>
                        ${item.active !== false
                          ? `<div class="px-2 py-1 rounded bg-green-500/20 text-green-400 text-xs font-bold border border-green-500/20">ACTIVA</div>`
                          : `<div class="px-2 py-1 rounded bg-gray-700 text-gray-400 text-xs font-bold border border-gray-700">INACTIVA</div>`}
                    </div>
                    <h3 class="text-xl font-bold text-white mb-1">${
                      item.name
                    }</h3>
                    <p class="text-3xl font-bold text-white mb-2">${this.formatMoney(
                      item.cost
                    )}</p>
                    ${ item.nextPayment ? 
                        `<p class="text-sm text-brand-400 font-semibold mb-2"><i class="fa-regular fa-calendar mr-1"></i>Pagar el: ${new Date(item.nextPayment + 'T00:00:00').toLocaleDateString()}</p>` 
                        : '' 
                    }
                    <p class="text-sm text-gray-400 mb-6 line-clamp-2">${
                      item.desc || "Sin descripción"
                    }</p>
                    
                    <div class="flex space-x-2 mt-4">
                        <button onclick="app.editItem('memberships', ${index})" class="flex-1 py-2 rounded-lg bg-brand-500/10 hover:bg-brand-700 hover:text-white text-brand-400 transition text-sm font-medium border border-brand-500/20">
                            Editar
                        </button>
                        <button onclick="app.deleteItem('memberships', ${index})" class="flex-1 py-2 rounded-lg bg-gray-700 hover:bg-rose-500/20 hover:text-rose-400 text-gray-300 transition text-sm font-medium border border-gray-600 hover:border-rose-500/30">
                            Eliminar
                        </button>
                    </div>
                </div>
             `;
    });
    html += "</div>";
    container.innerHTML = html;
  },

  // --- MODAL & FORMS ---

  openModal(type, prefillName = '', options = {}) {
    const { isEditing = false } = options;
    if (!isEditing) {
      this.editingIndex = null;
    }
    const modal = document.getElementById("modal-container");
    const title = document.getElementById("modal-title");
    const body = document.getElementById("modal-body");
    const saveBtn = document.getElementById("modal-save-btn");
    saveBtn.textContent = isEditing ? "Actualizar" : "Guardar";

    this.rememberFocus(modal);
    modal.classList.remove("hidden");
    // Small delay to allow display:block to apply before opacity transition
    requestAnimationFrame(() => {
      modal.querySelector("div").classList.remove("scale-95", "opacity-0");
      modal.querySelector("#modal-body input, #modal-body textarea, #modal-body select")?.focus();
    });

    let formHtml = "";

    if (type === "receivable-contact") {
      const contact = this.getReceivableContact(prefillName);
      this.editingContactOriginalName = contact ? contact.name : prefillName;
      title.textContent = "Editar Cliente";
      formHtml = `
                <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Nombre del cliente</label>
                    <input type="text" id="input-contact-name" value="${contact?.name || prefillName || ''}" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="Ej. Jimmy">
                </div>
            `;
      saveBtn.onclick = () => this.saveReceivableContact();
    } else if (type === "receivables" || type === "payables") {
      title.textContent =
        type === "receivables"
          ? "Registrar lo que me deben"
          : "Registrar lo que debo";
      formHtml = `
                <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Nombre (Persona/Entidad)</label>
                    <input type="text" id="input-name" value="${prefillName}" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="Ej. Juan, Tienda...">
                </div>
                 <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Monto ($)</label>
                    <input type="number" step="0.01" id="input-amount" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="0.00">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Descripción / Evidencia</label>
                    <textarea id="input-desc" rows="3" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="Detalles del trabajo o deuda..."></textarea>
                </div>
            `;
      saveBtn.onclick = () => this.saveItem(type);
    } else if (type === "classes") {
      title.textContent = "Registrar Horas de Clase";
      formHtml = `
                 <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Estudiante</label>
                    <input type="text" id="input-student" value="${prefillName}" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="Ej. Juan">
                </div>
                 <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Horas Pendientes</label>
                    <input type="number" step="0.5" id="input-hours" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="0">
                </div>
                 <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Detalles</label>
                    <textarea id="input-desc" rows="2" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition"></textarea>
                </div>
            `;
      saveBtn.onclick = () => this.saveItem(type);
    } else if (type === "memberships") {
      title.textContent = "Nueva Membresía";
      formHtml = `
                <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Servicio</label>
                    <input type="text" id="input-name" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="Ej. GPT Plus">
                </div>
                 <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Costo ($)</label>
                    <input type="number" step="0.01" id="input-cost" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="0.00">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Próximo Pago</label>
                    <input type="date" id="input-date" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Descripción</label>
                    <input type="text" id="input-desc" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition">
                </div>
            `;
      saveBtn.onclick = () => this.saveItem(type);
    } else if (type === "savings") {
      title.textContent = "Registrar Ahorro (Tercero)";
      formHtml = `
                <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Nombre (Dueño del dinero)</label>
                    <input type="text" id="input-name" value="${prefillName}" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="Ej. Josselin">
                </div>
                 <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Monto ($)</label>
                    <input type="number" step="0.01" id="input-amount" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="0.00">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-400 mb-1">Descripción</label>
                    <textarea id="input-desc" rows="3" class="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition" placeholder="Origen del dinero..."></textarea>
                </div>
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
    // Un segundo toque en Guardar durante la animación de cierre duplicaría el registro.
    document.getElementById("modal-save-btn").onclick = null;
    modal.querySelector("div").classList.add("scale-95", "opacity-0");
    this.restoreFocus(modal);
    setTimeout(() => {
      modal.classList.add("hidden");
    }, 200);
  },

  // --- DIÁLOGOS: foco, Tab cíclico y Esc ---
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

    if (!newName) {
      return this.showToast("El nombre del cliente es obligatorio", "error");
    }

    this.renameReceivableContact(oldName || newName, newName);
    this.saveData();
    this.closeModal();
    this.navigate(this.currentView);
    this.showToast("Cliente actualizado");
  },

  saveItem(type) {
    const newItem = {
      id: Date.now(),
      date: new Date().toISOString(),
    };

    if (type === "receivables" || type === "payables" || type === "savings") {
      newItem.name = this.sanitizeEntityName(document.getElementById("input-name").value);
      newItem.amount = document.getElementById("input-amount").value;
      newItem.desc = document.getElementById("input-desc").value;
      if (!newItem.name || !newItem.amount)
        return this.showToast("Nombre y monto requeridos", "error");
    } else if (type === "classes") {
      newItem.student = document.getElementById("input-student").value;
      newItem.hours = document.getElementById("input-hours").value;
      newItem.desc = document.getElementById("input-desc").value;
      if (!newItem.student || !newItem.hours)
        return this.showToast("Estudiante y horas requeridos", "error");
    } else if (type === "memberships") {
      newItem.name = document.getElementById("input-name").value;
      newItem.cost = document.getElementById("input-cost").value;
      newItem.desc = document.getElementById("input-desc").value;
      newItem.nextPayment = document.getElementById("input-date").value; // Capture date
      // Editar no reactiva una membresía inactiva (no hay control para cambiarlo).
      newItem.active = this.editingIndex != null
        ? this.data.memberships[this.editingIndex].active !== false
        : true;
      if (!newItem.name || !newItem.cost)
        return this.showToast("Nombre y costo requeridos", "error");
    }

    if (this.editingIndex != null) {
        // Update existing
        const previousItem = this.data[type][this.editingIndex];
        newItem.id = this.data[type][this.editingIndex].id; // Keep ID
        newItem.date = this.data[type][this.editingIndex].date; // Keep original date
        this.data[type][this.editingIndex] = newItem;
        if (type === "receivables") {
          this.renameReceivableContact(previousItem.name, newItem.name);
        }
        this.showToast("Registro actualizado");
        this.editingIndex = null;
    } else {
        // Create new
        this.data[type].push(newItem);
        if (type === "receivables") {
          this.upsertReceivableContact(newItem.name);
        }
        this.showToast("Registro guardado correctamente");
    }

    this.saveData();
    this.closeModal();
    this.navigate(this.currentView); // Refresh current view
  },

  editItem(type, index) {
      this.editingIndex = index;
      this.openModal(type, '', { isEditing: true });
      
      const item = this.data[type][index];
      const title = document.getElementById("modal-title");
      title.textContent = "Editar Registro";
      
      // Populate Fields
      setTimeout(() => {
          if(document.getElementById("input-name")) document.getElementById("input-name").value = item.name || item.student || '';
          if(document.getElementById("input-amount")) document.getElementById("input-amount").value = item.amount || '';
          if(document.getElementById("input-hours")) document.getElementById("input-hours").value = item.hours || '';
          if(document.getElementById("input-cost")) document.getElementById("input-cost").value = item.cost || '';
          if(document.getElementById("input-desc")) document.getElementById("input-desc").value = item.desc || '';
          if(document.getElementById("input-student")) document.getElementById("input-student").value = item.student || '';
          if(document.getElementById("input-date") && item.nextPayment) document.getElementById("input-date").value = item.nextPayment;
      }, 50);
  },

  // Confirmación de borrado. El botón se desarma al primer toque: dos toques borrarían dos registros.
  openConfirmModal(title, message, onConfirm) {
      const modal = document.getElementById('confirm-modal');
      const content = document.getElementById('confirm-modal-content');
      const confirmBtn = document.getElementById('confirm-delete-btn');

      document.getElementById('confirm-title').textContent = title;
      document.getElementById('confirm-message').textContent = message;
      this.setConfirmButtonVariant('danger', 'Eliminar');
      confirmBtn.onclick = () => {
          confirmBtn.onclick = null;
          onConfirm();
      };

      this.rememberFocus(modal);
      modal.classList.remove('hidden');
      requestAnimationFrame(() => {
          content.classList.remove('scale-95', 'opacity-0');
          content.classList.add('scale-100', 'opacity-100');
          document.getElementById('confirm-cancel-btn')?.focus();
      });
  },

  deleteItem(type, index) {
      this.openConfirmModal('¿Estás seguro?', 'Esta acción eliminará el registro permanentemente.', () => this.executeDelete(type, index));
  },

  confirmDeleteGroup(type, name) {
      if (type === 'receivables') {
          this.openConfirmModal(`¿Borrar deuda de ${name}?`, 'Se eliminarán solo los movimientos de deuda. El cliente y su contacto se conservarán.', () => this.executeDeleteGroup(type, name));
      } else {
          this.openConfirmModal(`¿Limpiar historial de ${name}?`, `Se borrarán TODOS los registros de ${name}. No podrás deshacer esto.`, () => this.executeDeleteGroup(type, name));
      }
  },

  confirmDeleteReceivableContact(name) {
      this.openConfirmModal(`¿Borrar cliente ${name}?`, 'Se borrará la persona y su contacto guardado. Esta acción no se puede deshacer.', () => this.executeDeleteReceivableContact(name));
  },

  executeDeleteGroup(type, name) {
      this.data[type] = this.data[type].filter(item => {
          const itemName = item.name || item.student || 'Desconocido';
          return itemName !== name;
      });
      
      this.saveData();
      this.closeConfirmModal();
      this.navigate(this.currentView);
      this.showToast(type === 'receivables' ? `Deuda de ${name} eliminada` : `Historial de ${name} eliminado`);
  },

  executeDeleteReceivableContact(name) {
      const hasDebt = this.data.receivables.some(item => (item.name || 'Desconocido') === name && !item.isNote);
      if (hasDebt) {
          this.closeConfirmModal();
          this.showToast(`No se puede borrar ${name} porque todavía tiene registros`, 'error');
          return;
      }

      this.data.receivableContacts = (this.data.receivableContacts || []).filter(contact => contact.name !== name);
      this.data.receivables = this.data.receivables.filter(item => (item.name || 'Desconocido') !== name);
      this.saveData();
      this.closeConfirmModal();
      this.navigate(this.currentView);
      this.showToast(`Cliente ${name} eliminado`);
  },

  setConfirmButtonVariant(variant = 'danger', label = 'Eliminar', disabled = false) {
      const confirmBtn = document.getElementById('confirm-delete-btn');
      if (!confirmBtn) {
          return;
      }

      confirmBtn.disabled = disabled;
      confirmBtn.textContent = label;

      const baseClass = 'px-5 py-2.5 rounded-xl text-white font-medium transition disabled:opacity-70 disabled:cursor-not-allowed';
      if (variant === 'success') {
          confirmBtn.className = `${baseClass} bg-emerald-700 hover:bg-emerald-800`;
          return;
      }

      confirmBtn.className = `${baseClass} bg-rose-600 hover:bg-rose-700`;
  },

  resetConfirmModalState() {
      const modal = document.getElementById('confirm-modal');
      const confirmBtn = document.getElementById('confirm-delete-btn');
      if (!modal || !confirmBtn) {
          return;
      }

      document.getElementById('confirm-title').textContent = '¿Estás seguro?';
      document.getElementById('confirm-message').textContent = 'Esta acción eliminará el registro permanentemente.';
      this.setConfirmButtonVariant('danger', 'Eliminar');
      confirmBtn.onclick = null;
  },

  closeConfirmModal() {
      const modal = document.getElementById('confirm-modal');
      const content = document.getElementById('confirm-modal-content');
      
      document.getElementById('confirm-delete-btn').onclick = null;
      content.classList.remove('scale-100', 'opacity-100');
      content.classList.add('scale-95', 'opacity-0');
      this.restoreFocus(modal);
      
      setTimeout(() => {
          modal.classList.add('hidden');
          this.resetConfirmModalState();
      }, 300);
  },

  copyGroupDetails(name, type) {
      const text = this.buildGroupDetailsText(name, type);
      if(!text) {
          this.showToast('No hay deuda pendiente para copiar', 'error');
          return;
      }

      navigator.clipboard.writeText(text).then(() => {
          this.showToast('Detalle copiado al portapapeles');
      }).catch(err => {
          console.error(err);
          this.showToast('Error al copiar', 'error');
      });
  },

  executeDelete(type, index) {
    
      const item = this.data[type][index];
      let cleanId = null;
      if (item) {
          const name = item.name || item.student || 'Desconocido';
          cleanId = name.replace(/[^a-zA-Z0-9]/g, '');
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
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  },

  buildGroupDetailsText(name, type) {
      const items = this.data[type].filter(i => ((i.name || i.student) === name) && !i.isNote);
      if (!items.length || !this.reportFormatter) return "";

      return this.reportFormatter.buildGroupReportMessage(name, type, items, {
          locale: 'es-EC'
      });
  },

  saveInlineItem(type, name, cleanId) {
      const descInput = document.getElementById(`inline-desc-${cleanId}`);
      const amountInput = document.getElementById(`inline-amount-${cleanId}`);
      
      const desc = descInput.value;
      let amount = amountInput.value || 0; // Default to 0 if empty
      
      const isNote = !amountInput.value && desc; // It's a note if amount is empty but desc exists

      if(!amount && !desc) return this.showToast('Digita un monto o una nota', 'error');

      const newItem = {
          id: Date.now(),
          desc: desc,
          date: new Date().toISOString(),
          isNote: isNote // Flag for rendering
      };

      // Map fields based on type
      if (type === 'classes') {
          newItem.student = name; // Use existing name
          newItem.hours = amount;
      } else {
          newItem.name = name; // Use existing name
          newItem.amount = amount;
          if (type === 'receivables') {
              this.upsertReceivableContact(name);
          }
      }

      this.data[type].push(newItem);
      this.saveData();
      
      // We want to keep this specific accordion open after render
      this.currentAccordionState = this.currentAccordionState || {};
      this.currentAccordionState[cleanId] = true;
      
      this.navigate(this.currentView);
      this.showToast('Agregado correctamente');
      
      // Restore accordion state logic needs to be in navigate/render
      // Since navigate re-renders everything, we need to handle the "open" state there.
      // See renderGenericList below for the modification.
  },

  showToast(msg, type = "success") {
    const toast = document.getElementById("toast");
    const toastMsg = document.getElementById("toast-message");
    const icon = document.getElementById("toast-icon");
    toastMsg.textContent = msg;
    if (icon) {
      icon.className = type === "error"
        ? "fa-solid fa-circle-exclamation text-rose-400 text-xl"
        : "fa-solid fa-circle-check text-emerald-400 text-xl";
    }

    toast.classList.remove("translate-y-20", "opacity-0");

    // Un aviso nuevo reinicia el tiempo: si no, el anterior lo escondería antes de leerlo.
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.add("translate-y-20", "opacity-0");
    }, 3000);
  },
  updateSearch(type, value) {
      this.searchState = this.searchState || {};
      this.searchState[type] = value;
      this.navigate(this.currentView);
      setTimeout(() => {
          const input = document.querySelector('input[placeholder="Buscar por nombre o descripción..."]');
          if(input) {
              input.focus();
              const len = input.value.length;
              input.setSelectionRange(len, len);
          }
      }, 0);
  },

  loadTheme() {
    const savedThemeIndex = parseInt(localStorage.getItem('themeIndex'), 10);
    // Un índice guardado que ya no existe (temas quitados) vuelve a Green Cascade en lugar de romper applyTheme.
    this.currentThemeIndex = this.themes[savedThemeIndex] ? savedThemeIndex : 0;
    this.applyTheme();
  },

  applyTheme() {
    const theme = this.themes[this.currentThemeIndex];
    document.documentElement.setAttribute('data-theme', theme.id);
    // La barra del navegador/sistema sigue el fondo del tema elegido.
    const themeColor = getComputedStyle(document.documentElement).getPropertyValue('--theme-bg-900').trim();
    if (themeColor) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
    const themeNameEl = document.getElementById('current-theme-name');
    if (themeNameEl) {
      themeNameEl.textContent = theme.name;
    }
    // Highlight active option in dropdown
    this.themes.forEach((_, i) => {
      const opt = document.getElementById(`theme-opt-${i}`);
      if (!opt) return;
      if (i === this.currentThemeIndex) {
        opt.classList.add('text-white', 'bg-white/10');
      } else {
        opt.classList.remove('text-white', 'bg-white/10');
      }
    });
  },

  setTheme(index) {
    this.currentThemeIndex = index;
    localStorage.setItem('themeIndex', this.currentThemeIndex);
    this.applyTheme();
    this.showToast(`Tema: ${this.themes[index].name}`);
  },

  cycleTheme() {
    this.setTheme((this.currentThemeIndex + 1) % this.themes.length);
  },
};

window.app = app;
