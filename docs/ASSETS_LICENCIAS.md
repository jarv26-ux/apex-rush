# Assets y licencias

> Responsable: @assets · Todo asset externo debe ser de **licencia libre** (CC0 o equivalente).
> Actualizado: 2026-12-19 (versión 0.5.0)

## Reglas
1. Sin assets de pago ni con licencia dudosa. Ante la duda: geometría/textura procedural.
2. Cada archivo usado se registra aquí con origen, autor, licencia y fecha.
3. Guardar una copia del texto de la licencia o el enlace permanente cuando sea posible.
4. Los assets procedurales también se anotan (autor: "procedural").
5. Nada de placeholders en un build de release.

## Inventario · carrocerías GLB propias (12 vehículos)
| Archivo | Tipo / tamaño | Generador (Blender 5.3 headless) | Autor | Licencia | Fecha | Notas |
|---|---|---|---|---|---|---|
| `public/assets/modelos/lamborghini.glb` | GLB, 384 352 B | `tools/blender/generar_autos.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Superauto de calle con loft suave, pintura a dos tonos, huecos de rueda, cabina de cristal, alerón y branquias; malla `Calcos` conforme con UV al atlas de librea; sin logotipos ni mallas de terceros |
| `public/assets/modelos/mustang.glb` | GLB, 365 760 B | `tools/blender/generar_autos.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Cupé musculoso con capó abultado, parrilla y escapes dobles; pintura a dos tonos y malla `Calcos`; sin logotipos |
| `public/assets/modelos/mercedes.glb` | GLB, 344 460 B | `tools/blender/generar_autos.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Gran turismo de capó largo; pintura a dos tonos y malla `Calcos`; sin logotipos |
| `public/assets/modelos/skyline.glb` | GLB, 395 228 B | `tools/blender/generar_autos.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Cupé deportivo con alerón alto y branquias; pintura a dos tonos y malla `Calcos`; sin logotipos |
| `public/assets/modelos/supra.glb` | GLB, 366 488 B | `tools/blender/generar_autos.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Cupé con capó abultado y alerón trasero; pintura a dos tonos y malla `Calcos`; sin logotipos |
| `public/assets/modelos/porsche.glb` | GLB, 378 508 B | `tools/blender/generar_autos.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Cupé de perfil redondeado, faros redondos y branquias; pintura a dos tonos y malla `Calcos`; sin logotipos |
| `public/assets/modelos/bmw.glb` | GLB, 314 668 B | `tools/blender/generar_autos.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Cupé con parrilla doble y alerón bajo; pintura a dos tonos y malla `Calcos`; sin logotipos |
| `public/assets/modelos/rx7.glb` | GLB, 352 460 B | `tools/blender/generar_autos.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Cupé de perfil bajo con pilotos redondos; pintura a dos tonos y malla `Calcos`; sin logotipos |
| `public/assets/modelos/viper.glb` | GLB, 362 984 B | `tools/blender/generar_autos.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Roadster/cupé con capó abultado y pilotos redondos; pintura a dos tonos y malla `Calcos`; sin logotipos |
| `public/assets/modelos/f1.glb` | GLB, 917 224 B | `tools/blender/generar_pistas.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Monoplaza: monocasco, pontones, halo, airbox, alerón delantero y trasero multi-elemento, suspensiones, discos y pinzas; malla `Calcos` (números en pontones y endplates, sellos en morro y patrocinador en cubierta); sin logotipos de escuderías |
| `public/assets/modelos/nascar.glb` | GLB, 351 020 B | `tools/blender/generar_pistas.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Stock car: carrocería loft, huecos de rueda, cabina con techo pintado, splitter, parrilla, spoiler y escapes laterales; malla `Calcos` (número en puertas y techo, sellos en capó y maletero, cenefa en faldón); sin logotipos |
| `public/assets/modelos/motogp.glb` | GLB, 1 516 856 B | `tools/blender/generar_moto.py` + `lib_modelos.py` + `lib_calcos.py` | Propio (estudio) | CC0-1.0 (propia) | 2026-12-19 | Moto deportiva tipo "ninja": carenado en cuña, quilla, winglets, cúpula, horquilla invertida, basculante, escape, piloto en cuero con casco y visor; malla `Calcos` (número en costado, sello en depósito y cola); sin logotipos |

- **Total GLB:** 12 archivos, 6 050 008 B (~6,05 MB). Las ruedas de maqueta de las capturas de Blender **no se exportan**: el juego crea las ruedas animadas en Babylon (`crearRueda`), igual que las llamas de nitro. El atlas de librea (1024×1024 por vehículo) se dibuja en tiempo de ejecución con Canvas 2D (`src/graphics/AtlasLibrea.ts`): no es un archivo externo.
- **Generadores:** `tools/blender/lib_modelos.py` (materiales PBR, loft, booleanos, unión por material, exportación GLB y `render_preview`), `lib_calcos.py` (superficies de calcomanía conformes, UV por celda y fusión en la malla `Calcos`), `generar_autos.py` (9 autos de calle), `generar_pistas.py` (F1 y NASCAR), `generar_moto.py` (MotoGP) y `generar_vehiculos.py` (generador inicial de 0.1.0, conservado como referencia). Las capturas de revisión están en `capturas/` (no se publican).
- **No hay assets externos descargados:** los 12 `.glb` se generan con scripts propios a partir de primitivas y lofts de Blender, y el resto del juego es procedural (pista, entorno, clima, cabina, VFX, audio, UI). Las únicas dependencias son los paquetes npm de `package.json` (Babylon.js Apache-2.0, TypeScript Apache-2.0, Vite MIT, Vitest MIT).
- `index.html` incluye un favicon SVG embebido como `data:image/svg+xml` (letra "A" amarilla `#ffd23f` sobre cuadrado redondeado `#0b1020`), creado para este proyecto; no es un archivo externo.
- Nombres como "APEX RUSH", "Lamborghini Huracán STO", "Ford Mustang Dark Horse", "Mercedes-AMG GT 63", "F1", "NASCAR" y "MotoGP" son referencias descriptivas; no se usan logotipos, marcas registradas ni mallas de vehículos con licencia.
- Blender 5.3 se usa solo como herramienta de autoría (GPL); los archivos exportados son obra propia y no incorporan código GPL.

