# 07 · UI / UX

> **Estado: implementado** · Responsable: @ui_ux · Fuente: `00_VISION.md`, `01_MECANICAS.md` · Actualizado: 2026-12-16
> Implementación: `src/ui/` con `@babylonjs/gui` (un `AdvancedDynamicTexture` por escena, a pantalla completa)

## 1. Flujo de pantallas
```text
[Arranque] → [Menú 3D: expositor + selector de categoría + calidad/sonido]
                 │ CORRER
                 ▼
        [Cuenta atrás 3-2-1-¡YA!] → [Carrera 3 vueltas] → [Fin de carrera: posición, mejor vuelta, récord]
                                          │      ▲                  │
                                   P / II │      │ REANUDAR         ├─ REINICIAR → [Carrera]
                                          ▼      │                  └─ MENÚ → [Menú]
                                       [Pausa] ──┴── REINICIAR / MENÚ → [Carrera] / [Menú]
```

- **Menú (`MenuScene` + `MenuUI`):** expositor 3D giratorio con el vehículo de la categoría elegida, anillo de neón y `GlowLayer`. Panel con título "APEX RUSH", subtítulo "ARCADE RACING", selector `< categoría >` (nombre + n/4), descripción, 4 barras de estadísticas (velocidad, aceleración, agarre, giro), mejor vuelta registrada, botones CALIDAD (`BAJO/MEDIO/ALTO`) y SONIDO (`SÍ/NO`), botón CORRER y ayuda de controles (teclado o táctil según dispositivo).
- **Carrera (`RaceScene` + `Hud` + `ControlesTactiles`):** cuenta atrás centrada, HUD, avisos y controles táctiles solo si `esDispositivoTactil()`.
- **Pausa:** overlay `hudOverlayPausa` (zIndex 20) con botones REANUDAR, REINICIAR y MENÚ; también se activa con P o Esc.
- **Fin de carrera:** overlay `hudOverlayFin` (zIndex 21) con título, posición (`nº/6`), mejor vuelta, aviso de récord y botones REINICIAR y MENÚ. La pausa se ignora tras terminar.

## 2. HUD
| Elemento | Control | Siempre visible | Posición | Prioridad |
|---|---|---|---|---|
| Panel de posición | `hudPanelPos` (fondo) | Sí (en carrera) | Arriba izquierda, margen 16·e | Alta |
| Puesto | `hudPuesto` (`1º/6`) | Sí | Dentro del panel izquierdo | Alta |
| Vuelta | `hudVuelta` (`VUELTA 1/3`) | Sí | Panel izquierdo | Alta |
| Mejor vuelta | `hudMejor` (`MEJOR mm:ss.cc`) | Sí | Panel izquierdo (acento amarillo) | Media |
| Panel de velocidad | `hudPanelVel` (fondo) | Sí | Arriba derecha | Alta |
| Velocidad | `hudVelocidad` + `hudKmh` | Sí | Panel derecho, grande | Alta |
| Tiempo de vuelta | `hudTiempoVuelta` | Sí | Panel derecho, cian | Media |
| Barra de nitro | `hudNitroEtiqueta`, `hudNitroPista`, `hudNitroRelleno` | Sí | Abajo centro (ancho 200·e) | Alta |
| Aviso fuera de pista | `hudAvisoPista` ("¡VUELVE A LA PISTA!") | Solo fuera de pista | Arriba centro, bajo los paneles | Alta |
| Cuenta atrás | `hudCuenta` | Solo en cuenta atrás | Centro | Alta |
| Mensajes de vuelta | `hudMensaje` (vuelta rápida, récord, última vuelta, meta) | Temporal (2,2–2,4 s) | Centro, algo abajo | Media |
| Botón de pausa | `touchPausa` (`II`) | Solo táctil | Arriba centro | Alta |

