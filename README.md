# SRLUCXS Font Forge

Aplicación web local para crear, vectorizar y exportar archivos de tipografía reales (`.OTF`) compatibles con **Canva**, Photoshop, Affinity y tu sistema operativo.

## Estructura de archivos
- `index.html` — Interfaz principal y carga de librerías vía CDN (`opentype.js` e `imagetracerjs`).
- `css/styles.css` — Tema oscuro, diseño responsivo y selector de paleta de acento.
- `js/vectorizer.js` — Limpieza por umbral B/N, inversión de colores (ideal para letras blancas sobre fondo negro) y vectorización a trazos SVG.
- `js/fontBuilder.js` — Conversión de trazos SVG a curvas de `opentype.js` y descarga del archivo `.OTF`.
- `js/app.js` — Lógica de dibujo, carga de imágenes individuales, recorte automático de hojas A-Z y vista previa en tiempo real.

## Cómo usarla
1. Descomprime la carpeta y abre `index.html` en tu navegador (Chrome, Edge, Firefox o Brave).
2. Requiere conexión a internet únicamente la primera vez para cargar `opentype.js` e `imagetracerjs` desde CDN.
3. Si subes tus letras en **blanco sobre fondo negro**, marca la casilla **Invertir colores (letras blancas sobre fondo negro)**.
4. Dibuja o carga tus letras (individualmente o en la pestaña **Hoja A-Z**).
5. Haz clic en **Exportar .OTF** para descargar la fuente e importarla directamente en Canva.
