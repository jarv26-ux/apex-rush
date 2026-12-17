# 10 · Optimización

> **Estado: medición parcial (GPU de escritorio medida; móvil real pendiente)** · Responsable: @optimizacion · Fuente: `00_VISION.md` · Actualizado: 2026-12-17

## 1. Objetivo de rendimiento
| Plataforma | FPS objetivo | Frame time | Memoria | Tamaño de build |
|---|---|---|---|---|
| Escritorio (navegador) | 60 FPS (`fpsObjetivo: 60`) | 16,7 ms | Sin medir | Bundle actual ~8,34 MB (1,84 MB gzip) |
| Móvil (navegador) | 60 FPS | 16,7 ms | Sin medir | — |
| Android (Capacitor) | Diferido a release | — | — | — |

## 2. Cómo se mide
- `npx tsc --noEmit`, `npm run build` (Vite 8.4.3) y `npx vitest run` para validación funcional y tamaño de bundle.
- Arneses CDP con Chrome headless 159 + ANGLE/D3D11 sobre GPU Intel UHD 630: captura a 1920×1080 y grabación 1280×720 a ~60 FPS (pack en `capturas/`, D-020), con 0 errores de consola.
- Métricas leídas en página: `engine.getRenderWidth()/getRenderHeight()`, `scene.getActiveMeshes().length`, `escena.textures`, y estado de `this.pipeline` / `this.efectos.humo.emitRate`.
- **Limitación:** FPS, draw calls y memoria en GPU móvil real siguen sin medir (pendiente en `PENDIENTES.md`); las pruebas con SwiftShader daban ~2–3 FPS y no son representativas. El Inspector de Babylon está disponible solo en desarrollo (D-006).

## 3. Hallazgos
| ID | Área | Síntoma | Medición | Causa | Arreglo | Ganancia | Riesgo |
|---|---|---|---|---|---|---|---|
| H-01 | Bundle | Chunk principal muy grande | `dist/assets/index-B_HkLgz1.js` (0.3.0): 8 340,72 kB, gzip 1 842,49 kB (Vite avisa > 2000 kB) | Imports raíz de `@babylonjs/core` (D-007), loaders glTF y sin carga diferida | Candidato: code splitting dinámico de escenas/módulos; no aplicado (0.3.0 +2 kB por carga GLB ampliada) | Sin medir | Bajo (los imports raíz no se tocan) |
| H-02 | Render | FPS muy bajos en pruebas | ~2–3 FPS a 1280×720 con SwiftShader | Render por software en headless sin GPU | Nada que arreglar en el juego; falta medir en GPU real | — | Alto si en móvil real no llega a 60 FPS |
| H-03 | Resolución | Resolución limitada por hardware scaling | Escritorio DPR 2 → ratio 2; móvil DPR 2 → ratio 1,5 (585×1266 en 390×844 en vez de 780×1688) | `setHardwareScalingLevel(1 / min(DPR, escalaRender))` en `Game.ts` | Aplicado | ~44 % menos píxeles en móvil DPR 2 | Baja: menor nitidez |
| H-04 | Post-proceso | Coste de FXAA/bloom/grano en móvil | Calidad inicial `bajo` en móvil → `aplicarCalidad` devuelve `null` (sin pipeline) | `calidadPorDefecto(true)` + `config.json` | Aplicado (D-012) | Sin medir | Baja: móvil arranca sin bloom |
| H-05 | Mallas | Muchas mallas de decorado | 245 mallas activas en carrera móvil horizontal (con 5 rivales y jugador) | Skyline, vegetación y rocas | Aplicado: skyline fusionado en 1 malla; vegetación fusionada en 4 mallas (troncos, copas A, copas B, rocas); menos árboles en móvil (120 vs 230) | Sin medir antes/después | Baja |
| H-06 | Sombras | Shadow map siempre activo | 1024 móvil / 2048 escritorio, `useBlurExponentialShadowMap`, `blurKernel = 16` | `Entorno.ts` elige tamaño por `esMovil`, pero no por calidad | Candidato: desactivar sombras en preset `bajo` | Sin medir | Baja |
| H-07 | Partículas | Humo de derrape | 2 sistemas × 160 partículas, emisión 0 si intensidad ≤ 0,5 | `Efectos.ts` ajustado (BUG-007) | Aplicado | Menos emisión ociosa | Baja |
| H-08 | Instancias | Rivales y gradas sin instancing | 6 vehículos con mallas propias | Modelos procedurales ligeros | Candidato: thin instances para ruedas/stands si la medición real lo pide | Sin medir | Baja |
| H-09 | Fases 1–6 (2026-12-17) | Detalles de entorno, lluvia, cabina y partículas nuevos | QA dev headless 120 Hz: auto 120,8 FPS (p95 16,7–16,8 ms) y moto en lluvia 111,6 FPS (p95 17,4 ms, máx 34 ms); 0 errores de consola; bundle 8 338,71 kB (+34,8 kB vs 0.1.1 y +49,6 kB vs 0.1.0) | Skyline/farolas/vallas fusionadas por grupo; lluvia 560/240 partículas; rocío 2×90, chispas 220+110; cabina 33/40 mallas; panel digital redibujado solo al cambiar valor | Aplicado: fusión de mallas y partículas acotadas; sin `freeze`/instancing todavía | Sin cuantificar aislado | Baja: medir en móvil real |
| H-10 | Vehículos GLB 0.3.0 (2026-12-17) | 12 GLB propios, ruedas detalladas y MSAA | QA dev 1920×1080 Intel UHD 630: 53,2–60 FPS en persecución (lambo 55,4 · F1 53,2 · NASCAR 55,9 · MotoGP 60,0; p95 16,9–33,4 ms); build de producción local: 55,7 FPS lambo y 56,1 FPS F1; 2× MSAA en `medio` bajaba a 49–52 FPS | Cada rueda tenía 4 mallas (16 por auto) y el pipeline usaba 2× MSAA en `medio` | Ruedas fusionadas en 2 mallas (goma + llanta): 23–26 mallas hijas por vehículo (antes 32–34); MSAA 4× solo en `alto` y 1 muestra en `medio`; GLB con caché de contenedor por escena y repintado de materiales | −8 mallas y −8 draw calls por auto; +5–7 FPS en persecución; 0 errores de consola | Baja: el MSAA en `alto` no se midió aislado; móvil real pendiente |

