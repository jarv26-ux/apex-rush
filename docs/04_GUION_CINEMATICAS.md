# 04 · Guion y cinemáticas

> **Estado: no aplica en el MVP** · Responsables: @guionista y @cinematografia · Actualizado: 2026-12-15
> Fuente: `03_NARRATIVA.md`

El MVP de APEX RUSH no incluye cinemáticas, tráiler narrativo ni diálogos. No hay `src/cinematics/CutsceneManager` ni `src/data/secuencias.json`.

## 1. Lista de cinemáticas
| ID | Escena | Función narrativa | Duración | Momento |
|---|---|---|---|---|
| — | — | No hay cinemáticas en el MVP | — | — |

## 2. Guiones
No hay guiones. La presentación de cada carrera se limita a la cuenta atrás 3-2-1-¡YA! del HUD, ejecutada por `RaceScene` sin cámaras adicionales.

## 3. Diálogos cortos (barks)
| ID | Momento | Personaje | Texto |
|---|---|---|---|
| — | — | — | Sin barks; solo avisos de sistema en `src/i18n/es.json` (vuelta rápida, récord, última vuelta, meta, fuera de pista) |

## 4. Tráiler
No hay tráiler. El menú 3D con el expositor giratorio y la cámara de persecución de la carrera pueden usarse como material de muestra, pero no existe una secuencia de tráiler implementada.

## Planos y cámara
### Cámaras implementadas
| Momento | Cámara | Encuadre / movimiento | Notas |
|---|---|---|---|
| Menú | `ArcRotateCamera` orbital sobre el expositor | Orbita lentamente alrededor del vehículo elegido; luces de estudio, anillo de neón y `GlowLayer` | El vehículo cambia al cambiar de categoría |
| Cuenta atrás y carrera | `CamaraPersecucion` (`FreeCamera`) | Tercera persona detrás del vehículo; suavizado de posición (7,5/s) y mirada (11/s); distancia 7,4 + vel·1,2; altura 3,0 + vel·0,35; FOV 0,86 horizontal / 1,02 vertical + vel·0,15 + nitro·0,1 | Sacudidas breves en salida, choque, nitro, fuera de pista y meta |
| Fin de carrera | `CamaraPersecucion` congelada | Última posición tras cruzar la meta | Overlay de fin sobre la escena congelada |

### CutsceneManager
No implementado. Si se añade en el futuro: secuencias JSON con pasos de cámara, `letterbox`, `fadeIn`/`fadeOut` y `slowMotion`; ver `PENDIENTES.md`.
