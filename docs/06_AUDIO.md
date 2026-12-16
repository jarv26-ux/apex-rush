# 06 · Audio

> **Estado: implementado (síntesis procedural por capas con WebAudio, sin archivos externos)** · Responsable: @audio · Fuente: `00_VISION.md` · Actualizado: 2026-12-16
> Implementación: `src/audio/AudioManager.ts` (fachada), `Motor.ts` + `CadenaMotor.ts` + `PerfilMotor.ts` + `Pops.ts`, `Sfx.ts`, `Derrape.ts`, `Utilidades.ts`, `ConfigAudio.ts`.
> Datos: `src/data/audio.json`, leído a través de `src/systems/Catalogo.ts` (`AUDIO`). Pruebas: `tests/audio.test.ts`.

## 1. Identidad sonora
- **Instrumentos:** motor de combustión sintetizado con banco de sierras desafinadas + sub + armónicos, ruido de escape filtrado, saturación suave y parpadeo de combustión; SFX con senos/triángulos limpios, FM de campana, arpegios y ruido filtrado con barrido.
- **Textura:** grave con cuerpo, armónicos ricos y ligeramente ásperos (nada de onda cuadrada seca), transitorios mecánicos breves y colas cortas; todo 100 % procedural, sin samples.
- **Referencias:** rugido de deportivo de festival (Forza Horizon), semáforo de salida limpio y potente, campana FM de vuelta rápida, fanfarria breve de meta, quién de reactor en el nitro y golpe metálico en el choque.

## 2. SFX
| ID | Evento | Descripción | Duración | Loop | Prioridad | Volumen (ganancia receta × bus) |
|---|---|---|---|---|---|---|
| `click` | Botones de menú y HUD | Transitorio de ruido paso banda 2800 Hz + tick triangular 1250 → 780 Hz | ~0,05 s | No | Baja | 0,55 × UI 0,60 |
| `cuenta` | Cuenta atrás 3, 2, 1 | Seno 440 Hz + sub 220 Hz + triángulo 880 Hz + parcial 1100 Hz, envolvente suave | ~0,32 s | No | Alta | 0,50 × SFX 0,85 |
| `salida` | ¡YA! | Seno 880 Hz + 440 Hz + quinta 1318,5 Hz + triángulo 1760 Hz + soplo de ruido 600 → 2600 Hz | ~0,70 s | No | Alta | 0,62 × SFX 0,85 |
| `vuelta` | Vuelta rápida | Campana FM (portadora 660 Hz, ratio 2,76, índice 2) + parciales 1318,5/2637 Hz y segunda nota 990 Hz | ~0,80 s | No | Media | 0,50 × SFX 0,85 |
| `meta` | Fin de carrera | Fanfarria: arpegio 523/659/784/1046 Hz (triángulo + sierra filtrada) y acorde final con cola y brillo | ~1,20 s | No | Alta | 0,62 × SFX 0,85 |
| `nitro` | Inicio del nitro | Ruido paso banda 350 → 3200 Hz + aire 4200 → 7000 Hz, sub 150 → 45 Hz, silbido 420 → 1500 Hz con vibrato y cuerpo sierra filtrada | ~0,70 s | No | Media | 0,68 × SFX 0,85 |
| `choque` | Choque con rival | Ráfagas de ruido (1900 → 420 Hz y lowpass 3800 → 700 Hz), thump 130 → 38 Hz y parciales inarmónicos 420/617/866/1183 Hz | ~0,45 s | No | Alta | 0,80 × SFX 0,85 |
| `derrape` | Derrape / freno de mano | Continuo: ruido paso banda resonante (1500 + v·1100 Hz) + sierra filtrada (560 + v·380 Hz) con vibrato (11 + v·9 Hz) | Continuo (fade 70 ms) | Sí (mientras derrapa) | Media | 0,65 × Derrape 0,65 |
| Motor | Acelerar / rodar | Ver cadena de señal (§3) | Continuo | Sí (mientras se conduce) | Media | 0,15–0,49 × Motor 0,80 |

- `sfx(id)` lee la receta de `audio.json` y crea solo los nodos de ese disparo; cada fuente se programa con `setValueAtTime` / `exponentialRampToValueAtTime` y su `onended` desconecta todos sus nodos (se autodestruyen al terminar, sin pooling fijo ni polling).
- Las capas de ruido arrancan en un punto aleatorio del búfer compartido para que dos disparos no suenen idénticos.
- El derrape se controla con `actualizarDerrape(intensidad, velocidad)` (intensidad 0..1 del derrape/freno de mano y velocidad 0..1 relativa a la máxima); `RaceScene.sincronizarVisuales` lo llama cada frame y `detenerMotor()` lo apaga en pausa, meta y menú.
- El motor se inicia con `iniciarMotor()` al montar la carrera, se actualiza cada paso con `actualizarMotor(revoluciones, carga)` y se detiene en pausa, fin de carrera y menú. Durante la cuenta atrás el motor ya responde al acelerador (`0,16 + acelerar·0,42` de revoluciones) aunque el coche no se mueva.

