# 01 · Mecánicas

> **Estado: implementado** · Responsable: @mecanicas · Fuente: `00_VISION.md` · Actualizado: 2026-12-17
> Datos ajustables: `src/data/categorias.json`, `pista.json`, `rivales.json`, `modos.json`, `config.json` (leídos por `src/systems/Catalogo.ts`)

## 1. Core loop
1. **Menú:** elegir modo (Carrera, Derrape o Mixto), vehículo (12: 9 autos de calle, F1, NASCAR y MotoGP), consultar el récord, calidad y sonido.
2. **Salida:** pulsar CORRER/DERRAPAR/COMPETIR; cuenta atrás 3-2-1-¡YA! (3 s) con el vehículo inmovilizado.
3. **Carrera o mixto (3 vueltas):** acelerar, trazar curvas, adelantar a 5 rivales, derrapar para recargar nitro y usarlo en las rectas. En mixto la parrilla alterna autos y motos GP de forma dinámica.
4. **Derrape (90 s):** encadenar derrapes con el freno de mano para sumar puntos y subir el multiplicador; al romper la cadena se conservan los puntos.
5. **Final:** posición y mejor vuelta en carrera/mixto, o puntos y mejor multiplicador en derrape; el récord se guarda en localStorage.
6. **Rejugar:** REINICIAR el mismo modo o volver al MENÚ.

## 2. Controles
| Acción | Teclado | Mando | Táctil |
|---|---|---|---|
| Acelerar | W / ↑ | — (no implementado) | Botón ACELERAR (`touch.gas`) |
| Frenar / marcha atrás | S / ↓ | — | Botón FRENO |
| Girar | A D / ← → | — | Botones `<` y `>` |
| Nitro | Shift (mantener) | — | Botón NITRO (mantener) |
| Freno de mano / derrape | Espacio (mantener) | — | Botón DRIFT (mantener) |
| Pausa / reanudar | P o Esc | — | Botón `II` |
| Cámara cabina / persecución | C | — | Botón CÁM |
| Día / noche | N | — | Botón NOCHE |
| Lluvia / seco | R | — | Botón LLUVIA |
| Menú | Ratón / táctil | — | Toque |

- La entrada se lee por ejes normalizados (teclado y táctil se suman) en `src/core/Entrada.ts`; soporta multitoque (ACELERAR + NITRO + giro + DRIFT a la vez).
- C, N y R se consumen una vez por pulsación (`consumirCamara/consumirNoche/consumirLluvia`); `keydown` repetido se ignora. También funcionan con la partida en pausa (el aviso no se muestra en pausa/terminada).
- Los botones táctiles de ajuste (`touchCamara`, `touchNoche`, `touchLluvia`) van en una fila bajo el panel superior izquierdo; en Pausa solo se alterna con teclado.
- El botón táctil de acelerar muestra la etiqueta «ACELERAR» (clave `touch.gas`); el resto de etiquetas se mantienen (`FRENO`, `NITRO`, `DRIFT`, `II`, `<`, `>`).
- La pausa solo se ignora cuando la carrera ya terminó.

## 3. Sistemas
### 3.1 Física arcade (`src/systems/FisicaAuto.ts`)
- Estado por vehículo: posición `(x, z)`, rumbo `yaw`, velocidad `(vx, vz)`, velocidad longitudinal `velocidad`, nitro `0..1`, `derrape 0..1`, `usandoNitro`, `caida` (s restantes de caída de moto) e `invulnerable` (s restantes de parpadeo).
- Convención: `forward = (sin yaw, cos yaw)`, `derecha = (cos yaw, -sin yaw)`; `dt` limitado a 50 ms.
- **Motor:** la fuerza cae linealmente con la velocidad (`margen = 1 − vF / maxV`), `acelerar` acelera hasta `velocidadMax × nitroMultiplicador`; frenar lleva a 0 y luego marcha atrás (hasta −25 % de la velocidad máxima).
- **Giro:** tasa `girar × giro × velRef × (1 − 0,42 × altaVel)`; a más velocidad gira menos; con freno de mano ×1,22. A baja velocidad (`|vF| ≤ 1`) con acelerador pisado y sin frenar se mantiene un giro mínimo de 2,4 rad/s para salir de muros.
- **Agarre lateral:** amortiguación `(frenoMano ? 1,5 : 12) × agarre × agarreSuperficie`; con freno de mano el agarre cae ~8 veces y el coche derrapa. `derrape = clamp(|vL| / 5,5, 0, 1)`.
- **Nitro:** se activa con `nitro && acelerar > 0,1 && depósito > 0,02 && vF > 2`; dura 3,2 s de depósito completo, da ×1,16–1,25 de punta y ×1,65 de aceleración. Se recarga con `(0,04 + 0,14 × derrape × agarreSuperficie) × dt` cuando no se usa (derrapar recarga mucho más rápido). Empieza al 50 %.
- **Superficies:** asfalto `{agarre 1, límiteVelocidad 1}`; césped `{agarre 0,55, límiteVelocidad 0,62}`. Fuera de pista se pierde velocidad y agarre.
- **Asfalto mojado (`SUPERFICIE_MOJADA`):** `{agarre 0,74, límiteVelocidad 0,98, frenada 0,66, traccion 0,86}`; `mezclarSuperficie(asfalto, mojada, lluvia)` interpola por la lluvia actual 0..1 (seca = asfalto puro). El freno rinde 34 % menos, la tracción 14 % menos y el coche desliza más en curva; el césped no se mezcla (sigue igual).
- **Resistencia:** sin pedales la velocidad decae `exp(-0,3·dt)`; freno de mano `exp(-0,35·dt)`.

