# 11 · QA y reportes

> **Estado: activo** · Responsable: @qa · Fuente: `01_MECANICAS.md`, `02_NIVELES.md`
> Pruebas: `tests/` (Vitest) + arneses de humo CDP con Chrome headless (escritorio, móvil emulado y build de producción)

## 1. Casos de prueba
| ID | Caso | Precondición | Pasos | Esperado | Estado |
|---|---|---|---|---|---|
| TC-01 | Catálogo de vehículos y modos | — | Cargar `categorias.json`, `modos.json` e `i18n/es.json` | 12 vehículos (9 autos de calle + F1 + NASCAR + MotoGP) con estadísticas positivas, colores válidos y textos; 3 modos válidos | OK (Vitest) |
| TC-02 | Pista cerrada | — | Generar 180 muestras y recorrer la línea central | Tangentes unitarias, longitud ≈ 1128 m, Rmin ≈ 26,9 m, progreso monótono | OK (Vitest) |
| TC-03 | Física: aceleración y punta | Coche parado | Acelerar 1 durante N pasos | Alcanza velocidad y no supera `velocidadMax` | OK (Vitest) |
| TC-04 | Física: freno y marcha atrás | Coche en marcha | Frenar hasta 0 y seguir | Se detiene y luego retrocede | OK (Vitest) |
| TC-05 | Física: giro a baja velocidad | Coche parado / rodando | Girar con y sin acelerador | Parado sin acelerar no gira; con acelerador mantiene giro (~2,4) para salir de muros | OK (Vitest) |
| TC-06 | Derrape y humo | En marcha | Pulsar freno de mano + giro | El agarre lateral baja (1,5 vs 12), `derrape` sube y el humo emite desde 0,5 | OK (Vitest + smoke) |
| TC-07 | Nitro | En marcha, depósito > 0 | Shift / botón NITRO | Sube velocidad punta, consume depósito y se recarga derrapando | OK (Vitest + smoke) |
| TC-08 | Fuera de pista | Coche en césped | Salir del ancho de pista | Pierde velocidad y agarre; aviso "¡VUELVE A LA PISTA!" | OK (Vitest + smoke) |
| TC-09 | Muro blando | Coche contra borde | Mantener acelerador hacia el muro | El coche roza, pierde velocidad y puede salir girando | OK (Vitest) |
| TC-10 | Cuenta atrás | RaceScene cargada | Avanzar dt=1/60 | Eventos 3, 2, 1, "ya" en 180–181 pasos; coches quietos | OK (Vitest + smoke) |
| TC-11 | IA y banda elástica | Carrera iniciada | Simular 5 rivales | Ritmo 0,84–0,93; banda 0,94–1,07; vueltas ~17–20 s | OK (Vitest) |
| TC-12 | Carrera completa | Piloto automático | Completar 3 vueltas | Eventos de vuelta, última vuelta y meta; `esRecord` correcto | OK (Vitest + smoke escritorio) |
| TC-13 | Guardado | localStorage disponible / no | Guardar y recargar; sin almacenamiento | Persiste mejores vueltas y mejores puntuaciones de derrape (versión 2), calidad y sonido; fallback en memoria | OK (Vitest + smoke) |
| TC-14 | Menú escritorio | 1280×720 | Clic en categoría, calidad, sonido y CORRER | Cambia categoría, ciclo de calidad y arranca RaceScene | OK (smoke escritorio) |
| TC-15 | Controles teclado | RaceScene activa | W, S, A/D, Shift, Espacio, P/Esc | Acelera, frena, gira, nitro, derrape y pausa/reanudar | OK (smoke escritorio) |
| TC-16 | Pausa y fin | En carrera | P: pausar; REANUDAR; terminar 3 vueltas; REINICIAR; MENÚ | Carrera congelada en pausa; overlay de fin con posición, mejor vuelta y botones | OK (smoke escritorio y móvil) |
| TC-17 | Móvil táctil | 390×844 DPR 2, UA Android, táctil | Toques reales en menú y botones | Render 585×1266 (ratio 1,5); botones ≥ 44 px CSS; sin solapes | OK (smoke móvil) |
| TC-18 | Multitoque | RaceScene móvil | GAS + NITRO y DRIFT + IZQUIERDA simultáneos | Acelera con nitro, derrapa y emite humo; se sueltan al levantar | OK (smoke móvil) |
| TC-19 | Rotación móvil | Móvil en carrera | Cambiar a 844×390 y volver | Render 1266×585; menú y HUD caben; sin errores | OK (smoke móvil) |
| TC-20 | Build de producción | `npm run build` + `vite preview` | Cargar http://localhost:4173, clic en CORRER, mantener W | Canvas 1280×720, sin `window.juego`, sin errores de consola | OK (smoke producción) |
| TC-21 | Modo derrape | Derrape iniciado | Mantener freno de mano y encadenar derrapes | Puntos por velocidad × ángulo, multiplicador x1–x5, combo, fin a los 90 s con récord por vehículo | OK (Vitest + capturas) |
| TC-22 | Modo mixto | Mixto iniciado | Acelerar y observar la parrilla | Alterna autos y MotoGP sin repetir el del jugador; cada rival usa las prestaciones de su vehículo | OK (Vitest + capturas) |
| TC-23 | Carrocerías GLB y PBR | Menú y carrera | Seleccionar las 12 categorías | Los 12 vehículos cargan su GLB propio con pintura PBR, cristales, luces emisivas y reflejos; respaldo procedural si falta el archivo | OK (QA dev 0.3.0 + capturas) |
| TC-24 | Publicación pública (GitHub Pages) | `https://jarv26-ux.github.io/apex-rush/` (rama `gh-pages`) | 1) Comprobar HTTP/TLS de la raíz, bundle, GLB, manifest e iconos 2) Abrir en Chrome headless 1920×1080 (ANGLE D3D11), clic en CORRER y medir FPS 3) Repetir en móvil emulado 390×844 DPR 2 táctil (tocar CORRER y mantener GAS) 4) Acceso desde proxy externo | Todo 200 (bundle con gzip), 0 errores de consola/red, 0 peticiones a localhost o `/assets/` absolutas, GLB cargados en menú y carrera, controles táctiles visibles y respuesta al toque, FPS ~60 | OK (smoke público 2026-12-16) |
| TC-25 | Catálogo de 12 vehículos y parrilla mixta dinámica | — | Cargar `categorias.json` (9 autos de calle + F1 + NASCAR + MotoGP) y generar parrilla mixta | 12 vehículos válidos; la parrilla alterna autos y motos sin repetir el del jugador y cicla si faltan rivales | OK (Vitest `catalogo.test.ts`) |
| TC-26 | Clima día/noche y lluvia | Carrera en marcha | Pulsar N y R (o botones NOCHE/LLUVIA) y esperar transiciones | Interpolación de luces, cielo, niebla, ventanas, farolas, balizas, charcos de luz y asfalto; lluvia con partículas y gotas en cabina; faros encendidos con noche o lluvia; ciclo automático cada 60 s | OK (Vitest + QA dev capturas 20–27, 30–35) |
| TC-27 | Asfalto mojado en física | Lluvia activa | Girar, frenar y acelerar sobre mojado vs seco | `mezclarSuperficie` interpola por lluvia: agarre 0,74, punta 0,98, frenada ×0,66, tracción ×0,86; sin saltos al cambiar de superficie | OK (Vitest `fisica.test.ts`) |
| TC-28 | Cabina 1.ª persona (auto y moto) | Carrera en marcha | Pulsar C o botón CÁM; girar, usar nitro, activar lluvia y noche | Modelo propio oculto; salpicadero/volante (auto) o cúpula/carenado/manillar (moto) con panel digital; volante gira; roll de moto; gotas escurren; panel cian/ámbar; sin huecos ni cristales opacos | OK (QA dev capturas 21–24, 31–35) |
| TC-29 | Choque contra muro y con rival | Coche/moto en carrera | Impactar contra muro con `|vLat| > 4` y contra rival | Rebote, pérdida `16 %·fuerza` (muro) o `12 %·fuerza` extra (rival), chispas, sacudida, evento `choque` con fuerza, x, z y `caidaMoto`; enfriamientos 0,4/0,45 s | OK (Vitest `carrera.test.ts`, `fisica.test.ts`) |
| TC-30 | Caída de moto, invulnerabilidad y recuperación | MotoGP en carrera | Choque con fuerza ≥ 0,3 (muro) o ≥ 0,55 (rival) | Caída 1,5 s con vuelco, giro, frenada, humo y chispas; después 1,5 s de invulnerabilidad con parpadeo y sin choques; se vuelve a conducir. Un segundo choque si se sigue acelerando contra el muro es esperado | OK (QA dev `informe-fase56-dev.json`, capturas 36–40) |
| TC-31 | Modelos GLB 0.3.0, ruedas y número NASCAR | Menú y carrera en las 12 categorías (dev y build de producción) | 1) Recorrer las 12 categorías en el menú y capturar 2) Iniciar carrera en cada una y revisar parrilla y conducción 3) Medir FPS en persecución 4) Comprobar panel de número NASCAR en techo (jugador y rivales) y ruedas de 10 radios | 12 GLB cargados (HTTP 200), 0 errores/excepciones de consola, 6 vehículos por parrilla con 23–26 mallas hijas cada uno, número visible y orientado en carrera, FPS ~53–60 en persecución GPU integrada | OK (QA dev + QA local prod + QA pública 2026-12-17; ver §3.4 y §3.5) |
| TC-32 | Libreas GLB 0.5.0, ruedas y pintura a dos tonos | Menú en las 12 categorías (QA dev) | 1) Recorrer las 12 categorías y capturar menú, laterales, 3/4, capó, cola, techo y ruedas 2) Revisar número, textos de patrocinador, orientación y legibilidad 3) Medir FPS y consola | Cada vehículo muestra `Calcos_<categoría>_<n>` con material `Calco` y atlas 1024×1024; número `07`, patrocinadores por categoría (TORO, V10, POTRO, V8, OVALO, PODIO, MOTO…) y color secundario visibles; ruedas de aleación clara de 10 radios; 0 errores/excepciones y ≥53 FPS | OK (QA dev + QA pública 2026-12-19; ver §3.6 y §3.7) |

