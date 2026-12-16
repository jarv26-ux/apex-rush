# 01 · Mecánicas

> **Estado: implementado** · Responsable: @mecanicas · Fuente: `00_VISION.md` · Actualizado: 2026-12-15
> Datos ajustables: `src/data/categorias.json`, `pista.json`, `rivales.json`, `modos.json`, `config.json` (leídos por `src/systems/Catalogo.ts`)

## 1. Core loop
1. **Menú:** elegir modo (Carrera, Derrape o Mixto), vehículo (Lamborghini, Mustang, Mercedes-AMG, F1, NASCAR o MotoGP), consultar el récord, calidad y sonido.
2. **Salida:** pulsar CORRER/DERRAPAR/COMPETIR; cuenta atrás 3-2-1-¡YA! (3 s) con el vehículo inmovilizado.
3. **Carrera o mixto (3 vueltas):** acelerar, trazar curvas, adelantar a 5 rivales, derrapar para recargar nitro y usarlo en las rectas. En mixto la parrilla alterna autos y motos GP.
4. **Derrape (90 s):** encadenar derrapes con el freno de mano para sumar puntos y subir el multiplicador; al romper la cadena se conservan los puntos.
5. **Final:** posición y mejor vuelta en carrera/mixto, o puntos y mejor multiplicador en derrape; el récord se guarda en localStorage.
6. **Rejugar:** REINICIAR el mismo modo o volver al MENÚ.

## 2. Controles
| Acción | Teclado | Mando | Táctil |
|---|---|---|---|
| Acelerar | W / ↑ | — (no implementado) | Botón GAS |
| Frenar / marcha atrás | S / ↓ | — | Botón FRENO |
| Girar | A D / ← → | — | Botones `<` y `>` |
| Nitro | Shift (mantener) | — | Botón NITRO (mantener) |
| Freno de mano / derrape | Espacio (mantener) | — | Botón DRIFT (mantener) |
| Pausa / reanudar | P o Esc | — | Botón `II` |
| Menú | Ratón / táctil | — | Toque |

- La entrada se lee por ejes normalizados (teclado y táctil se suman) en `src/core/Entrada.ts`; soporta multitoque (GAS + NITRO + giro + DRIFT a la vez).
- La pausa solo se ignora cuando la carrera ya terminó.

## 3. Sistemas
### 3.1 Física arcade (`src/systems/FisicaAuto.ts`)
- Estado por vehículo: posición `(x, z)`, rumbo `yaw`, velocidad `(vx, vz)`, velocidad longitudinal `velocidad`, nitro `0..1`, `derrape 0..1`, `usandoNitro`.
- Convención: `forward = (sin yaw, cos yaw)`, `derecha = (cos yaw, -sin yaw)`; `dt` limitado a 50 ms.
- **Motor:** la fuerza cae linealmente con la velocidad (`margen = 1 − vF / maxV`), `acelerar` acelera hasta `velocidadMax × nitroMultiplicador`; frenar lleva a 0 y luego marcha atrás (hasta −25 % de la velocidad máxima).
- **Giro:** tasa `girar × giro × velRef × (1 − 0,42 × altaVel)`; a más velocidad gira menos; con freno de mano ×1,22. A baja velocidad (`|vF| ≤ 1`) con acelerador pisado y sin frenar se mantiene un giro mínimo de 2,4 rad/s para salir de muros.
- **Agarre lateral:** amortiguación `(frenoMano ? 1,5 : 12) × agarre × agarreSuperficie`; con freno de mano el agarre cae ~8 veces y el coche derrapa. `derrape = clamp(|vL| / 5,5, 0, 1)`.
- **Nitro:** se activa con `nitro && acelerar > 0,1 && depósito > 0,02 && vF > 2`; dura 3,2 s de depósito completo, da ×1,16–1,25 de punta y ×1,65 de aceleración. Se recarga con `(0,04 + 0,14 × derrape × agarreSuperficie) × dt` cuando no se usa (derrapar recarga mucho más rápido). Empieza al 50 %.
- **Superficies:** asfalto `{agarre 1, límiteVelocidad 1}`; césped `{agarre 0,55, límiteVelocidad 0,62}`. Fuera de pista se pierde velocidad y agarre.
- **Resistencia:** sin pedales la velocidad decae `exp(-0,3·dt)`; freno de mano `exp(-0,35·dt)`.