- Los paneles miden 124·e de alto y 210·e (izquierdo) / 200·e (derecho) de ancho en horizontal; en vertical se estrechan a 184·e para dejar libre el botón de pausa (medido: `pos.x1=150 < pausa 171–219 < vel.x0=240` en 390×844 CSS).
- En vertical los overlays de pausa y fin usan pilas de 300×340·e y 420×330·e con botones de 60·e de alto.

## 3. Controles
| Acción | Teclado | Mando | Táctil | Remapeable |
|---|---|---|---|---|
| Acelerar | W / ↑ | — | `touchGas` (ACELERAR, verde, rectangular) | No |
| Frenar / marcha atrás | S / ↓ | — | `touchFreno` (FRENO, rojo) | No |
| Girar izquierda / derecha | A / ← y D / → | — | `touchIzq` `<` y `touchDer` `>` | No |
| Nitro | Shift izquierdo | — | `touchNitro` (NITRO, cian) | No |
| Derrape (freno de mano) | Espacio | — | `touchDrift` (DRIFT, ámbar) | No |
| Pausa / reanudar | P o Esc | — | `touchPausa` (`II`) | No |
| Confirmar / navegar menú | Clic o toque | — | Toque | No |

- Los botones táctiles son `Button` de Babylon GUI con `onPointerDownObservable` / `onPointerUpObservable` que escriben directo en `Entrada` (`fijarBotonTactil`), por lo que funcionan con multitoque real (ACELERAR + NITRO + giro + DRIFT a la vez).
- `pointercancel` y `blur` sueltan todos los botones táctiles para evitar teclas "pegadas".
- El teclado usa `keydown`/`keyup` y aplica `preventDefault` a flechas y Espacio para que no desplacen la página; `blur` de la ventana suelta teclas y botones táctiles; la pausa se consume una vez por pulsación (`consumirPausa`).

## 4. Estados
- **Carga:** no hay pantalla de carga explícita; el canvas aparece al crear el motor y el menú se monta en el primer frame (los assets son procedurales).
- **Vacío / sin récord:** `menuTextoMejor` y `fin.sinVuelta` muestran `--:--.--`.
- **Audio bloqueado:** antes del primer gesto no hay sonido; el primer `pointerdown`/`keydown` desbloquea el `AudioContext` (sin aviso visual).
- **Pausa:** overlay con fondo oscuro semitransparente; la carrera, el motor, el humo y la cámara quedan congelados.
- **Fin de carrera:** overlay con posición, mejor vuelta y récord; la carrera queda congelada aunque los rivales ya no se actualizan.
- **Sin localStorage:** el guardado funciona en memoria durante la sesión sin mostrar error.
- **Error de arranque:** si falta `#app` en `index.html`, `main.ts` lanza un error explícito ("No se encontró el contenedor #app en index.html").

## 5. Accesibilidad
- **Tamaño de texto y contraste:** textos claros (`#f5f8ff`, `#a9b8d6`) sobre paneles oscuros (`rgba(8,12,26,0.76)`) con contorno en textos grandes; acento amarillo `#ffd23f` para lo importante.
- **Escalado:** todos los controles se multiplican por `escalaUI()`, con mínimo 0,75 lógico, de modo que en pantallas pequeñas el texto no baja de tamaños legibles.
- **Botones táctiles:** objetivo mínimo de 44 px CSS; medido 48 px (pausa), 66 px (dirección) y 63 px de alto en pedales (GAS/ACELERAR 113×63 px CSS) en 390×844.
- **Flashes y sacudida:** no hay luces estroboscópicas ni flashes a pantalla completa; las sacudidas de cámara son breves (≤ 0,25 s) y no se pueden desactivar (mejora pendiente).
- **Calidad gráfica:** el preset `bajo` desactiva todo el post-proceso (útil en móviles modestos o para reducir fatiga visual).
- **No implementado:** subtítulos, modo daltonismo, remapeo de controles, dificultad asistida y opción de desactivar sacudida (anotado en `PENDIENTES.md`).

