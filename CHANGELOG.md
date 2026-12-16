# Changelog

Todos los cambios relevantes de APEX RUSH se documentan en este archivo.
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado `MAYOR.MENOR.PARCHE`.

## [0.1.0] - 2026-12-16

Primera versión pública de APEX RUSH, jugable desde navegador en PC y móvil.

### Añadido
- Juego de carreras arcade 3D en Babylon.js 9.40 + TypeScript 7 + Vite 8 con tres modos: carrera (3 vueltas, 5 rivales IA), derrape (90 s con multiplicador x1–x5) y mixto (parrilla de autos y MotoGP).
- Seis vehículos con prestaciones propias: Lamborghini Huracán STO, Ford Mustang Dark Horse, Mercedes-AMG GT 63, Fórmula 1, NASCAR Cup y Ducati Desmosedici GP.
- Circuito cerrado "Circuito Apex" (~1128 m), cuenta atrás 3-2-1, nitro, derrape con humo, pausa, fin de partida y récords guardados en `localStorage`.
- Carrocerías GLB de Blender para Lamborghini, Mustang y Mercedes con pintura PBR, reflejos procedurales, sombras y bloom; respaldo procedural si falta un GLB.
- Controles de teclado y táctiles multitáctiles, HUD adaptable y calidad gráfica Baja/Media/Alta.
- Publicación web global en GitHub Pages: https://jarv26-ux.github.io/apex-rush/ con build relativo (`base: "./"`), modelos GLB bajo `./assets/modelos/`, manifest PWA, iconos 192×192 y 512×512, `robots.txt` y `.nojekyll`.
- Documentación de publicación en `docs/13_PUBLICACION.md` y registro de release en `docs/RELEASE.md`.

### Cambiado
- `src/graphics/ModelosGLB.ts` carga los GLB con `${import.meta.env.BASE_URL}assets/modelos/` para funcionar en subdirectorio.
- `index.html` incorpora metadatos móviles/PWA, manifest, icono SVG y enlace a `icons/icon-192.png`.
- Guardado local versión 2 con mejores puntuaciones de derrape por categoría.

### Corregido
- Cielo blanco sustituido por degradado de atardecer (BUG-001).
- Controles táctiles ampliados a ≥ 48 px CSS en pantallas con DPR > 1 (BUG-002) y paneles sin solaparse en vertical (BUG-003).
- Coche atascado contra muros a baja velocidad con giro asistido (BUG-004) y pérdida de velocidad independiente de FPS (BUG-005).
- Ritmo de rivales ajustado a ~17–20 s/vuelta (BUG-006) y emisión de humo solo en derrape real (BUG-007).