### 3.2 Circuito y muros (`src/systems/Pista.ts`, `src/systems/Carrera.ts`)
- Circuito cerrado polar `r(θ) = 160 + 44·sin(2θ) + 26·sin(3θ + 1,15)`; 180 muestras; longitud ≈ 1128,3 m; ancho 18 m; radio mínimo ≈ 26,9 m.
- Límite lateral blando en `mitad + margenLateral` (9 + 9 = 18 m): empuja al coche hacia dentro y anula la velocidad hacia el muro.
- **Choque contra muro:** si el jugador supera el límite lateral con velocidad hacia el muro `> 4 m/s` (y sin enfriamiento de choque ni invulnerabilidad), la fuerza es `clamp(|vLat| / 32, 0,12, 1)`; se pierde `16 % × fuerza` de velocidad, chispas en el punto, sacudida de cámara y evento `choque {fuerza, x, z, caidaMoto}` con enfriamiento de 0,4 s.
- **Choque con rival:** distancia mínima 2,6 m, empuje del jugador y pérdida de velocidad independiente de FPS (`pow(0,5, dt)` jugador, `pow(0,6, dt)` rival) con enfriamiento de choque de 0,45 s. La fuerza combina el solape con la velocidad de cierre (`0,2 + 0,7 × cierre/30`); el jugador recibe un rebote lateral (`nx/nz × (1,4 + 3,4 × fuerza)`) y una pérdida extra (`12 % × fuerza`). No hay choques con rivales durante caída o invulnerabilidad.
- **Caída de moto:** si el choque (muro fuerza ≥ 0,3; rival fuerza ≥ 0,55) alcanza a una MotoGP (`tipo: "moto"`) sin caída ni invulnerabilidad, `caida = 1,5 s` e `invulnerable = 3,0 s` (1,5 s de caída + 1,5 s de invulnerabilidad posterior). Durante la caída no hay control (entrada neutra), la moto frena con `exp(-1,15·dt)`, el derrape se fija en `clamp(|v|/22, 0,3, 0,95)` para dejar humo/chispas, el rumbo gira `+0,35 rad`, se corta el nitro y el HUD muestra «¡CAÍDA!». Al acabar se conduce de nuevo con parpadeo de invulnerabilidad (sin choques con muro ni rivales).
- Colocación: jugador último en parrilla (fila 5, lateral −3 m); rivales por delante separados 7 m, carriles alternos ±3 m.

### 3.3 IA (`src/systems/IA.ts`)
- Cada rival sigue la línea central con carril propio y suavizado lateral (2,4 m/s), ajustando carril si hay tráfico.
- Velocidad objetivo = `min(velocidadMax × ritmo × banda, velocidadCurva)`; la velocidad en curva se calcula con la curvatura que viene por delante y `aceleracionLateral` (frena antes de curvas, acelera en rectas).
- **Banda elástica** según diferencia de progreso: si el rival va por detrás del jugador acelera hasta +7 %; si va delante afloja hasta −6 % (a 140 m de diferencia), manteniendo la carrera disputada.

### 3.4 Carrera (`src/systems/Carrera.ts`)
- Fases: `cuenta` (3 s) → `corriendo` → `terminada`.
- Eventos: `cuenta` (3, 2, 1, "ya"), `vuelta` (número, tiempo, esMejor, esRecord), `ultimaVuelta`, `meta` (resultado), `choque` (fuerza, x, z, caidaMoto).
- Progreso continuo en metros con envoltura de la línea de meta; la mejor vuelta se guarda al completar cada vuelta y al terminar.
- `ResultadoCarrera`: posición, total (6), mejor vuelta en ms, tiempo total en ms.

