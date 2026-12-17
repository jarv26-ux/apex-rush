# Assets y licencias

> Responsable: @assets · Todo asset externo debe ser de **licencia libre** (CC0 o equivalente).
> Actualizado: 2026-12-17

## Reglas
1. Sin assets de pago ni con licencia dudosa. Ante la duda: geometría/textura procedural.
2. Cada archivo usado se registra aquí con origen, autor, licencia y fecha.
3. Guardar una copia del texto de la licencia o el enlace permanente cuando sea posible.
4. Los assets procedurales también se anotan (autor: "procedural").
5. Nada de placeholders en un build de release.

## Inventario
| Archivo | Tipo | Origen / URL | Autor | Licencia | Fecha | Notas |
|---|---|---|---|---|---|---|
| `public/assets/modelos/lamborghini.glb` | Modelo 3D (114 200 B) | Generado por `tools/blender/generar_vehiculos.py` con Blender 5.3 headless | Propio (estudio) | CC0-1.0 (propia) | 2026-12-15 | Carrocería genérica de superauto; sin logotipos ni mallas de terceros |
| `public/assets/modelos/mustang.glb` | Modelo 3D (123 460 B) | Generado por `tools/blender/generar_vehiculos.py` con Blender 5.3 headless | Propio (estudio) | CC0-1.0 (propia) | 2026-12-15 | Carrocería genérica de deportivo; sin logotipos ni mallas de terceros |
| `public/assets/modelos/mercedes.glb` | Modelo 3D (173 648 B) | Generado por `tools/blender/generar_vehiculos.py` con Blender 5.3 headless | Propio (estudio) | CC0-1.0 (propia) | 2026-12-15 | Carrocería genérica de cupé; sin logotipos ni mallas de terceros |

- **No hay assets externos descargados**: los tres `.glb` se generan con un script propio a partir de primitivas de Blender, y el resto del juego es procedural (incluidos los 6 deportivos procedurales nuevos, la cabina, el clima y los VFX). Las únicas dependencias son los paquetes npm de `package.json` (Babylon.js Apache-2.0, TypeScript Apache-2.0, Vite MIT, Vitest MIT).
- `index.html` incluye un favicon SVG embebido como `data:image/svg+xml` (letra "A" amarilla `#ffd23f` sobre cuadrado redondeado `#0b1020`), creado para este proyecto; no es un archivo externo.
- Nombres como "APEX RUSH", "Lamborghini Huracán STO", "Ford Mustang Dark Horse", "Mercedes-AMG GT 63", "F1", "NASCAR" y "MotoGP" son referencias descriptivas; no se usan logotipos, marcas registradas ni mallas de vehículos con licencia.
- Blender 5.3 se usa solo como herramienta de autoría (GPL); los archivos exportados son obra propia y no incorporan código GPL.