## 6. Responsivo y móvil
- **Detección:** `Game.detectarMovil()` por UA (`Android|iPhone|iPad|iPod|Mobile` o Mac con `maxTouchPoints > 1`) para calidad inicial `bajo` y límite de render 1,5; `esDispositivoTactil()` por puntero grueso / táctil para mostrar los controles táctiles y la ayuda táctil.
- **Escalado de UI:** `escalaUI() = clamp(min(ancho/1100, alto/640), 0.75, 1.5) × factorRender()`, donde `factorRender() = canvas.width / canvas.clientWidth` (≥ 1). Se recalcula al construir cada UI (el juego se recrea al cambiar de escena; la rotación del dispositivo reconstruye la UI con el nuevo tamaño). En móvil 390×844 con ratio 1,5: base 0,75 × 1,5 = 1,125.
- **Layout vertical (390×844):** título y subtítulo fuera del panel; panel al 92 % de ancho y 495·e de alto anclado abajo; selector de categoría de 56·e de alto; botones de calidad/sonido de 52·e; CORRER de 72·e; ayuda táctil de 2 líneas. Todo cabe sin scroll (`100dvh`, `overflow: hidden`, `touch-action: none`, `user-select: none`).
- **Layout horizontal (844×390):** panel a la izquierda al 40 % de ancho y 90 % de alto con título dentro; CORRER de 64·e; controles táctiles distribuidos en las esquinas inferiores y pausa arriba centro.
- **Controles táctiles:** 7 botones: `touchIzq`/`touchDer` abajo izquierda; `touchGas` (rectangular) abajo derecha; `touchFreno` a su izquierda; `touchNitro` encima de `touchGas` alineado a su borde derecho; `touchDrift` encima de `touchFreno`; `touchPausa` arriba centro. Tamaños `max(58, round(88·e))` dirección, `max(56, round(84·e))` de alto en pedales y `max(48, round(64·e))` pausa, con `e = escalaUI()`.
- **Botón ACELERAR:** ancho `anchoGas = max(sPedal, round(fuentePedal · 0,72 · longitud(etiqueta) + 24·e))` con `fuentePedal = max(12, round(22·e))`; el texto va centrado y sin recorte (en 390×844, `e = 1,5` de render: `anchoGas = 226 px` render = 113 px CSS; texto "ACELERAR" a 16,5 px CSS ocupa ~84 px CSS). `touchFreno` y `touchDrift` se desplazan a la izquierda usando `anchoGas + hueco`, de modo que no se solapan con `touchGas` ni con `touchIzq`/`touchDer` (en 390×844 quedan libres ~46 px CSS entre columnas; en 844×390, ~454 px).
- **Zona segura:** no se usa `env(safe-area-inset-*)`; los márgenes laterales/superiores son de al menos 10–14 px (mejora pendiente para notch).
- **Orientación:** probada la rotación vertical ↔ horizontal con reconstrucción de UI y sin errores.

## 7. Textos
- Claves en `src/i18n/es.json` (50 claves): `app.*`, `menu.*`, `cat.<id>.desc`, `stat.*`, `hud.*`, `fin.*`, `touch.*`; acceso con `t(clave)`; si falta una clave devuelve la propia clave y avisa por consola en desarrollo (`src/i18n/index.ts`).
- Límites prácticos: título del menú hasta 10 caracteres ("APEX RUSH"); nombre de categoría hasta ~12 caracteres; descripción de categoría 1–2 líneas (52·e de alto con `textWrapping`); ayuda de controles 1 línea en horizontal y 2 en vertical; mensajes de HUD hasta ~24 caracteres; etiquetas táctiles cortas (`ACELERAR`, `FRENO`, `NITRO`, `DRIFT`, `II`); `touchGas` es el único de ancho dinámico (ver §6) para admitir "ACELERAR" (8 caracteres) completo.
- Los textos del menú se generan en español; si se añade otro idioma, las claves deben existir todas (ver `12_LOCALIZACION.md`).