## 3. Cadena de señal del motor
```
osciladores (sierras 1× desafinadas ±7/8 cents, sierra 2×, cuadrada 0,5×, triángulo 0,5×)
        │  ganancia por capa × perfil (sub / armónico)
ruido blanco en bucle → paso banda escape (420 + r·1150 + carga·380 Hz, Q 0,9) → ganancia escape
        │
        ▼
   suma → preGanancia 0,5 ─┬─ seco (1 − mezcla 0,62) ──────────────┐
                           └─ WaveShaper (tanh asimétrica 2,8, sesgo 0,14, 2×) → mojado (0,62) ─┤
                                                                                              ▼
                                    paso bajo (340 + r·1400 + carga·650 Hz, Q 1,4) → AM combustión (LFO 0,5·f0, prof. 0,18) → salida
silbido de turbo (1400 + r·2600 Hz) ───────────────────────────────────────────────────────────┘        (ganancia 0,15 + carga·0,20 + r·0,14)
pop de escape (ruido paso banda 260 + r·240 Hz, caída 70 ms) ──────────────────────────────────┘
```
- **f0 (frecuencia de encendido):** `frecuenciaBase + r · recorridoFrecuencia`; cada capa del banco va a `f0 · multiplicador` y `detune` fijo en cents. Con `r` en 0..1,2.
- **Perfiles por vehículo** (`motor.perfiles` en `audio.json`, id de categoría): `frecuenciaBase`, `recorridoFrecuencia`, `brillo` (abre el filtro principal), `rumor` (ganancia del escape), `turbo`, `sub` y `armonico` (peso de familias de capas). Lamborghini/F1/MotoGP suben de vueltas y brillan; Mustang/NASCAR son más graves y roncos; Mercedes y F1 llevan más turbo. `RaceScene` llama a `seleccionarPerfil(categoria.id)` al montar la carrera; el motor cambia de perfil en caliente sin recrear nodos.
- **Pops de escape:** al soltar el acelerador tras haber estado a carga ≥ 0,55, con carga ≤ 0,15, revoluciones ≥ 0,45 y como mínimo 0,30 s entre pops; el pico varía ±25 % de forma aleatoria.
- **Transiciones:** todo se programa con `setTargetAtTime` (tono 45 ms, filtro 60 ms, ganancia 90 ms, escape 70 ms, turbo 120 ms, arranque 200 ms, parada 120 ms): sin clics ni escalones de 8 bits.
- **Coste:** el motor crea sus nodos una sola vez al desbloquear; `actualizarMotor` solo escribe ~15 AudioParams y los pops (poco frecuentes) son los únicos nodos que se crean en marcha.

## 4. Música adaptativa
| Estado | Capas | Regla de transición |
|---|---|---|
| — | Sin música en el MVP | No implementada (pendiente en `PENDIENTES.md`) |

## 5. Mezcla
| Bus | Volumen en `audio.json` | Efectos |
|---|---|---|
| Master | 0,70 (silencio = 0) | `setTargetAtTime` de 40 ms al alternar SONIDO o usar `setVolumen("master", v)` |
| Motor | 0,80 | Ganancia, filtro y capas del motor (ver §3) |
| SFX | 0,85 | Recetas `cuenta`, `salida`, `vuelta`, `meta`, `nitro` y `choque` |
| UI | 0,60 | Receta `click` (botones de menú y HUD) |
| Derrape | 0,65 | Chirrido continuo de neumáticos |
| Música / Voz | — | No existen en el MVP; no hay ducking |

- **Compresor/limitador** entre los buses y el máster: umbral −12 dB, rodilla 18 dB, ratio 10:1, ataque 4 ms, liberación 150 ms; evita clipping cuando coinciden motor, nitro y choque.
- **Volumen por bus:** `setVolumen(bus, valor)` aplica 0..1 como multiplicador del valor base de `audio.json` (transición de 40 ms). No hay UI de volúmenes por bus todavía; el único ajuste persistido es el silencio global.
- **Desbloqueo:** `Game.ts` escucha `pointerdown` y `keydown` en fase de captura y llama a `audio.desbloquear()`, que crea el `AudioContext` y todo el grafo (idempotente). `AudioManager` llama además a `ctx.resume()` si el contexto está `suspended` en `iniciarMotor`, `actualizarMotor`, `actualizarDerrape` y `sfx` (política de autoplay en iOS/Safari).
- El estado de silencio se guarda en `localStorage` (`Guardado.silenciado`) y se aplica al crear el `AudioManager`.