## Assets procedurales
| Archivo / función | Qué genera | Autor | Notas |
|---|---|---|---|
| `src/graphics/PiezasVehiculo.ts` · `crearMateriales`, `caja`, `cilindro`, `crearRueda`, `crearLlamas` | Materiales PBR (pintura con clearcoat, cristal, llantas), piezas, ruedas con pivote de giro/dirección y conos de llama de nitro | procedural | `MeshBuilder` + `PBRMaterial`/`StandardMaterial` |
| `src/graphics/ModelosGLB.ts` · `cargarModeloVehiculoGLB` | Carga, instancia y repinta las carrocerías GLB; añade ruedas, llamas y altura de foco | procedural (código) | Caché de contenedores por escena y respaldo procedural |
| `src/graphics/Reflejos.ts` · `crearEntornoReflejos` | Panorama equirectangular de atardecer con sol y nubes para los reflejos PBR | procedural | `DynamicTexture`/Canvas 2D + `EquiRectangularCubeTexture` |
| `src/graphics/ModelosAutos.ts` · `construirHipercar`, `construirMustang`, `construirMercedes`, `construirF1`, `construirNascar` | Modelos 3D procedurales de respaldo y de F1/NASCAR | procedural | Volúmenes low-poly con librea por color de categoría/rival |
| `src/graphics/ModeloMotoGP.ts` · `construirMotoGP` | Motocicleta con piloto inclinable | procedural | Inclinación hasta 0,52 rad |
| `src/graphics/ModelosVehiculo.ts` · `crearModeloVehiculo` | Fábrica que elige el modelo según categoría | procedural | — |
| `src/graphics/Texturas.ts` · `crearTexturaAsfalto`, `crearTexturaBordillo`, `crearTexturaMeta`, `crearTexturaCielo`, `crearTexturaCieloNoche`, `crearTexturaVentanas`, `crearTexturaHumo`, `crearTexturaValla`, `crearTexturaLuzSuelo`, `crearTexturaChispa`, `crearTexturaRocio`, `crearTexturaLluvia`, `crearTexturaGotas`, `crearTexturaCristal`, `contextoTexto` | Texturas de asfalto (con parches, juntas, grietas y huellas), bordillos, meta, cielo atardecer y noche, ventanas, humo, vallas, luz de farola, chispas, rocío, lluvia, gotas y cristal de cabina | procedural | `DynamicTexture` con Canvas 2D |
| `src/graphics/EntornoDetalles.ts` · `crearDetallesEntorno` | Skyline en dos capas con torres y balizas, farolas laterales, vallas rojas/blancas, postes y manchas de luz de farola | procedural | Mallas fusionadas por grupo + `crearTexturaValla`/`crearTexturaLuzSuelo` |
| `src/graphics/Clima.ts` · `ClimaEntorno` | Ciclo día/noche y lluvia: interpola luces, cielo, niebla, ventanas, farolas, balizas, asfalto mojado y partículas de lluvia | procedural | `ParticleSystem` 560/240 + `crearTexturaCieloNoche`/`crearTexturaLluvia` |
| `src/graphics/ModelosAutos.ts` · `construirHipercar` (reutilizada por Skyline, Supra, Porsche 911, BMW M3, RX-7 y Viper) | Carrocería procedural base para los seis deportivos adicionales, con librea y colores propios | procedural | Sin GLB propio todavía (`PENDIENTES.md`) |
| `src/graphics/PistaMalla.ts` · `crearMallasPista` | Asfalto, bordillos y línea de meta del circuito | procedural | Extrusión de la curva polar |
| `src/graphics/Entorno.ts` · `crearCielo`, `crearEntorno` (y `crearTexturaBanner` interna) | Domo de cielo, suelo, luces, sombras, puerta de salida con cartel, gradas y skyline fusionado | procedural | Cartel "APEX RUSH" dibujado en `DynamicTexture` |
| `src/graphics/Vegetacion.ts` · `crearVegetacion` | Pinos, copas redondas y rocas fusionadas en 4 mallas | procedural | 230 árboles en escritorio, 120 en móvil |
| `src/scenes/MenuScene.ts` | Expositor giratorio, anillo de neón y luces de estudio | procedural | `GlowLayer` |
| `src/vfx/Efectos.ts` + `crearTexturaHumo`/`crearTexturaRocio`/`crearTexturaChispa` | Humo de derrape, rocío de lluvia (2 `ParticleSystem` de 90), chispas de impacto (220) y de caída (110) | procedural | Texturas radiales procedurales |
| `src/vfx/CabinaPrimeraPersona.ts` + `src/vfx/PanelDigital.ts` | Cabina 1.ª persona de auto y moto (volante, salpicadero, cúpula, carenado, manillar), gotas, cristal y panel digital 256×128 | procedural | `MeshBuilder` + `StandardMaterial` + `DynamicTexture`; sin modelos externos |
| `src/audio/AudioManager.ts` y módulos de audio (`Motor`, `CadenaMotor`, `PerfilMotor`, `Pops`, `Sfx`, `Derrape`) | Motor por capas, derrape continuo y SFX procedurales (click, cuenta, salida, vuelta, meta, nitro, choque) | procedural | WebAudio; sin muestras de audio |
| `src/ui/*` + `src/i18n/es.json` | Toda la interfaz (botones, paneles, textos) | procedural | `@babylonjs/gui`; fuente del sistema `Segoe UI, Arial, sans-serif` |
| `index.html` | Favicon SVG en data URI | procedural | Sin archivo externo |

> Si en el futuro se añade un asset externo (modelo, textura, sonido o música), registrar aquí archivo, origen, autor, licencia y fecha, y guardar una copia de la licencia.
