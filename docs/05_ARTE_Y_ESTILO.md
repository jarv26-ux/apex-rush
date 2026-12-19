# 05 · Arte y estilo

> **Estado: implementado (12 vehículos con GLB propios de Blender; clima día/noche/lluvia, cabina 1.ª persona; ruedas lathe, pintura a dos tonos y libreas 0.4.0)** · Responsable: @arte · Fuente: `00_VISION.md` · Actualizado: 2026-12-18

## 1. Declaración de estilo
Arcade de carreras luminoso y saturado, con atardecer de neón, siluetas limpias y lectura inmediata a alta velocidad. Los 12 vehículos tienen carrocería GLB propia modelada en Blender con volúmenes suavizados (loft de secciones), pintura PBR con barniz y ruedas de neumático redondeado y llanta de 10 radios; el entorno sigue siendo procedural y estilizado (skyline de edificios, pinos y rocas low-poly), sin texturas fotorrealistas externas. El contraste entre asfalto oscuro, bordillos rojos/blancos y cielo cálido guía la conducción sin necesidad de minimapa. El ciclo día/noche y la lluvia añaden dos lecturas extra: noche azulada con farolas, ventanas, faros y luz de cabina; lluvia con asfalto brillante, gotas en el cristal, rocío tras las ruedas y niebla más cerrada.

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
| Vehículos (9 autos de calle, GLB) | Lamborghini `#ff3b30`/`#16181f` · Mustang `#2f6bff`/`#f2f4f8` · Mercedes `#c8ccd6`/`#101114` · Skyline `#1f5fd6`/`#d9dee8` · Supra `#ff7a00`/`#16181f` · Porsche 911 `#f2f4f8`/`#e0202a` · BMW M3 `#b8bfca`/`#1f4fd1` · RX-7 `#ffd21a`/`#16181f` · Viper `#1b3fd8`/`#f2f4f8` | Carrocería y librea GLB repintada por categoría | — |
| Vehículos (3 especiales, GLB) | F1 `#00d9ff`/`#0b1020` · NASCAR `#ffb300`/`#1b2a6b` · MotoGP `#7cff3a`/`#101114` | Carrocería y librea GLB propias | — |
| Rivales | `#00e676`, `#ff4081`, `#7c4dff`, `#00b0ff`, `#ff6d00` | Colores de los 5 rivales | — |
| Cielo noche | Cenit `#050a18` → `#0d1a36` → resplandor urbano `#27324d`; luna/farolas cálidas `#ffd27a` | Domo nocturno (`crearTexturaCieloNoche`) | — |
| Lluvia | `#9fc4ff` / `#cfe3ff` (estelas), niebla `#6f7f9a` | Partículas y rocío tras ruedas | — |
| Farolas / balizas | Lámpara `#ffcf7a` (emisiva), baliza roja `#ff3344` | Farolas laterales y cimas de torres | — |
| Charco de luz | `#ffb85c` cálido con alfa | Manchas de luz de farola en el asfalto (`matLuzSuelo`, aditivo) | — |
| Chispas | `#fff2b0` → `#ff9a2e` | Impactos y caída de moto | — |
| Cabina | Panel `#0a1424`, texto cian `#6ff2ff` y borde ámbar `#ffb300` (nitro) | Panel digital y pantalla central | — |
| Carenado MotoGP | Base `#7cff3a`/`#101114` con franjas cian `#39d5ff` y cúpula `#bfe6ff` | Detalle de carenado lateral, frontal y cúpula | — |

