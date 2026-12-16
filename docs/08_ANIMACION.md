# 08 · Animación

> **Estado: implementado por código (sin esqueletos ni glTF)** · Responsable: @animacion · Fuente: `01_MECANICAS.md`, `05_ARTE_Y_ESTILO.md` · Actualizado: 2026-12-15
> Implementación: `src/systems/Vehiculo.ts`, `src/systems/Camara.ts`, `src/systems/Carrera.ts` · Sin `src/data/animacion.json`

## 1. Lista de animaciones
| Elemento | Animación | Duración | Loop | Velocidad | Nota |
|---|---|---|---|---|---|
| Ruedas | Giro proporcional al avance | Continuo | Sí | `ángulo += velocidad·dt / radio` | Ruedas traseras y delanteras |
| Ruedas delanteras | Pivote de dirección | Continuo | No | Directo: `estado.giro · 0,4` rad | Solo coches; la moto usa inclinación |
| Carrocería / moto | Inclinación lateral (`rotation.z`) | Continuo | No | Suavizado `1 − exp(−8·dt)`; objetivo `giro · inclinacionMax · signo · velFactor` | Coches vuelcan hacia fuera (+), la moto se tumba hacia dentro (−) hasta 0,52 rad |
| Carrocería / moto | Cabeceo (`rotation.x`) | Continuo | No | Objetivo `clamp(−aceleración·0,0035, −0,055, 0,065)` | Morro arriba al acelerar, abajo al frenar |
| Llamas de nitro | Parpadeo de escala | Continuo mientras hay nitro | No | Aleatorio por frame: largo 0,75–1,4; ancho 0,85–1,1 | Se habilitan/deshabilitan con `estado.nitro` |
| Expositor del menú | Rotación orbital | Continuo | Sí | Rotación lenta de la cámara/grupo | En `MenuScene` |
| Cámara de carrera | Seguimiento, FOV y sacudida | Continuo | No | Suavizados exponenciales + decaimiento de sacudida en 0,25 s | `CamaraPersecucion` |

## 2. Máquina de estados
```text
[Carrera: cuenta] --¡YA! (evento cuenta "ya")--> [Carrera: corriendo]
        │                                              │   ▲
        │ (dt)                                         │   │ reanudar (P / REANUDAR)
        ▼                                              ▼   │
  (coches quietos, HUD cuenta)                    [Pausa: congelada]
                                                       │
                       [Carrera: terminada] <--meta----┘ (solo desde corriendo)
                          (visuales, humo y motor congelados; pausa ignorada)
```
- La lógica de carrera (`Carrera.ts`) es independiente de la animación; `RaceScene.actualizar(dt)` decide qué se anima en cada fase.
- En `cuenta`, `sincronizarVisuales(dt, entradaNeutra())` mantiene los coches quietos; el motor sí reacciona al acelerador.
- En `pausada` no se llama a `actualizar` de la carrera ni de los visuales.
- En `terminada` solo se actualiza el HUD; el humo se apaga y el motor se detiene.

## 3. Prioridades y cancelaciones
- La pausa interrumpe cualquier animación de carrera y la reanudación continúa desde el mismo estado (no se reinician tiempos).
- El evento `meta` tiene prioridad absoluta: congela visuales y sonido en el mismo paso en que se cruza la línea.
- Reiniciar (`REINICIAR` en pausa o fin) reconstruye la escena completa (`RaceScene`), reiniciando animaciones, cámara y estado.
- La sacudida de cámara no se acumula sin límite: `sacudir()` toma el máximo de fuerza y el tiempo restante.
- En cuenta atrás, las llamas de nitro y el giro no se activan aunque se pulse la entrada (se pasa `entradaNeutra`).

## 4. Rigging
- No hay huesos, IK ni skinning: todos los modelos son mallas rígidas jerárquicas (`TransformNode` raíz + pivotes de rueda).
- Cada rueda tiene `pivote` (dirección) → `giro` (rotación de rodadura) → neumático y llanta.
- La moto inclina el conjunto raíz con el piloto como parte del modelo.

## 5. Juice
- **Inclinación y cabeceo** suavizados con funciones exponenciales para dar peso al vehículo.
- **Llamas de nitro** con parpadeo aleatorio de escala y habilitación instantánea.
- **Humo de derrape** ligado a la intensidad real de deslizamiento lateral (dos emisores en ruedas traseras; en moto, más juntos y atrasados).
- **Cámara:** FOV que se abre con la velocidad y el nitro; sacudidas en salida, choque, nitro, fuera de pista y meta.
- **HUD:** cuenta atrás grande con duración 1,1 s en "¡YA!" y 0,95 s en 3-2-1; mensajes de vuelta/récord/última vuelta/meta con duración 2,2–2,4 s; barra de nitro que refleja el depósito.
- **Cuenta atrás lógica:** 3 s reales, 180–181 pasos de 1/60 s por redondeo flotante (tolerado en tests).

## 6. Integración
| Animación | Nombre exacto en código | Estado |
|---|---|---|
| Animación de vehículo | `VehiculoVisual.animar(dt, EstadoVisualVehiculo)` | Implementado |
| Colocación en escena | `VehiculoVisual.colocar(x, z, yaw)` (fija `y = 0.02`) | Implementado |
| Llamas forzadas | `VehiculoVisual.fijarLlamas(activas)` | Implementado (menú/parrilla) |
| Cámara de persecución | `CamaraPersecucion.actualizar(dt, foco, velocidad01, nitro, distancia?, altura?)` | Implementado |
| Sacudida | `CamaraPersecucion.sacudir(fuerza)` | Implementado |
| Humo | `Efectos.actualizarDerrape(x, z, yaw, intensidad, medioAncho?, atras?)` | Implementado |
| Rotación del expositor | `MenuScene.actualizar()` (rotación del modelo) | Implementado |

## 7. Blending
- No hay grupos de animación glTF ni mezclas por pesos; las transiciones se hacen con interpolación exponencial (`1 − exp(−k·dt)`), estable a cualquier FPS.
- La tasa de giro de ruedas y la inclinación usan `dt` limitado a 50 ms para evitar saltos tras pausas o cambios de pestaña.
- No existe `src/data/animacion.json`: los factores de suavizado están en `Vehiculo.ts` y `Camara.ts` (candidatos a mover a JSON si se quiere ajustar sin tocar código).