## 2. Bugs
### BUG-001 — Cielo blanco en lugar de degradado atardecer
- Severidad: Media
- Plataforma: Escritorio y móvil
- Pasos: 1) Abrir el juego 2) Observar el domo del cielo
- Esperado: Degradado azul → naranja
- Obtenido: Esfera blanca sobreexpuesta
- Evidencia: Capturas iniciales del menú
- Sospecha: `emissiveColor` por defecto del material del cielo
- Estado: **Corregido** — `crearCielo` fija `emissiveColor`, `diffuseColor` y `specularColor` a negro en `Entorno.ts`.

### BUG-002 — Controles pequeños en móvil y retina
- Severidad: Alta
- Plataforma: Móvil / pantallas con DPR > 1
- Pasos: 1) Abrir en 390×844 DPR 2 2) Medir botones táctiles y del menú
- Esperado: Botones ≥ 44 px CSS
- Obtenido: ~37–39 px CSS (los controles se encogían por el hardware scaling)
- Evidencia: Primer smoke móvil
- Sospecha: La GUI de Babylon mide en píxeles de render y no se compensaba el ratio
- Estado: **Corregido** — `factorRender()` en `EstilosUI.ts`; `escalaUI()` multiplica por el ratio. Medido: mínimo 48 px CSS, GAS 63 px.

