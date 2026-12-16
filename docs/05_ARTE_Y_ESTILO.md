# 05 · Arte y estilo

> **Estado: implementado (100 % procedural)** · Responsable: @arte · Fuente: `00_VISION.md` · Actualizado: 2026-12-15

## 1. Declaración de estilo
Arcade de carreras luminoso y saturado, con atardecer de neón, siluetas limpias y lectura inmediata a alta velocidad. La geometría es procedural y estilizada (vehículos de volúmenes claros, skyline de edificios, pinos y rocas low-poly), sin texturas fotorrealistas externas. El contraste entre asfalto oscuro, bordillos rojos/blancos y cielo cálido guía la conducción sin necesidad de minimapa.

## 2. Referencias
| Referencia | Tipo | Qué se toma | Qué NO se copia |
|---|---|---|---|
| Forza Horizon | Videojuego | Ambiente de festival, variedad de categorías, atardecer | Marcas, vehículos con licencia, mapas |
| Top Gear | Programa | Espíritu de desafío y conducción accesible | Presentadores, marcas, pruebas concretas |
| Asphalt 8 | Videojuego | Velocidad arcade, nitro, espectáculo visual | Assets, pistas ni interfaz |

## 3. Paleta
| Nombre | HEX | Uso | Prohibido en |
|---|---|---|---|
| Asfalto | `#343943` | Base procedural de la pista | Cielo, UI |
| Bordillo rojo | `#e63946` | Bordillos alternos | Textos |
| Bordillo claro | `#f7f4ef` | Bordillos y líneas | — |
| Meta claro / oscuro | `#f5f6f8` / `#12141a` | Línea de meta a cuadros | — |
| Cielo cenit | `#071335` | Parte alta del domo | Pista |
| Cielo azul | `#0f3a8c` → `#3f7be0` | Gradiente medio | — |
| Cielo resplandor | `#ff8a4c` → `#ffb066` → `#ffd089` | Horizonte de atardecer | — |
| Cielo inferior | `#3a2a44` | Bajo el horizonte | — |
| Césped | `#215436` | Suelo | — |
| Vegetación | `#1d7a3c`, `#2f9e52`, `#5a3a26` | Copas y troncos | — |
| Rocas | `#707a88` | Rocas | — |
| Edificios | `#1a2033` | Skyline | — |
| Ventanas | `#ffd27a`, `#9fe8ff`, `#2b3550` | Luces de edificios | — |
| Acento UI | `#ffd23f` | Título, CORRER, cuenta atrás, récords | — |
| Texto UI | `#f5f8ff` | Texto principal | — |
| Texto suave | `#a9b8d6` | Descripciones y ayudas | — |
| Peligro / éxito | `#ff5a4f` / `#4dff9a` | Aviso fuera de pista / récord | — |
| Panel UI | `rgba(8,12,26,0.76)` | Paneles y overlays | — |
| Botón UI | `rgba(18,27,52,0.92)` | Botones secundarios | — |
| Vehículos | Lamborghini `#ff3b30`/`#16181f` · Mustang `#2f6bff`/`#f2f4f8` · Mercedes `#c8ccd6`/`#101114` · F1 `#00d9ff`/`#0b1020` · NASCAR `#ffb300`/`#1b2a6b` · MotoGP `#7cff3a`/`#101114` | Carrocería y librea de cada vehículo y acentos del menú | — |
| Rivales | `#00e676`, `#ff4081`, `#7c4dff`, `#00b0ff`, `#ff6d00` | Colores de los 5 rivales | — |

## 4. Silueta y legibilidad
- **Lamborghini Huracán STO:** cuña baja y ancha, cabina retrasada, alerón trasero y color rojo dominante (GLB).
- **Mustang Dark Horse:** cupé musculoso azul con alerón y franjas laterales (GLB).
- **Mercedes-AMG GT 63:** GT de capó largo en plata/blanco con cristales oscuros (GLB).
- **F1:** monoplaza muy bajo con alerón delantero y trasero anchos, ruedas expuestas y librea cian.
- **NASCAR:** stock car alto y robusto, parrilla delantera, franjas y librea amarilla/azul.
- **MotoGP:** moto estrecha con piloto inclinado, carenado verde y ruedas finas; inclinación visible (hasta 0,52 rad).
- **Rivales:** librea en su color propio con número y casco visible; se distinguen por color a distancia media.
- **Escala:** vehículos de ~1,2–2 m de alto (moto ~1,5 m con piloto) y ~3,8–4,8 m de largo; ruedas de radio ~0,35–0,45 m.
- **Móvil:** en vertical el FOV sube a 1,02 rad; el HUD se estrecha en vertical para no tapar el botón de pausa; botones táctiles ≥ 48 px CSS.

## 5. Especificaciones técnicas
- **3D:** carrocerías GLB propias de Blender para Lamborghini, Mustang y Mercedes (`public/assets/modelos/`, ~411 KB) y mallas procedurales con `MeshBuilder` para F1, NASCAR, MotoGP, rivales y entorno. Sin huesos ni animación esqueletal: ruedas, inclinación, cabeceo y llamas se animan por código.
- **Materiales:** pintura PBR con clearcoat, cristales y llantas PBR, y `EquiRectangularCubeTexture` procedural como entorno de reflejos. `StandardMaterial` con `DynamicTexture` procedurales para asfalto, bordillos, meta, cielo, ventanas, humo y cartel de salida; emisivos para neón y luces. Sin HDR externo.
- **Presupuesto de mallas:** ~245 mallas activas en carrera móvil (medido en horizontal 844×390); sin límite de triángulos medido todavía (anotado en `PENDIENTES.md`).
- **2D:** toda la interfaz es `@babylonjs/gui` (texto y rectángulos redondeados); sin sprites externos. Favicon SVG embebido como data URI.

## 6. Orden de producción
| Prioridad | Asset | Tipo | Estado |
|---|---|---|---|
| 1 | Circuito (asfalto, bordillos, meta) | Malla + texturas procedurales | Hecho |
| 2 | Vehículos de las 6 categorías y rivales | GLB de Blender + mallas procedurales | Hecho |
| 3 | Entorno (cielo, luces, sombras, puerta, gradas, skyline, vegetación) | Mallas + texturas procedurales | Hecho |
| 4 | Menú con expositor, anillo de neón y `GlowLayer` | Escena 3D | Hecho |
| 5 | HUD y controles táctiles | GUI Babylon | Hecho |
| 6 | Humo, llamas y sacudida de cámara | Partículas + cámara | Hecho |
| 7 | Ampliar GLB a F1, NASCAR y MotoGP | Blender | Pendiente / opcional |

## 7. Prompts de concept art
- **Menú (key art):** "Arcade racing game main menu, low sleek hypercar on a glowing circular neon platform, sunset gradient sky from deep blue to orange, silhouetted city skyline with lit windows, bold yellow title APEX RUSH, saturated colors, stylized 3D render, wide shot".
- **Carrera (atardecer):** "Third-person arcade racing view, stylized low-poly race car drifting on a dark asphalt circuit with red and white curbs, white tire smoke, nitro flames, blurred green pines and neon grandstands, orange sunset sky, bloom, vibrant and fast, mobile-friendly composition".
- **Vehículos:** six separate vehicle concepts — "low wide red Lamborghini-style supercar", "blue Ford Mustang-style muscle car", "silver Mercedes-AMG-style grand tourer", "cyan open-wheel formula car", "yellow and blue stock car", "green sport motorcycle with leaning rider" — same stylized low-poly arcade aesthetic, transparent background.
