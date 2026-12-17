# 05 · Arte y estilo

> **Estado: implementado (100 % procedural; 12 vehículos, clima día/noche/lluvia, cabina 1.ª persona)** · Responsable: @arte · Fuente: `00_VISION.md` · Actualizado: 2026-12-17

## 1. Declaración de estilo
Arcade de carreras luminoso y saturado, con atardecer de neón, siluetas limpias y lectura inmediata a alta velocidad. La geometría es procedural y estilizada (vehículos de volúmenes claros, skyline de edificios, pinos y rocas low-poly), sin texturas fotorrealistas externas. El contraste entre asfalto oscuro, bordillos rojos/blancos y cielo cálido guía la conducción sin necesidad de minimapa. El ciclo día/noche y la lluvia añaden dos lecturas extra: noche azulada con farolas, ventanas, faros y luz de cabina; lluvia con asfalto brillante, gotas en el cristal, rocío tras las ruedas y niebla más cerrada.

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
| Vehículos (3 GLB) | Lamborghini `#ff3b30`/`#16181f` · Mustang `#2f6bff`/`#f2f4f8` · Mercedes `#c8ccd6`/`#101114` | Carrocería y librea GLB | — |
| Vehículos (6 procedurales) | Skyline `#1f5fd6`/`#d9dee8` · Supra `#ff7a00`/`#16181f` · Porsche 911 `#f2f4f8`/`#e0202a` · BMW M3 `#b8bfca`/`#1f4fd1` · RX-7 `#ffd21a`/`#16181f` · Viper `#1b3fd8`/`#f2f4f8` | Carrocería procedural (base hipercar) y librea propia | — |
| Vehículos (3 especiales) | F1 `#00d9ff`/`#0b1020` · NASCAR `#ffb300`/`#1b2a6b` · MotoGP `#7cff3a`/`#101114` | Carrocería y librea procedural | — |
| Rivales | `#00e676`, `#ff4081`, `#7c4dff`, `#00b0ff`, `#ff6d00` | Colores de los 5 rivales | — |
| Cielo noche | Cenit `#050a18` → `#0d1a36` → resplandor urbano `#27324d`; luna/farolas cálidas `#ffd27a` | Domo nocturno (`crearTexturaCieloNoche`) | — |
| Lluvia | `#9fc4ff` / `#cfe3ff` (estelas), niebla `#6f7f9a` | Partículas y rocío tras ruedas | — |
| Farolas / balizas | Lámpara `#ffcf7a` (emisiva), baliza roja `#ff3344` | Farolas laterales y cimas de torres | — |
| Charco de luz | `#ffb85c` cálido con alfa | Manchas de luz de farola en el asfalto (`matLuzSuelo`, aditivo) | — |
| Chispas | `#fff2b0` → `#ff9a2e` | Impactos y caída de moto | — |
| Cabina | Panel `#0a1424`, texto cian `#6ff2ff` y borde ámbar `#ffb300` (nitro) | Panel digital y pantalla central | — |
| Carenado MotoGP | Base `#7cff3a`/`#101114` con franjas cian `#39d5ff` y cúpula `#bfe6ff` | Detalle de carenado lateral, frontal y cúpula | — |

## 4. Silueta y legibilidad
- **Lamborghini Huracán STO:** cuña baja y ancha, cabina retrasada, alerón trasero y color rojo dominante (GLB).
- **Mustang Dark Horse:** cupé musculoso azul con alerón y franjas laterales (GLB).
- **Mercedes-AMG GT 63:** GT de capó largo en plata/blanco con cristales oscuros (GLB).
- **Deportivos procedurales:** Skyline GT-R R34, Supra MK4, Porsche 911 GT3 RS, BMW M3 GTR E46, RX-7 FD y Viper GTS usan la carrocería procedural de superauto (branquias, difusor, alerón y faros/pilotos emisivos) con librea y colores propios de cada categoría; mismo lenguaje low-poly que F1/NASCAR.
- **F1:** monoplaza muy bajo con alerón delantero y trasero anchos, ruedas expuestas y librea cian.
- **NASCAR:** stock car alto y robusto, parrilla delantera, franjas y librea amarilla/azul.
- **MotoGP:** moto estrecha con piloto inclinado, carenado lateral y frontal, colín, cúpula con brillos, franjas cian y ruedas finas; inclinación visible (hasta 0,52 rad).
- **Luces de vehículo:** faros delanteros emisivos, luz de freno trasera que aumenta al frenar/desacelerar y se encienden de noche o con lluvia; los rivales conservan su silueta y color propio.
- **Rivales:** librea en su color propio con número y casco visible; se distinguen por color a distancia media.
- **Escala:** vehículos de ~1,2–2 m de alto (moto ~1,5 m con piloto) y ~3,8–4,8 m de largo; ruedas de radio ~0,35–0,45 m.
- **Cabina 1.ª persona (auto):** salpicadero, moldura, capucha, pantalla central, rejillas, volante con columna que gira con la dirección, panel digital y cristal con gotas; fondo oscuro que no deja ver el modelo propio (oculto al entrar en cabina).
- **Cabina 1.ª persona (moto):** cúpula trapezoidal con brillos y gotas, base de cúpula, carenado frontal, marcador, franjas cian, manillar/puños y panel digital.
- **Móvil:** en vertical el FOV sube a 1,02 rad; el HUD se estrecha en vertical para no tapar el botón de pausa; botones táctiles ≥ 48 px CSS.

