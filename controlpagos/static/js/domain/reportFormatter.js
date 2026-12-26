(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ControlPagosReportFormatter = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  // "." para miles y "," para decimales (ej. $1.250,50 / -$40,00 / $0,00).
  function formatMoney(amount) {
    const num = Number(amount || 0);
    const safe = Math.abs(num) < 0.0005 ? 0 : num;
    const sign = safe < 0 ? "-" : "";
    const [intPart, decPart] = Math.abs(safe).toFixed(2).split(".");
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${sign}$${grouped},${decPart}`;
  }

  function formatHours(hours) {
    const num = Number(hours || 0);
    const safe = Math.abs(num) < 0.0005 ? 0 : num;
    const str = Number.isInteger(safe) ? String(safe) : safe.toFixed(1).replace(".", ",");
    return `${str} h`;
  }

  function formatDate(iso, locale) {
    if (!iso) return "";
    const d = String(iso).length === 10 ? new Date(iso + "T00:00:00") : new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(locale || "es-EC", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  // Estado de cuenta de una persona. El texto y la imagen salen de aquí para que digan lo mismo.
  function buildStatement(name, type, items) {
    const format = type === "classes" ? formatHours : formatMoney;
    const currentYear = String(new Date().getFullYear());
    const rows = (items || [])
      .filter((item) => !item.isNote)
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")))
      .map((item) => {
        const value = Number((type === "classes" ? item.hours : item.amount) || 0);
        const [day, month, year] = formatDate(item.date).split("/");
        return {
          value,
          amount: format(value),
          // El año solo aparece si no es el actual.
          date: day ? `${day}/${month}${year === currentYear ? "" : `/${year.slice(2)}`}` : "Sin fecha",
          desc: String(item.desc || "").trim().replace(/\s+/g, " ") || "Sin detalle",
        };
      });
    const total = rows.reduce((sum, row) => sum + row.value, 0);
    const overpaid = type !== "savings" && total < -0.005;
    const label = type === "savings" ? "TOTAL AHORRADO" : overpaid ? "SALDO A FAVOR" : "TOTAL PENDIENTE";
    return { rows, person: `Persona: ${name}`, total: `${label}: ${format(overpaid ? -total : total)}` };
  }

  // Una línea por movimiento: en el celular el detalle ocupa poco y se lee de un vistazo.
  function buildGroupReportMessage(name, type, items) {
    const statement = buildStatement(name, type, items);
    if (!statement.rows.length) return "";
    return [
      `*${statement.person}*`,
      `*${statement.total}*`,
      "──────────────────",
      "*Detalle:*",
      ...statement.rows.map((row) => `${row.date} | *${row.amount}* | ${row.desc}`),
    ].join("\n");
  }

  return {
    buildGroupReportMessage,
    buildStatement,
    formatDate,
    formatHours,
    formatMoney,
  };
});