### BUG-003 — Paneles del HUD y pausa se pisaban en vertical
- Severidad: Media
- Plataforma: Móvil vertical 390×844
- Pasos: 1) Iniciar carrera en vertical 2) Comparar rectángulos de `hudPanelPos`, `hudPanelVel` y `touchPausa`
- Esperado: Sin solapamiento
- Obtenido: Los paneles superiores invadían la zona del botón de pausa
- Evidencia: `resultado-smoke-movil.json` previo
- Estado: **Corregido** — en vertical los paneles se estrechan a 184 px lógicos; comprobado `pos.x1=150 < pausa.x0=171 < pausa.x1=219 < vel.x0=240`.

### BUG-004 — Coche atascado contra el muro a baja velocidad
- Severidad: Alta
- Plataforma: Todas
- Pasos: 1) Chocar contra el muro blando 2) Acelerar y girar
- Esperado: El coche puede reincorporarse
- Obtenido: Sin velocidad, el giro era nulo y el coche quedaba encajado
- Evidencia: Prueba de humo con piloto automático
- Sospecha: `velGiro = |vF|` sin asistencia
- Estado: **Corregido** — con acelerador pisado y sin freno, `velGiro` mínimo 2,4; añadida prueba unitaria.

### BUG-005 — Pérdida de velocidad en muro dependiente de FPS
- Severidad: Media
- Plataforma: Todas
- Pasos: 1) Rozar el muro con dt distinto (30 vs 60 FPS)
- Esperado: Misma pérdida por segundo
- Obtenido: A 30 FPS se perdía el doble de velocidad
- Evidencia: Revisión de `contenerEnPista`
- Estado: **Corregido** — factores `pow(0.5, dt)` (jugador) y `pow(0.6, dt)` (rival) con enfriamiento de choque.

### BUG-006 — Rivales demasiado lentos (~24 s/vuelta)
- Severidad: Media
- Plataforma: Todas
- Pasos: 1) Simular carrera con IA 2) Medir vueltas
- Esperado: Rivales competitivos (~17–20 s/vuelta)
- Obtenido: ~24 s/vuelta, el jugador ganaba sin esfuerzo
- Evidencia: Simulación de ajuste de `aceleracionLateral`
- Estado: **Corregido** — `aceleracionLateral` `[46, 43, 40, 37, 34]` en `rivales.json`.

### BUG-007 — Humo de derrape emitido con intensidad baja
- Severidad: Baja
- Plataforma: Todas
- Pasos: 1) Girar suavemente 2) Observar partículas
- Esperado: Humo solo en derrape real (intensidad > 0,5)
- Obtenido: Emisión tenue constante
- Evidencia: Revisión de `Efectos.ts`
- Estado: **Corregido** — `emitRate = intensidad > 0.5 ? 25 + (intensidad - 0.5) * 140 : 0`.

### BUG-008 — Panel digital de cabina sin texto/actualización
- Severidad: Media
- Plataforma: Todas
- Pasos: 1) Entrar en cabina 2) Acelerar y usar nitro 3) Leer el panel
- Esperado: Velocidad en km/h, RPM y barra/marco que cambia a ámbar con nitro, refrescado ~12 Hz
- Obtenido: Textura del panel compartida/colisionando entre cabinas y contexto de dibujo sin tipar de forma común
- Evidencia: `PanelDigital.ts` + `contextoTexto` en `Texturas.ts`
- Estado: **Corregido** — `contextoTexto(tex)` centraliza el contexto 2D, `CabinaPrimeraPersona` crea el panel con nombre único por cabina (`texPanelAuto` / `texPanelMoto`) y solo redibuja si cambian km/h o nitro.

### BUG-009 — Maquetación de cabina tapaba salpicadero/volante
- Severidad: Media
- Plataforma: Todas
- Pasos: 1) Entrar en cabina de auto o moto 2) Girar y activar noche/lluvia
- Esperado: Salpicadero, volante, columna, cúpula y panel visibles sin solapes ni cristales opacos
- Obtenido: Piezas fuera de encuadre, hueco gris en la moto y cristales originales opacos
- Evidencia: Capturas de depuración 20–35 (QA fases 1–6)
- Estado: **Corregido** — posiciones/rotaciones de `CabinaPrimeraPersona.ts` recolocadas (auto: salpicadero `[0,-0.37,0.74]`, volante `[0,-0.232,0.48]`; moto: cúpula `[0,-0.015,0.58]`, carenado frontal `[0,-0.245,0.44]`), cúpula trapezoidal con `crearTexturaCristal`, eliminados hueco y cristales opacos.

