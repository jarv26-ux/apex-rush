# 03 · Narrativa

> **Estado: no aplica en el MVP** · Responsable: @narrativa · Actualizado: 2026-12-15
> Fuente: `00_VISION.md`

El MVP de **APEX RUSH** es un juego de carreras arcade sin campaña, misiones ni diálogos. No hay narrativa ni archivo `src/data/dialogos.json`.

## 1. Premisa
- **Una frase:** un festival de carreras callejero de atardecer donde un piloto desafía a cinco rivales en el Circuito Apex.
- **Conflicto central:** ninguno narrativo; el reto es deportivo (adelantar a 5 rivales y superar el récord personal de cada categoría).
- **Tema:** velocidad, competición y mejora personal.

## 2. Mundo
- Un único circuito cerrado ("Circuito Apex") ambientado en un circuito urbano al atardecer, con puerta de meta luminosa, gradas, skyline de edificios y vegetación alrededor. Sin facciones, historia ni geografía más allá del entorno visual procedural.

## 3. Personajes
| Nombre | Objetivo | Obstáculo | Arco | Voz (3 frases) |
|---|---|---|---|---|
| Jugador (sin nombre) | Ganar las 3 vueltas y batir su récord | 5 rivales IA y las curvas del circuito | Mejora por récords entre carreras | Sin diálogos |
| Vega (7, `#00e676`) | Rival más rápido (ritmo 0,93) | Banda elástica y tráfico | — | Sin diálogos |
| Nitro (12, `#ff4081`) | Segundo rival (0,90) | — | — | Sin diálogos |
| Kira (33, `#7c4dff`) | Tercera rival (0,88) | — | — | Sin diálogos |
| Rex (58, `#00b0ff`) | Cuarto rival (0,86) | — | — | Sin diálogos |
| Nova (91, `#ff6d00`) | Quinto rival (0,84) | — | — | Sin diálogos |

## 4. Misiones
| ID | Título | Objetivo | Conflicto | Recompensa | Depende de |
|---|---|---|---|---|---|
| — | — | No hay misiones ni campaña en el MVP | — | — | — |

## 5. Diálogos ramificados
No hay diálogos. Los únicos textos en carrera son avisos de HUD ("¡VUELTA RÁPIDA!", "¡ÚLTIMA VUELTA!", "¡META!", "¡VUELVE A LA PISTA!") definidos en `src/i18n/es.json`.

## 6. Glosario de nombres propios
| Nombre | Ortografía oficial | Nota |
|---|---|---|
| APEX RUSH | APEX RUSH | Título del juego |
| Circuito Apex | Circuito Apex | Circuito del juego |
| Lamborghini Huracán STO / Ford Mustang Dark Horse / Mercedes-AMG GT 63 / Fórmula 1 / NASCAR / Ducati Desmosedici GP | Tal cual | Vehículos (claves `lamborghini`, `mustang`, `mercedes`, `f1`, `nascar`, `motogp`) |
| Carrera / Derrape / Mixto | Tal cual | Modos (claves `carrera`, `derrape`, `mixto`) |
| Vega, Nitro, Kira, Rex, Nova | Tal cual | Rivales IA en `src/data/rivales.json` |

## 7. Datos en JSON
No existe `src/data/dialogos.json`. Los nombres de rivales están en `src/data/rivales.json` y los textos de interfaz en `src/i18n/es.json`.

## Dudas para el Director
- Si se amplía el alcance con campaña o narrativa, habría que abrir de nuevo este documento y crear `dialogos.json`.
