# 00 · Visión del juego

> **Estado: vigente (MVP implementado, pendiente confirmación del usuario)** · Responsable: @director · Actualizado: 2026-12-15
> Este documento manda. Si algo no está aquí, el Director pregunta al usuario.

## Identidad
| Campo | Valor |
|---|---|
| Título | **APEX RUSH** |
| Género / subgénero | Carreras arcade 3D |
| Referencias (2–3) | Forza Horizon (categorías y ambiente de festival), Top Gear (desafío y conducción), Asphalt 8 (espectáculo arcade y nitro) |
| Tono | Arcade, rápido, luminoso y accesible; atardecer saturado con neón |

## Producción
| Campo | Valor |
|---|---|
| **Dimensión** | 3D |
| **Cámara** | Persecución trasera en carrera; orbital con expositor giratorio en el menú |
| Motor y stack | Babylon.js 9.40 + TypeScript 7 + Vite 8 |
| Plataformas | Navegador: PC Windows (teclado) y móvil (táctil, vertical y horizontal). Android con Capacitor al final |
| Estilo visual | Arcade estilizado con carrocerías GLB de Blender, geometría procedural, pintura PBR, reflejos de atardecer, sombras y bloom |
| Modo | 1 jugador: carrera y mixto contra 5 rivales con IA; prueba de derrape en solitario |
| Duración objetivo | Carrera de 3 vueltas (~1–2 min) o derrape de 90 s; rejugable por vehículo, modo y récords |
| Público / rating | Todo público; sin violencia, sangre ni compras |
| Física | Arcade cinemática propia en TypeScript, sin `@babylonjs/havok` (D-008) |
| Vehículos | Lamborghini Huracán STO, Ford Mustang Dark Horse, Mercedes-AMG GT 63, Fórmula 1, NASCAR Cup y Ducati Desmosedici GP (MotoGP) |

## Pilares de diseño (máximo 3)
1. **Velocidad inmediata:** elegir modo y vehículo, y correr; controles simples (acelerar, frenar, girar, derrapar y nitro).
2. **Espectáculo arcade:** atardecer con neón, pintura PBR con reflejos, sombras, bloom, humo de derrape, llamas de nitro y cámara viva.
3. **Rejugabilidad por modos, vehículos y récords:** seis vehículos con carácter distinto, mejor vuelta en carrera/mixto y mejor puntuación en derrape.

## Alcance del MVP
- **Incluye:** menú 3D con expositor, 6 vehículos y selector de modo (carrera, derrape y mixto); circuito cerrado "Circuito Apex"; 5 rivales IA; cuenta atrás 3-2-1-¡YA!; 3 vueltas o 90 s de derrape; HUD (puesto, vuelta, puntos, multiplicador, combo, velocidad, tiempo y nitro); nitro; derrape con humo; pausa; fin de partida con posición/puntos, récord y récords de derrape; guardado local; audio procedural y controles táctiles en móvil.
- **No incluye:** multijugador online, campaña ni narrativa, cinemáticas, más circuitos, tienda/economía, empaquetado Android (diferido a release) ni assets descargados.

## Restricciones
- Sin assets de pago ni descargados: geometría procedural y modelos GLB propios generados con Blender (`tools/blender/`).
- Navegador (PC y móvil) con rendimiento aceptable; Android con Capacitor al final.
- Imports siempre desde la raíz de `@babylonjs/core` y `@babylonjs/gui` (D-003, D-007).
- Datos ajustables en JSON (`src/data`) y textos en `src/i18n`.

## Criterios de éxito
- Los seis vehículos (Lamborghini, Mustang, Mercedes-AMG, F1, NASCAR y MotoGP) y los tres modos son jugables y se sienten distintos.
- `npx tsc --noEmit`, `npm run build` y `npx vitest run` (51 pruebas) pasan sin errores.
- Pruebas de humo en navegador real y capturas de los tres modos con GPU Intel UHD 630 (~60 FPS), sin errores de consola.
- Controles táctiles cómodos (≥ 44 px CSS; mínimo medido 48 px) y sin solapamientos en vertical 390×844 y horizontal 844×390.

## Aprobación
- [x] Requisitos tomados del pedido del usuario ("juego de carros… Forza Horizon… Top Gear… Asphalt 8… NASCAR, F1, MotoGP… celular y Windows").
- [ ] Confirmación final del usuario tras probar el MVP.