### BUG-010 — Charco de luz de farola no visible de noche
- Severidad: Baja
- Plataforma: Todas
- Pasos: 1) Activar noche 2) Mirar el asfalto bajo las farolas
- Esperado: Manchas de luz cálida aditivas que aparecen con la noche y se refuerzan con lluvia
- Obtenido: Material aditivo sin textura/alfa correctos
- Evidencia: Revisión de `EntornoDetalles.ts` + `Clima.ts`
- Estado: **Corregido** — `crearTexturaLuzSuelo` (RGBA radial cálida) sobre material aditivo; `matLuzSuelo.alpha = limitar(n · (0,85 + 0,1·l), 0, 1)`.

### BUG-011 — Luces de vehículo no distinguían noche/lluvia ni frenada
- Severidad: Baja
- Plataforma: Todas
- Pasos: 1) Conducir de día y de noche 2) Frenar y usar nitro
- Esperado: Faros encendidos con noche o lluvia; luz de freno más intensa al frenar/desacelerar
- Obtenido: Emisivos fijos
- Evidencia: `Vehiculo.ts` (`aplicarLuces`, `luzFreno`)
- Estado: **Corregido** — `setNoche(lucesAltas)` en jugador y rivales desde `RaceScene`; `luzRoja` suavizada según frenada o aceleración < −1,5.

## 3. Prueba de humo
- Arnés escritorio: Chrome headless 1280×720 con CDP, entrada real de teclado/ratón y avance determinista `ctl.actualizar(1/60)`; también ejecutado con DPR 2 (101 OK / 0 fallos).
- Arnés móvil: 390×844 DPR 2 con UA Android, multitoque real por `Input.dispatchTouchEvent` y rotación a 844×390 (47 OK / 0 fallos).
- Arnés producción: `npm run build` + `npm run preview` en `http://localhost:4173/`, carga, clic en CORRER y W mantenida 34 s reales (7 OK / 0 fallos).
- Pack final de medios en `capturas/` con GPU Intel UHD 630 (~60 FPS) y 0 errores de consola: 18 PNG (14 escritorio 1920×1080 y 4 móvil 390×844 / 844×390), `gameplay-apex-rush.mp4` (1280×720, 60 FPS) y `apex-rush-media.zip` con todo el pack.
- Todos los smoke: 0 errores de consola, 0 excepciones.
- Nota: no se usa Playwright; el arnés CDP es local y no está versionado en el repo.

### 3.1 Verificación de la publicación pública (TC-24, 2026-12-16)
URL: `https://jarv26-ux.github.io/apex-rush/` (HTTPS, GitHub Pages/Fastly; `Last-Modified` 2026-12-16 13:59 UTC).
Arnés: Chrome headless por CDP con GPU real `ANGLE (Intel, Intel(R) UHD Graphics 630, Direct3D11)` y un script nuevo en `%TEMP%\opencode\` (no se reejecutó `capturar-final.mjs`). En producción `window.juego` no existe (`src/main.ts` solo lo expone con `import.meta.env.DEV`), así que la interacción fue con clic/toque reales en coordenadas y los FPS se midieron contando `requestAnimationFrame`.

| Comprobación | Resultado |
|---|---|
| Raíz HTTPS | 200 `text/html`; rutas relativas (`./assets/index-CweTuFkF.js`, `./manifest.webmanifest`, `./icon.svg`, `./icons/icon-192.png`) |
| Bundle `assets/index-CweTuFkF.js` | 200 `application/javascript`; **gzip** (`content-encoding: gzip`, 1 838 365 B comprimidos vs 8 289 104 B sin comprimir) (TLS 1.2/1.3, HSTS presente); 71/71 chunks referenciados responden 200 |
| Modelos GLB | `lamborghini.glb` (114 200 B), `mustang.glb` (123 460 B), `mercedes.glb` (173 648 B) → 200 `model/gltf-binary` con gzip (~27 KB en red); `f1/nascar/motogp.glb` no existen porque esos vehículos son procedurales (esperado) |
| Manifest e iconos | `manifest.webmanifest` 200 (`start_url: "./"`, `scope: "./"`); `icon.svg`, `icons/icon-192.png`, `icons/icon-512.png` 200; `favicon.ico` 404 (el HTML declara `icon.svg`) |
| Localhost / rutas absolutas | 0 peticiones a localhost, 0 a `/assets/...` absolutas (la única cadena "localhost" del bundle es código interno de WebXR de Babylon) |
| Escritorio 1920×1080 | Canvas 1920×1080 WebGL2 (contexto no perdido); menú con Lamborghini GLB; clic real en CORRER (420,624) → cuenta 3-2-1, 5 rivales, HUD; `lamborghini.glb` 200 en menú y carrera (2 peticiones, 47–61 ms); 0 respuestas ≥400, 0 errores, 0 excepciones, 0 fallidas |
| FPS escritorio (vsync) | Parrilla + salida **57,4 FPS** (308 cuadros / 5,36 s, p50 16,7 ms, p95 17,0 ms); medición de 8 s **59,2 FPS** (473 / 8,00 s); derrape **56,4 FPS** (140 / 2,48 s, p95 33,3 ms) |
| Móvil 390×844 DPR 2 (UA Android, 5 toques, `Emulation.setTouchEmulationEnabled`) | Canvas 585×1266 (ratio 1,5); menú con Lamborghini GLB; toque real en CORRER (195,754) → carrera; controles táctiles visibles (`touchIzq` `<`, `touchDer` `>`, `touchDrift` DRIFT, `touchNitro` NITRO, `touchFreno` FRENO, `touchGas` GAS, `touchPausa` `II`); mantener GAS (348,802) 3,7 s → HUD sube de 0 a 15 km/h y el coche avanza (eventos `pointerdown/touchstart` recibidos en el canvas); 12 peticiones, todas 200; 0 errores, 0 excepciones, 0 fallidas |
| FPS móvil | **60,0 FPS** (235 cuadros / 3,91 s, p50 16,7 ms, p95 16,8 ms). No se pudo usar `engine.getFps()` en producción por no estar expuesto `window.juego`; se midió con `requestAnimationFrame` |
| Acceso externo | `https://api.allorigins.win/raw?url=…` → 408 RequestTimeout (proxy de terceros); `https://r.jina.ai/https://jarv26-ux.github.io/apex-rush/` → 200 con título "APEX RUSH · Arcade Racing" (no bloqueante) |
| Capturas | `capturas/verificacion-publica/`: `escritorio-menu.png`, `escritorio-post-clic.png`, `escritorio-01-parrilla-cuenta.png`, `escritorio-02-carrera-en-pista.png`, `escritorio-03-derrape.png`, `escritorio-carrera.png`, `escritorio-derrape.png`, `movil-01-menu.png` … `movil-06-tras-soltar.png`; informes `informe-*.json` |
| Observaciones no bloqueantes | El build local (`npm run build`) genera el mismo `index-CweTuFkF.js` (8 289,10 kB, gzip 1 826,87 kB), por lo que lo publicado coincide con `main`; bundle grande por Babylon sin tree-shaking (ya en `PENDIENTES.md`); 24 avisos `GL_INVALID_VALUE: glGetProgramiv: Program object expected.` al entrar en carrera (escritorio y móvil, ANGLE al compilar shaders) y 2 avisos `AudioContext was not allowed to start` en móvil headless antes del gesto (política de autoplay); sin errores. Acelerar sin girar saca el coche a la hierba ("¡VUELVE A LA PISTA!"), comportamiento esperado |

