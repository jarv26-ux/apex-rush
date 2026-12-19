# PENDIENTES

> Responsable: @director · Todo lo que falta y no se debe inventar.

## Formato
`- [ ] (área) descripción — prioridad: alta/media/baja — bloquea a: @agente`

## Abiertos
- [ ] (rendimiento) Medir FPS, draw calls y memoria en GPU móvil real tras fases 1–6 (lluvia, cabina, detalles): en escritorio con Intel UHD 630 vía ANGLE/D3D11 se sostienen ~111–121 FPS headless (120 Hz) y ~60 FPS con vsync — alta — bloquea a: @optimizacion, @qa
- [ ] (qa) Probar en dispositivos físicos Android e iOS (táctil real, notch, giro de pantalla, audio por altavoz, lluvia/cabina) — alta — bloquea a: @qa
- [ ] (optimización) Reducir el bundle inicial (~8,34 MB; ~1,84 MB gzip) con code splitting dinámico o carga diferida de escenas, manteniendo imports raíz — media — bloquea a: @optimizacion
- [ ] (optimización) Instancias/thin instances para vegetación, gradas, farolas/vallas y rivales, y revisión de draw calls (~245 mallas activas antes de detalles del entorno) — media — bloquea a: @optimizacion
- [ ] (optimización) Sombras desactivables en calidad `bajo` (hoy 1024 móvil / 2048 escritorio siempre activas) — media — bloquea a: @graficos
- [ ] (vfx) Mover a JSON los parámetros de clima y VFX (intensidades de `Clima.ts`, tasas de `Efectos.ts`, colores de cabina) y ofrecer opción de desactivar sacudida/lluvia/humo — media — bloquea a: @vfx, @graficos
- [ ] (audio) Validación auditiva humana en PC y móvil real del audio procedural por capas (equilibrio motor/SFX/derrape, perfiles por vehículo, pops y arranque en iOS/Safari) — alta — bloquea a: @audio, @qa
- [ ] (audio) Música adaptativa por estados (menú / carrera / última vuelta) y, si se desea, capas de ambiente — baja — bloquea a: @audio
- [ ] (release) Empaquetado Android con Capacitor y service worker PWA para uso offline (manifest e iconos ya publicados) — media — bloquea a: @release
- [ ] (localización) Traducciones adicionales (solo existe `es`; la estructura i18n está lista) — baja — bloquea a: @localizacion
- [ ] (qa) Instalar Playwright si se quieren pruebas de humo versionadas en el repo (hoy los arneses CDP viven en carpeta temporal) — baja — bloquea a: @qa
- [ ] (qa) Pruebas de balance con pilotos humanos de distintos niveles (hoy: piloto automático en tests y vuelta completa en smoke) — baja — bloquea a: @qa
- [ ] (mecánicas) Soporte de mando (gamepad) y remapeo de controles — baja — bloquea a: @mecanicas
- [ ] (alcance) Multijugador online, campaña/narrativa, cinemáticas y animación esquelética: fuera del MVP actual — baja — bloquea a: @director
- [ ] (optimización) Reutilizar una sola geometría GLB por modelo con `thin instances` cuando haya varios rivales del mismo tipo en el modo mixto — baja — bloquea a: @optimizacion
- [ ] (mecánicas) Ajustar la duración y la puntuación del modo derrape con pilotos humanos (hoy 90 s y multiplicador x1–x5) — baja — bloquea a: @mecanicas

