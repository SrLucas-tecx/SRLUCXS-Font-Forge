# Contexto del proyecto: SRLUCXS Font Forge
Actualizado: 26 de diciembre de 2026

## Qué es
App web local, sin backend, para dibujar o importar letras, vectorizarlas y exportar una fuente `.OTF` para usar en Canva y otros programas.

**Objetivo actual:** mejorar la interfaz y las funciones. La app ya funcionaba, pero le faltaban cosas.

## Tecnología y archivos
HTML, CSS y JavaScript sin framework. Librerías por CDN: `opentype.js` 1.3.4 e `imagetracerjs` 1.2.6.

| Archivo | Función |
|---|---|
| `index.html` | Interfaz |
| `css/styles.css` | Tema oscuro, colores de acento, diseño adaptable |
| `js/app.js` | Dibujo, carga de imágenes, cuadrícula, autoguardado, vista previa |
| `js/vectorizer.js` | Umbral blanco/negro y vectorizado a trazos SVG |
| `js/fontBuilder.js` | Construcción y descarga de la fuente |
| `README.md` | Instrucciones generales |

## Cambios hechos (entregados en `srlucxs-font-forge.zip`)
- Espaciado proporcional: cada letra ocupa su ancho real. El campo "Ancho glifo" ahora es "Espaciado" (50 por defecto).
- Vista previa con la fuente real.
- Guías en el lienzo: altura al 20 % y línea base al 80 %.
- Métricas: mayúsculas de 700 unidades, ascendente 950, descendente -250.
- Deshacer (botón y Ctrl+Z) y salto a la siguiente letra vacía.
- Caracteres añadidos: `ÑÁÉÍÓÚÜ.,-!¡?¿`.
- Corregidos "Invertir colores" al subir una letra y la deformación al recortar hojas.
- Autoguardado en el navegador (`localStorage`, clave `fontforge-glyphs`) y confirmación antes de vaciar todo.

## Guía de imágenes (`README_IMAGENES_IA.md`)
Negro sobre blanco, celdas cuadradas, sin líneas ni textos extra.
- Letras: 7 × 4, `ABCDEFGHIJKLMNOPQRSTUVWXYZ`
- Números: 5 × 2, `0123456789`
- Extras: 7 × 2, `ÑÁÉÍÓÚÜ.,-!¡?¿`

## Estado y limitaciones
- **Sin probar en navegador:** solo se revisó la sintaxis del JavaScript.
- La alineación automática de imágenes solo aplica a A-Z y 0-9. La Ñ, los acentos y los signos hay que revisarlos.
- Las letras con cola (como la Q) pueden quedar más pequeñas al alinearse.
- Las minúsculas usan el mismo dibujo que las mayúsculas.
- `README.md` todavía no describe los cambios nuevos.

## Pendientes propuestos (sin decidir)
1. Probar el flujo completo: dibujar, importar hojas, exportar e instalar en Canva.
2. Exportar e importar un respaldo del proyecto.
3. Kerning (espacio entre pares de letras).
4. Rediseño visual más completo.
5. Actualizar `README.md`.

## Instrucción para la IA que retome
Responde en español. Pide los archivos actuales antes de modificar código, porque pueden haber cambiado. Conserva la estructura de carpetas y empieza preguntando qué falló en las pruebas.