### 3.2 Verificación de fases 1–6 (QA dev, 2026-12-17)
Arnés `qa-fase56-dev.mjs` contra Vite dev `http://localhost:5174/` (Chrome headless + ANGLE/D3D11, GPU Intel UHD 630, `window.juego` disponible por `import.meta.env.DEV`); informe y 20 capturas en `capturas/verificacion-fase56-dev/` (`informe-fase56-dev.json`, PNG 20–27 auto, 30–35 moto, 36–40 choque/caída/recuperación).

| Comprobación | Resultado |
|---|---|
| Validación automática | `npx tsc --noEmit` OK · `npm run build` OK (`index-D6uKtgrY.js`, 8 338,71 kB; aviso de chunk > 2000 kB esperado) · `npx vitest run`: 9 archivos, **60 tests** en verde |
| Consola / excepciones | 0 mensajes de consola, 0 excepciones durante todo el recorrido |
| Auto persecución día | Captura 20; FPS medio 120,8 (312 cuadros / 2,58 s, p95 16,8 ms) |
| Auto cabina día/girando | Capturas 21; volante gira, salpicadero/panel visibles; 120,8 FPS (p95 16,7 ms) |
| Auto cabina nitro | Captura 22; panel/borde en ámbar y llamas |
| Auto cabina noche / noche+lluvia | Capturas 23–24; panel y gotas visibles, ciudad iluminada; 120,8 FPS (p95 16,7–16,8 ms) |
| Auto persecución noche+lluvia / día lluvia / día seco | Capturas 25–27; charcos de luz, farolas, lluvia y asfalto brillante; 120,8 FPS (p95 16,8 ms) |
| Moto persecución día / cabina día / giro (roll) / nitro | Capturas 30–33; cúpula, carenado, manillar y panel; roll de moto al girar; 120,8 FPS (p95 16,8 ms) |
| Moto cabina noche+lluvia | Captura 35; gotas en cúpula y panel; 111,6 FPS (290 cuadros / 2,60 s, p95 17,4 ms, máx 34 ms) |
| Choque de moto contra muro | Evento `choque` t=66 378 ms, fuerza 0,736, `caidaMoto: true`; captura 36 del impacto |
| Caída de moto | Capturas 37–38; vuelco, humo y chispas; traza: `caida` 1,4 → 0 s en ~1,5 s con `invulnerable` 2,9 → 1,4 s |
| Invulnerabilidad y recuperación | Capturas 39–40; parpadeo 1,5 s; `estadoFinalMoto = {q:619.6, vel:34, velocidad:5.13, caida:0, invulnerable:1.21}`; segundo `choque` t=71 118 ms fuerza 1, `caidaMoto: true` con W mantenida contra el muro tras recuperarse → comportamiento esperado, no bug |
| Capturas revisadas | 20–27 y 31–40 (día/noche/lluvia, auto y moto, cabina, caída y recuperación); capturas temporales de depuración (`dbg-*`, `iso-*`, `t2-*`, `t3-*`, `t4-*`) eliminadas |