## Resueltos
- [x] (infra) Proyecto Vite + TypeScript + Babylon.js creado y validado
- [x] (visión) `00_VISION.md` completado con el pedido del usuario (APEX RUSH, carreras arcade 3D, PC y móvil)
- [x] (física) Decidido sin Havok: física arcade cinemática propia (D-008)
- [x] (assets) Todos los assets son procedurales y están registrados en `docs/ASSETS_LICENCIAS.md`
- [x] (mecánicas) 6 vehículos iniciales (Lamborghini, Mustang, Mercedes-AMG, F1, NASCAR y MotoGP; hoy 12, D-023), 5 rivales IA, 3 vueltas, nitro, derrape, récords y guardado local (D-013, D-019)
- [x] (modos) Carrera, derrape (90 s con puntuación x1–x5) y mixto (parrilla de autos y MotoGP) jugables y con récord propio (D-017)
- [x] (gráficos) Carrocerías GLB de Blender para Lamborghini, Mustang y Mercedes, con respaldo procedural; materiales PBR con clearcoat y entorno de reflejos procedural equilibrado para que la pintura no se lave (D-016, D-018)
- [x] (ui) Menú con selector de modo y récord de derrape, nombres largos sin recorte (Mustang Dark Horse · 2/6), panel vertical recolocado, HUD de puntos/combo con cronómetro etiquetado "TIEMPO", pausa, fin de partida y controles táctiles verificados en escritorio, móvil emulado y build de producción (D-011)
- [x] (qa) Pruebas unitarias (60) y de humo en Chrome real; capturas de los tres modos con GPU Intel UHD 630 (~60 FPS) sin errores de consola (D-020, D-024)
- [x] (release) Publicación web global en GitHub Pages: **https://jarv26-ux.github.io/apex-rush/** (repo `jarv26-ux/apex-rush`, `main` + `gh-pages`, HTTPS, build Vite relativo, GLB, manifest, iconos 192/512, `CHANGELOG.md` 0.1.0 y `docs/13_PUBLICACION.md`; D-021)
- [x] (assets) Catálogo ampliado a 12 vehículos (9 autos de calle, F1, NASCAR y MotoGP), todos con assets propios o procedurales (D-023)
- [x] (ui) Botón táctil ACELERAR con ancho dinámico por etiqueta, botones CÁM/NOCHE/LLUVIA y textos de cabina/clima en `es.json` (D-023, D-024)
- [x] (gráficos) Fases 1–6: acabado visual MotoGP y luces de vehículo, entorno urbano con skyline/farolas/vallas, ciclo día/noche + lluvia, física mojada, choques con chispas/rebote/caída de moto e invulnerabilidad, cámara de cabina procedural con panel digital y gotas (D-024)
- [x] (vfx) Lluvia, rocío tras ruedas, chispas de impacto y de caída, charcos de luz de farola y texturas procedurales nuevas (D-024)
- [x] (qa) Fases 1–6 verificadas en QA dev: 60 tests Vitest, build, 20 capturas (auto/moto día/noche/lluvia/cabina/choque/caída), 0 errores de consola, 111–121 FPS headless (D-024)
- [x] (docs) MCP de Blender documentado en `docs/14_BLENDER_MCP.md`
- [x] (assets) Modelar en Blender las carrocerías de los 6 deportivos procedurales (Skyline, Supra, Porsche 911, BMW M3, RX-7, Viper), F1, NASCAR y MotoGP: 12 GLB propios en `public/assets/modelos/` con scripts en `tools/blender/` (4,16 MB, CC0 propias; D-025)
- [x] (gráficos) Ruedas fusionadas en 2 mallas (goma + llanta de 10 radios), luces emisivas dinámicas en los GLB, panel del número NASCAR en el techo y MSAA 4× solo en calidad `alto` (D-025)
- [x] (qa) Modelos GLB 0.3.0 verificados en dev, producción local y URL pública: 12/12 GLB HTTP 200, 0 errores/excepciones, 23–26 mallas por vehículo y 48,7–60 FPS en persecución según categoría (D-025)
- [x] (gráficos) Libreas GLB 0.5.0: malla `Calcos` conforme en los 12 vehículos, atlas 1024×1024 por instancia con textos en `src/data/libreas.json` (sin logos registrados), pintura a dos tonos en Blender, hex de pintura en espacio lineal y ruedas de aleación clara de 10 radios visibles por ambas caras (D-027)
- [x] (qa) Libreas 0.5.0 verificadas en dev en las 12 categorías: 120 capturas (menú, laterales, 3/4, capó, cola, techo, ruedas), 0 errores/excepciones, 53,3–60,7 FPS, 60 tests Vitest y build OK; y en la URL pública: 12 GLB HTTP 200 con bytes exactos, bundle `index-BWnslnos.js`, 8 capturas, 0 errores/excepciones y 55,5–59,8 FPS (D-027; ver `11_QA_REPORTES.md` §3.6 y §3.7)
