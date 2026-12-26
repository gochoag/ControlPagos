(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./reportFormatter.js"));
  } else {
    root.ControlPagosReceiptImage = factory(root.ControlPagosReportFormatter);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (formatter) {
  // Hasta 900 × 1350 px por imagen: WhatsApp reduce las fotos de más de unos 1600 px.
  const WIDTH = 400, MAX_HEIGHT = 600, SCALE = 2.25;
  const PAD = 22, INNER = WIDTH - PAD * 2, LINE = 18, GAP = 7, BAR = 17, BOTTOM = 14;
  const INK = "#111827", SOFT = "#4b5563", NEGATIVE = "#b42336";
  const font = (weight, size) => `${weight} ${size}px "Segoe UI Variable", "Segoe UI", Roboto, system-ui, sans-serif`;
  const BODY = font(400, 14), BOLD = font(700, 14), HEAD = font(700, 17);

  function wrapTextLines(ctx, text, maxWidth) {
    const lines = [];
    let current = "";
    for (const word of text.split(" ")) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) lines.push(current);
      current = "";
      // Un enlace o código sin espacios se parte por letras para que no se salga.
      for (const char of word) {
        if (current && ctx.measureText(current + char).width > maxWidth) {
          lines.push(current);
          current = "";
        }
        current += char;
      }
    }
    return [...lines, current];
  }

  // El mismo estado de cuenta que se envía como texto, repartido en imágenes legibles en el celular.
  function buildReceiptPages(name, type, items) {
    const statement = formatter.buildStatement(name, type, items);
    if (!statement.rows.length) return [];

    const measure = document.createElement("canvas").getContext("2d");
    const widest = (style, key) => {
      measure.font = style;
      return Math.max(...statement.rows.map((row) => measure.measureText(row[key]).width));
    };
    const dateWidth = widest(BODY, "date");
    const amountRight = PAD + dateWidth + BAR + widest(BOLD, "amount");
    const descX = amountRight + BAR;
    measure.font = BODY;
    const rows = statement.rows.map((row) => {
      const lines = wrapTextLines(measure, row.desc, WIDTH - PAD - descX);
      return { ...row, lines, height: lines.length * LINE + GAP };
    });
    measure.font = HEAD;
    const head = [...wrapTextLines(measure, statement.person, INNER), ...wrapTextLines(measure, statement.total, INNER)];
    const top = 20 + head.length * 23 + 50;

    const paginate = (maxHeight) => {
      const pages = [[]];
      let y = top;
      rows.forEach((row) => {
        if (y + row.height > maxHeight - BOTTOM && pages[pages.length - 1].length) {
          pages.push([]);
          y = top;
        }
        y += row.height;
        pages[pages.length - 1].push(row);
      });
      return pages;
    };
    // Reparte parejo: evita una última imagen con un solo movimiento.
    let pages = paginate(MAX_HEIGHT);
    for (let cap = MAX_HEIGHT - 10; pages.length > 1 && cap > top + 60; cap -= 10) {
      const tighter = paginate(cap);
      if (tighter.length > pages.length) break;
      pages = tighter;
    }
    const height = Math.ceil(top + BOTTOM + Math.max(...pages.map((page) => page.reduce((sum, row) => sum + row.height, 0))));

    return pages.map((page, index) => {
      const canvas = document.createElement("canvas");
      canvas.width = WIDTH * SCALE;
      canvas.height = Math.round(height * SCALE);
      const ctx = canvas.getContext("2d");
      const draw = (text, x, y, style, color, align = "left") => {
        ctx.font = style;
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(text, x, y);
      };
      ctx.scale(SCALE, SCALE);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, WIDTH, height);

      head.forEach((line, i) => draw(line, PAD, 38 + i * 23, HEAD, INK));
      ctx.fillStyle = INK;
      ctx.fillRect(PAD, top - 43, INNER, 1.25);
      draw("Detalle:", PAD, top - 19, BOLD, INK);
      if (pages.length > 1) draw(`${index + 1} de ${pages.length}`, WIDTH - PAD, top - 19, BODY, SOFT, "right");

      let y = top + 13;
      page.forEach((row) => {
        draw(row.date, PAD, y, BODY, INK);
        draw("|", PAD + dateWidth + BAR / 2, y, BODY, SOFT, "center");
        draw(row.amount, amountRight, y, BOLD, row.value < 0 ? NEGATIVE : INK, "right");
        draw("|", amountRight + BAR / 2, y, BODY, SOFT, "center");
        row.lines.forEach((line, i) => draw(line, descX, y + i * LINE, BODY, INK));
        y += row.height;
      });
      return canvas;
    });
  }

  // number: posición de la imagen cuando el recibo tiene varias.
  function receiptFilename(name, number) {
    const slug = String(name || "recibo")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "recibo";
    return `recibo-${slug}${number ? `-${number}` : ""}.png`;
  }

  const isNativeAndroid = () => window.NativeApp?.isNativeAndroid?.() === true;
  const toBase64 = (canvas) => canvas.toDataURL("image/png").split(",", 2)[1];
  const toBlob = (canvas) => new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No se pudo generar la imagen"))), "image/png");
  });

  // Con el dedo se comparte; con mouse se descarga.
  function canShareImages() {
    if (isNativeAndroid()) return true;
    if (!navigator.canShare || !window.matchMedia("(pointer: coarse)").matches) return false;
    return navigator.canShare({ files: [new File(["x"], "recibo.png", { type: "image/png" })] });
  }

  async function shareOrDownloadPages(pages, name, text) {
    const filenames = pages.map((_, i) => receiptFilename(name, pages.length > 1 && i + 1));
    if (isNativeAndroid()) {
      const images = pages.map((canvas, i) => ({ filename: filenames[i], data: toBase64(canvas) }));
      await window.NativeApp.shareImages(images, { text, dialogTitle: "Compartir recibo" });
      return "shared";
    }
    if (canShareImages()) {
      const files = await Promise.all(pages.map(async (canvas, i) => new File([await toBlob(canvas)], filenames[i], { type: "image/png" })));
      try {
        await navigator.share({ files, text });
      } catch (err) {
        if (err.name !== "AbortError") throw err; // cerró el menú de compartir
      }
      return "shared";
    }
    pages.forEach((canvas, i) => {
      const link = document.createElement("a");
      link.download = filenames[i];
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
    });
    return "downloaded";
  }

  // Solo copia: si no se puede, falla. Compartir o descargar es el otro botón.
  async function copyCanvasImage(canvas, name, number) {
    if (isNativeAndroid()) {
      await window.NativeApp.copyImage(receiptFilename(name, number), toBase64(canvas));
      return;
    }
    // Safari exige pedir el portapapeles en el mismo toque, por eso recibe la promesa.
    await navigator.clipboard.write([new window.ClipboardItem({ "image/png": toBlob(canvas) })]);
  }

  return {
    buildReceiptPages,
    canShareImages,
    copyCanvasImage,
    receiptFilename,
    shareOrDownloadPages,
  };
});