### 3.3 Verificación de la publicación pública 0.2.0 (2026-12-17)
URL: `https://jarv26-ux.github.io/apex-rush/` (rama `gh-pages`, commit `8966bb4`; `main` en `95b5818`). Arnés `qa-publica-020.mjs` en Chrome headless 1920×1080 con ANGLE/D3D11 (GPU Intel UHD 630), sin `window.juego` (`undefined`), caché desactivada; capturas e informe en `capturas/verificacion-publica-020/`.

| Comprobación | Resultado |
|---|---|
| Propagación y HTTP | HTML público con `assets/index-D6uKtgrY.js` en <10 s; raíz 200 gzip; bundle 200 gzip (1 853 549 B transferidos); `lamborghini.glb` 200 gzip ×2 (menú y carrera, 28 036 B transferidos, 119–283 ms) |
| Carga y consola | Canvas 1920×1080, título `APEX RUSH · Arcade Racing`, 0 errores, 0 excepciones, 24 avisos `GL_INVALID_VALUE` de ANGLE al compilar shaders (idénticos a 0.1.1, no bloqueantes) |
| Menú | Selector `Huracán STO · 1/12`, ayuda con C/N/R, botón CORRER (`pub-01-menu.png`) |
| Carrera y cabina | Clic real en CORRER + W/D; C muestra salpicadero, volante girado y panel digital cian (`pub-02`, `pub-03`); N cambia a cielo nocturno con ventanas encendidas (`pub-04`); R añade lluvia y gotas (`pub-05`); C vuelve a persecución con noche y lluvia (`pub-06`) |
| FPS | Persecución inicial: medio 40,5 FPS en 3,95 s (p50 16,7 ms, p95 33,4 ms) por un tirón de 533 ms al compilar shaders; cabina con noche y lluvia: **58,9 FPS** medios (599 cuadros / 10,18 s, p50 16,7 ms, p95 17,0 ms, máximo 33,5 ms) |
| Observación | El coche sale a la hierba si se mantiene W sin girar el tiempo suficiente (comportamiento esperado; «¡VUELVE A LA PISTA!» visible en las capturas) |

### 3.4 QA de modelos GLB 0.3.0 (2026-12-17)
Arnés dev `qa-modelos-dev.mjs` (Vite dev en `127.0.0.1:5174`, Chrome headless 159, 1920×1080, ANGLE/D3D11 sobre Intel UHD 630, calidad `medio`) y arnés de producción local `qa-local-prod.mjs` (`vite preview` del build en `127.0.0.1:4173`, mismos ajustes). Capturas e informes en `capturas/verificacion-modelos/`, `capturas/verificacion-local-prod-lamborghini/` y `capturas/verificacion-local-prod-f1/`.

| Comprobación | Resultado |
|---|---|
| Carga de GLB (dev) | 12/12 modelos con HTTP 200 al recorrer menú y carreras; sin fallos de red; caché de contenedor por escena reutilizada entre jugador y rivales |
| Categorías en menú y carrera (dev) | Lamborghini, Mustang, Mercedes, Skyline, Supra, Porsche, BMW, RX-7, Viper, F1, NASCAR y MotoGP inician carrera con 6 vehículos GLB (jugador + 5 rivales); modo mixto con autos y motos; 0 errores de consola, 0 excepciones |
| Mallas por vehículo | 23–26 mallas hijas por vehículo (mustang/mercedes/skyline/supra/bmw/rx7/viper 24, porsche 23, f1 26, nascar 23, motogp 26) y 4 ruedas por auto (2 en moto); antes de fusionar las ruedas eran 31–34 mallas |
| Ruedas y número NASCAR | Ruedas con neumático de toro y llanta de 10 radios visible en menú y carrera; número `01`/`07`/rival legible desde la cámara de persecución en el techo del NASCAR |
| FPS dev en persecución (2,2–2,4 s) | Lamborghini 55,4 FPS (131 cuadros, p95 33,4 ms) · F1 53,2 (117, p95 33,4) · NASCAR 55,9 (123, p95 33,3) · MotoGP 60,0 (133, p95 16,9 ms). Antes de fusionar ruedas y dejar MSAA solo en `alto`: 50,0 · 40,9 · 48,2 · 54,5 |
| FPS build de producción local | Lamborghini: menú 55,2 y carrera 55,7 FPS (156 cuadros en 2,8 s, p95 33,3 ms). F1 (9 clics reales en `>` del menú): menú 50,8 y carrera 56,1 FPS (156 cuadros en 2,78 s, p95 33,3 ms). 0 errores, 0 excepciones |
| Observaciones | La conducción automática con W sin girar saca el coche a la hierba («¡VUELVE A LA PISTA!»), comportamiento esperado; la captura sirve igualmente para medir FPS con los 6 GLB en escena. Las cifras son de GPU integrada en headless a 1080p con vsync de 60 Hz; el objetivo de 60 FPS estables en móvil real sigue pendiente |

### 3.5 Verificación de la publicación pública 0.3.0 (2026-12-17)
URL: `https://jarv26-ux.github.io/apex-rush/` (rama `gh-pages`, commit `e9f08db`; `main` en `bdd3381`). Arnés `qa-publica-030.mjs` en Chrome headless 1920×1080 con ANGLE/D3D11 (GPU Intel UHD 630), sin `window.juego` (`undefined`), caché desactivada; capturas e informe en `capturas/verificacion-publica-030/`.

