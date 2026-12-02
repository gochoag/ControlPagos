(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./reportFormatter.js"));
  } else {
    root.ControlPagosReceiptImage = factory(root.ControlPagosReportFormatter);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (formatter) {
  function wrapTextLines(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    if (!words.length) return ["Sin detalle"];
    const lines = [];
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  }

  // Recibo PNG sobre fondo blanco puro (#FFFFFF) de alto contraste:
  // Persona + TOTAL PENDIENTE arriba, lista cronológica única con salto de línea
  // completo para descripciones largas, y abonos negativos en rojo accesible.
  function renderReceiptCanvas(canvas, name, type, items, options) {
    if (!canvas) return null;
    const locale = (options && options.locale) || "es-EC";
    const valid = (items || [])
      .filter((item) => !item.isNote)
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    if (!valid.length) return null;

    const isClasses = type === "classes";
    const total = valid.reduce((sum, item) => sum + Number(isClasses ? item.hours : item.amount || 0), 0);
    const totalStr = isClasses ? formatter.formatHours(total) : formatter.formatMoney(total);

    const scale = 2;
    const width = 460;
    const padX = 32;
    const contentW = width - padX * 2;

    const measureCanvas = document.createElement("canvas");
    const mctx = measureCanvas.getContext("2d");
    mctx.font = "400 13.5px 'Segoe UI', system-ui, sans-serif";

    const prepared = valid.map((item) => {
      const desc = String(item.desc || "").trim() || "Sin detalle";
      return { item, wrapped: wrapTextLines(mctx, desc, contentW - 10) };
    });

    let rowsHeight = 0;
    prepared.forEach(({ wrapped }) => {
      rowsHeight += 24 + wrapped.length * 19 + 18;
    });

    const height = 192 + Math.max(40, rowsHeight) + 54;
    canvas.width = width * scale;
    canvas.height = height * scale;

    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    const xL = padX;
    const xR = width - padX;
    let y = 38;

    ctx.textAlign = "left";
    ctx.fillStyle = "#4b5563";
    ctx.font = "500 12.5px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Persona", xL, y);

    ctx.textAlign = "right";
    ctx.fillText(formatter.formatDate(new Date().toISOString(), locale), xR, y);

    y += 28;
    ctx.textAlign = "left";
    ctx.fillStyle = "#111827";
    ctx.font = "700 22px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(String(name || ""), xL, y);

    y += 18;
    ctx.strokeStyle = "#e5e7eb";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xL, y);
    ctx.lineTo(xR, y);
    ctx.stroke();

    y += 26;
    ctx.fillStyle = "#4b5563";
    ctx.font = "600 12.5px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("TOTAL PENDIENTE", xL, y);

    ctx.textAlign = "right";
    ctx.fillStyle = total < -0.005 ? "#b42336" : "#111827";
    ctx.font = "700 24px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(totalStr, xR, y + 4);

    y += 22;
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(xL, y);
    ctx.lineTo(xR, y);
    ctx.stroke();

    y += 28;
    ctx.textAlign = "left";
    ctx.fillStyle = "#374151";
    ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Detalle", xL, y);

    y += 22;
    prepared.forEach(({ item, wrapped }, idx) => {
      const raw = Number(isClasses ? item.hours : item.amount || 0);
      const isNeg = raw < 0;
      const valTxt = isClasses ? formatter.formatHours(raw) : formatter.formatMoney(raw);

      ctx.textAlign = "left";
      ctx.fillStyle = "#4b5563";
      ctx.font = "600 12.5px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(formatter.formatDate(item.date, locale), xL, y);

      ctx.textAlign = "right";
      ctx.fillStyle = isNeg ? "#b42336" : "#111827";
      ctx.font = "700 14.5px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(valTxt, xR, y);

      y += 20;
      ctx.textAlign = "left";
      ctx.fillStyle = "#1f2937";
      ctx.font = "400 13.5px 'Segoe UI', system-ui, sans-serif";
      wrapped.forEach((line) => {
        ctx.fillText(line, xL, y);
        y += 19;
      });

      if (idx < prepared.length - 1) {
        ctx.strokeStyle = "#eceff2";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(xL, y - 5);
        ctx.lineTo(xR, y - 5);
        ctx.stroke();
      }
      y += 18;
    });

    ctx.strokeStyle = "#e5e7eb";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xL, height - 38);
    ctx.lineTo(xR, height - 38);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#6b7280";
    ctx.font = "500 11.5px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Generado por ControlPagos", xL, height - 18);

    return canvas;
  }

  function receiptFilename(name) {
    const slug = String(name || "recibo")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "recibo";
    return `recibo-${slug}.png`;
  }

  async function shareOrDownloadCanvas(canvas, name) {
    const filename = receiptFilename(name);
    const dataUrl = canvas.toDataURL("image/png");
    if (window.NativeApp && typeof window.NativeApp.isNativeAndroid === "function" && window.NativeApp.isNativeAndroid()) {
      const base64 = dataUrl.split(",", 2)[1];
      await window.NativeApp.saveAndShareFile(filename, base64);
      return "shared";
    }
    const link = document.createElement("a");
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return "downloaded";
  }

  async function copyCanvasImage(canvas, name) {
    if (window.NativeApp && typeof window.NativeApp.isNativeAndroid === "function" && window.NativeApp.isNativeAndroid()) {
      return shareOrDownloadCanvas(canvas, name);
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("No se pudo generar la imagen");
    if (navigator.clipboard && typeof window.ClipboardItem === "function") {
      try {
        await navigator.clipboard.write([new window.ClipboardItem({ "image/png": blob })]);
        return "copied";
      } catch (_) {
        // Fallback a descarga PNG si el navegador restringe imágenes en portapapeles.
      }
    }
    return shareOrDownloadCanvas(canvas, name);
  }

  return {
    copyCanvasImage,
    receiptFilename,
    renderReceiptCanvas,
    shareOrDownloadCanvas,
    wrapTextLines,
  };
});
