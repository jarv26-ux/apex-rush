# 11 · QA y reportes

> **Estado: activo** · Responsable: @qa · Fuente: `01_MECANICAS.md`, `02_NIVELES.md`
> Pruebas: `tests/` (Vitest) + arneses de humo CDP con Chrome headless (escritorio, móvil emulado y build de producción)

## 1. Casos de prueba
| ID | Caso | Precondición | Pasos | Esperado | Estado |
|---|---|---|---|---|---|
| TC-01 | Catálogo de vehículos y modos | — | Cargar `categorias.json`, `modos.json` e `i18n/es.json` | 6 vehículos con estadísticas positivas, colores válidos y textos; 3 modos válidos | OK (Vitest) |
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
| TC-23 | Carrocerías GLB y PBR | Menú y carrera | Seleccionar Lamborghini, Mustang y Mercedes | Cargan los GLB con pintura PBR, cristales y reflejos; respaldo procedural si falta el archivo | OK (capturas) |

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

## 3. Prueba de humo
- Arnés escritorio: Chrome headless 1280×720 con CDP, entrada real de teclado/ratón y avance determinista `ctl.actualizar(1/60)`; también ejecutado con DPR 2 (101 OK / 0 fallos).
- Arnés móvil: 390×844 DPR 2 con UA Android, multitoque real por `Input.dispatchTouchEvent` y rotación a 844×390 (47 OK / 0 fallos).
- Arnés producción: `npm run build` + `npm run preview` en `http://localhost:4173/`, carga, clic en CORRER y W mantenida 34 s reales (7 OK / 0 fallos).
- Pack final de medios en `capturas/` con GPU Intel UHD 630 (~60 FPS) y 0 errores de consola: 18 PNG (14 escritorio 1920×1080 y 4 móvil 390×844 / 844×390), `gameplay-apex-rush.mp4` (1280×720, 60 FPS) y `apex-rush-media.zip` con todo el pack.
- Todos los smoke: 0 errores de consola, 0 excepciones.
- Nota: no se usa Playwright; el arnés CDP es local y no está versionado en el repo.

## 4. Balance
| Métrica | Valor medido | Objetivo | Estado |
|---|---|---|---|
| Vehículos disponibles | 6 (lamborghini, mustang, mercedes, f1, nascar, motogp) | 6 catálogo pedido | OK |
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

## 5. Regresión
Tras cada arreglo ejecutar, en orden:
1. `npx tsc --noEmit`
2. `npm run build`
3. `npx vitest run` (51 pruebas)
4. Pack de capturas con GPU (`capturas/`) o arneses de humo si el cambio toca UI, escena, gráficos, controles o build.

## 6. Bloqueantes de release
- Ninguno para el MVP en navegador de escritorio (medido ~60 FPS a 1920×1080 en Intel UHD 630).
- Pendientes antes de release móvil/Android: prueba en GPU y dispositivos físicos, empaquetado Capacitor y reducción del bundle (ver `PENDIENTES.md`).
