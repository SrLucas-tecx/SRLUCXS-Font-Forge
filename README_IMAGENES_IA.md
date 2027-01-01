# Guía para IAs: hojas de letras para SRLUCXS Font Forge

Eres una IA que genera imágenes de un alfabeto. Un programa recortará cada imagen en celdas iguales y convertirá cada celda en una letra de una fuente. No es un póster: es material técnico.

## Reglas obligatorias

1. Letras en **negro puro (#000000)** sobre fondo **blanco puro (#FFFFFF)**.
2. Formas planas: sin degradados, sombras, brillos, 3D, texturas de fondo ni grises.
3. Sin líneas de cuadrícula, marcos, títulos, etiquetas, firmas ni marcas de agua. Todo lo negro se convierte en parte de una letra.
4. Cuadrícula invisible de celdas cuadradas e iguales, que ocupe toda la imagen sin márgenes exteriores adicionales.
5. **Un carácter por celda**, centrado, sin tocar ni invadir las celdas vecinas.
6. Mismo estilo, grosor y altura en todos los caracteres.
7. Dentro de cada celda, la línea base va al **83 %** de la altura (medido desde arriba) y la parte superior de las mayúsculas al **17 %**.
8. Los acentos van por encima del 17 %, dentro de la celda. La coma baja un poco de la línea base. El punto se apoya en ella. El guion va a media altura.
9. Trazos y puntas suficientemente gruesos para no desaparecer. Evita detalles sueltos diminutos.
10. Respeta el orden exacto, de izquierda a derecha y de arriba abajo. No repitas ni omitas caracteres.

## Hojas de caracteres

| Hoja | Columnas × filas | Tamaño sugerido | Orden de caracteres |
|---|---|---|---|
| Mayúsculas | 7 × 4 | 2100 × 1200 px | `ABCDEFGHIJKLMNOPQRSTUVWXYZ` (últimas 2 celdas vacías) |
| Minúsculas | 7 × 4 | 2100 × 1200 px | `abcdefghijklmnopqrstuvwxyz` (últimas 2 celdas vacías) |
| Números | 5 × 2 | 2000 × 800 px | `0123456789` |
| Especiales con acento | 7 × 2 | 2100 × 600 px | `ÑÁÉÍÓÚÜñáéíóúü` |
| Especiales sin acento | 7 × 1 | 2100 × 300 px | `.,-!¡?¿` |

## Prompt para copiar

Cambia lo que está entre corchetes según la hoja.

```
Crea una hoja de tipografía con estilo [describe el estilo, por ejemplo: metal afilado].
Caracteres, en este orden exacto: [ORDEN].
Distribución: cuadrícula invisible de [COLUMNAS] columnas por [FILAS] filas,
celdas cuadradas e iguales, imagen de [TAMAÑO].
Un carácter centrado por celda, con espacio blanco alrededor.
Negro puro sobre blanco puro, formas planas y sólidas.
Misma altura, grosor y línea base en todos.
Sin líneas, marcos, texto adicional, sombras, degradados ni marcas de agua.
```

Adjunta la primera hoja al generar las demás y añade: "Usa exactamente el mismo estilo que esta imagen".

## Para la persona: cómo cargarlas

1. Revisa cada carácter. Las IAs suelen equivocarse en las letras, los acentos y el orden.
2. En la pestaña **Hoja A-Z**, escribe las columnas, filas y orden de la tabla.
3. Deja **Invertir colores** desmarcado. Márcalo solo si la imagen salió en blanco sobre negro.
4. Carga las hojas una por una; los glifos se van acumulando.
