/**
 * Convierte un canvas en blanco y negro a una lista de polígonos / rutas SVG
 * compatible con la compilación de opentype.js.
 */
window.GlyphVectorizer = (function () {
  function preprocessCanvas(sourceCanvas, threshold, invert) {
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    const temp = document.createElement("canvas");
    temp.width = w;
    temp.height = h;
    const ctx = temp.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(sourceCanvas, 0, 0);

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      let isInk = gray < threshold;
      if (invert) isInk = !isInk;
      const val = isInk ? 0 : 255;
      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
      d[i + 3] = 255;
    }

    ctx.putImageData(imgData, 0, 0);
    return temp;
  }

  /**
   * Extrae un string SVG usando imagetracerjs y devuelve los datos <path d="...">.
   */
  function canvasToSvgPaths(sourceCanvas, threshold = 128, invert = false) {
    const cleanCanvas = preprocessCanvas(sourceCanvas, threshold, invert);
    const ctx = cleanCanvas.getContext("2d");
    const imgData = ctx.getImageData(0, 0, cleanCanvas.width, cleanCanvas.height);

    if (typeof ImageTracer === "undefined") {
      throw new Error("imagetracerjs no está disponible (revisa tu conexión a internet).");
    }

    const svgString = ImageTracer.imagedataToSVG(imgData, {
      ltres: 1,
      qtres: 1,
      pathomit: 8,
      colorsampling: 0,
      numberofcolors: 2,
      mincolorratio: 0,
      colorquantcycles: 1,
      scale: 1,
      strokewidth: 0,
      viewbox: true
    });

    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, "image/svg+xml");
    const paths = Array.from(doc.querySelectorAll("path"));

    // Filtrar solo trazos de tinta negra (no el fondo blanco)
    const inkPaths = [];
    for (const p of paths) {
      const fill = (p.getAttribute("fill") || "").toLowerCase();
      if (fill === "rgb(0,0,0)" || fill === "#000000" || fill === "black") {
        const d = p.getAttribute("d");
        if (d) inkPaths.push(d);
      }
    }

    return {
      width: cleanCanvas.width,
      height: cleanCanvas.height,
      paths: inkPaths,
      previewDataUrl: cleanCanvas.toDataURL("image/png")
    };
  }

  return {
    preprocessCanvas,
    canvasToSvgPaths
  };
})();
