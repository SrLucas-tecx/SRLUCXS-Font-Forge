/**
 * Convierte los glifos vectorizados a un archivo .OTF real usando opentype.js
 */
window.FontBuilder = (function () {
  const UNITS_PER_EM = 1000;
  const ASCENDER = 800;
  const DESCENDER = -200;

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

  function exportFont({ familyName, styleName, advanceWidth, glyphsMap }) {
    if (typeof opentype === "undefined") {
      throw new Error("opentype.js no se cargó correctamente (revisa tu conexión a internet).");
    }

    const notdefGlyph = new opentype.Glyph({
      name: ".notdef",
      unicode: 0,
      advanceWidth: advanceWidth,
      path: new opentype.Path()
    });

    const spaceGlyph = new opentype.Glyph({
      name: "space",
      unicode: 32,
      advanceWidth: Math.round(advanceWidth * 0.45),
      path: new opentype.Path()
    });

    const glyphs = [notdefGlyph, spaceGlyph];

    Object.entries(glyphsMap).forEach(([char, data]) => {
      if (!data || !data.paths || !data.paths.length) return;
      const otPath = new opentype.Path();
      const targetHeight = 820;
      const scale = targetHeight / data.height;
      const glyphDrawWidth = data.width * scale;
      const offsetX = (advanceWidth - glyphDrawWidth) / 2;
      const baselineY = 740;

      data.paths.forEach((d) => {
        appendSvgPathToOpentype(otPath, d, scale, scale, offsetX, baselineY);
      });

      const code = char.charCodeAt(0);
      glyphs.push(
        new opentype.Glyph({
          name: char,
          unicode: code,
          advanceWidth: advanceWidth,
          path: otPath
        })
      );

      // Duplicar mayúscula a minúscula si no existe, para escribir directo en Canva
      if (char >= "A" && char <= "Z") {
        const lower = char.toLowerCase();
        if (!glyphsMap[lower]) {
          glyphs.push(
            new opentype.Glyph({
              name: lower,
              unicode: lower.charCodeAt(0),
              advanceWidth: advanceWidth,
              path: otPath
            })
          );
        }
      }
    });

    const font = new opentype.Font({
      familyName: familyName || "SRLUCXS Metal",
      styleName: styleName || "Regular",
      unitsPerEm: UNITS_PER_EM,
      ascender: ASCENDER,
      descender: DESCENDER,
      glyphs: glyphs
    });

    font.download();
  }

  return { exportFont };
})();
