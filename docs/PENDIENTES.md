# PENDIENTES

> Responsable: @director · Todo lo que falta y no se debe inventar.

## Formato
`- [ ] (área) descripción — prioridad: alta/media/baja — bloquea a: @agente`

## Abiertos
- [ ] (rendimiento) Medir FPS, draw calls y memoria en GPU móvil real: en escritorio con Intel UHD 630 vía ANGLE/D3D11 se sostienen ~60 FPS a 1920×1080 — alta — bloquea a: @optimizacion, @qa
- [ ] (qa) Probar en dispositivos físicos Android e iOS (táctil real, notch, giro de pantalla, audio por altavoz) — alta — bloquea a: @qa
- [ ] (optimización) Reducir el bundle inicial (~8,29 MB; 1,83 MB gzip) con code splitting dinámico o carga diferida de escenas, manteniendo imports raíz — media — bloquea a: @optimizacion
- [ ] (optimización) Instancias/thin instances para vegetación, gradas y rivales, y revisiones de draw calls (~245 mallas activas en carrera móvil) — media — bloquea a: @optimizacion
- [ ] (optimización) Sombras desactivables en calidad `bajo` (hoy 1024 móvil / 2048 escritorio siempre activas) — media — bloquea a: @graficos
- [ ] (audio) Validación auditiva humana en PC y móvil real del audio procedural por capas (equilibrio motor/SFX/derrape, perfiles por vehículo, pops y arranque en iOS/Safari) — alta — bloquea a: @audio, @qa
- [ ] (audio) Música adaptativa por estados (menú / carrera / última vuelta) y, si se desea, capas de ambiente — baja — bloquea a: @audio
- [ ] (release) Empaquetado Android con Capacitor y service worker PWA para uso offline (manifest e iconos ya publicados) — media — bloquea a: @release
- [ ] (localización) Traducciones adicionales (solo existe `es`; la estructura i18n está lista) — baja — bloquea a: @localizacion
- [ ] (qa) Instalar Playwright si se quieren pruebas de humo versionadas en el repo (hoy los arneses CDP viven en carpeta temporal) — baja — bloquea a: @qa
- [ ] (qa) Pruebas de balance con pilotos humanos de distintos niveles (hoy: piloto automático en tests y vuelta completa en smoke) — baja — bloquea a: @qa
- [ ] (mecánicas) Soporte de mando (gamepad) y remapeo de controles — baja — bloquea a: @mecanicas
- [ ] (alcance) Multijugador online, campaña/narrativa, cinemáticas y animación esquelética: fuera del MVP actual — baja — bloquea a: @director
- [ ] (arte) Modelar en Blender las carrocerías de F1, NASCAR y la MotoGP (hoy solo Lamborghini, Mustang y Mercedes tienen GLB) — baja — bloquea a: @assets
- [ ] (optimización) Reutilizar una sola geometría GLB por modelo con `thin instances` cuando haya varios rivales del mismo tipo en el modo mixto — baja — bloquea a: @optimizacion
- [ ] (mecánicas) Ajustar la duración y la puntuación del modo derrape con pilotos humanos (hoy 90 s y multiplicador x1–x5) — baja — bloquea a: @mecanicas

## Resueltos
- [x] (infra) Proyecto Vite + TypeScript + Babylon.js creado y validado
- [x] (visión) `00_VISION.md` completado con el pedido del usuario (APEX RUSH, carreras arcade 3D, PC y móvil)
- [x] (física) Decidido sin Havok: física arcade cinemática propia (D-008)
- [x] (assets) Todos los assets son procedurales y están registrados en `docs/ASSETS_LICENCIAS.md`
- [x] (mecánicas) 6 vehículos (Lamborghini, Mustang, Mercedes-AMG, F1, NASCAR y MotoGP), 5 rivales IA, 3 vueltas, nitro, derrape, récords y guardado local (D-013, D-019)
- [x] (modos) Carrera, derrape (90 s con puntuación x1–x5) y mixto (parrilla de autos y MotoGP) jugables y con récord propio (D-017)
- [x] (gráficos) Carrocerías GLB de Blender para Lamborghini, Mustang y Mercedes, con respaldo procedural; materiales PBR con clearcoat y entorno de reflejos procedural equilibrado para que la pintura no se lave (D-016, D-018)
- [x] (ui) Menú con selector de modo y récord de derrape, nombres largos sin recorte (Mustang Dark Horse · 2/6), panel vertical recolocado, HUD de puntos/combo con cronómetro etiquetado "TIEMPO", pausa, fin de partida y controles táctiles verificados en escritorio, móvil emulado y build de producción (D-011)
- [x] (qa) Pruebas unitarias (51) y de humo en Chrome real; capturas de los tres modos con GPU Intel UHD 630 (~60 FPS) sin errores de consola (D-020)
- [x] (release) Publicación web global en GitHub Pages: **https://jarv26-ux.github.io/apex-rush/** (repo `jarv26-ux/apex-rush`, `main` + `gh-pages`, HTTPS, build Vite relativo, GLB, manifest, iconos 192/512, `CHANGELOG.md` 0.1.0 y `docs/13_PUBLICACION.md`; D-021)
