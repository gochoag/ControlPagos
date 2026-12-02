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

  // Persona y TOTAL PENDIENTE arriba; una sola lista cronológica por fecha con
  // fecha+monto en línea 1 y detalle limpio debajo para que descripciones largas
  // nunca distorsionen el mensaje en WhatsApp.
  function buildGroupReportMessage(name, type, items, options) {
    const config = options || {};
    const locale = config.locale || "es-EC";
    const validItems = (items || [])
      .filter((item) => !item.isNote)
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

    if (!validItems.length) {
      return "";
    }

    const isClasses = type === "classes";
    const total = validItems.reduce((sum, item) => {
      return sum + Number(isClasses ? item.hours : item.amount);
    }, 0);
    const totalStr = isClasses ? formatHours(total) : formatMoney(total);

    const lines = [
      `*Persona: ${name}*`,
      `*TOTAL PENDIENTE: ${totalStr}*`,
      "──────────────────",
      "*Detalle:*",
      "",
    ];

    validItems.forEach((item, index) => {
      const value = isClasses ? formatHours(item.hours) : formatMoney(item.amount);
      const date = formatDate(item.date, locale);
      const detail = String(item.desc || "").trim() || "Sin detalle";
      lines.push(`• ${date} — *${value}*`);
      lines.push(`  ${detail}`);
      if (index < validItems.length - 1) {
        lines.push("");
      }
    });

    lines.push("──────────────────");
    lines.push("Generado por ControlPagos");
    return lines.join("\n");
  }

  return {
    buildGroupReportMessage,
    formatDate,
    formatHours,
    formatMoney,
  };
});
