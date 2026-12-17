# 08 · Animación

> **Estado: implementado por código (sin esqueletos ni glTF)** · Responsable: @animacion · Fuente: `01_MECANICAS.md`, `05_ARTE_Y_ESTILO.md` · Actualizado: 2026-12-17
> Implementación: `src/systems/Vehiculo.ts`, `src/systems/Camara.ts`, `src/systems/Carrera.ts`, `src/vfx/CabinaPrimeraPersona.ts`, `src/vfx/PanelDigital.ts` · Sin `src/data/animacion.json`

## 1. Lista de animaciones
| Elemento | Animación | Duración | Loop | Velocidad | Nota |
|---|---|---|---|---|---|
| Ruedas | Giro proporcional al avance | Continuo | Sí | `ángulo += velocidad·dt / radio` | Ruedas traseras y delanteras |
| Ruedas delanteras | Pivote de dirección | Continuo | No | Directo: `estado.giro · 0,4` rad | Solo coches; la moto usa inclinación |
| Carrocería / moto | Inclinación lateral (`rotation.z`) | Continuo | No | Suavizado `1 − exp(−8·dt)`; objetivo `giro · inclinacionMax · signo · velFactor` | Coches vuelcan hacia fuera (+), la moto se tumba hacia dentro (−) hasta 0,52 rad; se anula durante la caída |
| Carrocería / moto | Cabeceo (`rotation.x`) | Continuo | No | Objetivo `clamp(−aceleración·0,0035, −0,055, 0,065)` | Morro arriba al acelerar, abajo al frenar; se multiplica por `(1 − caido)` |
| Luces de freno | Intensidad emisiva trasera | Continuo | No | `frenando = frenando || aceleración < −1,5`; suavizado exponencial | Faros y luz de freno base se encienden con noche o lluvia (`Clima`) |
| Llamas de nitro | Parpadeo de escala | Continuo mientras hay nitro | No | Aleatorio por frame: largo 0,75–1,4; ancho 0,85–1,1 | Se habilitan/deshabilitan con `estado.nitro` |
| Volante de cabina | Giro del volante (`rotation.z`) | Continuo en cabina de auto | No | Objetivo `−clamp(giro,−1,1) · 1,15`; suavizado `1 − exp(−12·dt)` | `CabinaPrimeraPersona.actualizar` |
| Roll de cabina en moto | Inclinación de la vista (`roll`) | Continuo en cabina de moto | No | `−giro · 0,24`; al caer, `0,78 rad` | Acompaña la inclinación de la moto |
| Gotas en cristal | Escurrimiento vertical (`vOffset`) | Continuo con lluvia > 0,02 | Sí | `arrastre = 0,02 + min(0,22, |velocidad| · 0,011)`, alfa `lluvia · 0,8` (auto) / `0,62` (moto) | Se congela sin lluvia (alfa 0) |
| Panel digital | Redibujo de velocidad/rpm/nitro | ~12 Hz si cambia el valor | No | `relojPanel ≥ 0,08 s` y cambio de km/h o estado de nitro | Borde cian normal, ámbar con nitro |
| Caída de moto | Vuelco (`rotation.z → 0,95`), giro de rumbo `+0,35 rad` y frenada | 1,5 s | No | Interpolación hacia la pose de caído; `velocidad` decae `exp(−1,15·dt)` | Sin control; humo/chispas activas; `caida` 1,5 → 0 |
| Invulnerabilidad | Parpadeo del modelo propio | 1,5 s tras la caída | Sí | `visible = floor(reloj · 14) % 2 === 0` | Solo si `estado.invulnerable && !cayendo`; se restaura al salir |
| Expositor del menú | Rotación orbital | Continuo | Sí | Rotación lenta de la cámara/grupo | En `MenuScene` |
| Cámara de carrera | Seguimiento, FOV y sacudida | Continuo | No | Suavizados exponenciales + decaimiento de sacudida en 0,25 s | `CamaraPersecucion` y `CamaraPrimeraPersona` |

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
- **Subestado de caída (moto):** dentro de `corriendo`, un choque con `fuerza ≥ 0,3` (muro) o `≥ 0,55` (rival) entra en `cayendo` (`estado.caida > 0`) durante 1,5 s con entrada neutra, sin nitro y con humo/chispas; al agotarse pasa a `invulnerable` 1,5 s más (parpadeo, sin choques con muro/rivales) y vuelve a `normal`. No se encadenan caídas: el segundo choque observado al mantener W contra el muro tras recuperarse es el comportamiento esperado.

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
- **Rocío de lluvia** tras las ruedas mientras llueve y el vehículo rueda; **chispas** en el punto de impacto y durante la caída de la moto.
- **Caída de moto** con vuelco, frenada, giro de rumbo, humo/chispas, «¡CAÍDA!» en HUD y sacudida; luego parpadeo de invulnerabilidad a 14 Hz.
- **Cabina:** volante que gira, gotas que escurren con la velocidad, panel digital que cambia a ámbar con nitro y roll de la moto al tumbar/caer.
- **Cámara:** FOV que se abre con la velocidad y el nitro; sacudidas en salida, choque, nitro, fuera de pista, caída y meta. En cabina el FOV base es 0,78 horizontal / 0,95 vertical y se abre con velocidad y nitro.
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
| Ocultar vehículo en cabina | `VehiculoVisual.establecerOculto(oculto)` | Implementado |
| Cabina 1.ª persona | `CabinaPrimeraPersona.actualizar(dt, camara, datos)` / `establecerVisible(visible)` / `dispose()` | Implementado |
| Panel digital | `PanelDigital.dibujar(velocidadMs, nitro)` / `dispose()` | Implementado |
| Cámara de cabina | `CamaraPrimeraPersona.actualizar(dt, foco, giro, caido)` | Implementado |
| Rotación del expositor | `MenuScene.actualizar()` (rotación del modelo) | Implementado |

## 7. Blending
- No hay grupos de animación glTF ni mezclas por pesos; las transiciones se hacen con interpolación exponencial (`1 − exp(−k·dt)`), estable a cualquier FPS.
- Los giros de ruedas, la inclinación y el volante usan `dt` limitado a 50 ms para evitar saltos tras pausas o cambios de pestaña.
- No existe `src/data/animacion.json`: los factores de suavizado están en `Vehiculo.ts` y `Camara.ts` (candidatos a mover a JSON si se quiere ajustar sin tocar código).