| Comprobación | Resultado |
|---|---|
| Propagación y HTTP | HTML público con `assets/index-B_HkLgz1.js` (comprobado a los ~20 s); raíz 200 gzip; bundle 200 gzip (8 340 727 B); **12 GLB 200 gzip** con los bytes exactos de `public/assets/modelos/` (205 380–1 087 084 B) |
| Carga y consola | Canvas 1920×1080, título `APEX RUSH · Arcade Racing`, 0 errores de consola, 0 excepciones, 0 avisos `GL_INVALID_VALUE` (en 0.2.0 había 24) |
| Menú (clics reales en `>`) | Recorrido Lamborghini (1/12) → F1 (10/12) → Cup Series (11/12) → MotoGP (12/12); GLB nuevos visibles con carrocería suave, ruedas de 10 radios y número `07` legible en el techo del NASCAR (`pub-01` a `pub-04`) |
| Carrera MotoGP | Clic real en CORRER con MotoGP: parrilla con 6 vehículos GLB (moto + rivales), piloto integrado, carenado, cúpula y ruedas; 12/12 GLB servidos con 200 durante la sesión (`pub-05`, `pub-06`) |
| Cabina y lluvia | C → cabina de moto; R → lluvia y gotas (`pub-07`, `pub-08`) |
| FPS | Menú Lamborghini 56,6 FPS (p50 17,7 ms, p95 18,5 ms) · menú MotoGP 57,1 FPS (p95 18,5 ms) · carrera MotoGP 48,7 FPS en 2,79 s por un tirón de 442 ms al entrar en carrera (p50 17,7 ms, p95 18,5 ms) · cabina MotoGP con lluvia 56,7 FPS en 4,04 s (p50 17,7 ms, p95 18,4 ms, máx 25,5 ms) |
| Observación | Con W mantenida y sin girar, la moto sale a la hierba y cae («¡VUELVE A LA PISTA!», «¡CAÍDA!»), comportamiento esperado del juego; las cifras de FPS incluyen esa secuencia |

### 3.6 QA de libreas GLB 0.5.0 (2026-12-19)
Arnés dev `qa-libreas-dev.mjs` sobre Vite dev `http://127.0.0.1:5174/` (Chrome headless 1920×1080, ANGLE/D3D11, GPU Intel UHD 630, calidad `medio`). Recorrido de las 12 categorías con clics reales en el menú; capturas e informe en `capturas/verificacion-libreas-dev/` (`dev-NN-<categoría>-<vista>.png`, `informe-dev.json`).

| Comprobación | Resultado |
|---|---|
| Validación automática | `npx tsc --noEmit` OK · `npm run build` OK (`index-BWnslnos.js`, 8 349,93 kB, gzip 1 845,59 kB) · `npx vitest run`: 9 archivos, **60 tests** en verde |
| GLB regenerados | 12/12 con malla fusionada `Calcos` (atributos `POSITION`, `NORMAL`, `TEXCOORD_0`, material `Calco`) y pintura a dos tonos; 6 050 008 B en total (F1 917 224 B, NASCAR 351 020 B, MotoGP 1 516 856 B) |
| Instancias y atlas | Material `librea_<categoría>_<n>` por vehículo (`1:1:Calcos_<categoría>_<n>` en menú): el jugador usa `_0`/`_1` y cada clic de categoría crea una instancia nueva; sin errores ni excepciones |
| Autos de calle (9) | Número en puertas y techo, capó y maletero con sellos alusivos (Lamborghini V10/BRAVO/TORO, Mustang POTRO/V8/GALOPE, Mercedes ALEMAN/GT/AFILADO, Skyline JAPON/TURBO/24H, Supra LEYENDA/TURBO, Porsche PISTA/FLAT6, BMW SERIE/MOTOR, RX-7 ROTOR/JAPON, Viper COBRA/V10/POTENCIA) legibles y orientados en `sideR`, `sideL`, `hood`, `tail`, `roof` y `rearq`; color secundario visible en franja central y techo |
| F1, NASCAR y MotoGP | F1: `07` en pontones y endplates, `GP`/`APEX`/`PODIO` en morro y cubierta; NASCAR: `07` en puertas y techo, `OVALO`/`RUSH`/`V8` en capó, maletero, cuarto trasero y faldón; MotoGP: `07` y `MOTO` en el costado del carenado, sello en el depósito y placa `07`/`MOTO` en el colín |
| Ruedas | 10 radios de aleación clara en 5 pares visibles por ambas caras (`wheel`, `wheelL`), neumático con hombros y banda de rodadura, buje y pernos; sin discos oscuros |
| FPS en menú (vsync, 10 vistas por categoría) | Lamborghini ~57–60 · Mustang 53,3 · Mercedes 57,3 · Skyline 58,7 · Supra 58,7 · Porsche 59,4 · BMW 59,4 · RX-7 59,4 · Viper 58,7 · F1 58,0 · NASCAR 59,4 · MotoGP 60,7 |
| Consola | 0 errores, 0 excepciones; 12 avisos `GL_INVALID_VALUE: glGetProgramiv: Program object expected.` de ANGLE al compilar shaders (ya presentes en sesiones dev anteriores, no bloqueantes) |