## 6. Ambientación por zona
- No hay capas de ambiente (público, viento, lluvia) en el MVP; los sonidos continuos son el motor, el turbo y el derrape.
- Diferencia por vehículo: el perfil de motor de cada categoría (§3) cambia tono, brillo, rumor, sub y turbo; las revoluciones se derivan de `|velocidad| / velocidadMax`.
- Diferencia por estado: en cuenta atrás el motor solo sube de vueltas con el acelerador (sin derrape); en pausa, meta y menú se silencian motor y derrape; el nitro añade el SFX `nitro` al iniciarse.

## 7. AudioManager
- **API compatible:** `desbloquear()`, `listo`, `silenciado` (get/set), `iniciarMotor()`, `detenerMotor()`, `actualizarMotor(revoluciones, carga)`, `sfx(id)`, `dispose()`.
- **Ampliaciones opcionales:** `actualizarDerrape(intensidad, velocidad)`, `seleccionarPerfil(idCategoria)` y `setVolumen(bus, valor)` con `bus ∈ master | motor | sfx | ui | derrape`. `SfxId` se reexporta desde `AudioManager` (`click | cuenta | salida | vuelta | meta | nitro | choque`).
- **Ciclo de vida:** los SFX de un disparo se autodestruyen (`onended` → `disconnect`); motor y derrape reutilizan nodos persistentes (el derrape se crea perezosamente en el primer derrape real). `dispose()` detiene fuentes, desconecta nodos y cierra el contexto.
- **Coste CPU:** sin bucles de polling ni nodos nuevos por frame; el número de nodos activos máximos en carrera es el del motor (~19 fijos) + derrape (8, si se usa) + los de un SFX puntual.

## 8. Parámetros en `src/data/audio.json`
| Bloque | Contenido |
|---|---|
| `ruidoDuracion` | Duración (s) del búfer de ruido blanco compartido (2 s) |
| `buses` | Volúmenes base de `master`, `motor`, `sfx`, `ui` y `derrape` (0..1) |
| `compresor` | `umbral` (dB), `rodilla` (dB), `ratio`, `ataque` (s), `liberacion` (s) |
| `motor` | `revolucionesMax`, `frecuenciaBase`, `recorridoFrecuencia`, rampas, ganancias, `capas` (onda, multiplicador, desafinado, ganancia, familia), `preGanancia`, `distorsion`, `filtro`, `escape`, `combustion`, `turbo`, `pop` y `perfiles` por categoría |
| `derrape` | Frecuencias, recorridos, Q, vibrato, ganancias, `velocidadMinima`, `umbral` y rampas del chirrido |
| `sfx` | Una receta por id: `bus` (`sfx`/`ui`), `ganancia`, `duracion` y `capas` (`tono` con onda/frecuencia/glide/notas/filtro/FM/vibrato, o `ruido` con filtro/barrido/Q) |

- Las ganancias de capas de ruido son mayores que las de tono porque el ruido filtrado por paso banda pierde mucha energía; están ajustadas para mezclarse con el motor.
- `tests/audio.test.ts` valida que estén todos los ids de SFX, buses, rangos del compresor y del motor, perfiles de las seis categorías, parámetros del derrape y que cada capa de SFX termine dentro de su `duracion`.

## 9. Pendientes de validación auditiva humana
- [ ] Escuchar en PC (altavoces/auriculares) y móvil real (altavoz pequeño): el móvil recorta graves (< 300 Hz), así que el cuerpo audible depende de armónicos y escape; ajustar `motor.perfiles.*.sub`, `escape.ganancia` y `buses.motor` si suena fino o saturado.
- [ ] Confirmar que el motor no resulta estridente en F1/MotoGP a revoluciones altas (`brillo`, `filtro.recorrido`, `distorsion.curva`) ni demasiado apagado en Mustang/NASCAR.
- [ ] Equilibrar de oído el volumen relativo de `cuenta`/`salida`/`vuelta`/`meta` frente al motor y el derrape (hoy valores teóricos, sin medición en dispositivo).
- [ ] Validar que los pops al soltar gas no se disparan en exceso en ciudad/curvas y que el chirrido de derrape no tapa el motor.
- [ ] Comprobar en iOS/Safari real que el audio arranca tras el primer toque y se reanuda al volver de segundo plano.
- [ ] Música adaptativa (menú / carrera / última vuelta) y, si se quiere, capas de ambiente: fuera de este turno.