### 3.2 Circuito y muros (`src/systems/Pista.ts`, `src/systems/Carrera.ts`)
- Circuito cerrado polar `r(θ) = 160 + 44·sin(2θ) + 26·sin(3θ + 1,15)`; 180 muestras; longitud ≈ 1128,3 m; ancho 18 m; radio mínimo ≈ 26,9 m.
- Límite lateral blando en `mitad + margenLateral` (9 + 9 = 18 m): empuja al coche hacia dentro y anula la velocidad hacia el muro.
- Colisiones con rivales: distancia mínima 2,6 m, empuje del jugador y pérdida de velocidad independiente de FPS (`pow(0,5, dt)` jugador, `pow(0,6, dt)` rival) con enfriamiento de choque; evento `choque` con fuerza.
- Colocación: jugador último en parrilla (fila 5, lateral −3 m); rivales por delante separados 7 m, carriles alternos ±3 m.

### 3.3 IA (`src/systems/IA.ts`)
- Cada rival sigue la línea central con carril propio y suavizado lateral (2,4 m/s), ajustando carril si hay tráfico.
- Velocidad objetivo = `min(velocidadMax × ritmo × banda, velocidadCurva)`; la velocidad en curva se calcula con la curvatura que viene por delante y `aceleracionLateral` (frena antes de curvas, acelera en rectas).
- **Banda elástica** según diferencia de progreso: si el rival va por detrás del jugador acelera hasta +7 %; si va delante afloja hasta −6 % (a 140 m de diferencia), manteniendo la carrera disputada.

### 3.4 Carrera (`src/systems/Carrera.ts`)
- Fases: `cuenta` (3 s) → `corriendo` → `terminada`.
- Eventos: `cuenta` (3, 2, 1, "ya"), `vuelta` (número, tiempo, esMejor, esRecord), `ultimaVuelta`, `meta` (resultado), `choque`.
- Progreso continuo en metros con envoltura de la línea de meta; la mejor vuelta se guarda al completar cada vuelta y al terminar.
- `ResultadoCarrera`: posición, total (6), mejor vuelta en ms, tiempo total en ms.

### 3.5 Modos de juego (`src/data/modos.json`)
- **Carrera:** 3 vueltas, 5 rivales de la misma categoría y banda elástica.
- **Derrape:** 90 s sin rivales. `PruebaDerrape` puntúa `velocidad × ángulo × 4,5 × multiplicador`; el multiplicador sube de x1 a x5 con 1,6 / 3,4 / 5,6 / 8 s de cadena y hay 1,15 s de gracia al corregir. Récord de puntos por vehículo.
- **Mixto:** 3 vueltas con parrilla de autos y MotoGP (`categoriasParrillaMixta`); cada rival usa las prestaciones del vehículo que conduce y las motos se inclinan en curva.

### 3.6 Presentación y audio
- Cámara de persecución (`CamaraPersecucion`): suaviza posición y mirada, adapta FOV con velocidad y nitro, sacudidas breves al salir, chocar, usar nitro, ¡YA! y meta.
- Carrocerías GLB de Blender para Lamborghini, Mustang y Mercedes (`ModelosGLB.ts`), con respaldo procedural; F1, NASCAR y MotoGP siguen siendo procedurales (`ModelosAutos.ts`, `ModeloMotoGP.ts`): ruedas girando, inclinación (moto hasta 0,52 rad), cabeceo y llamas de nitro.
- Pintura PBR con clearcoat y reflejos de entorno procedurales (`PiezasVehiculo.ts`, `Reflejos.ts`).
- Humo de derrape (2 `ParticleSystem`, `Efectos.ts`), audio WebAudio procedural (`AudioManager.ts`: motor + 7 SFX).
- Guardado local: mejores vueltas y mejores puntuaciones de derrape por vehículo, calidad y silencio (`Guardado.ts`, versión 2).

## 4. Progresión
- No hay desbloqueos: los 6 vehículos están disponibles desde el inicio.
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
| Parámetro | Lamborghini | Mustang | Mercedes | F1 | NASCAR | MotoGP |
|---|---|---|---|---|---|---|
| Velocidad máx. (m/s, sin nitro) | 96 | 90 | 94 | 102 | 94 | 99 |
| Aceleración (m/s²) | 29 | 27 | 28 | 32 | 26 | 34 |
| Frenada (m/s²) | 48 | 42 | 46 | 56 | 38 | 52 |
| Agarre | 0,96 | 0,86 | 0,92 | 1,08 | 0,80 | 0,90 |
| Giro | 1,08 | 0,98 | 1,02 | 1,22 | 0,92 | 1,18 |
| Nitro (multiplicador de punta) | 1,20 | 1,25 | 1,22 | 1,16 | 1,25 | 1,18 |
| Inclinación máx. (rad) | 0,07 | 0,09 | 0,08 | 0,04 | 0,09 | 0,52 |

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
| Superficie asfalto / césped | agarre 1 / 0,55; límite velocidad 1 / 0,62 |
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
- **Mixto:** la parrilla nunca repite el vehículo del jugador y siempre incluye al menos un auto y una moto.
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