### 3.7 Verificación de la publicación pública 0.5.0 (2026-12-19)
URL: `https://jarv26-ux.github.io/apex-rush/` (rama `gh-pages`, commit `34190b2`; `main` en `6dd78dd`). Arnés `qa-publica-050.mjs` (adaptación de `qa-publica-040.mjs`) en Chrome headless 1920×1080 con ANGLE/D3D11 (GPU Intel UHD 630), sin `window.juego` (`undefined`), caché desactivada; capturas e informe en `capturas/verificacion-publica-050/` (`pub-01` a `pub-08`, `informe-publica-050.json`).

| Comprobación | Resultado |
|---|---|
| Propagación y HTTP | HTML público con `assets/index-BWnslnos.js` (~20 s); raíz 200 gzip; bundle 200 gzip (8 349 936 B); **12 GLB 200 gzip** con los bytes exactos de `public/assets/modelos/` (314 668–1 516 856 B; total 6 050 008 B) |
| Carga y consola | Canvas 1920×1080, título `APEX RUSH · Arcade Racing`, 0 errores, 0 excepciones, 12 avisos `GL_INVALID_VALUE` de ANGLE al compilar shaders (mismos que en dev y en 0.4.0; no bloqueantes) |
| Menú (clics reales en `>`) | Lamborghini 1/12 (`pub-01`), F1 10/12 (`pub-02`), Cup Series 11/12 con `07` en puerta y techo y `OVALO`/`V8` (`pub-03`), MotoGP 12/12 (`pub-04`): libreas `Calcos`, pintura a dos tonos y ruedas de aleación claras visibles en producción |
| Carrera MotoGP | Clic real en CORRER: parrilla con 6 vehículos GLB (`pub-05`); W mantenida 2,8 s: HUD a 38 km/h, nitro y moto rodando (`pub-06`); C → cabina (`pub-07`); R → lluvia (`pub-08`). Al salir de pista sin girar aparecen «¡VUELVE A LA PISTA!» y «¡CAÍDA!» (comportamiento esperado) |
| FPS | Menú Lamborghini 55,5 FPS (p50 16,7 ms, p95 33,3 ms) · menú MotoGP 59,6 FPS (p95 16,9 ms) · carrera MotoGP 56,1 FPS en 2,82 s (p95 33,3 ms) · cabina MotoGP con lluvia 59,8 FPS (p95 16,8 ms, máx 34,2 ms) |

## 4. Balance
| Métrica | Valor medido | Objetivo | Estado |
|---|---|---|---|
| Vehículos disponibles | 12 (lamborghini, mustang, mercedes, skyline, supra, porsche, bmw, rx7, viper, f1, nascar, motogp) | 12 catálogo pedido (9 autos + F1 + NASCAR + MotoGP) | OK |
| Modos disponibles | 3 (carrera, derrape, mixto) | 3 modos pedidos | OK |
| Longitud del circuito | ≈ 1128,3 m (180 muestras) | Circuito cerrado no circular | OK |
| Radio mínimo de curva | ≈ 26,9 m | Curvas exigentes pero trazables | OK |
| Vueltas / rivales | 3 / 5 | 3 vueltas, 5 rivales | OK |
| Velocidad máxima por vehículo | 90–102 m/s (con nitro ×1,16–1,25) | Sensación arcade rápida | OK |
| Prueba de derrape | 90 s, multiplicador x1–x5 (1,6 / 3,4 / 5,6 / 8,0 s de cadena) | Rejugable por puntos | OK |
| Aceleración / frenada | 26–34 / 38–56 m/s² | Distintas entre categorías | OK |
| Agarre / giro | 0,8–1,08 / 0,92–1,22 | NASCAR derrapa más; F1 más agarre | OK |
| Ritmo rivales | 0,93 / 0,90 / 0,88 / 0,86 / 0,84 | Dificultad progresiva | OK |
| `aceleracionLateral` rivales | 46 / 43 / 40 / 37 / 34 | Vueltas ~17–20 s | OK |
| Banda elástica IA | 0,94–1,07 (±7 % / −6 % a 140 m) | Carrera disputada sin gomas | OK |
| Cuenta atrás | 180–181 pasos de 1/60 (redondeo flotante) | 3 s | OK |
| Tamaño táctil mínimo | 48 px CSS (GAS 63 px, pausa 48 px) | ≥ 44 px | OK |
| Récord / guardado | localStorage `game-studio-save` v2 (mejor vuelta y mejor derrape por vehículo) | Persistencia entre recargas | OK |
| Caída de moto / invulnerabilidad | 1,5 s / 1,5 s tras la caída (total `invulnerable = 3,0 s`) | Recuperación justa sin encadenar caídas | OK |
| Superficie mojada | agarre 0,74; punta 0,98; frenada ×0,66; tracción ×0,86 | Derrape visible pero controlable | OK |

## 5. Regresión
Tras cada arreglo ejecutar, en orden:
1. `npx tsc --noEmit`
2. `npm run build`
3. `npx vitest run` (60 pruebas)
4. Pack de capturas con GPU (`capturas/`) o arneses de humo si el cambio toca UI, escena, gráficos, controles o build.

## 6. Bloqueantes de release
- Ninguno para el MVP en navegador de escritorio (medido ~60 FPS a 1920×1080 en Intel UHD 630).
- Pendientes antes de release móvil/Android: prueba en GPU y dispositivos físicos, empaquetado Capacitor y reducción del bundle (ver `PENDIENTES.md`).
