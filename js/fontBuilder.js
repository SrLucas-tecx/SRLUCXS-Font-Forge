/**
 * Convierte los glifos vectorizados a un archivo .OTF real usando opentype.js
 */
window.FontBuilder = (function () {
  const UNITS_PER_EM = 1000;
  const ASCENDER = 950;
  const DESCENDER = -250;

  /**
   * Parser básico de comandos SVG (M, L, Q, C, Z) hacia opentype.Path,
   * invirtiendo el eje Y (en SVG Y baja; en fuentes Y sube).
   */
  function appendSvgPathToOpentype(otPath, d, scaleX, scaleY, offsetX, baselineY) {
    const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
    if (!tokens) return;

    let i = 0;
    let cmd = "";
    let cx = 0;
    let cy = 0;

    const mapX = (x) => offsetX + x * scaleX;
    const mapY = (y) => baselineY - y * scaleY;

    while (i < tokens.length) {
      if (/^[a-zA-Z]$/.test(tokens[i])) {
        cmd = tokens[i++];
      }
      if (cmd === "M") {
        cx = parseFloat(tokens[i++]);
        cy = parseFloat(tokens[i++]);
        otPath.moveTo(mapX(cx), mapY(cy));
        cmd = "L";
      } else if (cmd === "L") {
        cx = parseFloat(tokens[i++]);
        cy = parseFloat(tokens[i++]);
        otPath.lineTo(mapX(cx), mapY(cy));
      } else if (cmd === "Q") {
        const x1 = parseFloat(tokens[i++]);
        const y1 = parseFloat(tokens[i++]);
        cx = parseFloat(tokens[i++]);
        cy = parseFloat(tokens[i++]);
        otPath.quadraticCurveTo(mapX(x1), mapY(y1), mapX(cx), mapY(cy));
      } else if (cmd === "C") {
        const x1 = parseFloat(tokens[i++]);
        const y1 = parseFloat(tokens[i++]);
        const x2 = parseFloat(tokens[i++]);
        const y2 = parseFloat(tokens[i++]);
        cx = parseFloat(tokens[i++]);
        cy = parseFloat(tokens[i++]);
        otPath.bezierCurveTo(mapX(x1), mapY(y1), mapX(x2), mapY(y2), mapX(cx), mapY(cy));
      } else if (cmd === "Z" || cmd === "z") {
        otPath.close();
        cmd = "";
      } else {
        i++;
      }
    }
  }

  function buildFont({ familyName, styleName, spacing, glyphsMap }) {
    const blank = (name, unicode, advanceWidth) =>
      new opentype.Glyph({ name, unicode, advanceWidth, path: new opentype.Path() });
    const glyphs = [blank(".notdef", 0, 500), blank("space", 32, 300)];

    Object.entries(glyphsMap).forEach(([char, data]) => {
      if (!data || !data.paths || !data.paths.length) return;
      // Guías del lienzo: línea base al 80 %, altura de mayúscula (700) al 20 %
      const scale = 700 / (data.height * 0.6);
      const baselineY = data.height * 0.8 * scale;
      const trace = (offsetX) => {
        const p = new opentype.Path();
        data.paths.forEach((d) => appendSvgPathToOpentype(p, d, scale, scale, offsetX, baselineY));
        return p;
      };
      // Espaciado proporcional: cada letra ocupa su ancho real
      const box = trace(0).getBoundingBox();
      const path = trace(spacing - box.x1);
      const advanceWidth = Math.round(box.x2 - box.x1 + spacing * 2);

      const alternateCase = char === char.toUpperCase() ? char.toLowerCase() : char.toUpperCase();
      const characters = new Set([char]);
      const alternateData = glyphsMap[alternateCase];
      if (!alternateData || !Array.isArray(alternateData.paths) || !alternateData.paths.length) {
        characters.add(alternateCase);
      }

      characters.forEach((c) => {
        const code = c.charCodeAt(0);
        const name = "uni" + code.toString(16).toUpperCase().padStart(4, "0");
        glyphs.push(new opentype.Glyph({ name, unicode: code, advanceWidth, path }));
      });
    });

    return new opentype.Font({
      familyName: familyName || "SRLUCXS Metal",
      styleName: styleName || "Regular",
      unitsPerEm: UNITS_PER_EM,
      ascender: ASCENDER,
      descender: DESCENDER,
      glyphs
    });
  }

  function exportFont(options) {
    if (typeof opentype === "undefined") {
      throw new Error("opentype.js no se cargó correctamente (revisa tu conexión a internet).");
    }
    buildFont(options).download();
  }

  return { buildFont, exportFont };
})();
