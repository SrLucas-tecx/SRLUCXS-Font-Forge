# SRLUCXS Font Forge

Aplicación web local para crear, vectorizar y exportar archivos de tipografía reales (`.OTF`) compatibles con **Canva**, Photoshop, Affinity y tu sistema operativo.

## Estructura de archivos
- `index.html` — Interfaz principal y carga de librerías vía CDN (`opentype.js` e `imagetracerjs`).
- `css/styles.css` — Estilos propios del tema oscuro y componentes.
- `css/tailwind.input.css` — Entrada de Tailwind CSS.
- `css/tailwind.css` — Hoja compilada que usa la interfaz.
- `js/vectorizer.js` — Limpieza por umbral B/N, inversión de colores (ideal para letras blancas sobre fondo negro) y vectorización a trazos SVG.
- `js/fontBuilder.js` — Conversión de trazos SVG a curvas de `opentype.js` y descarga del archivo `.OTF`.
- `js/app.js` — Lógica de dibujo, carga de imágenes individuales, recorte automático de hojas A-Z y vista previa en tiempo real.

El tablero incluye mayúsculas, minúsculas, caracteres acentuados, símbolos y números. Usa los botones de filtro para mostrar una categoría; puedes crear glifos distintos para mayúsculas y minúsculas. Si falta una de las dos, la fuente usa la forma disponible como alternativa.

El editor y la cuadrícula de glifos aparecen primero. Usa las flechas junto a la letra activa para avanzar o retroceder por los caracteres.

El editor y la cuadrícula aparecen primero, uno junto a la otra en tableta y escritorio y apilados en móvil. Los controles del modo de carga están debajo del lienzo. El lienzo ofrece resoluciones de 256, 500, 768 y 1024 px por lado, y conserva el dibujo al cambiar de tamaño.

Usa **Guardar tipografía** para conservar el proyecto editable y su `.OTF` en la biblioteca local del navegador. Desde allí puedes cargarlo, descargar el archivo o eliminarlo. Los caracteres sin glifo aparecen como `null`.

El botón **Guía IA** abre una vista previa de la guía Markdown y permite descargarla. La guía explica cómo preparar con una IA externa una hoja de caracteres para importar; la aplicación no se conecta a esos servicios.

## Cómo usarla
1. Descomprime la carpeta y abre `index.html` en tu navegador (Chrome, Edge, Firefox o Brave).
2. Requiere conexión a internet únicamente la primera vez para cargar `opentype.js` e `imagetracerjs` desde CDN.
3. Dibuja o carga una imagen para la letra activa. Si sus letras son **blancas sobre fondo negro**, activa **Invertir colores al importar**.
4. En **Hoja A-Z**, usa **Restablecer estándar A-Z (7 × 4)** para cargar el orden A-Z. La última fila deja vacías las dos celdas restantes.
5. Al cargar una imagen individual, revisa el resultado en el lienzo y ajusta umbral/inversión antes de pulsar **Guardar glifo**. La pestaña **Hoja A-Z** aplica esos ajustes al procesar la hoja.
6. Haz clic en **Exportar .OTF** para descargar la fuente e importarla directamente en Canva.

## Desarrollo de estilos
1. Instala las dependencias con `npm install`.
2. Compila Tailwind con `npm run build:css`.
3. Usa `npm run watch:css` mientras editas la interfaz.
