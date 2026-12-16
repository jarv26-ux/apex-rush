# Datos ajustables (JSON)

Aquí viven los valores que se pueden cambiar sin tocar código. Todos se leen a través de `src/systems/Catalogo.ts` (salvo `config.json`, que usa `Game.ts` y los tests) y los textos viven en `src/i18n/`.

| Archivo | Contenido | Responsable |
|---|---|---|
| `config.json` | Calidad por defecto de escritorio, límites de render (móvil/escritorio), FPS objetivo, idioma por defecto y clave/versión de guardado | @programador |
| `categorias.json` | Las 4 categorías jugables (hipercar, f1, nascar, motogp) con nombre, colores, estadísticas de física, multiplicador de nitro e inclinación máxima | @mecanicas |
| `pista.json` | Circuito Apex: radio base, lóbulos, muestras, ancho, vueltas, rivales, margen lateral, separación de salida y escala del fondo | @niveles |
| `rivales.json` | Nombres, colores, colores secundarios, números, ritmo y `aceleracionLateral` de los 5 rivales IA | @mecanicas |

Reglas: claves estables en camelCase, sin comentarios, números en unidades del SI (m/s, m, rad, s), y ningún valor de diseño escrito a fuego en el código.

Pendiente (ver `docs/PENDIENTES.md`): mover parámetros de audio/vfx/gráficos a `audio.json`, `vfx.json` y `graficos.json` si se quieren ajustar sin tocar `AudioManager.ts`, `Efectos.ts` y `Calidad.ts`.
