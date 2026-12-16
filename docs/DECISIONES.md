# DECISIONES

> Responsable: @director · Una fila por decisión relevante. No se borran: se marcan como reemplazadas.

| ID | Fecha | Decisión | Motivo | Alternativas | Impacto | Estado |
|---|---|---|---|---|---|---|
| D-001 | 2026-12-14 | Stack fijo: **Babylon.js 9.40.0** (`@babylonjs/core`, `gui`, `loaders`), **TypeScript 7.0.2**, **Vite 8.4.3**, **Vitest 5.1.2** | Motor y herramientas pedidos por el usuario; versiones verificadas en `node_modules` | Three.js, Unity WebGL | Todo el proyecto | vigente |
| D-002 | 2026-12-14 | Estudio de 18 agentes con comunicación solo por `docs/` y flujo por fases | Separar responsabilidades y evitar contextos gigantes | Un agente todoterreno | Todo el proyecto | vigente |
| D-003 | 2026-12-14 | Importar siempre desde la raíz `@babylonjs/core` | Evitar fallos por efectos secundarios no importados en rutas profundas | Imports profundos | Todo el código | vigente |
| D-004 | 2026-12-14 | Datos ajustables en JSON (`src/data`, `src/i18n`) | Cambiar balance/VFX/textos sin tocar código | Constantes en TS | @mecanicas, @vfx, @localizacion | vigente |
| D-005 | 2026-12-14 | `@babylonjs/havok` **no instalado** todavía | El diseño aún no confirma si hay física | Instalarlo desde el inicio | @programador | reemplazada por D-008 |
| D-006 | 2026-12-14 | `@babylonjs/inspector` solo como dependencia de desarrollo | No engordar el build de producción | Incluirlo en producción | @optimizacion | vigente |
| D-007 | 2026-12-14 | Import raíz de `@babylonjs/core` en todo el código | Evitar fallos por efectos secundarios; pedido explícito del usuario | Imports profundos selectivos | Bundle principal actual ~8,29 MB (1,83 MB gzip): @optimizacion debe aplicar code splitting | vigente |
| D-008 | 2026-12-15 | Física arcade cinemática propia en `src/systems/FisicaAuto.ts`; **sin `@babylonjs/havok`** | Control total de la sensación arcade, sin WASM ni dependencia extra; testeable en Node | Havok, Cannon | `FisicaAuto.ts`, `Carrera.ts`, `IA.ts` | vigente |
| D-009 | 2026-12-15 | **APEX RUSH**: 1 jugador contra 5 rivales IA, 4 categorías (`hipercar`, `f1`, `nascar`, `motogp`), 3 vueltas, un circuito cerrado "Circuito Apex" | Pedido del usuario y alcance de MVP; online no solicitado | Multijugador online, campaña | Todo el juego | reemplazada por D-017 |
| D-010 | 2026-12-15 | Assets 100 % procedurales: `MeshBuilder`, `DynamicTexture`, `ParticleSystem`, WebAudio y favicon SVG en data URI | El usuario no aportó archivos; evita licencias y dependencias externas | glTF/texturas CC0 descargados | `src/graphics`, `src/vfx`, `src/audio`, `index.html` | reemplazada por D-016 |
| D-011 | 2026-12-15 | Escalado manual de UI: `escalaUI() = clamp(min(ancho/1100, alto/640), 0.75, 1.5) × factorRender()`, con `factorRender() = canvas.width / canvas.clientWidth` (≥ 1) | La GUI de Babylon mide en píxeles de render; sin el factor los controles se encogían un 33–50 % con hardware scaling/retina | `idealWidth` de GUI | Todos los controles; mínimo táctil 48 px CSS medido; HUD más estrecho en vertical | vigente |
| D-012 | 2026-12-15 | Resolución de render: `ratio = min(devicePixelRatio, escalaRender)` con `escalaRenderEscritorio: 2` y `escalaRenderMovil: 1.5` (`setHardwareScalingLevel(1 / ratio)`); calidad inicial `medio` en escritorio y `bajo` en móvil; ciclo `bajo → medio → alto` | Equilibrar nitidez y rendimiento móvil; el móvil arranca sin post-proceso | Render nativo siempre | `Game.ts`, `Calidad.ts`, `config.json` | vigente |
| D-013 | 2026-12-15 | Conducción arcade: freno de mano suelta agarre lateral (derrape), derrape recarga nitro, giro asistido a baja velocidad con acelerador, colisiones con muro blando independientes de FPS (`pow(0.5, dt)` jugador, `pow(0.6, dt)` rival), IA con banda elástica 0.94–1.07 y `aceleracionLateral` `[46, 43, 40, 37, 34]` | Coche ágil que no se queda atascado en muros; rivales competitivos (~17–20 s/vuelta) | Física rígida, IA a velocidad fija | `FisicaAuto.ts`, `Carrera.ts`, `IA.ts`, `rivales.json` | vigente |
| D-014 | 2026-12-15 | Guardado local en `localStorage` (`game-studio-save`, versión 1) con fallback en memoria; idioma único `es` con `t(clave)` (si falta una clave devuelve la propia clave y avisa en desarrollo) | Persistir récords, calidad y sonido sin backend | IndexedDB, servidor | `Guardado.ts`, `i18n/` | reemplazada por D-019 |
| D-015 | 2026-12-15 | Pruebas: Vitest (44 pruebas) + arnés propio CDP con Chrome headless/SwiftShader (escritorio 101 comprobaciones, móvil 47, producción 7); Playwright no instalado | Validar en navegador real sin añadir dependencias pesadas | Playwright | `tests/`, arneses en carpeta temporal | reemplazada por D-020 |
| D-016 | 2026-12-15 | Carrocerías **GLB generadas con Blender 5.3** (`tools/blender/generar_vehiculos.py`) para Lamborghini, Mustang y Mercedes-AMG; se cargan con el loader glTF de Babylon y hay respaldo procedural si el archivo falta | Mejorar silueta, luces y superficies sin salir de Babylon.js | Solo geometría procedural; assets descargados | `public/assets/modelos/*.glb` (~411 KB), `ModelosGLB.ts` | vigente |
| D-017 | 2026-12-15 | **Tres modos**: `carrera` (3 vueltas, 5 rivales), `derrape` (90 s, sin rivales, puntos x1–x5) y `mixto` (parrilla de autos y MotoGP con las prestaciones de cada vehículo); 6 vehículos en el catálogo | Pedido explícito del usuario | Solo carrera | `modos.json`, `Catalogo.ts`, `Carrera.ts`, `Derrape.ts`, `RaceScene.ts`, `MenuUI.ts` | vigente |
| D-018 | 2026-12-15 | Materiales **PBR con clearcoat** en pintura, cristales y llantas; `EquiRectangularCubeTexture` procedural como `scene.environmentTexture`; faros y llamas con `GlowLayer`/bloom | Reflejos y pintura creíbles sin HDR ni texturas externas | `StandardMaterial`, HDR descargado | `PiezasVehiculo.ts`, `Reflejos.ts`, `ModelosGLB.ts`, `Entorno.ts`, `MenuScene.ts` | vigente |
| D-019 | 2026-12-15 | Guardado **versión 2**: añade `mejorDerrape` por categoría manteniendo récords de vuelta, calidad y sonido | Nueva prueba de derrape | Mantener versión 1 | `Guardado.ts`, `config.json` | vigente |
| D-020 | 2026-12-16 | Pruebas: Vitest **51** (catálogo, parrilla mixta, derrape, carrera, física, IA, pista, guardado, formato y humo) + pack de medios real con GPU Intel UHD 630 (~60 FPS): 18 PNG (14 escritorio 1920×1080 y 4 móvil) + `gameplay-apex-rush.mp4` 1280×720 a 60 FPS, sin errores de consola | Verificar los tres modos y el render PBR en hardware real | Solo pruebas unitarias | `tests/`, `capturas/` | vigente |
| D-021 | 2026-12-16 | **Publicación web global en GitHub Pages**: repo público `jarv26-ux/apex-rush`, código en `main` y sitio en rama huérfana `gh-pages` con el contenido de `dist/` + `.nojekyll`; URL **https://jarv26-ux.github.io/apex-rush/**; build Vite con `base: "./"`, GLB vía `${import.meta.env.BASE_URL}assets/modelos/`, manifest PWA e iconos PNG 192/512 generados desde `public/icon.svg` | El usuario necesita un enlace público HTTPS jugable desde cualquier red y dispositivo, sin servidor propio ni coste | Publicar `dist/` en `main` (peor caché), itch.io, Netlify/Vercel con cuenta externa, servidor propio | `vite.config.ts`, `src/graphics/ModelosGLB.ts`, `index.html`, `public/`, `.gitignore`, `README.md`, `CHANGELOG.md`, `docs/13_PUBLICACION.md`, `docs/RELEASE.md` | vigente |

## Versiones exactas instaladas
| Paquete | Versión | Tipo |
|---|---|---|
| `@babylonjs/core` | 9.40.0 | dependencia |
| `@babylonjs/gui` | 9.40.0 | dependencia |
| `@babylonjs/loaders` | 9.40.0 | dependencia |
| `@babylonjs/inspector` | 9.40.0 | desarrollo |
| `typescript` | 7.0.2 | desarrollo |
| `vite` | 8.4.3 | desarrollo |
| `vitest` | 5.1.2 | desarrollo |

> Al añadir un paquete nuevo, actualizar esta tabla en el mismo turno.
