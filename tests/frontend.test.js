const { test, expect } = require('bun:test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const projectRoot = path.join(__dirname, '..');
const staticRoot = path.join(projectRoot, 'controlpagos', 'static');
const helperPath = path.join(staticRoot, 'js', 'domain', 'receivableData.js');
const appPath = path.join(staticRoot, 'js', 'core', 'app.js');
const apiPath = path.join(staticRoot, 'js', 'core', 'api.js');

test('sanitization removes legacy phone fields and preserves business data', () => {
  const { sanitizeDataForSave } = require(helperPath);
  const result = sanitizeDataForSave({
    receivables: [{ id: 1, name: 'Ana', amount: 10, phone: '0999' }],
    receivableContacts: [{ id: 2, name: 'Ana', phone: '0999' }],
    payables: [], classes: [], memberships: [], savings: [],
  });

  expect(result.receivables).toEqual([{ id: 1, name: 'Ana', amount: 10 }]);
  expect(result.receivableContacts).toEqual([{ id: 2, name: 'Ana' }]);
});

test('contact helper merges names without duplicates', () => {
  const { buildReceivableContacts } = require(helperPath);
  const result = buildReceivableContacts(
    [{ id: 1, name: 'Ana' }],
    [{ id: 2, name: 'Ana' }, { id: 3, name: 'Beto' }]
  );
  expect(result).toEqual([{ id: 1, name: 'Ana' }, { id: 3, name: 'Beto' }]);
});

function loadApp() {
  const panel = { classList: { add() {}, remove() {} }, focus() {} };
  const elements = {
    'modal-container': {
      classList: { add() {}, remove() {}, contains() { return true; } },
      querySelector() { return panel; },
    },
    'modal-title': { textContent: '', classList: { add() {}, remove() {} } },
    'modal-targets': { classList: { add() {}, remove() {} } },
    'modal-body': { innerHTML: '' },
    'modal-save-btn': { textContent: '', onclick: null },
  };
  const window = {
    ControlPagosReportFormatter: {},
    ControlPagosReceivableData: require(helperPath),
  };
  const context = {
    window,
    document: {
      getElementById(id) { return elements[id] || null; },
      addEventListener() {},
      querySelectorAll() { return []; },
    },
    localStorage: { getItem() { return null; }, setItem() {} },
    console,
    Intl,
    Date,
    requestAnimationFrame(callback) { callback(); },
    setTimeout,
    clearTimeout,
  };
  vm.runInNewContext(fs.readFileSync(appPath, 'utf8'), context);
  return { app: window.app, elements, context };
}

test('a saved theme index that no longer exists falls back to Green Cascade', () => {
  const { app, context } = loadApp();
  app.applyTheme = () => {};
  for (const [saved, expected] of [['3', 3], ['9', 0], ['abc', 0], [null, 0]]) {
    context.localStorage.getItem = () => saved;
    app.loadTheme();
    expect(app.currentThemeIndex).toBe(expected);
  }
});

test('the quick-entry form comes before the records, so long histories do not bury it', () => {
  const { app } = loadApp();
  app.data = {
    receivables: Array.from({ length: 30 }, (_, i) => ({ id: i + 1, name: 'Ana', amount: '1', desc: `Consumo ${i + 1}`, date: '2026-11-01T10:00:00Z' })),
    receivableContacts: [], payables: [], classes: [], memberships: [], savings: [],
  };
  const container = { innerHTML: '' };

  app.renderGenericList(container, 'receivables', 'Por Cobrar', 'bg-emerald-500/10');

  const html = container.innerHTML;
  expect(html.indexOf('Agregar nuevo registro a Ana')).toBeGreaterThan(-1);
  expect(html.indexOf('Agregar nuevo registro a Ana')).toBeLessThan(html.indexOf('Consumo 1<'));
});

test('receivable and contact forms contain no phone inputs', () => {
  const { app, elements } = loadApp();
  expect(app.captureFormHtml('receivables', false)).not.toContain('phone');
  app.openModal('receivable-contact', 'Ana', { isEditing: true });
  expect(elements['modal-body'].innerHTML).not.toContain('phone');
});

test('API layer uses record-level writes and clears legacy financial storage', () => {
  const source = fs.readFileSync(apiPath, 'utf8');
  expect(source).toContain('_requestRecord("POST"');
  expect(source).toContain('_requestRecord("PATCH"');
  expect(source).toContain('_requestRecord("DELETE"');
  expect(source).toContain('localStorage.removeItem("controlPagosData_v1")');
  expect(source).not.toContain('localStorage.setItem("controlPagosData_v1"');
});

test('Google Drive OAuth is no longer loaded by the interface', () => {
  const html = fs.readFileSync(path.join(projectRoot, 'controlpagos', 'templates', 'index.html'), 'utf8');
  expect(html).not.toContain('accounts.google.com/gsi/client');
  expect(html).not.toContain('drive-actions');
});

test('visual assets are local and do not depend on a CDN', () => {
  const templates = ['index.html', 'login.html']
    .map((name) => fs.readFileSync(path.join(projectRoot, 'controlpagos', 'templates', name), 'utf8'))
    .join('\n');
  expect(templates).not.toContain('cdn.tailwindcss.com');
  expect(templates).not.toContain('cdnjs.cloudflare.com');
  expect(templates).not.toContain('fonts.googleapis.com');
  expect(templates).toContain('/static/css/style.css');
  expect(fs.existsSync(path.join(staticRoot, 'vendor', 'fontawesome', 'css', 'all.min.css'))).toBe(true);
});

test('Android backup uses the native bridge and desktop uses a browser download', () => {
  const source = fs.readFileSync(apiPath, 'utf8');
  expect(source).toContain('saveAndShareFile');
  expect(source).toContain("'/api/backup'");
  expect(source).not.toContain('/api/backup/database');
  expect(source).toContain('URL.createObjectURL');
});

test('mobile login supports device authentication without storing a password', () => {
  const source = fs.readFileSync(path.join(staticRoot, 'js', 'mobile', 'mobile-auth.js'), 'utf8');
  expect(source).toContain('/api/auth/device/login');
  expect(source).toContain('secureSet(TOKEN_KEY');
  expect(source).not.toContain('secureSet(PASSWORD');
  expect(source).not.toContain("secureSet('password'");
});

test('Android refreshes data on return and locks only after inactivity', () => {
  const apiSource = fs.readFileSync(apiPath, 'utf8');
  const mobileSource = fs.readFileSync(path.join(staticRoot, 'js', 'mobile', 'mobile-auth.js'), 'utf8');
  expect(apiSource).toContain('refreshVisibleData');
  expect(apiSource).toContain('visibilitychange');
  expect(mobileSource).toContain('INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000');
  expect(mobileSource).toContain("document.getElementById('device-login-area')?.classList.add('hidden')");
  expect(mobileSource).not.toContain('setTimeout(loginWithDevice');
});

test('mobile has pull to refresh, keeps the header above cards, and uses the web launcher icon', () => {
  const apiSource = fs.readFileSync(apiPath, 'utf8');
  const appSource = fs.readFileSync(appPath, 'utf8');
  const html = fs.readFileSync(path.join(projectRoot, 'controlpagos', 'templates', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(staticRoot, 'css', 'source.css'), 'utf8');
  const manifest = fs.readFileSync(path.join(projectRoot, 'mobile', 'android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8');
  const launcher = fs.readFileSync(path.join(projectRoot, 'mobile', 'android', 'app', 'src', 'main', 'res', 'drawable', 'ic_controlpagos_launcher.xml'), 'utf8');
  expect(apiSource).toContain('setupPullToRefresh');
  expect(apiSource).toContain('const threshold = 72');
  expect(html).toContain('id="pull-refresh-indicator"');
  expect(css).toContain('.app-header { z-index: 60; isolation: isolate; }');
  expect(appSource).toContain('group-delete');
  expect(manifest).toContain('@drawable/ic_controlpagos_launcher');
  expect(launcher).toContain('#3CA6A6');
  expect(launcher).toContain('#012E40');
});

test('mobile groups keep clean non-overlapping actions and refresh without a success toast', () => {
  const apiSource = fs.readFileSync(apiPath, 'utf8');
  const appSource = fs.readFileSync(appPath, 'utf8');
  const html = fs.readFileSync(path.join(projectRoot, 'controlpagos', 'templates', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(staticRoot, 'css', 'source.css'), 'utf8');
  expect(apiSource).not.toContain('Datos actualizados');
  expect(appSource).toContain('window.matchMedia');
  expect(css).toContain('.group-tools .icon-btn');
  expect(css).toContain('.inline-capture-box, .group-tools-more { display: none; }');
  expect(html).toContain('onclick="quickAdd()"');
  const serviceWorker = fs.readFileSync(path.join(staticRoot, 'service-worker.js'), 'utf8');
  expect(html).toContain('/static/css/style.css"');
  expect(html).not.toContain('?v=9');
  expect(serviceWorker).toContain('fetch(event.request)');
  expect(serviceWorker).toContain('caches.match(event.request)');
  expect(html).not.toContain("app.navigate('dashboard'); toggleMobileMenu()");
  expect(html).not.toContain("app.navigate('receivables'); toggleMobileMenu()");
});

test('the invisible toast never captures taps over Android navigation', () => {
  const css = fs.readFileSync(path.join(staticRoot, 'css', 'source.css'), 'utf8');
  expect(css).toContain('#toast { pointer-events: none; }');
});

test('temporary IDs are mapped independently for contacts and receivables', async () => {
  const fakeApp = {
    data: {
      receivableContacts: [{ id: 999, name: 'Ana' }],
      receivables: [{ id: 999, name: 'Ana', amount: '10' }],
    },
  };
  const context = {
    window: { app: fakeApp, addEventListener() {}, location: { assign() {} } },
    document: { querySelector() { return null; }, querySelectorAll() { return []; }, getElementById() { return null; } },
    navigator: { onLine: true },
    localStorage: { removeItem() {} },
    Headers,
    FormData,
    fetch,
    console,
    JSON,
    Map,
    Promise,
  };
  vm.runInNewContext(fs.readFileSync(apiPath, 'utf8'), context);
  fakeApp._requestRecord = async (_method, resource) => ({
    id: resource === 'receivableContacts' ? 10 : 20,
  });

  await fakeApp._syncCollection('receivableContacts', [], fakeApp.data.receivableContacts);
  await fakeApp._syncCollection('receivables', [], fakeApp.data.receivables);

  expect(fakeApp.data.receivableContacts[0].id).toBe(10);
  expect(fakeApp.data.receivables[0].id).toBe(20);
});

test('sync only patches locally changed records', async () => {
  const fakeApp = {
    data: { receivableContacts: [], receivables: [], payables: [], classes: [], memberships: [], savings: [] },
  };
  const context = {
    window: { app: fakeApp, addEventListener() {}, location: { assign() {} } },
    document: { querySelector() { return null; }, querySelectorAll() { return []; }, getElementById() { return null; } },
    navigator: { onLine: true },
    localStorage: { removeItem() {} },
    Headers, FormData, fetch, console, JSON, Map, Promise,
  };
  vm.runInNewContext(fs.readFileSync(apiPath, 'utf8'), context);
  fakeApp._serverData = {
    receivableContacts: [],
    receivables: [
      { id: 1, name: 'Ana', amount: '10', desc: '', date: '2026-09-01T00:00:00Z' },
      { id: 2, name: 'Beto', amount: '20', desc: '', date: '2026-09-01T00:00:00Z' },
    ],
    payables: [], classes: [], memberships: [], savings: [],
  };
  const desired = JSON.parse(JSON.stringify(fakeApp._serverData));
  desired.receivables[1].amount = '21.00';
  const writes = [];
  fakeApp._requestRecord = async (method, resource, item) => {
    writes.push({ method, resource, id: item.id });
    return item;
  };

  await fakeApp._syncDesiredState(desired);

  expect(writes).toEqual([{ method: 'PATCH', resource: 'receivables', id: 2 }]);
  expect(fakeApp._serverData.receivables[1].amount).toBe('21.00');
});

test('native bridge blocks outdated APKs using the backend minimum build', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'mobile', 'src', 'native-bridge.js'), 'utf8');
  expect(source).toContain("fetch('/api/app/version'");
  expect(source).toContain('App.getInfo()');
  expect(source).toContain('< minBuild');
  const bundle = fs.readFileSync(path.join(staticRoot, 'js', 'mobile', 'native-bridge.js'), 'utf8');
  expect(bundle).toContain('/api/app/version'); // el bundle servido está recompilado
});

test('mobile app points to the production domain over HTTPS', () => {
  const config = JSON.parse(fs.readFileSync(path.join(projectRoot, 'mobile', 'capacitor.config.json'), 'utf8'));
  expect(config.server.url).toBe('https://controlpagos.cfd');
  expect(config.server.cleartext).toBe(false);
});

function loadApi(fakeApp, fetchImpl = fetch) {
  const context = {
    window: { app: fakeApp, addEventListener() {}, location: { assign() {} } },
    document: { querySelector() { return null; }, querySelectorAll() { return []; }, getElementById() { return null; } },
    navigator: { onLine: true },
    localStorage: { removeItem() {} },
    Headers, FormData, fetch: fetchImpl, console: { ...console, error() {} }, JSON, Map, Promise,
  };
  vm.runInNewContext(fs.readFileSync(apiPath, 'utf8'), context);
  return fakeApp;
}

test('a failed first load records the error instead of passing off empty data as real', async () => {
  const toasts = [];
  const fakeApp = loadApi({ receivableData: require(helperPath), showToast: (msg, type) => toasts.push([msg, type]) }, async () => {
    throw new TypeError('Failed to fetch');
  });

  expect(await fakeApp.loadData()).toBe(false);
  expect(fakeApp._serverData).toBeNull();
  expect(fakeApp._loadError).toBe('No hay conexión con el servidor');
  expect(toasts).toEqual([['No hay conexión con el servidor', 'error']]);
});

test('a failed reload keeps the last good data', async () => {
  const good = { receivables: [{ id: 1, name: 'Ana', amount: 10 }] };
  const fakeApp = loadApi({ receivableData: require(helperPath), showToast() {}, data: good }, async () => {
    throw new TypeError('Failed to fetch');
  });
  fakeApp._serverData = good;

  await fakeApp.loadData();
  expect(fakeApp.data).toBe(good);
});

test('navigate shows the load error with a retry instead of $0.00 when nothing ever loaded', () => {
  const { app, elements } = loadApp();
  const message = { textContent: '' };
  elements['main-view'] = { innerHTML: '', classList: { remove() {} }, querySelector() { return message; } };
  app._loadError = 'No hay conexión con el servidor';
  app._serverData = null;

  app.navigate('dashboard');

  expect(elements['main-view'].innerHTML).toContain('Reintentar');
  expect(elements['main-view'].innerHTML).not.toContain('$0.00');
  expect(message.textContent).toBe('No hay conexión con el servidor');
});

test('dashboard counts the people with a pending balance, not fixed text', () => {
  const { app } = loadApp();
  app.data = {
    receivables: [
      { id: 1, name: 'Ana', amount: '10' },
      { id: 2, name: 'Ana', amount: '-10' },
      { id: 3, name: 'Beto', amount: '5' },
      { id: 4, name: 'Caro', amount: '', isNote: true, desc: 'recordar' },
    ],
    receivableContacts: [],
    payables: [{ id: 5, name: 'Tienda', amount: '3' }, { id: 6, name: 'Gualpa', amount: '2' }],
    classes: [], memberships: [], savings: [],
  };
  const container = { innerHTML: '' };

  app.renderDashboard(container);

  expect(container.innerHTML.split('>te debe<')).toHaveLength(2);
  expect(container.innerHTML.split('>le debes<')).toHaveLength(3);
  expect(container.innerHTML).not.toContain('title="Ana"');

  app.data.receivables = [];
  app.data.payables = [];
  app.renderDashboard(container);
  expect(container.innerHTML).toContain('Nadie te debe y no debes nada.');
  // Un total en cero no es ni ganancia ni deuda: sin verde ni rojo.
  expect(container.innerHTML).not.toContain('text-emerald-400');
  expect(container.innerHTML).not.toContain('text-rose-400');
});

test('dashboard leads with the net balance and lists who owes, biggest first, escaped', () => {
  const { app } = loadApp();
  app.data = {
    receivables: [
      { id: 1, name: 'Ana', amount: '5' },
      { id: 2, name: 'Beto <b>"x"', amount: '50' },
    ],
    receivableContacts: [],
    payables: [{ id: 3, name: 'Tienda', amount: '20' }],
    classes: [], memberships: [], savings: [],
  };
  const container = { innerHTML: '' };

  app.renderDashboard(container);
  const html = container.innerHTML;

  expect(html.indexOf('Balance neto')).toBeLessThan(html.indexOf('Me deben'));
  expect(html).toContain('$35,00');
  expect(html.indexOf('Beto')).toBeLessThan(html.indexOf('Ana'));
  expect(html).toContain('Beto &lt;b&gt;&quot;x&quot;');
  expect(html).not.toContain('<b>"x"');
  expect(html).toContain('aria-label="Copiar reporte de Ana"');
});

test('money and hours formatting uses dot for thousands and comma for decimals', () => {
  const formatter = require(path.join(staticRoot, 'js', 'domain', 'reportFormatter.js'));
  expect(formatter.formatMoney(1250.5)).toBe('$1.250,50');
  expect(formatter.formatMoney(-40)).toBe('-$40,00');
  expect(formatter.formatMoney(0)).toBe('$0,00');
  expect(formatter.formatHours(1.5)).toBe('1,5 h');
  expect(formatter.formatHours(-1)).toBe('-1 h');
});

test('WhatsApp report has one line per movement under Persona and TOTAL PENDIENTE', () => {
  const formatter = require(path.join(staticRoot, 'js', 'domain', 'reportFormatter.js'));
  const year = new Date().getFullYear();
  const text = formatter.buildGroupReportMessage('Casa', 'receivables', [
    { amount: '-4.5', desc: 'Abono', date: `${year}-08-16T15:00:00Z`, isNote: false },
    { amount: '307.6', desc: 'Almuerzo\n  familiar', date: `${year}-08-15T15:00:00Z`, isNote: false },
    { amount: '', desc: 'Nota interna', date: `${year}-08-17T15:00:00Z`, isNote: true },
  ]);
  expect(text.split('\n')).toEqual([
    '*Persona: Casa*',
    '*TOTAL PENDIENTE: $303,10*',
    '──────────────────',
    '*Detalle:*',
    '15/08 | *$307,60* | Almuerzo familiar',
    '16/08 | *-$4,50* | Abono',
  ]);
  expect(formatter.buildGroupReportMessage('Casa', 'receivables', [{ isNote: true, desc: 'Nota' }])).toBe('');
});

test('the statement names what the total means and shows the year only when it is not the current one', () => {
  const { buildStatement } = require(path.join(staticRoot, 'js', 'domain', 'reportFormatter.js'));
  const lastYear = new Date().getFullYear() - 1;
  const total = (type, item) => buildStatement('Ana', type, [item]).total;
  expect(total('receivables', { amount: '-180' })).toBe('SALDO A FAVOR: $180,00');
  expect(total('savings', { amount: '420' })).toBe('TOTAL AHORRADO: $420,00');
  expect(total('savings', { amount: '-20' })).toBe('TOTAL AHORRADO: -$20,00');
  expect(total('classes', { hours: '1.5' })).toBe('TOTAL PENDIENTE: 1,5 h');
  const [old, undated] = ['', `${lastYear}-11-19T15:00:00Z`].map((date) => ({ amount: '1', date })).reverse();
  expect(buildStatement('Ana', 'receivables', [old]).rows[0].date).toBe(`19/11/${String(lastYear).slice(2)}`);
  expect(buildStatement('Ana', 'receivables', [undated]).rows[0]).toMatchObject({ date: 'Sin fecha', desc: 'Sin detalle' });
});

// Lienzo falso: cada letra mide 7 px y se anota lo que se escribe.
async function withCanvas(run) {
  const previous = globalThis.document;
  globalThis.document = {
    createElement: () => {
      const texts = [];
      const ctx = {
        measureText: (text) => ({ width: text.length * 7 }),
        fillText: (text, x, y) => texts.push({ text, x, y, align: ctx.textAlign }),
        fillRect() {}, scale() {},
      };
      return { texts, getContext: () => ctx, toDataURL: () => 'data:image/png;base64,QUJD' };
    },
  };
  try {
    return await run(require(path.join(staticRoot, 'js', 'domain', 'receiptImage.js')));
  } finally {
    globalThis.document = previous;
  }
}

test('the receipt image says the same as the text and splits long histories into readable pages', () => withCanvas(({ buildReceiptPages }) => {
  const items = (count, desc = (i) => `Consumo ${i}`) => Array.from({ length: count }, (_, i) => ({ amount: '4.5', desc: desc(i), date: '2020-08-15T15:00:00Z' }));
  const words = (page) => page.texts.map(({ text }) => text);

  const [single, ...none] = buildReceiptPages('Casa', 'receivables', items(4));
  expect(none).toEqual([]);
  expect(words(single).slice(0, 6)).toEqual(['Persona: Casa', 'TOTAL PENDIENTE: $18,00', 'Detalle:', '15/08/20', '|', '$4,50']);

  const pages = buildReceiptPages('Casa', 'receivables', items(60));
  expect(pages.length).toBeGreaterThan(1);
  expect(pages.flatMap(words).filter((text) => text.startsWith('Consumo'))).toEqual(items(60).map(({ desc }) => desc));
  pages.forEach((page, i) => {
    expect(page.height).toBeLessThanOrEqual(1350);
    expect(words(page)).toContain(`${i + 1} de ${pages.length}`);
    expect(words(page)).toContain('TOTAL PENDIENTE: $270,00');
    expect(words(page).filter((text) => text.startsWith('Consumo')).length).toBeGreaterThan(5);
  });

  // Un enlace sin espacios no se sale ni pierde letras.
  const link = 'https://ejemplo.com/'.repeat(6);
  const [page] = buildReceiptPages('Casa', 'receivables', items(1, () => link));
  const lines = page.texts.slice(7);
  expect(lines.map(({ text }) => text).join('')).toBe(link);
  lines.forEach(({ text, x }) => expect(x + text.length * 7).toBeLessThanOrEqual(400 - 22));
  expect(buildReceiptPages('Casa', 'receivables', [{ isNote: true }])).toEqual([]);
}));

test('client lists render negative abonos in red, strict number inputs, and non-trash semantic icons', () => {
  const { app } = loadApp();
  app.data = {
    receivables: [
      { id: 1, name: 'Ana', amount: '100', desc: 'Cargo', date: '2026-11-01T10:00:00Z', isNote: false },
      { id: 2, name: 'Ana', amount: '-25', desc: 'Abono parcial', date: '2026-11-05T10:00:00Z', isNote: false },
    ],
    receivableContacts: [{ id: 1, name: 'Ana' }, { id: 2, name: 'Beto' }],
    payables: [], classes: [], memberships: [], savings: [],
  };
  const container = { innerHTML: '' };
  app.renderGenericList(container, 'receivables', 'Por Cobrar (Deben)');

  const html = container.innerHTML;
  expect(html).toContain('type="number"');
  expect(html).toContain('amt-neg');
  expect(html).toContain('-$25,00');
  expect(html).toContain('fa-fire');
  expect(html).toContain('fa-user-xmark');
  expect(html).not.toContain('fa-trash-can');
  // Ana tiene deuda -> fa-fire; Beto en $0,00 -> fa-user-xmark (no se muestran los dos a la vez).
  const anaIdx = html.indexOf('title="Ana"');
  const betoIdx = html.indexOf('title="Beto"');
  const anaSlice = html.slice(anaIdx, betoIdx);
  expect(anaSlice).toContain('fa-fire');
  expect(anaSlice).not.toContain('fa-user-xmark');
});

test('inline capture turns amount 0 into a note automatically in receivables', () => {
  const { app, elements } = loadApp();
  app.data = {
    receivables: [], receivableContacts: [{ id: 1, name: 'Ana' }],
    payables: [], classes: [], memberships: [], savings: [],
  };
  const cleanId = app.groupDomId('Ana');
  elements[`inline-amount-${cleanId}`] = { value: '0' };
  elements[`inline-desc-${cleanId}`] = { value: 'Llamar el viernes' };
  app.saveData = () => {};
  app.navigate = () => {};
  app.showToast = () => {};

  app.saveInlineItem('receivables', 'Ana', cleanId);

  expect(app.data.receivables).toHaveLength(1);
  expect(app.data.receivables[0].isNote).toBe(true);
  expect(app.data.receivables[0].amount).toBe('');
  expect(app.data.receivables[0].desc).toBe('Llamar el viernes');
});

test('PC entry reminder toast triggers once for active memberships due tomorrow', () => {
  const { app } = loadApp();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const yyyyMmDd = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
  app.data.memberships = [
    { id: 1, name: 'ChatGPT Plus', cost: '20', nextPayment: yyyyMmDd, active: true },
    { id: 2, name: 'Pausada', cost: '10', nextPayment: yyyyMmDd, active: false },
  ];
  const toasts = [];
  app.showToast = (msg, type) => toasts.push([msg, type]);

  expect(app.checkMembershipRemindersOnEntry()).toBe(true);
  expect(app.checkMembershipRemindersOnEntry()).toBe(false);
  expect(toasts).toHaveLength(1);
  expect(toasts[0][0]).toContain('ChatGPT Plus');
  expect(toasts[0][0]).toContain('$20,00');
  expect(toasts[0][1]).toBe('reminder');
});

test('login and offline pages read the saved theme before rendering', () => {
  const loginHtml = fs.readFileSync(path.join(projectRoot, 'controlpagos', 'templates', 'login.html'), 'utf8');
  const offlineHtml = fs.readFileSync(path.join(staticRoot, 'offline.html'), 'utf8');
  expect(loginHtml).toContain('localStorage.getItem("themeIndex")');
  expect(offlineHtml).toContain('localStorage.getItem("themeIndex")');
});

function loadDialogs() {
  const classes = (hidden) => {
    const set = new Set(hidden ? ['hidden'] : []);
    return { add: (...c) => c.forEach((x) => set.add(x)), remove: (...c) => c.forEach((x) => set.delete(x)), contains: (c) => set.has(c) };
  };
  const panel = { classList: classes(false) };
  const elements = {
    'modal-container': { id: 'modal-container', classList: classes(true), querySelector() { return panel; } },
    'receipt-modal': { id: 'receipt-modal', classList: classes(true) },
    'confirm-modal': { id: 'confirm-modal', classList: classes(true) },
    'confirm-modal-content': { classList: classes(false) },
    'confirm-delete-btn': { onclick: null },
    'confirm-title': { textContent: '' },
    'confirm-message': { textContent: '' },
    'modal-save-btn': { onclick: () => {} },
  };
  const window = { ControlPagosReportFormatter: {}, ControlPagosReceivableData: require(helperPath) };
  const context = {
    window, console, Intl, Date, setTimeout, clearTimeout,
    document: { getElementById: (id) => elements[id] || null, addEventListener() {}, querySelectorAll() { return []; } },
    localStorage: { getItem() { return null; }, setItem() {} },
    requestAnimationFrame(callback) { callback(); },
  };
  vm.runInNewContext(fs.readFileSync(appPath, 'utf8'), context);
  return { app: window.app, elements };
}

test('a double tap on Eliminar deletes only once', () => {
  const { app, elements } = loadDialogs();
  let deletes = 0;
  app.openConfirmModal('¿Borrar?', 'Detalle', () => { deletes += 1; });
  const confirm = elements['confirm-delete-btn'].onclick;
  confirm();
  if (elements['confirm-delete-btn'].onclick) elements['confirm-delete-btn'].onclick();
  expect(deletes).toBe(1);
  expect(elements['confirm-title'].textContent).toBe('¿Borrar?');
});

test('closing the form disarms Guardar so a second tap cannot duplicate the record', () => {
  const { app, elements } = loadDialogs();
  app.closeModal();
  expect(elements['modal-save-btn'].onclick).toBeNull();
});

test('Escape closes the topmost open dialog', () => {
  const { app, elements } = loadDialogs();
  const closed = [];
  app.closeConfirmModal = () => closed.push('confirm');
  app.closeReceiptModal = () => closed.push('receipt');
  app.closeModal = () => closed.push('form');
  const esc = { key: 'Escape', preventDefault() {} };
  app.handleDialogKeys(esc);
  expect(closed).toEqual([]);
  elements['modal-container'].classList.remove('hidden');
  elements['receipt-modal'].classList.remove('hidden');
  elements['confirm-modal'].classList.remove('hidden');
  app.handleDialogKeys(esc);
  elements['confirm-modal'].classList.add('hidden');
  app.handleDialogKeys(esc);
  elements['receipt-modal'].classList.add('hidden');
  app.handleDialogKeys(esc);
  expect(closed).toEqual(['confirm', 'receipt', 'form']);
});

test('amount sort orders positives first, then negatives by largest magnitude, and zeros at the bottom', () => {
  const { app } = loadApp();
  app.data = {
    receivables: [
      { id: 1, name: 'Casa', amount: '230' },
      { id: 2, name: 'Mateo', amount: '120' },
      { id: 3, name: 'Juan', amount: '-40' },
      { id: 4, name: 'Jeremy', amount: '-60' },
      { id: 5, name: 'Jimmy Pagos', amount: '-180' },
    ],
    receivableContacts: [
      { id: 10, name: 'Nelly' },
      { id: 11, name: 'Jhon' },
      { id: 12, name: 'Maye' },
    ],
    payables: [], classes: [], memberships: [], savings: [],
  };

  const ordered = app.getFilteredGroupEntries('receivables').map(([name]) => name);
  expect(ordered).toEqual(['Casa', 'Mateo', 'Jimmy Pagos', 'Jeremy', 'Juan', 'Jhon', 'Maye', 'Nelly']);

  app.sortState.receivables = 'alpha';
  const alpha = app.getFilteredGroupEntries('receivables').map(([name]) => name);
  expect(alpha).toEqual(['Casa', 'Jeremy', 'Jhon', 'Jimmy Pagos', 'Juan', 'Mateo', 'Maye', 'Nelly']);
});

test('production UI contains no prototype-only buttons, tabs, or simulated schedule copy', () => {
  const appSource = fs.readFileSync(appPath, 'utf8');
  const indexHtml = fs.readFileSync(path.join(projectRoot, 'controlpagos', 'templates', 'index.html'), 'utf8');
  const combined = `${appSource}\n${indexHtml}`;

  for (const banned of [
    'Probar aviso',
    'Probar toast',
    'Probar push',
    'Vista previa texto',
    'Fondo blanco de alto contraste',
    'Orden cronológico · textos largos sin distorsión',
    'aviso toast',
    '· 09:00',
    'wa-tabs',
  ]) {
    expect(combined).not.toContain(banned);
  }
  expect(indexHtml).toContain('id="receipt-modal"');
  expect(appSource).toContain('openReceiptModal');
});

test('clearing receivables debt for a client preserves their notes', () => {
  const { app } = loadApp();
  app.data = {
    receivables: [
      { id: 1, name: 'Casa', amount: '100', desc: 'Luz', isNote: false },
      { id: 2, name: 'Casa', amount: '', desc: 'Revisar factura', isNote: true },
      { id: 3, name: 'Ana', amount: '50', desc: 'Almuerzo', isNote: false },
    ],
    receivableContacts: [{ id: 1, name: 'Casa' }, { id: 2, name: 'Ana' }],
    payables: [], classes: [], memberships: [], savings: [],
  };
  app.saveData = () => {};
  app.closeConfirmModal = () => {};
  app.navigate = () => {};
  app.showToast = () => {};

  app.executeDeleteGroup('receivables', 'Casa');

  expect(app.data.receivables).toEqual([
    { id: 2, name: 'Casa', amount: '', desc: 'Revisar factura', isNote: true },
    { id: 3, name: 'Ana', amount: '50', desc: 'Almuerzo', isNote: false },
  ]);
});

test('dashboard telemetry ignores active memberships without a payment date when showing next due', () => {
  const { app } = loadApp();
  app.data = {
    receivables: [], receivableContacts: [], payables: [], classes: [], savings: [],
    memberships: [
      { id: 1, name: 'Dominio', cost: '12', nextPayment: '', active: true },
    ],
  };
  const container = { innerHTML: '' };

  app.renderDashboard(container);

  expect(container.innerHTML).toContain('1 activa');
  expect(container.innerHTML).toContain('Sin pagos próximos');
  expect(container.innerHTML).not.toContain('Dominio · Sin fecha');
});

function withData(app, overrides) {
  app.data = { receivables: [], receivableContacts: [], payables: [], classes: [], memberships: [], savings: [], ...overrides };
  return app;
}

test('dashboard names who overpaid without minus signs or lines to subtract', () => {
  const { app } = loadApp();
  withData(app, {
    receivables: [{ id: 1, name: 'Casa', amount: '230' }, { id: 2, name: 'Jimmy', amount: '-180' }],
    payables: [{ id: 3, name: 'Carlos', amount: '-15' }],
  });
  const container = { innerHTML: '' };
  app.renderDashboard(container);
  const list = container.innerHTML.slice(container.innerHTML.indexOf('Cuentas pendientes'), container.innerHTML.indexOf('dash-shoulder'));

  expect(list).toContain('pagó de más');
  expect(list).toContain('le pagaste de más');
  expect(list).toContain('$180,00');
  expect(list).not.toContain('-$');
  expect(list.indexOf('Casa')).toBeLessThan(list.indexOf('Jimmy'));
});

test('dashboard shows five people per group until asked for all', () => {
  const { app, elements } = loadApp();
  withData(app, { receivables: Array.from({ length: 7 }, (_, i) => ({ id: i + 1, name: `P${i}`, amount: '10' })) });
  const container = { innerHTML: '' };
  elements['main-view'] = container;
  app.renderDashboard(container);
  expect(container.innerHTML.split('acc-row ')).toHaveLength(6);
  expect(container.innerHTML).toContain('Ver las 7 personas');
  app.toggleAllPeople();
  expect(container.innerHTML.split('acc-row ')).toHaveLength(8);
  expect(container.innerHTML).toContain('Ver menos');
});

test('the sign of the amount decides: debt, abono, retiro or note, with the resulting balance', () => {
  const { app } = loadApp();
  withData(app, {
    receivables: [{ id: 1, name: 'Casa', amount: '230' }],
    savings: [{ id: 2, name: 'Fondo', amount: '420' }],
  });
  expect(app.describeResult('receivables', 'Casa', '10')).toEqual({ text: 'Casa queda en $240,00', tone: '' });
  expect(app.describeResult('receivables', 'Casa', '-40')).toEqual({ text: 'Abono. Casa queda en $190,00', tone: 'abono' });
  expect(app.describeResult('savings', 'Fondo', '-20')).toEqual({ text: 'Retiro. Fondo queda en $400,00', tone: 'abono' });
  expect(app.describeResult('receivables', 'Casa', '0').tone).toBe('note');
  expect(app.describeResult('payables', 'Nuevo', '0').tone).toBe('');
  expect(app.describeResult('receivables', 'Casa', '')).toEqual({ text: '', tone: '' });
  // Al editar, el monto anterior no se cuenta dos veces.
  expect(app.describeResult('receivables', 'Casa', '100', 230).text).toBe('Casa queda en $100,00');
});

test('the capture form asks for no movement type and keeps the "-" key on Android', () => {
  const { app } = loadApp();
  for (const type of ['receivables', 'payables', 'classes', 'savings']) {
    const html = app.captureFormHtml(type, false);
    expect(html).toContain('type="number"');
    expect(html).not.toContain('inputmode');
    expect(html).not.toContain('type="radio"');
    expect(html.includes('id="cap-note"')).toBe(type === 'receivables' || type === 'savings');
    expect(html).not.toContain('id="cap-remove"');
  }
  expect(app.captureFormHtml('receivables', true)).toContain('id="cap-remove"');
});

test('saving from the form stores the signed amount and reports the new balance', () => {
  const { app, elements } = loadApp();
  withData(app, { receivables: [{ id: 1, name: 'Casa', amount: '230' }] });
  const toasts = [];
  Object.assign(app, { saveData() {}, closeModal() {}, navigate() {}, showToast: (msg) => toasts.push(msg), editingIndex: null });
  elements['input-name'] = { value: 'Casa' };
  elements['input-amount'] = { value: '-40' };
  elements['input-desc'] = { value: 'Efectivo' };
  app.saveItem('receivables');
  expect(app.data.receivables[1]).toMatchObject({ name: 'Casa', amount: '-40', isNote: false });
  elements['input-amount'].value = '';
  app.saveItem('receivables');
  expect(app.data.receivables[2].isNote).toBe(true);
  expect(toasts).toEqual(['Casa queda en $190,00', 'Nota guardada en Casa']);
});

test('memberships are listed by payment date, inactive ones last', () => {
  const { app } = loadApp();
  withData(app, { memberships: [
    { id: 1, name: 'Inactiva', cost: '1', nextPayment: '2020-01-01', active: false },
    { id: 2, name: 'SinFecha', cost: '1', nextPayment: '', active: true },
    { id: 3, name: 'Tarde', cost: '1', nextPayment: '2099-05-01', active: true },
    { id: 4, name: 'Pronto', cost: '1', nextPayment: '2099-01-01', active: true },
  ] });
  const container = { innerHTML: '' };
  app.renderMemberships(container);
  const names = [...container.innerHTML.matchAll(/class="mem-name">([^<]+)</g)].map((m) => m[1]);
  expect(names).toEqual(['Pronto', 'Tarde', 'SinFecha', 'Inactiva']);
  // Cada tarjeta edita su propio registro aunque el orden cambie.
  expect(container.innerHTML.slice(container.innerHTML.indexOf('Pronto'))).toContain("app.editItem('memberships', 3)");
});

function loadBridge({ share = async () => {}, fetch, ...native } = {}) {
  const source = fs.readFileSync(path.join(projectRoot, 'mobile', 'src', 'native-bridge.js'), 'utf8').replace(/^import .*$/gm, '');
  const calls = { shared: [], sharedImages: [], copied: [], back: null, historyBack: 0 };
  const window = { history: { back() { calls.historyBack += 1; } }, location: {} };
  const document = { readyState: 'loading', addEventListener(name, handler) { calls.ready = handler; }, dispatchEvent: () => true };
  const fakes = {
    window, document, fetch,
    KeyboardEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } },
    App: { addListener(name, handler) { if (name === 'backButton') calls.back = handler; }, getInfo: async () => ({ build: '3' }) },
    Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android', isPluginAvailable: () => native.canInstall },
    registerPlugin: () => ({
      copy: async (options) => { calls.copied.push(options); },
      share: async (options) => { calls.sharedImages.push(options); },
      install: native.install,
    }),
    BiometricAuth: {}, SecureStorage: {}, Directory: { Cache: 'CACHE' },
    Filesystem: {
      writeFile: async ({ path: file }) => ({ uri: `file:///cache/${file}` }),
      addListener: async (name, handler) => { calls.progress = handler; return { remove() { calls.progress = null; } }; },
      downloadFile: native.downloadFile,
    },
    Share: { share: async (options) => { calls.shared.push(options); return share(options); } },
  };
  new Function(...Object.keys(fakes), source)(...Object.values(fakes));
  return { native: window.NativeApp, calls, document, window };
}