### 3.5 Modos de juego (`src/data/modos.json`)
- **Carrera:** 3 vueltas, 5 rivales de la misma categoría y banda elástica.
- **Derrape:** 90 s sin rivales. `PruebaDerrape` puntúa `velocidad × ángulo × 4,5 × multiplicador`; el multiplicador sube de x1 a x5 con 1,6 / 3,4 / 5,6 / 8 s de cadena y hay 1,15 s de gracia al corregir. Récord de puntos por vehículo.
- **Mixto:** 3 vueltas con parrilla de autos y MotoGP (`categoriasParrillaMixta`); cada rival usa las prestaciones del vehículo que conduce y las motos se inclinan en curva. La parrilla es **dinámica**: toma todas las categorías menos la propia, alterna autos y motos (si el jugador lleva auto, la primera moto entra en la 2.ª posición; si no quedan motos, siguen los autos) y cicla la lista si se piden más rivales que disponibles.

### 3.6 Presentación y audio
- Cámara de persecución (`CamaraPersecucion`): suaviza posición y mirada, adapta FOV con velocidad y nitro, sacudidas breves al salir, chocar, usar nitro, ¡YA! y meta.
- Carrocerías GLB de Blender para Lamborghini, Mustang y Mercedes (`ModelosGLB.ts`), con respaldo procedural; F1, NASCAR y MotoGP siguen siendo procedurales (`ModelosAutos.ts`, `ModeloMotoGP.ts`): ruedas girando, inclinación (moto hasta 0,52 rad), cabeceo y llamas de nitro.
- Pintura PBR con clearcoat y reflejos de entorno procedurales (`PiezasVehiculo.ts`, `Reflejos.ts`).
- Humo de derrape (2 `ParticleSystem`, `Efectos.ts`), rocío de lluvia, chispas de impacto/caída y audio WebAudio procedural por capas con perfiles por vehículo (`src/audio/*`, `src/data/audio.json`; ver `06_AUDIO.md` y D-022).
- Guardado local: mejores vueltas y mejores puntuaciones de derrape por vehículo, calidad y silencio (`Guardado.ts`, versión 2).

### 3.7 Clima, cámara de cabina y entorno
- **Clima (`ClimaEntorno`, `src/graphics/Clima.ts`):** estado `noche` y `lluvia` 0..1 con transiciones exponenciales (0,9/s y 1,6/s). N/R alternan objetivo; además hay un **ciclo automático día/noche cada 60 s** (`SEGUNDOS_CICLO_DIA_NOCHE`) que invierte el objetivo. La lluvia se pasa a `Carrera.lluvia` en el mismo paso antes de la física; con lluvia o noche se encienden faros (también con lluvia de día).
- **Cámara de cabina (`CamaraPrimeraPersona`, `Camara.ts`):** C alterna persecución ↔ cabina; oculta el modelo del vehículo propio (`VehiculoVisual.establecerOculto`) y muestra la cabina procedural (`CabinaPrimeraPersona`, 33 mallas en auto / 40 en moto). Auto: salpicadero, volante que gira con la dirección, columna, panel digital y pantalla central. Moto: cúpula de cristal con brillos y gotas, carenado, franjas cian, manillar y panel digital. En moto la vista hace *roll* con el giro (`−giro × 0,24`) y al caer (`0,78 rad`); el auto inclina solo `−giro × 0,035`. FOV de cabina 0,78 horizontal / 0,95 vertical; se abre con velocidad y nitro.
- **Panel digital (`PanelDigital.ts`):** textura 256×128 con velocidad en km/h, rpm y barra de nitro; se redibuja a ~12 Hz solo si cambian velocidad o estado de nitro; borde cian (normal) o ámbar (nitro).
- **Gotas en cristal:** plano con textura procedural RGBA que solo aparece con lluvia (alpha = lluvia × 0,8 en auto / 0,62 en moto), con escurrimiento vertical según velocidad; la cúpula del auto/moto usa un trapecio de cristal con brillos diagonales.

## 4. Progresión
- No hay desbloqueos: los 12 vehículos están disponibles desde el inicio.
- El progreso es la mejora de récords personales por vehículo y modo (mejor vuelta y mejor derrape) y la preferencia de calidad/sonido persistida.
- Récord de vuelta: se marca `esRecord` si la mejor vuelta de la carrera es menor que el récord previo de ese vehículo. Récord de derrape: si los puntos superan el récord previo.