## 5. Especificaciones técnicas
- **3D:** carrocerías GLB propias de Blender para Lamborghini, Mustang y Mercedes (`public/assets/modelos/`, ~411 KB), seis deportivos procedurales adicionales y mallas procedurales con `MeshBuilder` para F1, NASCAR, MotoGP, rivales, cabina 1.ª persona (33 mallas en auto / 40 en moto), entorno, skyline nocturno, farolas, vallas y ciclo día/noche. Sin huesos ni animación esqueletal: ruedas, inclinación, cabeceo, volante y llamas se animan por código.
- **Materiales:** pintura PBR con clearcoat, cristales y llantas PBR, y `EquiRectangularCubeTexture` procedural como entorno de reflejos. `StandardMaterial` con `DynamicTexture` procedurales para asfalto, bordillos, meta, cielo (atardecer y noche), ventanas, humo, chispas, rocío, lluvia, cristal, gotas, panel digital, luz de suelo y cartel de salida; emisivos para neón, luces de vehículos, farolas y balizas. Sin HDR externo.
- **Presupuesto de mallas:** ~245 mallas activas en carrera móvil (medido en horizontal 844×390) antes de detalles; los detalles del entorno se fusionan por grupos (skyline, farolas, vallas) y las partículas de lluvia/rocío/chispas se añaden como sistemas acotados; sin límite de triángulos medido todavía (anotado en `PENDIENTES.md`).
- **2D:** toda la interfaz es `@babylonjs/gui` (texto y rectángulos redondeados); sin sprites externos. Favicon SVG embebido como data URI.

## 6. Orden de producción
| Prioridad | Asset | Tipo | Estado |
|---|---|---|---|
| 1 | Circuito (asfalto, bordillos, meta) | Malla + texturas procedurales | Hecho |
| 2 | Catálogo de 12 vehículos (9 autos de calle, F1, NASCAR, MotoGP) y rivales | 3 GLB de Blender + mallas procedurales | Hecho |
| 3 | Entorno (cielo día/noche, luces, sombras, puerta, gradas, skyline, vegetación) | Mallas + texturas procedurales | Hecho |
| 4 | Detalles de entorno: skyline nocturno, farolas, balizas, vallas y charcos de luz | Mallas fusionadas + texturas procedurales | Hecho |
| 5 | Clima: ciclo día/noche, lluvia, niebla y asfalto mojado | Luces + partículas + texturas | Hecho |
| 6 | Cabina 1.ª persona (auto y moto), panel digital y volante | Mallas + texturas procedurales | Hecho |
| 7 | Menú con expositor, anillo de neón y `GlowLayer` | Escena 3D | Hecho |
| 8 | HUD, controles táctiles y botones CÁM/NOCHE/LLUVIA | GUI Babylon | Hecho |
| 9 | Humo, llamas, rocío, chispas, sacudida y caída de moto | Partículas + cámara + física | Hecho |
| 10 | Ampliar GLB a los 6 deportivos procedurales, F1, NASCAR y MotoGP | Blender | Pendiente / opcional |

## 7. Prompts de concept art
- **Menú (key art):** "Arcade racing game main menu, low sleek hypercar on a glowing circular neon platform, sunset gradient sky from deep blue to orange, silhouetted city skyline with lit windows, bold yellow title APEX RUSH, saturated colors, stylized 3D render, wide shot".
- **Carrera (atardecer):** "Third-person arcade racing view, stylized low-poly race car drifting on a dark asphalt circuit with red and white curbs, white tire smoke, nitro flames, blurred green pines and neon grandstands, orange sunset sky, bloom, vibrant and fast, mobile-friendly composition".
- **Vehículos:** doce concepts separados — "low wide red supercar", "blue muscle car", "silver grand tourer", "blue retro skyline coupe", "orange supra-style tuner", "white Porsche-style track coupe with red accents", "silver BMW-style coupe with blue stripes", "yellow rotary coupe", "blue Viper-style roadster", "cyan open-wheel formula car", "yellow and blue stock car", "green sport motorcycle with leaning rider and cian stripes" — same stylized low-poly arcade aesthetic, transparent background.
- **Cabina 1.ª persona:** "first-person arcade racing cockpit view over a dark dashboard with glowing cyan digital speedometer, amber nitro bar, steering wheel and raindrops on windshield at night, neon city lights outside, stylized 3D, wide angle" (y variante moto: "over motorcycle front fairing and tinted windscreen with raindrops, digital dash, handlebars, leaning through a wet neon corner").
- **Noche y lluvia:** "rainy night arcade race circuit, dark blue sky with city glow, lit street lamps and warm puddle reflections on wet asphalt, light rain streaks, rims of light on car taillights, stylized low-poly, bloom, high contrast, mobile-friendly".