async function withWindow({ navigator, ...window }, run) {
  const previous = { window: globalThis.window, navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator') };
  globalThis.window = window;
  if (navigator) Object.defineProperty(globalThis, 'navigator', { value: navigator, configurable: true, writable: true });
  try {
    return await run(require(path.join(staticRoot, 'js', 'domain', 'receiptImage.js')));
  } finally {
    globalThis.window = previous.window;
    if (navigator) Object.defineProperty(globalThis, 'navigator', previous.navigator);
  }
}

test('on Android, copying the receipt copies it and never opens the share sheet', async () => {
  const { native, calls } = loadBridge();
  await withWindow({ NativeApp: native }, async (receipt) => {
    const canvas = { toDataURL: () => 'data:image/png;base64,QUJD' };
    await receipt.copyCanvasImage(canvas, 'Mateo Vega');
    // Cada imagen lleva su nombre: con el mismo, la app que pega podría mostrar la anterior.
    await receipt.copyCanvasImage(canvas, 'Mateo Vega', 2);
    expect(calls.copied).toEqual([{ uri: 'file:///cache/recibo-mateo-vega.png' }, { uri: 'file:///cache/recibo-mateo-vega-2.png' }]);
    expect(calls.shared).toEqual([]);
    expect(calls.sharedImages).toEqual([]);

    expect(await receipt.shareOrDownloadPages([canvas, canvas], 'Mateo Vega', '*Persona: Mateo Vega*')).toBe('shared');
    expect(calls.sharedImages).toEqual([{
      uris: ['file:///cache/recibo-mateo-vega-1.png', 'file:///cache/recibo-mateo-vega-2.png'],
      text: '*Persona: Mateo Vega*',
      dialogTitle: 'Compartir recibo',
    }]);
  });
});

test('in a phone browser, a failed copy never opens the share sheet and closing it is not an error', async () => {
  const shared = [];
  const navigator = {
    clipboard: { write: async () => { throw new Error('NotAllowedError'); } },
    canShare: () => true,
    share: async (data) => { shared.push(data); throw Object.assign(new Error('closed'), { name: 'AbortError' }); },
  };
  const canvas = { toBlob: (done) => done(new Blob(['x'], { type: 'image/png' })) };
  await withWindow({ navigator, ClipboardItem: class {}, matchMedia: () => ({ matches: true }) }, async (receipt) => {
    await expect(receipt.copyCanvasImage(canvas, 'Ana')).rejects.toThrow('NotAllowedError');
    expect(shared).toEqual([]);
    expect(await receipt.shareOrDownloadPages([canvas], 'Ana', 'pie')).toBe('shared');
    expect(shared[0].files.map((file) => file.name)).toEqual(['recibo-ana.png']);
  });
});

test('closing the Android share sheet is not an error, but a real failure is', async () => {
  for (const message of ['Share canceled', "Can't share while sharing is in progress"]) {
    const { native } = loadBridge({ share: async () => { throw new Error(message); } });
    expect(await native.saveAndShareFile('a.png', 'QUJD')).toBe(false);
  }
  const { native } = loadBridge({ share: async () => { throw new Error('disk full'); } });
  await expect(native.saveAndShareFile('a.png', 'QUJD')).rejects.toThrow('disk full');
});

test('the Android back button closes what is open before leaving the page', () => {
  const { calls, document } = loadBridge();
  document.dispatchEvent = (event) => { expect(event.key).toBe('Escape'); return false; };
  calls.back({ canGoBack: true });
  expect(calls.historyBack).toBe(0);
  document.dispatchEvent = () => true;
  calls.back({ canGoBack: false });
  expect(calls.historyBack).toBe(0);
  calls.back({ canGoBack: true });
  expect(calls.historyBack).toBe(1);
});

// Muestra la pantalla de actualización sobre un DOM mínimo: basta con el texto y el botón.
async function openUpdateScreen(options) {
  const element = () => ({
    attrs: {}, style: { setProperty() {} }, classList: { toggle() {} },
    setAttribute(name, value) { this.attrs[name] = String(value); },
    getAttribute(name) { return this.attrs[name]; },
    addEventListener(name, handler) { this.click = handler; },
    focus() {},
  });
  const text = element();
  const button = Object.assign(element(), { firstElementChild: element() });
  let shown = 0;
  const { calls, document, window } = loadBridge({
    ...options,
    fetch: async () => ({ ok: true, json: async () => ({ minBuild: options.minBuild ?? 4, downloadUrl: 'https://github.com/app.apk' }) }),
  });
  document.createElement = () => Object.assign(element(), { querySelector: (selector) => (selector === 'button' ? button : text) });
  document.body = { appendChild() { shown += 1; } };
  await calls.ready();
  return { calls, window, button, text, shown: () => shown, label: () => button.firstElementChild.textContent };
}

test('the app downloads and installs its update without leaving, retries after a failure and reuses the download', async () => {
  const downloads = [];
  const installs = [];
  let online = false;
  const screen = await openUpdateScreen({
    canInstall: true,
    async downloadFile({ url }) {
      downloads.push(url);
      if (!online) throw new Error('sin conexión');
      screen.calls.progress({ bytes: 3355443, contentLength: 5844112 });
      expect(screen.label()).toBe('Descargando 3,2 de 5,6 MB');
      screen.button.click(); // tocar otra vez mientras descarga no hace nada
      return { path: '/cache/controlpagos.apk' };
    },
    install: async (options) => { installs.push(options); },
  });
  expect(screen.shown()).toBe(1);
  expect(screen.label()).toBe('Actualizar');

  await screen.button.click();
  expect(screen.label()).toBe('Reintentar');
  expect(installs).toEqual([]);

  online = true;
  await screen.button.click();
  expect(screen.label()).toBe('Instalar');
  expect(downloads).toEqual(['https://github.com/app.apk', 'https://github.com/app.apk']);

  await screen.button.click(); // canceló en Android: se reabre el instalador sin descargar otra vez
  expect(downloads).toHaveLength(2);
  expect(installs).toEqual([{ path: '/cache/controlpagos.apk' }, { path: '/cache/controlpagos.apk' }]);
  expect(screen.window.location.href).toBeUndefined();
});

test('an APK that cannot install updates falls back to the browser, and an up-to-date one sees nothing', async () => {
  const old = await openUpdateScreen({ canInstall: false });
  expect(old.label()).toBe('Descargar');
  await old.button.click();
  expect(old.window.location.href).toBe('https://github.com/app.apk');
  expect((await openUpdateScreen({ canInstall: true, minBuild: 3 })).shown()).toBe(0);
});

test('the APK version and the minimum build required by the server match', () => {
  const gradle = fs.readFileSync(path.join(projectRoot, 'mobile', 'android', 'app', 'build.gradle'), 'utf8');
  const config = fs.readFileSync(path.join(projectRoot, 'controlpagos', 'config.py'), 'utf8');
  expect(Number(config.match(/MIN_APP_BUILD = (\d+)/)[1])).toBeLessThanOrEqual(Number(gradle.match(/versionCode (\d+)/)[1]));
  expect(gradle).toMatch(/versionName "\d+\.\d+\.\d+"/); // de aquí sale el tag app-vX.Y.Z
});

test('the server is never deployed before the APK it requires is published', () => {
  const deploy = fs.readFileSync(path.join(projectRoot, '.github', 'workflows', 'deploy.yml'), 'utf8');
  expect(deploy).toContain('uses: ./.github/workflows/apk.yml');
  expect(deploy).toMatch(/ {2}vps:\s+needs: \[pruebas, apk\]/);
});

test('copying text falls back when the WebView rejects the clipboard, and only fails if both do', async () => {
  const { app, context } = loadApp();
  let copied = null;
  let accept = true;
  const area = { style: {}, focus() {}, select() {}, remove() {} };
  Object.assign(context.document, {
    activeElement: null,
    body: { append() {} },
    createElement: () => area,
    execCommand: () => { if (accept) copied = area.value; return accept; },
  });
  context.navigator = { clipboard: { writeText: async () => { throw new Error('NotAllowedError'); } } };
  await app.writeClipboardText('Persona: Casa');
  expect(copied).toBe('Persona: Casa');
  accept = false;
  await expect(app.writeClipboardText('x')).rejects.toThrow('NotAllowedError');
});