## 5. Economía
| Recurso | Fuente | Sumidero | Valor inicial |
|---|---|---|---|
| — (sin moneda) | — | — | — |
| Récord de vuelta | Completar vueltas | Se sustituye por una vuelta menor | Sin registro (`--:--.--`) |
| Récord de derrape | Encadenar derrapes en la prueba de 90 s | Se sustituye por más puntos | Sin registro (0) |
| Depósito de nitro | Derrape / conducción sin nitro (+4 %/s base) | Uso de nitro (3,2 s de depósito completo) | 50 % en cada carrera |

## 6. Balance
### 6.1 Vehículos (12)
| # | Id | Vehículo | Rol | Vel. máx. (m/s) | Acel. (m/s²) | Frenada (m/s²) | Agarre | Giro | Nitro (×) | Incl. máx. (rad) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `lamborghini` | Lamborghini Huracán STO (2025) | Superauto equilibrado | 96 | 29 | 48 | 0,96 | 1,08 | 1,20 | 0,07 |
| 2 | `mustang` | Ford Mustang Dark Horse (2025) | Muscle de derrape y nitro | 90 | 27 | 42 | 0,86 | 0,98 | 1,25 | 0,09 |
| 3 | `mercedes` | Mercedes-AMG GT 63 (2025) | GT estable | 94 | 28 | 46 | 0,92 | 1,02 | 1,22 | 0,08 |
| 4 | `skyline` | Nissan Skyline GT-R R34 (1999) | Tracción total todoterreno | 95 | 29 | 46 | 0,97 | 1,08 | 1,24 | 0,08 |
| 5 | `supra` | Toyota Supra MK4 (2002) | Rectas y nitro máximo | 98 | 30 | 44 | 0,90 | 0,98 | 1,28 | 0,09 |
| 6 | `porsche` | Porsche 911 GT3 RS (2023) | Rey de curva y frenada de calle | 96 | 30 | 50 | 1,00 | 1,12 | 1,20 | 0,06 |
| 7 | `bmw` | BMW M3 GTR E46 (2001) | Polivalente | 95 | 29 | 48 | 0,94 | 1,04 | 1,22 | 0,07 |
| 8 | `rx7` | Mazda RX-7 FD (2002) | Derrapes ligeros | 93 | 28 | 43 | 0,88 | 1,00 | 1,26 | 0,09 |
| 9 | `viper` | Dodge Viper GTS (1996) | Músculo de recta, giro duro | 97 | 31 | 45 | 0,92 | 0,96 | 1,18 | 0,08 |
| 10 | `f1` | APEX F1 2025 | Referencia de pista | 102 | 32 | 56 | 1,08 | 1,22 | 1,16 | 0,04 |
| 11 | `nascar` | NASCAR Cup 2025 | Velocidad y derrape | 94 | 26 | 38 | 0,80 | 0,92 | 1,25 | 0,09 |
| 12 | `motogp` | Ducati Desmosedici GP (2025) | Aceleración e inclinación | 99 | 34 | 52 | 0,90 | 1,18 | 1,18 | 0,52 |

- **Techo de especialidad:** ningún auto de calle supera a F1 en punta (102), aceleración (32), frenada (56), agarre (1,08) ni giro (1,22), ni a MotoGP en aceleración (34) o inclinación (0,52).
- **Rangos de los autos de calle nuevos:** velocidad 93–99, aceleración 28–31, frenada 43–50, agarre 0,88–1,00, giro 0,96–1,12, nitro 1,18–1,28, inclinación 0,06–0,09.
- Referencia de orden del menú: lamborghini, mustang, mercedes, skyline, supra, porsche, bmw, rx7, viper, f1, nascar, motogp.
- **Parrilla mixta dinámica:** `categoriasParrillaMixta(propia, cantidad)` filtra `CATEGORIAS` excluyendo la propia, separa autos y motos y los intercala empezando por auto (con auto propio, la moto ocupa la 2.ª plaza; con moto propia, todos los rivales son autos). Si se acaban las motos sigue con autos y cicla la lista para devolver exactamente `cantidad` rivales (5 en Mixto).

### 6.2 Rivales y pista
| Rival | Nombre | Nº | Color | Ritmo | `aceleracionLateral` |
|---|---|---|---|---|---|
| 1 | Vega | 7 | `#00e676` | 0,93 | 46 |
| 2 | Nitro | 12 | `#ff4081` | 0,90 | 43 |
| 3 | Kira | 33 | `#7c4dff` | 0,88 | 40 |
| 4 | Rex | 58 | `#00b0ff` | 0,86 | 37 |
| 5 | Nova | 91 | `#ff6d00` | 0,84 | 34 |

