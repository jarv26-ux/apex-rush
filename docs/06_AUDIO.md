# 06 · Audio

> **Estado: implementado (100 % procedural con WebAudio)** · Responsable: @audio · Fuente: `00_VISION.md` · Actualizado: 2026-12-15
> Implementación: `src/audio/AudioManager.ts` · Sin archivos de audio externos ni `src/data/audio.json` (parámetros aún en código; ver `PENDIENTES.md`)

## 1. Identidad sonora
Síntesis sencilla de estilo arcade: un motor de dos osciladores (sierra + subcuadrada filtrada por paso bajo) cuyo tono sigue las revoluciones y la carga del acelerador, más efectos secos de osciladores con envolventes rápidas. Sin samples, sin música ni voces; el objetivo es dar feedback inmediato de velocidad, nitro, choque, vueltas y meta.

## 2. SFX
| ID | Evento | Descripción | Duración | Loop | Prioridad | Volumen (gain pico) |
|---|---|---|---|---|---|---|
| `click` | Botones de menú y HUD | Triángulo 660 → 440 Hz | ~0,10 s | No | Baja | 0,16 |
| `cuenta` | Cuenta atrás 3, 2, 1 | Cuadrada 440 Hz | ~0,20 s | No | Alta | 0,12 |
| `salida` | ¡YA! | Cuadrada 880 Hz | ~0,60 s | No | Alta | 0,16 |
| `vuelta` | Vuelta rápida | Triángulo 520 → 780 Hz | ~0,34 s | No | Media | 0,15 |
| `meta` | Fin de carrera | Triángulo, arpegio 523/659/784/1046 Hz cada 0,12 s | ~0,64 s | No | Alta | 0,16 |
| `nitro` | Inicio del nitro | Sierra 160 → 980 Hz | ~0,47 s | No | Media | 0,13 |
| `choque` | Choque con rival | Cuadrada 130 → 42 Hz | ~0,26 s | No | Alta | 0,26 |
| Motor | Acelerar / rodar | Sierra (52 + r·165 Hz) + cuadrada sub (26 + r·82 Hz) → paso bajo (320 + r·1500 + carga·520 Hz, Q 2,4) | Continuo | Sí (mientras se conduce) | Media | 0,055–0,18 (master ×0,55) |

- `sfx(id)` crea un oscilador y una ganancia por disparo, los conecta al máster y los programa con `setValueAtTime` / `exponentialRampToValueAtTime`; se autodestruyen al terminar.
- El motor se inicia con `iniciarMotor()` al montar la carrera, se actualiza cada paso con `actualizarMotor(revoluciones, carga)` y se detiene en pausa, fin de carrera y menú.
- Durante la cuenta atrás el motor ya responde al acelerador (`0,16 + acelerar·0,42` de revoluciones) aunque el coche no se mueva.

## 3. Música adaptativa
| Estado | Capas | Regla de transición |
|---|---|---|
| — | Sin música en el MVP | No implementada (pendiente en `PENDIENTES.md`) |

## 4. Mezcla
| Bus | Volumen por defecto | Efectos |
|---|---|---|
| Master (`GainNode`) | 0,55 (silencio = 0) | Transición suave `setTargetAtTime` de 40 ms al alternar SONIDO |
| Motor | 0–0,18 dentro del máster | Ganancia y filtro por paso bajo según revoluciones y acelerador |
| SFX | 0,12–0,26 por disparo | Un oscilador por efecto, sin cola |
| Música / Voz / UI | — | No existen buses separados en el MVP |

- El estado de silencio se guarda en `localStorage` (`Guardado.silenciado`) y se aplica al crear el `AudioManager`.
- Desbloqueo: `Game.ts` escucha `pointerdown` y `keydown` en fase de captura y llama a `audio.desbloquear()`, que crea el `AudioContext` (idempotente; reanuda si estaba suspendido). Sin gesto del usuario no suena nada, conforme a la política del navegador.

## 5. Ambientación por zona
- No hay capas de ambiente (público, viento, lluvia) en el MVP; el único sonido continuo es el motor.
- Diferencia por categoría: solo cambia el régimen del motor, porque las revoluciones se derivan de `|velocidad| / velocidadMax` de cada vehículo.

## 6. AudioManager
- API real: `desbloquear()`, `iniciarMotor()`, `detenerMotor()`, `actualizarMotor(revoluciones, carga)`, `sfx(id)`, `dispose()`, y propiedad `silenciado` (get/set).
- No hay pooling de voces ni fades de música porque los SFX son de un solo disparo y duran menos de 1 s.
- `dispose()` cierra el `AudioContext` y limpia las referencias.
- Pendiente: mover los parámetros de síntesis a `src/data/audio.json`, añadir validación auditiva y, si se desea, música adaptativa por estados (menú / carrera / última vuelta).