## 4. Silueta y legibilidad
- **Lamborghini Huracán STO:** superauto bajo y ancho con capó en cuña, cabina retrasada, branquias laterales, alerón alto y ruedas de llanta de 10 radios (GLB).
- **Mustang Dark Horse:** cupé musculoso de capó abombado, parrilla ancha, branquias, escapes dobles y alerón bajo (GLB).
- **Mercedes-AMG GT 63:** GT de capó largo y perfil fluido con parrilla de láminas y cristales oscuros (GLB).
- **Skyline GT-R R34, Supra MK4, Porsche 911 GT3 RS, BMW M3 GTR E46, RX-7 FD y Viper GTS:** GLB propios con carrocería suavizada por loft, cabina de cristal, huecos de rueda, faros/pilotos y rasgos diferenciados (alerón alto o bajo, branquias, capó, parrilla, pilotos redondos o en barra) en el color de su categoría.
- **F1:** monoplaza con monocasco y morro en cuña, pontones con tomas de radiador, cockpit abierto con casco y halo, airbox con toma y aleta dorsal, alerón delantero y trasero multi-elemento con flap DRS y endplates, suspensiones de brazos, discos/pinzas, retrovisores y luz de lluvia trasera (GLB).
- **NASCAR:** stock car con carrocería loft, cabina con techo pintado, splitter, parrilla de barras, faros y pilotos, branquias, escapes laterales, spoiler trasero con aletas y panel del número de carreras sobre el techo (GLB + panel procedural en Babylon).
- **MotoGP:** moto deportiva tipo "ninja" con carenado en cuña, quilla negra, branquias, winglets dobles, faros LED, cúpula curva, depósito, cola, escape lateral, horquilla invertida dorada, basculante, amortiguador con muelle dorado, cadena/corona, discos/pinzas y piloto en cuero con casco, visor y alerón; inclinación completa en curva (hasta 0,52 rad) y caída (GLB).
- **Ruedas:** neumático deportivo torneado con `CreateLathe` (banda de rodadura plana, hombros redondeados y flancos bajos, llanta de 72 % del radio), barril interior oscuro recogido para que se vean los radios, llanta de aleación clara de 10 radios en 5 paletas en «V» que sobresalen del barril, buje, 5 pernos por cara, tapa central y aros exteriores; 2 mallas fusionadas por rueda (goma y llanta) creadas en Babylon para girar y dirigir.
- **Luces de vehículo:** los materiales `Faro` y `Piloto` del GLB se sustituyen por los emisivos dinámicos del juego: faros blancos que se encienden de noche o con lluvia y luz de freno roja que aumenta al frenar/desacelerar.
- **Rivales:** se repintan `Carroceria` y `Secundario` con el color propio de cada rival (pintura a dos tonos con barniz y metalizado bajo); en NASCAR cada rival conserva además su número sobre el techo.
- **Libreas y calcomanías (0.5.0):** cada GLB lleva una malla propia `Calcos` (una por vehículo) con las calcomanías conformes a la carrocería y UV a un atlas de 1024×1024 que el juego pinta por instancia (`AtlasLibrea.ts` + `aplicarLibreaGLB`): número grande en puertas (autos), pontones (F1), costado del carenado (MotoGP) y techo/cubierta, más bandas de patrocinador y sellos de capó, maletero y cola. Los textos son genéricos y alusivos a cada categoría (`src/data/libreas.json`: APEX, NITRO, TURBO, GP, VELOCIDAD, RUSH y alias como TORO, POTRO, PISTA, ROTOR, COBRA, OVALO, PODIO, MOTO…), sin logotipos registrados; los rivales reciben su propia librea con número y colores.
- **Escala:** autos de calle ~4,4–4,8 m de largo y 1,16–1,38 m de alto; F1 ~4,7 m × 0,95 m; NASCAR ~4,9 m × 1,25 m; moto ~2,05 m × ~1,4 m con piloto; ruedas de radio 0,34–0,44 m.
- **Cabina 1.ª persona (auto):** salpicadero, moldura, capucha, pantalla central, rejillas, volante con columna que gira con la dirección, panel digital y cristal con gotas; fondo oscuro que no deja ver el modelo propio (oculto al entrar en cabina).
- **Cabina 1.ª persona (moto):** cúpula trapezoidal con brillos y gotas, base de cúpula, carenado frontal, marcador, franjas cian, manillar/puños y panel digital.
- **Móvil:** en vertical el FOV sube a 1,02 rad; el HUD se estrecha en vertical para no tapar el botón de pausa; botones táctiles ≥ 48 px CSS.

