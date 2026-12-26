(function () {
  const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("");
  const state = {
    activeChar: "A",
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

  totalCount.textContent = String(CHARS.length);

  function setStatus(msg) {
    statusMessage.textContent = msg;
  }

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
    let count = 0;

    CHARS.forEach((ch) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "glyph-cell";
      if (ch === state.activeChar) cell.classList.add("active");
      if (state.glyphs[ch]) {
        cell.classList.add("has-data");
        count++;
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
        empty.textContent = ch;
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
    renderPreview();
  }

  function renderPreview() {
    previewStage.innerHTML = "";
    const text = (previewText.value || "").toUpperCase();
    for (const ch of text) {
      if (ch === " ") {
        const sp = document.createElement("span");
        sp.style.width = "16px";
        previewStage.appendChild(sp);
        continue;
      }
      const g = state.glyphs[ch];
      if (g && g.previewDataUrl) {
        const img = document.createElement("img");
        img.src = g.previewDataUrl;
        img.alt = ch;
        previewStage.appendChild(img);
      } else {
        const miss = document.createElement("span");
        miss.className = "preview-missing";
        miss.textContent = ch;
        previewStage.appendChild(miss);
      }
    }
  }

  function saveCurrentGlyph() {
    try {
      const result = window.GlyphVectorizer.canvasToSvgPaths(
        canvas,
        Number(thresholdInput.value),
        invertColors.checked
      );
      if (!result.paths.length) {
        setStatus("No se detectó tinta. Dibuja algo o ajusta el umbral/inversión.");
        return;
      }
      state.glyphs[state.activeChar] = result;
      setStatus(`Glifo "${state.activeChar}" guardado (${result.paths.length} trazos vectoriales).`);
      renderGrid();
    } catch (err) {
      setStatus(err.message);
    }
  }

  function loadSingleImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        clearCanvas();
        const scale = Math.min(canvas.width / img.width, canvas.height / img.height) * 0.9;
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        saveCurrentGlyph();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function loadSheetImage(file) {
    const cols = Math.max(1, Number(document.getElementById("sheetCols").value) || 7);
    const rows = Math.max(1, Number(document.getElementById("sheetRows").value) || 4);
    const order = (document.getElementById("sheetOrder").value || "").toUpperCase();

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

            cctx.fillStyle = invertColors.checked ? "#000000" : "#ffffff";
            cctx.fillRect(0, 0, cellCanvas.width, cellCanvas.height);
            cctx.drawImage(
              img,
              c * cellW,
              r * cellH,
              cellW,
              cellH,
              20,
              20,
              360,
              360
            );

            try {
              const res = window.GlyphVectorizer.canvasToSvgPaths(
                cellCanvas,
                Number(thresholdInput.value),
                invertColors.checked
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

  document.getElementById("btnClearCanvas").addEventListener("click", clearCanvas);
  document.getElementById("btnSaveGlyph").addEventListener("click", saveCurrentGlyph);

  document.getElementById("btnApplyCurve").addEventListener("click", () => {
    curveGuide.classList.toggle("hidden");
  });

  brushInput.addEventListener("input", () => {
    state.brushSize = Number(brushInput.value);
    brushVal.textContent = brushInput.value;
  });

  thresholdInput.addEventListener("input", () => {
    thresholdVal.textContent = thresholdInput.value;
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
    state.glyphs = {};
    clearCanvas();
    renderGrid();
    setStatus("Se vaciaron todos los glifos.");
  });

  document.getElementById("btnExportFont").addEventListener("click", () => {
    if (!Object.keys(state.glyphs).length) {
      setStatus("Guarda al menos una letra antes de exportar el archivo .OTF.");
      return;
    }
    try {
      window.FontBuilder.exportFont({
        familyName: document.getElementById("fontName").value.trim(),
        styleName: document.getElementById("fontStyle").value.trim(),
        advanceWidth: Number(document.getElementById("advanceWidth").value) || 720,
        glyphsMap: state.glyphs
      });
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

  // Inicialización
  clearCanvas();
  renderGrid();
})();