## Assets procedurales
| Archivo / función | Qué genera | Autor | Notas |
|---|---|---|---|
| `src/graphics/PiezasVehiculo.ts` · `crearMateriales`, `caja`, `cilindro`, `crearRueda`, `crearLlamas` | Materiales PBR (pintura con clearcoat, cristal, llantas), piezas, ruedas con pivote de giro/dirección (neumático de toro + radios y buje fusionados en 2 mallas) y conos de llama de nitro | procedural | `MeshBuilder` + `PBRMaterial`/`StandardMaterial` |
| `src/graphics/ModelosGLB.ts` · `cargarModeloVehiculoGLB`, `ESPECIFICACIONES` | Carga e instancia los 12 GLB con caché por escena, repinta `Carroceria`/`Secundario` por vehículo, sustituye `Faro`/`Piloto` por los materiales emisivos del juego y añade ruedas, llamas y altura de foco | procedural (código) | Respaldo procedural si falta un GLB |
| `src/graphics/ModelosAutos.ts` · `construirHipercar`, `construirMustang`, `construirMercedes`, `construirF1`, `construirNascar`, `crearPanelNumero` | Modelos 3D procedurales de respaldo y panel del número de carreras sobre el techo del NASCAR (GLB y procedural) | procedural | `MeshBuilder` + `DynamicTexture` para el número |
| `src/graphics/ModeloMotoGP.ts` · `construirMotoGP` | Motocicleta procedural de respaldo con piloto inclinable | procedural | Inclinación hasta 0,52 rad |
| `src/graphics/ModelosVehiculo.ts` · `crearModeloVehiculo` | Fábrica que elige el modelo procedural de respaldo según categoría | procedural | — |
| `src/graphics/Texturas.ts` · `crearTexturaAsfalto`, `crearTexturaBordillo`, `crearTexturaMeta`, `crearTexturaCielo`, `crearTexturaCieloNoche`, `crearTexturaVentanas`, `crearTexturaHumo`, `crearTexturaValla`, `crearTexturaLuzSuelo`, `crearTexturaChispa`, `crearTexturaRocio`, `crearTexturaLluvia`, `crearTexturaGotas`, `crearTexturaCristal`, `contextoTexto` | Texturas de asfalto (con parches, juntas, grietas y huellas), bordillos, meta, cielo atardecer y noche, ventanas, humo, vallas, luz de farola, chispas, rocío, lluvia, gotas y cristal de cabina | procedural | `DynamicTexture` con Canvas 2D |
| `src/graphics/EntornoDetalles.ts` · `crearDetallesEntorno` | Skyline en dos capas con torres y balizas, farolas laterales, vallas rojas/blancas, postes y manchas de luz de farola | procedural | Mallas fusionadas por grupo + `crearTexturaValla`/`crearTexturaLuzSuelo` |
| `src/graphics/Clima.ts` · `ClimaEntorno` | Ciclo día/noche y lluvia: interpola luces, cielo, niebla, ventanas, farolas, balizas, asfalto mojado y partículas de lluvia | procedural | `ParticleSystem` 560/240 + `crearTexturaCieloNoche`/`crearTexturaLluvia` |
| `src/graphics/PistaMalla.ts` · `crearMallasPista` | Asfalto, bordillos y línea de meta del circuito | procedural | Extrusión de la curva polar |
| `src/graphics/Entorno.ts` · `crearCielo`, `crearEntorno` (y `crearTexturaBanner` interna) | Domo de cielo, suelo, luces, sombras, puerta de salida con cartel, gradas y skyline fusionado | procedural | Cartel "APEX RUSH" dibujado en `DynamicTexture` |
| `src/graphics/Vegetacion.ts` · `crearVegetacion` | Pinos, copas redondas y rocas fusionadas en 4 mallas | procedural | 230 árboles en escritorio, 120 en móvil |
| `src/graphics/Rueda.ts` · `crearRueda` | Rueda con perfil de lathe (neumático torneado con banda plana y hombros, barril oscuro, 10 radios en 5 pares, buje y tapa) y llanta metálica; 2 mallas fusionadas por rueda para contener draw calls | procedural | `MeshBuilder.CreateLathe`, `CreateCylinder`, `CreateTorus`, `CreateBox`, `Mesh.MergeMeshes` |
| `src/graphics/Calcomanias.ts` · `aplicarLibrea`, `pegarCalcomania`, `pegarFranja`, `pegarNumero` | Libreas con colores combinados y calcomanías alusivas (sin logotipos reales): números de carrera, franjas deportivas y patrocinadores genéricos (APEX, NITRO, TURBO, GP, VELOCIDAD, RUSH) por categoría | procedural | `DynamicTexture` + `StandardMaterial`; datos por categoría en `categorias.json` y `rivales.json` |
| `src/scenes/MenuScene.ts` | Expositor giratorio, anillo de neón y luces de estudio | procedural | `GlowLayer` |
| `src/vfx/Efectos.ts` + `crearTexturaHumo`/`crearTexturaRocio`/`crearTexturaChispa` | Humo de derrape, rocío de lluvia (2 `ParticleSystem` de 90), chispas de impacto (220) y de caída (110) | procedural | Texturas radiales procedurales |
| `src/vfx/CabinaPrimeraPersona.ts` + `src/vfx/PanelDigital.ts` | Cabina 1.ª persona de auto y moto (volante, salpicadero, cúpula, carenado, manillar), gotas, cristal y panel digital 256×128 | procedural | `MeshBuilder` + `StandardMaterial` + `DynamicTexture`; sin modelos externos |
| `src/audio/AudioManager.ts` y módulos de audio (`Motor`, `CadenaMotor`, `PerfilMotor`, `Pops`, `Sfx`, `Derrape`) | Motor por capas, derrape continuo y SFX procedurales (click, cuenta, salida, vuelta, meta, nitro, choque) | procedural | WebAudio; sin muestras de audio |
| `src/ui/*` + `src/i18n/es.json` | Toda la interfaz (botones, paneles, textos) | procedural | `@babylonjs/gui`; fuente del sistema `Segoe UI, Arial, sans-serif` |
| `index.html` | Favicon SVG en data URI | procedural | Sin archivo externo |

> Si en el futuro se añade un asset externo (modelo, textura, sonido o música), registrar aquí archivo, origen, autor, licencia y fecha, y guardar una copia de la licencia.
