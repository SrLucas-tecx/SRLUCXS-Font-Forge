(function () {
  const CHARS = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZabcdefghijklmnñopqrstuvwxyz0123456789ÁÉÍÓÚÜáéíóúü.,-!¡?¿".split("");
  const GLYPH_GROUPS = {
    all: CHARS,
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
    lowercase: "abcdefghijklmnopqrstuvwxyz".split(""),
    accented: "ÑÁÉÍÓÚÜñáéíóúü".split(""),
    symbols: ".,-!¡?¿".split(""),
    numbers: "0123456789".split("")
  };
  const CANVAS_RESOLUTIONS = [256, 500, 768, 1024];
  const history = [];
  const KEY = "fontforge-glyphs";
  const CANVAS_SIZE_KEY = "fontforge-canvas-size";
  const FONT_DB_NAME = "fontforge-library";
  const FONT_STORE_NAME = "fonts";
  let previewId = 0, previewFace;
  let savedFontProjects = [];
  const state = {
    activeChar: "A",
    glyphFilter: "all",
    tool: "pen",
    brushSize: 18,
    drawing: false,
    importedGlyph: null,
    glyphs: {}
  };
  const AI_GUIDE_MARKDOWN = `# Crear tu tipografía con ayuda de IA

Esta aplicación no se conecta directamente a servicios de inteligencia artificial. Puedes usar una herramienta de IA externa para preparar una hoja de caracteres y luego importarla aquí.

## Caracteres e idiomas disponibles

La cuadrícula contiene **83 glifos**. Los filtros organizan los caracteres; no cambian el estilo visual de la tipografía:

- **Mayúsculas:** A-Z.
- **Minúsculas:** a-z.
- **Especiales con acento:** Ñ, ñ, Á, É, Í, Ó, Ú, Ü y sus versiones minúsculas.
- **Especiales sin acento:** punto, coma, guion, signos de exclamación y signos de interrogación (incluidos ¡ y ¿).
- **Números:** 0-9.

El conjunto permite escribir en **español** (incluye Ñ, vocales acentuadas, Ü y signos ¿¡) y en **inglés básico** (A-Z). Esta versión tiene la interfaz en español y no ofrece un selector de idioma. No incluye todos los caracteres de otros idiomas, por ejemplo ç, å o ß.

Para crear una hoja con otros grupos, define las columnas, filas y el orden exacto de caracteres en **Hoja A-Z**. La aplicación asigna cada celda según ese orden; no detecta qué letra hay en la imagen.

## 1. Prepara una hoja de letras

- Pide una imagen limpia con una cuadrícula exacta de **7 columnas y 4 filas**.
- Para el estándar A-Z, coloca las letras de izquierda a derecha y de arriba abajo: ABCDEFG / HIJKLMN / OPQRSTU / VWXYZ. Deja vacías las dos últimas celdas.
- Usa una sola letra centrada por celda, de tamaño parecido y sin texto adicional, marcos ni adornos.
- Elige alto contraste y fondo uniforme. La aplicación divide la imagen en partes iguales; no reconoce letras con OCR.
- Revisa cuidadosamente la imagen generada: las IA pueden deformar, repetir o cambiar caracteres.

## Prompt sugerido

Genera una hoja de referencia tipográfica en blanco y negro con exactamente 7 columnas y 4 filas. Coloca las letras mayúsculas A-Z, en orden de lectura de izquierda a derecha y de arriba abajo: primera fila A-G, segunda H-N, tercera O-U y cuarta V-Z; deja vacías las dos últimas celdas. Una sola letra centrada por celda, trazos negros sobre fondo blanco, tamaño uniforme, cuadrícula regular. No agregues bordes, etiquetas, números, sombras ni otros símbolos.

## 2. Importa la hoja

1. Abre la pestaña **Hoja A-Z**.
2. Usa **Restablecer estándar A-Z (7 × 4)** para cargar la configuración estándar.
3. Selecciona la imagen generada. Si las letras son blancas sobre fondo negro, activa **Invertir colores al importar** antes de cargarla.
4. La hoja se recorta y se guarda automáticamente. Revisa los glifos en la cuadrícula; las celdas vacías o ilegibles no generan glifos.

## 3. Corrige caracteres individuales

Selecciona el glifo que quieras corregir y usa **Dibujar / Subir letra**. Al subir una imagen individual, revisa la vista previa en el lienzo, ajusta el umbral o la inversión y pulsa **Guardar glifo** para confirmar.

## 4. Guarda y exporta

Usa **Guardar tipografía** para conservar el proyecto en la biblioteca local del navegador. Después pulsa **Exportar .OTF** para descargar la fuente. La aplicación procesa las imágenes en el navegador; no envía tus archivos a un servicio de IA.
`;

  // Referencias del DOM
  const canvas = document.getElementById("glyphCanvas");
  const ctx = canvas.getContext("2d");
  const canvasResolution = document.getElementById("canvasResolution");
  const glyphGrid = document.getElementById("glyphGrid");
  const activeCharLabel = document.getElementById("activeCharLabel");
  const editorCharTitle = document.getElementById("editorCharTitle");
  const loadedCount = document.getElementById("loadedCount");
  const totalCount = document.getElementById("totalCount");
  const previewText = document.getElementById("previewText");
  const previewStage = document.getElementById("previewStage");
  const statusMessage = document.getElementById("statusMessage");
  const thresholdInput = document.getElementById("traceThreshold");
  const thresholdVal = document.getElementById("thresholdVal");
  const invertColors = document.getElementById("invertColors");
  const brushInput = document.getElementById("brushSize");
  const brushVal = document.getElementById("brushVal");
  const curveGuide = document.getElementById("curveGuide");
  const prevCharButton = document.getElementById("btnPrevChar");
  const nextCharButton = document.getElementById("btnNextChar");
  const savedFontList = document.getElementById("savedFontList");
  const loadSavedFontButton = document.getElementById("btnLoadSavedFont");
  const downloadSavedFontButton = document.getElementById("btnDownloadSavedFont");
  const deleteSavedFontButton = document.getElementById("btnDeleteSavedFont");

  totalCount.textContent = String(CHARS.length);

  function setStatus(msg) {
    statusMessage.textContent = msg;
  }

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function renderGuideMarkdown(markdown) {
    const blocks = [];
    const paragraph = [];
    let listTag = "";

    function flushParagraph() {
      if (!paragraph.length) return;
      const text = paragraph.map(escapeHtml).join(" ");
      blocks.push(`<p>${text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")}</p>`);
      paragraph.length = 0;
    }

    function closeList() {
      if (!listTag) return;
      blocks.push(`</${listTag}>`);
      listTag = "";
    }

    markdown.split("\n").forEach((line) => {
      const heading = /^(#{1,3})\s+(.+)$/.exec(line);
      const unorderedItem = /^\s*-\s+(.+)$/.exec(line);
      const orderedItem = /^\s*\d+\.\s+(.+)$/.exec(line);

      if (!line.trim()) {
        flushParagraph();
        closeList();
      } else if (heading) {
        flushParagraph();
        closeList();
        const level = heading[1].length;
        blocks.push(`<h${level}>${escapeHtml(heading[2])}</h${level}>`);
      } else if (unorderedItem || orderedItem) {
        flushParagraph();
        const nextListTag = unorderedItem ? "ul" : "ol";
        if (listTag !== nextListTag) {
          closeList();
          listTag = nextListTag;
          blocks.push(`<${listTag}>`);
        }
        const itemText = escapeHtml((unorderedItem || orderedItem)[1])
          .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
        blocks.push(`<li>${itemText}</li>`);
      } else {
        closeList();
        paragraph.push(line.trim());
      }
    });

    flushParagraph();
    closeList();
    return blocks.join("");
  }

  function updateRangeProgress(input) {
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 100;
    const value = Number(input.value);
    const progress = ((value - min) / (max - min)) * 100;
    input.style.setProperty("--range-progress", `${progress}%`);
  }

  function setCanvasResolution(size, persist) {
    if (!CANVAS_RESOLUTIONS.includes(size)) {
      setStatus("Selecciona una resolución disponible.");
      return;
    }

    if (canvas.width !== size || canvas.height !== size) {
      const previousCanvas = document.createElement("canvas");
      previousCanvas.width = canvas.width;
      previousCanvas.height = canvas.height;
      previousCanvas.getContext("2d").drawImage(canvas, 0, 0);

      canvas.width = size;
      canvas.height = size;
      ctx.drawImage(previousCanvas, 0, 0, size, size);
      history.length = 0;
    }

    canvasResolution.value = String(size);

    if (persist) {
      try {
        localStorage.setItem(CANVAS_SIZE_KEY, String(size));
      } catch (err) {
        setStatus("No se pudo guardar la resolución elegida: " + err.message);
      }
    }
  }

  function restoreCanvasResolution() {
    try {
      const savedSize = Number(localStorage.getItem(CANVAS_SIZE_KEY));
      if (CANVAS_RESOLUTIONS.includes(savedSize)) setCanvasResolution(savedSize, false);
    } catch (err) {
      setStatus("No se pudo cargar la resolución guardada: " + err.message);
    }
  }

  function openFontLibrary() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("Este navegador no permite guardar la biblioteca local."));
        return;
      }

      const request = window.indexedDB.open(FONT_DB_NAME, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(FONT_STORE_NAME, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("No se pudo abrir la biblioteca."));
    });
  }

  async function accessFontLibrary(mode, operation) {
    const database = await openFontLibrary();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FONT_STORE_NAME, mode);
      const request = operation(transaction.objectStore(FONT_STORE_NAME));

      transaction.oncomplete = () => {
        const result = request.result;
        database.close();
        resolve(result);
      };
      transaction.onerror = () => {
        database.close();
        reject(transaction.error || request.error || new Error("No se pudo actualizar la biblioteca."));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error || request.error || new Error("La operación de biblioteca fue cancelada."));
      };
    });
  }

  async function refreshSavedFonts(selectedId) {
    savedFontProjects = await accessFontLibrary("readonly", (store) => store.getAll());
    savedFontProjects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    savedFontList.replaceChildren(new Option("Selecciona una tipografía...", ""));

    savedFontProjects.forEach((project) => {
      const option = document.createElement("option");
      option.value = project.id;
      option.textContent = `${project.fontName} (${new Date(project.updatedAt).toLocaleString()})`;
      savedFontList.appendChild(option);
    });

    if (selectedId) savedFontList.value = selectedId;
    updateSavedFontActions();
  }

  function getSelectedSavedFont() {
    return savedFontProjects.find((project) => project.id === savedFontList.value);
  }

  function updateSavedFontActions() {
    const hasSelection = Boolean(getSelectedSavedFont());
    loadSavedFontButton.disabled = !hasSelection;
    downloadSavedFontButton.disabled = !hasSelection;
    deleteSavedFontButton.disabled = !hasSelection;
  }

  updateRangeProgress(thresholdInput);
  updateRangeProgress(brushInput);

  function clearCanvas() {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function getCanvasPos(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  function startDraw(evt) {
    evt.preventDefault();
    state.importedGlyph = null;
    history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (history.length > 30) history.shift();
    state.drawing = true;
    const pos = getCanvasPos(evt);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    drawMove(evt);
  }

  function drawMove(evt) {
    if (!state.drawing) return;
    evt.preventDefault();
    const pos = getCanvasPos(evt);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = state.brushSize;
    ctx.strokeStyle = state.tool === "pen" ? "#000000" : "#ffffff";
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  }

  function stopDraw() {
    if (!state.drawing) return;
    state.drawing = false;
    ctx.closePath();
  }

  function selectChar(ch) {
    state.importedGlyph = null;
    state.activeChar = ch;
    const charIndex = CHARS.indexOf(ch);
    prevCharButton.disabled = charIndex <= 0;
    nextCharButton.disabled = charIndex === CHARS.length - 1;
    history.length = 0;
    activeCharLabel.textContent = ch;
    editorCharTitle.textContent = ch;
    clearCanvas();

    const saved = state.glyphs[ch];
    if (saved && saved.previewDataUrl) {
      const img = new Image();
      img.onload = () => {
        clearCanvas();
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = saved.previewDataUrl;
    }

    renderGrid();
  }

  function navigateCharacter(direction) {
    const charIndex = CHARS.indexOf(state.activeChar);
    const nextChar = CHARS[charIndex + direction];
    if (!nextChar) return;

    if (!GLYPH_GROUPS[state.glyphFilter].includes(nextChar)) {
      setGlyphFilter("all");
    }
    selectChar(nextChar);
  }

  function renderGrid() {
    glyphGrid.innerHTML = "";
    const visibleChars = GLYPH_GROUPS[state.glyphFilter];
    const count = CHARS.filter((ch) => state.glyphs[ch]).length;

    visibleChars.forEach((ch) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "glyph-cell";
      if (ch === state.activeChar) cell.classList.add("active");
      if (state.glyphs[ch]) {
        cell.classList.add("has-data");
      }

      const thumb = document.createElement("div");
      thumb.className = "glyph-thumb";
      if (state.glyphs[ch] && state.glyphs[ch].previewDataUrl) {
        const img = document.createElement("img");
        img.src = state.glyphs[ch].previewDataUrl;
        img.alt = ch;
        thumb.appendChild(img);
      } else {
        const empty = document.createElement("span");
        empty.className = "glyph-thumb-empty";
        empty.textContent = state.glyphs[ch] ? ch : "null";
        thumb.appendChild(empty);
      }

      const label = document.createElement("span");
      label.className = "char-label";
      label.textContent = ch;

      cell.appendChild(thumb);
      cell.appendChild(label);
      cell.addEventListener("click", () => selectChar(ch));
      glyphGrid.appendChild(cell);
    });

    loadedCount.textContent = String(count);
    try { localStorage.setItem(KEY, JSON.stringify(state.glyphs)); }
    catch (_) { setStatus("No se pudo autoguardar: almacenamiento lleno o bloqueado."); }
    renderPreview();
  }

  function setGlyphFilter(filter) {
    state.glyphFilter = filter;
    document.querySelectorAll(".glyph-filter").forEach((button) => {
      const isActive = button.dataset.glyphFilter === filter;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
    renderGrid();
  }

  function fontOptions() {
    return {
      familyName: document.getElementById("fontName").value.trim(),
      styleName: document.getElementById("fontStyle").value.trim(),
      spacing: Number(document.getElementById("spacing").value) || 0,
      glyphsMap: state.glyphs
    };
  }

  async function saveFontProject() {
    if (!Object.keys(state.glyphs).length) {
      setStatus("Guarda al menos un glifo antes de guardar la tipografía.");
      return;
    }

    const fontName = document.getElementById("fontName").value.trim() || "Tipografía sin nombre";
    try {
      const fontStyle = document.getElementById("fontStyle").value.trim() || "Regular";
      const spacing = Number(document.getElementById("spacing").value) || 0;
      const fontData = window.FontBuilder.buildFont({
        familyName: fontName,
        styleName: fontStyle,
        spacing,
        glyphsMap: state.glyphs
      }).toArrayBuffer();
      const project = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        fontName,
        fontStyle,
        spacing,
        canvasResolution: canvas.width,
        glyphs: state.glyphs,
        fontData,
        updatedAt: new Date().toISOString()
      };

      await accessFontLibrary("readwrite", (store) => store.put(project));
      await refreshSavedFonts(project.id);
      setStatus(`Proyecto y archivo .OTF de "${fontName}" guardados en la biblioteca.`);
    } catch (err) {
      setStatus("No se pudo guardar la tipografía: " + err.message);
    }
  }

  // Vista previa con la fuente real, con el mismo espaciado que el .OTF
  async function renderPreview() {
    const id = ++previewId;
    previewStage.replaceChildren(...[...previewText.value].map((ch) => {
      const s = document.createElement("span");
      s.textContent = ch;
      const alternateCase = ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase();
      if (ch !== " " && !state.glyphs[ch] && !state.glyphs[alternateCase]) s.className = "missing";
      return s;
    }));
    if (!Object.keys(state.glyphs).length) return;
    try {
      const face = new FontFace("Forge" + id, window.FontBuilder.buildFont(fontOptions()).toArrayBuffer());
      await face.load();
      if (id !== previewId) return;
      if (previewFace) document.fonts.delete(previewFace);
      document.fonts.add(face);
      previewFace = face;
      previewStage.style.fontFamily = face.family;
    } catch (err) {
      setStatus("No se pudo generar la vista previa: " + err.message);
    }
  }

  // Dibuja una imagen (o celda) sin deformarla y siempre como negro sobre blanco
  function drawSource(c, cv, img, sx, sy, sw, sh) {
    const inv = invertColors.checked;
    c.fillStyle = inv ? "#000000" : "#ffffff";
    c.fillRect(0, 0, cv.width, cv.height);
    const k = Math.min(cv.width / sw, cv.height / sh) * 0.9;
    c.drawImage(img, sx, sy, sw, sh, (cv.width - sw * k) / 2, (cv.height - sh * k) / 2, sw * k, sh * k);
    if (inv) {
      c.globalCompositeOperation = "difference";
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, cv.width, cv.height);
      c.globalCompositeOperation = "source-over";
    }
  }

  // Ajusta letras y números importados entre la línea de altura y la línea base
  function fitToGuides(cv, ch) {
    if (!/^[A-Z0-9]$/.test(ch)) return;
    const c = cv.getContext("2d");
    const w = cv.width, h = cv.height;
    const d = c.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] >= Number(thresholdInput.value)) continue;
      const x = (i / 4) % w, y = Math.floor(i / 4 / w);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (x1 < 0) return;
    const copy = document.createElement("canvas");
    copy.width = w; copy.height = h;
    copy.getContext("2d").drawImage(cv, 0, 0);
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const k = Math.min((h * 0.6) / bh, (w * 0.96) / bw);
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    c.drawImage(copy, x0, y0, bw, bh, (w - bw * k) / 2, h * 0.8 - bh * k, bw * k, bh * k);
  }

  function renderImportedGlyphPreview() {
    const imported = state.importedGlyph;
    if (!imported) return;

    try {
      drawSource(ctx, canvas, imported.image, 0, 0, imported.image.width, imported.image.height);
      fitToGuides(canvas, imported.character);
      const preview = window.GlyphVectorizer.preprocessCanvas(
        canvas,
        Number(thresholdInput.value),
        false
      );
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(preview, 0, 0);
      history.length = 0;
      setStatus(`Vista previa de "${imported.character}" lista. Ajusta los controles y pulsa Guardar glifo.`);
    } catch (err) {
      setStatus("No se pudo actualizar la vista previa: " + err.message);
    }
  }

  function undo() {
    const last = history.pop();
    if (last) ctx.putImageData(last, 0, 0);
  }

  function saveCurrentGlyph() {
    try {
      const result = window.GlyphVectorizer.canvasToSvgPaths(
        canvas,
        Number(thresholdInput.value),
        false
      );
      if (!result.paths.length) {
        setStatus("No se detectó tinta. Dibuja algo o ajusta el umbral/inversión.");
        return;
      }
      state.glyphs[state.activeChar] = result;
      state.importedGlyph = null;
      setStatus(`Glifo "${state.activeChar}" guardado (${result.paths.length} trazos vectoriales).`);
      const next = CHARS.slice(CHARS.indexOf(state.activeChar) + 1).find((c) => !state.glyphs[c]);
      if (next) selectChar(next);
      else renderGrid();
    } catch (err) {
      setStatus(err.message);
    }
  }

  function loadSingleImage(file) {
    const character = state.activeChar;
    state.importedGlyph = null;
    setStatus(`Cargando imagen para "${character}"...`);
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        if (state.activeChar !== character) {
          setStatus(`La letra activa cambió; vuelve a cargar la imagen para "${state.activeChar}".`);
          return;
        }
        history.length = 0;
        state.importedGlyph = { image: img, character };
        renderImportedGlyphPreview();
      };
      img.onerror = () => setStatus("No se pudo abrir la imagen seleccionada.");
      img.src = e.target.result;
    };
    reader.onerror = () => setStatus("No se pudo leer el archivo de imagen.");
    reader.readAsDataURL(file);
  }

  function loadSheetImage(file) {
    state.importedGlyph = null;
    const cols = Math.max(1, Number(document.getElementById("sheetCols").value) || 7);
    const rows = Math.max(1, Number(document.getElementById("sheetRows").value) || 4);
    const order = document.getElementById("sheetOrder").value || "";

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const cellW = img.width / cols;
        const cellH = img.height / rows;
        const cellCanvas = document.createElement("canvas");
        cellCanvas.width = 400;
        cellCanvas.height = 400;
        const cctx = cellCanvas.getContext("2d");
        let savedCount = 0;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const idx = r * cols + c;
            if (idx >= order.length) break;
            const ch = order[idx];
            if (!CHARS.includes(ch)) continue;

            drawSource(cctx, cellCanvas, img, c * cellW, r * cellH, cellW, cellH);
            fitToGuides(cellCanvas, ch);

            try {
              const res = window.GlyphVectorizer.canvasToSvgPaths(
                cellCanvas,
                Number(thresholdInput.value),
                false
              );
              if (res.paths.length > 0) {
                state.glyphs[ch] = res;
                savedCount++;
              }
            } catch (_) {
              // continuar con la siguiente celda
            }
          }
        }
        renderGrid();
        selectChar(state.activeChar);
        setStatus(`Hoja procesada: ${savedCount} glifos vectorizados.`);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Eventos del lienzo
  canvas.addEventListener("mousedown", startDraw);
  canvas.addEventListener("mousemove", drawMove);
  window.addEventListener("mouseup", stopDraw);
  canvas.addEventListener("touchstart", startDraw, { passive: false });
  canvas.addEventListener("touchmove", drawMove, { passive: false });
  window.addEventListener("touchend", stopDraw);

  // Controles de herramientas
  document.getElementById("btnPen").addEventListener("click", (e) => {
    state.tool = "pen";
    e.currentTarget.classList.add("active");
    document.getElementById("btnEraser").classList.remove("active");
  });

  document.getElementById("btnEraser").addEventListener("click", (e) => {
    state.tool = "eraser";
    e.currentTarget.classList.add("active");
    document.getElementById("btnPen").classList.remove("active");
  });

  document.getElementById("btnClearCanvas").addEventListener("click", () => {
    state.importedGlyph = null;
    history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    clearCanvas();
  });
  document.getElementById("btnSaveGlyph").addEventListener("click", saveCurrentGlyph);

  document.getElementById("btnApplyCurve").addEventListener("click", () => {
    curveGuide.classList.toggle("hidden");
  });

  canvasResolution.addEventListener("change", () => {
    setCanvasResolution(Number(canvasResolution.value), true);
  });

  prevCharButton.addEventListener("click", () => navigateCharacter(-1));
  nextCharButton.addEventListener("click", () => navigateCharacter(1));

  brushInput.addEventListener("input", () => {
    state.brushSize = Number(brushInput.value);
    brushVal.textContent = brushInput.value;
    updateRangeProgress(brushInput);
  });

  thresholdInput.addEventListener("input", () => {
    thresholdVal.textContent = thresholdInput.value;
    updateRangeProgress(thresholdInput);
    renderImportedGlyphPreview();
  });

  invertColors.addEventListener("change", renderImportedGlyphPreview);

  previewText.addEventListener("input", renderPreview);

  document.getElementById("singleGlyphUpload").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) loadSingleImage(file);
    e.target.value = "";
  });

  document.getElementById("sheetUpload").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) loadSheetImage(file);
    e.target.value = "";
  });

  document.getElementById("btnStandardSheet").addEventListener("click", () => {
    document.getElementById("sheetCols").value = "7";
    document.getElementById("sheetRows").value = "4";
    document.getElementById("sheetOrder").value = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    setStatus("Estándar A-Z aplicado: 7 columnas, 4 filas y letras de la A a la Z.");
  });

  document.getElementById("btnResetAll").addEventListener("click", () => {
    if (!confirm("¿Borrar todos los glifos? No se puede deshacer.")) return;
    state.glyphs = {};
    state.importedGlyph = null;
    clearCanvas();
    renderGrid();
    setStatus("Se vaciaron todos los glifos.");
  });

  document.getElementById("btnSaveFont").addEventListener("click", saveFontProject);

  const aiGuideDialog = document.getElementById("aiGuideDialog");
  const aiGuidePreview = document.getElementById("aiGuidePreview");
  document.getElementById("btnAiGuide").addEventListener("click", () => {
    aiGuidePreview.innerHTML = renderGuideMarkdown(AI_GUIDE_MARKDOWN);
    aiGuideDialog.showModal();
  });
  document.getElementById("btnCloseAiGuide").addEventListener("click", () => aiGuideDialog.close());
  aiGuideDialog.addEventListener("click", (event) => {
    if (event.target === aiGuideDialog) aiGuideDialog.close();
  });
  document.getElementById("btnDownloadAiGuide").addEventListener("click", () => {
    try {
      const objectUrl = URL.createObjectURL(
        new Blob([AI_GUIDE_MARKDOWN], { type: "text/markdown;charset=utf-8" })
      );
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "GUIA_USO_CON_IA.md";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setStatus("Se inició la descarga de la guía Markdown.");
    } catch (err) {
      setStatus("No se pudo descargar la guía: " + err.message);
    }
  });

  savedFontList.addEventListener("change", updateSavedFontActions);

  loadSavedFontButton.addEventListener("click", () => {
    const project = getSelectedSavedFont();
    if (!project) return;

    state.glyphs = project.glyphs;
    document.getElementById("fontName").value = project.fontName;
    document.getElementById("fontStyle").value = project.fontStyle;
    document.getElementById("spacing").value = project.spacing;
    if (CANVAS_RESOLUTIONS.includes(project.canvasResolution)) {
      setCanvasResolution(project.canvasResolution, true);
    }
    setGlyphFilter("all");
    selectChar(CHARS.find((ch) => state.glyphs[ch]) || "A");
    setStatus(`Tipografía "${project.fontName}" cargada.`);
  });

  downloadSavedFontButton.addEventListener("click", () => {
    const project = getSelectedSavedFont();
    if (!project) return;

    try {
      const filename = project.fontName
        .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
        .trim() || "tipografia";
      const objectUrl = URL.createObjectURL(new Blob([project.fontData], { type: "font/otf" }));
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `${filename}.otf`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setStatus(`Archivo .OTF de "${project.fontName}" descargado.`);
    } catch (err) {
      setStatus("No se pudo generar el .OTF: " + err.message);
    }
  });

  deleteSavedFontButton.addEventListener("click", async () => {
    const project = getSelectedSavedFont();
    if (!project || !confirm(`¿Eliminar "${project.fontName}" de la biblioteca?`)) return;

    try {
      await accessFontLibrary("readwrite", (store) => store.delete(project.id));
      await refreshSavedFonts();
      setStatus(`Tipografía "${project.fontName}" eliminada de la biblioteca.`);
    } catch (err) {
      setStatus("No se pudo eliminar la tipografía: " + err.message);
    }
  });

  document.querySelectorAll(".glyph-filter").forEach((button) => {
    button.addEventListener("click", () => {
      setGlyphFilter(button.dataset.glyphFilter);
    });
  });

  document.getElementById("btnExportFont").addEventListener("click", () => {
    if (!Object.keys(state.glyphs).length) {
      setStatus("Guarda al menos una letra antes de exportar el archivo .OTF.");
      return;
    }
    try {
      window.FontBuilder.exportFont(fontOptions());
      setStatus("Archivo .OTF generado y descargado.");
    } catch (err) {
      setStatus(err.message);
    }
  });

  // Pestañas
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`panel-${tab.dataset.tab}`).classList.add("active");
    });
  });

  // Selector de paleta de acento
  document.querySelectorAll(".swatch").forEach((sw) => {
    sw.addEventListener("click", () => {
      document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
      sw.classList.add("active");
      const accent = sw.dataset.accent;
      document.documentElement.style.setProperty("--accent", accent);
      document.documentElement.style.setProperty(
        "--accent-contrast",
        accent === "#f8fafc" ? "#09090b" : "#ffffff"
      );
    });
  });

  document.getElementById("btnUndo").addEventListener("click", undo);
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && e.target.tagName !== "INPUT") {
      e.preventDefault();
      undo();
    }
  });
  document.getElementById("spacing").addEventListener("input", renderPreview);

  // Inicialización
  try { state.glyphs = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) {}
  restoreCanvasResolution();
  refreshSavedFonts().catch((err) => setStatus("No se pudo cargar la biblioteca: " + err.message));
  selectChar("A");
})();