| Parámetro de pista / config | Valor |
|---|---|
| Radio base / lóbulos | 160 m + 44·sin(2θ) + 26·sin(3θ+1,15) |
| Muestras / ancho / margen lateral | 180 / 18 m / 9 m |
| Vueltas / rivales / separación salida | 3 / 5 / 7 m |
| Superficie asfalto / césped / mojado | agarre 1 / 0,55 / 0,74; límite velocidad 1 / 0,62 / 0,98; frenada mojada ×0,66; tracción mojada ×0,86 |
| Caída de moto / invulnerabilidad | 1,5 s / 1,5 s posterior (total `invulnerable = 3,0 s`) |
| Ciclo día/noche automático | 60 s entre cambios de objetivo |
| Nitro | duración 3,2 s; recarga base 0,04 + 0,14·derrape |
| Calidad por defecto | `medio` escritorio, `bajo` móvil (`D-012`) |

## 7. Casos límite
- **Coche contra muro a baja velocidad:** el giro asistido (2,4 rad/s con acelerador) permite salir; el roce con muro es independiente de FPS.
- **Frenar y acelerar a la vez:** el freno tiene prioridad y la asistencia de giro a baja velocidad se desactiva.
- **Nitro sin acelerar o con depósito vacío:** no se activa ni consume.
- **Salir de pista:** el césped limita velocidad y agarre; el HUD avisa "¡VUELVE A LA PISTA!" y suena una sacudida al entrar.
- **Cuenta atrás:** 180–181 pasos de 1/60 s por redondeo flotante (tolerado en tests); el acelerador durante la cuenta solo hace rugir el motor.
- **Pausa:** congela lógica, animaciones, humo y motor; se ignora tras terminar. `dt` máximo 50 ms evita saltos tras cambiar de pestaña.
- **Empates / vueltas:** `vueltaActual` se limita a `vueltas`; al terminar no se emiten más eventos (`paso` devuelve vacío).
- **Derrape sin velocidad o sin ángulo:** no puntúa por debajo de 9 m/s o 0,24 de deslizamiento; la cadena se rompe tras 1,15 s sin derrapar.
- **Mixto:** la parrilla dinámica nunca repite el vehículo del jugador, alterna autos y motos mientras haya de ambos (la moto entra en la 2.ª posición si el jugador lleva auto), cicla si faltan rivales y con moto propia usa solo autos como rivales (el jugador aporta la moto). `cantidad ≤ 0` devuelve lista vacía.
- **Moto caída:** sin control 1,5 s; no puede volver a caer ni chocar con rivales hasta agotar 1,5 s de invulnerabilidad posterior. Si el jugador mantiene W y no gira tras recuperarse junto a un muro, puede chocar de nuevo — comportamiento esperado.
- **Lluvia activada en marcha:** `Carrera.lluvia` sigue la intensidad suavizada del clima; los cambios de superficie son continuos (no hay salto de física).
- **Pausa con clima:** el clima no avanza durante la pausa (`RaceScene` no llama a `actualizarClima`); C/N/R sí se consumen en pausa para poder cambiar de vista/ambiente al reanudar.
- **localStorage no disponible:** el guardado funciona en memoria durante la sesión.

## 8. Datos en JSON
| Archivo | Claves | Consumidor |
|---|---|---|
| `src/data/categorias.json` | `categorias[].{id,nombre,marca,modelo,anio,tipo,color,colorSecundario,velocidadMax,aceleracion,frenada,agarre,giro,nitroMultiplicador,inclinacionMax}` | `Catalogo.ts` → `Carrera`, `FisicaAuto`, UI, gráficos |
| `src/data/modos.json` | `modos[].{id,nombre,descripcion,vueltas,rivales,tiempoDerrape}` | `Catalogo.ts` → `RaceScene`, `MenuUI`, `Hud` |
| `src/data/pista.json` | `radioBase, lobulos[], muestras, ancho, vueltas, rivales, margenLateral, separacionSalida, escalaFondo` | `Catalogo.ts` → `Pista`, `Carrera`, `Entorno` |
| `src/data/rivales.json` | `nombres, colores, secundarios, numeros, ritmo, aceleracionLateral` | `Catalogo.ts` → `Carrera` (IA y modelos) |
| `src/data/config.json` | `calidadPorDefecto, escalaRenderMovil, escalaRenderEscritorio, fpsObjetivo, idiomaPorDefecto, guardado.{clave,version}` | `Game.ts`, `Guardado`, tests |

## Dudas para el Director
- Soporte de mando (gamepad) y remapeo de controles: no implementado, anotado en `PENDIENTES.md`.
- Validación de sensación de conducción con pilotos humanos: pendiente de confirmación del usuario.