## 5. Especificaciones técnicas
- **3D:** 12 carrocerías GLB propias generadas con Blender 5.3 (`public/assets/modelos/*.glb`, 6,05 MB en total; ver `ASSETS_LICENCIAS.md`) y respaldo procedural en `ModelosAutos.ts`/`ModeloMotoGP.ts`. El entorno, la cabina 1.ª persona (33 mallas en auto / 40 en moto), el clima y los VFX son procedurales con `MeshBuilder`. Sin huesos ni animación esqueletal: ruedas, inclinación, cabeceo, volante y llamas se animan por código.
- **Materiales:** pintura PBR con clearcoat (los GLB se repintan por vehículo con los colores pasados a espacio lineal), cristales y llantas PBR, y `EquiRectangularCubeTexture` procedural como entorno de reflejos. `StandardMaterial` con `DynamicTexture` procedurales para asfalto, bordillos, meta, cielo (atardecer y noche), ventanas, humo, chispas, rocío, lluvia, cristal, gotas, panel digital, luz de suelo, número NASCAR y cartel de salida; emisivos para neón, luces de vehículos, farolas y balizas. Sin HDR externo.
- **Presupuesto de mallas:** cada vehículo GLB ocupa 23–26 mallas hijas (carrocería + 8 mallas de ruedas + 2 llamas de nitro); 6 vehículos en pista ≈ 140–156 mallas. Los detalles del entorno se fusionan por grupos (skyline, farolas, vallas) y las partículas de lluvia/rocío/chispas se añaden como sistemas acotados.
- **Antialias:** FXAA en calidad `medio`; MSAA 4× del pipeline solo en `alto` para no bajar de 60 FPS en GPU integrada (ver `09_VFX_SHADERS.md` y `10_OPTIMIZACION.md`).
- **2D:** toda la interfaz es `@babylonjs/gui` (texto y rectángulos redondeados); sin sprites externos. Favicon SVG embebido como data URI.

## 6. Orden de producción
| Prioridad | Asset | Tipo | Estado |
|---|---|---|---|
| 1 | Circuito (asfalto, bordillos, meta) | Malla + texturas procedurales | Hecho |
| 2 | Catálogo de 12 vehículos (9 autos de calle, F1, NASCAR, MotoGP) y rivales | 12 GLB propios de Blender + respaldo procedural | Hecho (0.3.0) |
| 3 | Entorno (cielo día/noche, luces, sombras, puerta, gradas, skyline, vegetación) | Mallas + texturas procedurales | Hecho |
| 4 | Detalles de entorno: skyline nocturno, farolas, balizas, vallas y charcos de luz | Mallas fusionadas + texturas procedurales | Hecho |
| 5 | Clima: ciclo día/noche, lluvia, niebla y asfalto mojado | Luces + partículas + texturas | Hecho |
| 6 | Cabina 1.ª persona (auto y moto), panel digital y volante | Mallas + texturas procedurales | Hecho |
| 7 | Menú con expositor, anillo de neón y `GlowLayer` | Escena 3D | Hecho |
| 8 | HUD, controles táctiles y botones CÁM/NOCHE/LLUVIA | GUI Babylon | Hecho |
| 9 | Humo, llamas, rocío, chispas, sacudida y caída de moto | Partículas + cámara + física | Hecho |
| 10 | GLB para los 6 deportivos, F1, NASCAR y MotoGP; ruedas de 10 radios | Blender + Babylon | Hecho (0.3.0) |

## 7. Prompts de concept art
- **Menú (key art):** "Arcade racing game main menu, low sleek hypercar on a glowing circular neon platform, sunset gradient sky from deep blue to orange, silhouetted city skyline with lit windows, bold yellow title APEX RUSH, saturated colors, stylized 3D render, wide shot".
- **Carrera (atardecer):** "Third-person arcade racing view, stylized low-poly race car drifting on a dark asphalt circuit with red and white curbs, white tire smoke, nitro flames, blurred green pines and neon grandstands, orange sunset sky, bloom, vibrant and fast, mobile-friendly composition".
- **Vehículos:** doce concepts separados — "low wide red supercar", "blue muscle car", "silver grand tourer", "blue retro skyline coupe", "orange supra-style tuner", "white Porsche-style track coupe with red accents", "silver BMW-style coupe with blue stripes", "yellow rotary coupe", "blue Viper-style roadster", "cyan open-wheel formula car", "yellow and blue stock car", "green sport motorcycle with leaning rider and cian stripes" — same stylized low-poly arcade aesthetic, transparent background.
- **Cabina 1.ª persona:** "first-person arcade racing cockpit view over a dark dashboard with glowing cyan digital speedometer, amber nitro bar, steering wheel and raindrops on windshield at night, neon city lights outside, stylized 3D, wide angle" (y variante moto: "over motorcycle front fairing and tinted windscreen with raindrops, digital dash, handlebars, leaning through a wet neon corner").
- **Noche y lluvia:** "rainy night arcade race circuit, dark blue sky with city glow, lit street lamps and warm puddle reflections on wet asphalt, light rain streaks, rims of light on car taillights, stylized low-poly, bloom, high contrast, mobile-friendly".
