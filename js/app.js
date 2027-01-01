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
  const history = [];
  const KEY = "fontforge-glyphs";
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
    glyphs: {}
  };

  // Referencias del DOM
  const canvas = document.getElementById("glyphCanvas");
  const ctx = canvas.getContext("2d");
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
  const savedFontList = document.getElementById("savedFontList");
  const loadSavedFontButton = document.getElementById("btnLoadSavedFont");
  const downloadSavedFontButton = document.getElementById("btnDownloadSavedFont");
  const deleteSavedFontButton = document.getElementById("btnDeleteSavedFont");

  totalCount.textContent = String(CHARS.length);

  function setStatus(msg) {
    statusMessage.textContent = msg;
  }

  function updateRangeProgress(input) {
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 100;
    const value = Number(input.value);
    const progress = ((value - min) / (max - min)) * 100;
    input.style.setProperty("--range-progress", `${progress}%`);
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
    state.activeChar = ch;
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
      setStatus(`Glifo "${state.activeChar}" guardado (${result.paths.length} trazos vectoriales).`);
      const next = CHARS.slice(CHARS.indexOf(state.activeChar) + 1).find((c) => !state.glyphs[c]);
      if (next) selectChar(next);
      else renderGrid();
    } catch (err) {
      setStatus(err.message);
    }
  }

  function loadSingleImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        history.length = 0;
        drawSource(ctx, canvas, img, 0, 0, img.width, img.height);
        fitToGuides(canvas, state.activeChar);
        saveCurrentGlyph();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function loadSheetImage(file) {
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
    history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    clearCanvas();
  });
  document.getElementById("btnSaveGlyph").addEventListener("click", saveCurrentGlyph);

  document.getElementById("btnApplyCurve").addEventListener("click", () => {
    curveGuide.classList.toggle("hidden");
  });

  brushInput.addEventListener("input", () => {
    state.brushSize = Number(brushInput.value);
    brushVal.textContent = brushInput.value;
    updateRangeProgress(brushInput);
  });

  thresholdInput.addEventListener("input", () => {
    thresholdVal.textContent = thresholdInput.value;
    updateRangeProgress(thresholdInput);
  });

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

  document.getElementById("btnResetAll").addEventListener("click", () => {
    if (!confirm("¿Borrar todos los glifos? No se puede deshacer.")) return;
    state.glyphs = {};
    clearCanvas();
    renderGrid();
    setStatus("Se vaciaron todos los glifos.");
  });

  document.getElementById("btnSaveFont").addEventListener("click", saveFontProject);

  savedFontList.addEventListener("change", updateSavedFontActions);

  loadSavedFontButton.addEventListener("click", () => {
    const project = getSelectedSavedFont();
    if (!project) return;

    state.glyphs = project.glyphs;
    document.getElementById("fontName").value = project.fontName;
    document.getElementById("fontStyle").value = project.fontStyle;
    document.getElementById("spacing").value = project.spacing;
    state.glyphFilter = "all";
    document.querySelectorAll(".glyph-filter").forEach((button) => {
      const isActive = button.dataset.glyphFilter === "all";
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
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
      state.glyphFilter = button.dataset.glyphFilter;
      document.querySelectorAll(".glyph-filter").forEach((filterButton) => {
        const isActive = filterButton === button;
        filterButton.classList.toggle("active", isActive);
        filterButton.setAttribute("aria-pressed", String(isActive));
      });
      renderGrid();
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
  refreshSavedFonts().catch((err) => setStatus("No se pudo cargar la biblioteca: " + err.message));
  selectChar("A");
})();