## 4. Herramientas aplicadas
- **Fusionado de mallas** con `Mesh.MergeMeshes`: skyline (1 malla), vegetación (4 mallas), pista (asfalto, bordillos y meta) y ruedas de vehículo (goma = neumático + barril; llanta = radios + buje; 2 mallas por rueda).
- **Carga GLB cacheada:** `ModelosGLB.ts` guarda un `AssetContainer` por modelo y escena y lo instancia para jugador y rivales; las mallas del GLB reutilizan materiales compartidos por vehículo (`Carroceria`/`Secundario` clonados) y faros/pilotos usan los materiales emisivos del juego.
- **Culling y picking:** mallas decorativas con `isPickable = false`; sombra direccional centrada en el jugador (`centrarSombras`) para un mapa de sombras pequeño y útil.
- **Resolución adaptada al dispositivo:** `escalaRenderMovil: 1.5`, `escalaRenderEscritorio: 2` limitados por `devicePixelRatio`.
- **Presets de calidad:** `bajo` sin post-proceso, `medio` con FXAA + bloom + ACES sin MSAA, y `alto` con MSAA 4× + aberración + grano + sharpen; guardado en `localStorage`.
- **Partículas acotadas:** 2 sistemas de 160 partículas reutilizados, emisión 0 en reposo.
- **Sombras por dispositivo:** 1024 móvil / 2048 escritorio (menú 1024).
- **Texturas procedurales reutilizadas:** una textura de humo y materiales compartidos por categoría/rival en cada escena; sin carga de red (solo el bundle JS).
- **No aplicadas todavía:** `freezeActiveMeshes`, `freezeWorldMatrix`, `material.freeze`, instancias/thin instances, `SceneOptimizer`, LOD, SSAO, code splitting, PWA/caché offline.

## 5. Plan de ejecución
1. Medir en GPU real (PC y un móvil de gama media) con el Inspector: FPS, draw calls, mallas activas y memoria; registrar resultados en `11_QA_REPORTES.md`.
2. Si el móvil no alcanza 60 FPS estables: desactivar sombras en `bajo` y reducir el ratio de render móvil por debajo de 1,5 (o exponerlo en el menú).
3. Si las draw calls son el cuello de botella: thin instances para ruedas/stands y revisar los modelos de rivales.
4. Code splitting dinámico (`import()` de `RaceScene`/`MenuScene`) para bajar el chunk inicial, manteniendo imports raíz en cada módulo.
5. `freezeActiveMeshes`/`material.freeze` solo para mallas estáticas del entorno tras validar que no rompen sombras ni partículas.

## 6. Verificación
- Repetir `npm run build` y comparar tamaño del chunk principal y número de chunks.
- Repetir los arneses CDP (escritorio, móvil y producción) para confirmar que no hay errores de consola y que la UI sigue cabiendo.
- En GPU real, usar el Inspector (solo desarrollo) o `engine.getFps()` y `scene.getActiveMeshes().length` en carrera con 5 rivales, antes y después de cada cambio; anotar el equipo, la resolución y el preset.
- Las métricas de SwiftShader no deben usarse como criterio de rendimiento final.
