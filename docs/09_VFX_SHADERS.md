# 09 · VFX y shaders

> **Estado: implementado** · Responsables: @graficos y @vfx · Fuente: `05_ARTE_Y_ESTILO.md` · Actualizado: 2026-12-17
> Datos: presets en `src/graphics/Calidad.ts`, clima en `src/graphics/Clima.ts` y `src/data/config.json` (no hay `graficos.json` ni `vfx.json` todavía; ver `PENDIENTES.md`)

## Gráficos
### 1. Presupuesto visual
| Plataforma | Resolución de render | Sombras | Post-proceso inicial |
|---|---|---|---|
| Escritorio | `min(DPR, 2)` (`escalaRenderEscritorio: 2`); 1280×720 CSS → 1280×720 con DPR 1, 2560×1440 con DPR 2 | `ShadowGenerator` 2048, blur exponencial | `medio` (FXAA + bloom + ACES) |
| Móvil | `min(DPR, 1.5)` (`escalaRenderMovil: 1.5`); 390×844 CSS → 585×1266; 844×390 → 1266×585 | `ShadowGenerator` 1024, blur exponencial | `bajo` (sin post-proceso) |
| Menú (ambos) | Misma resolución; escena ligera con expositor | 1024, blur exponencial | El guardado o `calidadPorDefecto` |

- La resolución se fija con `engine.setHardwareScalingLevel(1 / ratio)` en `Game.ts`; el ratio es `min(devicePixelRatio, escalaRender*)`.
- Medición de mallas activas: ~245 en carrera móvil horizontal (844×390, 5 rivales + jugador + entorno). Memoria y FPS en GPU real no medidos (ver `10_OPTIMIZACION.md`).

### 2. Iluminación
- **Carrera (`Entorno.ts`):** `HemisphericLight` (difusa `(1, 0.9, 0.82)`, suelo `(0.28, 0.24, 0.36)`) + `DirectionalLight` cálida (difusa `(1, 0.86, 0.72)`, especular `(1, 0.88, 0.72)`).
- **Sombras:** `ShadowGenerator` con `useBlurExponentialShadowMap = true`, `blurKernel = 16`, `bias = 0.002`; 2048 en escritorio y 1024 en móvil (`esMovil`), 1024 en el menú. Los vehículos registran sus mallas como `addShadowCaster`. La luz direccional sigue al jugador (`centrarSombras`: posición `(x + 45, 85, z − 35)`) para que la sombra no se salga del mapa.
- **Atmósfera:** `scene.clearColor` azul oscuro `(0.05, 0.09, 0.22)`, `scene.fogColor` `#f59a68`; domo de cielo con `DynamicTexture` de degradado (rayos: cenit `#071335` → azul → naranja `#ff8a4c` → horizonte `#ffb066`/`#ffd089` → inferior `#3a2a44`) y material con `emissiveColor`/`diffuseColor` negros para que no lo afecte la luz (corrección del BUG-001).
- **Menú (`MenuScene.ts`):** luces de estudio + `GlowLayer("menuGlow")` para el anillo de neón y los acentos; sombras 1024.
- **Detalles del entorno (`EntornoDetalles.ts`, sin tocar el trazado):** skyline en dos capas (cerca con ventanas encendidas y lejos en silueta azulada) con torres y balizas rojas; farolas laterales con lámpara emisiva; vallas rojas y blancas en los bordes; manchas de luz de farola en el asfalto (`matLuzSuelo`, aditivo). Cada grupo se fusiona en una malla para no disparar draw calls.
- **Ciclo día/noche y lluvia (`ClimaEntorno`, `Clima.ts`):** estado `noche` 0..1 y `lluvia` 0..1 con transiciones exponenciales (0,9/s y 1,6/s) y ciclo automático día/noche cada 60 s (alterna objetivo). Interpola intensidad y color de `HemisphericLight` y `DirectionalLight`, `clearColor`, `fogColor/fogStart/fogEnd`, `environmentIntensity`, `matFachada/matFachadaLejos`, `matLampara` (apagadas de día, `(2,5; 2,05; 1,25)` de noche), `matBaliza` (parpadeo `0,55 + 0,45·sin(t·3,4)` de noche), `matLuzSuelo.alpha = n · (0,85 + 0,1·l)`, el asfalto (especular `(0,16;0,17;0,2)` → `(0,62;0,7;0,86)` con lluvia, `specularPower = 48 + 34·l`, difuso ×`(1 − 0,32·l)`, leve emisivo azul de noche) y el domo de cielo (`crearTexturaCieloNoche` cuando `n > 0,5`, `crearTexturaCielo` de día). Mínimos de legibilidad nocturna: `hemi = 0,82·(1 − 0,5n)·(1 − 0,2l)`, `luz = 2,1·(1 − 0,72n)·(1 − 0,45l)`, `environmentIntensity = 1,15·(1 − 0,5n)`. Niebla: día `(0,96;0,6;0,41)`, noche `(0,07;0,11;0,22)` y lluvia `(0,42;0,47;0,55)`; `fogStart = 170 − 70l`, `fogEnd = 900 − 420l − 150n`.
- **Lluvia:** `ParticleSystem` de 560 partículas en escritorio / 240 en móvil (`crearTexturaLluvia`), emisor delante de la cámara a `y = 8,5`, caja ±20 m, vida 0,32–0,62 s, gravedad −11, potencia 12–18 y dirección inclinada según la velocidad del jugador (`sesgo = −vel · 0,02`); `emitRate = min(capacidad·1,1, tasaDia·1100·l)` (tasaDia 0,5 escritorio / 0,25 móvil), 0 si `l ≤ 0,02`.

### 3. Post-proceso (DefaultRenderingPipeline)
| Efecto | Parámetros | Calidad | Coste |
|---|---|---|---|
| FXAA | `fxaaEnabled = true` | Medio y Alto | Bajo |
| MSAA | `pipeline.samples = 4` (1 muestra en Medio = sin MSAA) | Solo Alto | Medio-alto |
| Bloom | `bloomEnabled = true`; umbral 0,8 / 0,72; peso 0,24 / 0,34; kernel 48 / 64; escala 0,5 | Medio / Alto | Medio |
| Tone mapping ACES | `imageProcessingEnabled`, `toneMappingEnabled`, ACES; exposición 1,15 / 1,25; contraste 1,2 / 1,28 | Medio / Alto | Bajo |
| Aberración cromática | `aberrationAmount = 14`, `radialIntensity = 0,55` | Solo Alto | Bajo |
| Grano de película | `grain.intensity = 5`, animado | Solo Alto | Bajo |
| Sharpen | `edgeAmount = 0,22`, `colorAmount = 1` | Solo Alto | Bajo |
| DOF / SSAO / HDR externo | No usados | — | — |

- `aplicarCalidad(scene, camara, calidad)` devuelve `null` en `bajo` (no se crea pipeline); en el menú se recrea al cambiar la calidad (`alternarCalidad`), y la calidad se guarda en `Guardado`.
- Ciclo de calidad: `bajo → medio → alto → bajo` (`siguienteCalidad`).
- **MSAA:** se activa 4× solo en `alto` (junto a FXAA) para suavizar bordes de las carrocerías GLB; en `medio` el pipeline queda en 1 muestra y solo aplica FXAA, porque 2× MSAA a 1920×1080 hacía caer la GPU integrada Intel UHD 630 de ~55 a ~49 FPS en persecución (ver `10_OPTIMIZACION.md` H-10).

### 4. Materiales
| Material | Uso | Texturas | Parámetros |
|---|---|---|---|
| `matAsfalto` | Pista | `DynamicTexture` asfalto `#343943` | `StandardMaterial`, especular tenue `(0.16, 0.17, 0.2)` |
| `matBordillo` | Bordillos rojo/blanco | `DynamicTexture` `#e63946` / `#f7f4ef` | Especular `(0.08, 0.08, 0.08)` |
| `matMeta` | Línea de meta a cuadros | `DynamicTexture` `#f5f6f8` / `#12141a` | Especular `(0.1, 0.1, 0.1)` |
| `matCielo` | Domo de cielo | `DynamicTexture` degradado atardecer + `crearTexturaCieloNoche` | Emisivo/difuso/especular negros; intercambia textura al cruzar `n = 0,5` |
| `matFachada` / `matFachadaLejos` | Skyline cercano y lejano | `DynamicTexture` ventanas encendidas (`crearTexturaVentanas`) | Emisivo modulado por noche (`0,32 + 0,78n` cerca; `0,1 + 0,62n` lejos) |
| `matLampara` / `matBaliza` / `matLuzSuelo` | Farolas, balizas y charcos de luz | `crearTexturaLuzSuelo` para `matLuzSuelo` | Emisivo por noche; `matLuzSuelo` aditivo con `alpha = n · (0,85 + 0,1·l)` |
| `matValla` / `matPoste` | Vallas rojas y blancas y postes | `crearTexturaValla` | `StandardMaterial`; mallas fusionadas |
| `matNeon` | Tiras de neón de puerta y gradas | — | `emissiveColor (0.15, 1.4, 1.8)`, difuso/especular negros |
| `matCartel` | Cartel "APEX RUSH" de la puerta | `DynamicTexture` 1024×128 | Emisivo y difuso con la textura |
| `matSuelo` / `matMetal` / `matGrada` / `matTecho` / `matTronco` / `matCopaA` / `matCopaB` / `matRoca` | Césped, estructura, gradas y vegetación | — | `StandardMaterial` colores planos |
| `matCabinaCristal` / `matCabinaGotas` / `matCabinaPanel` | Cabina 1.ª persona (auto y moto) | `crearTexturaCristal` (trapecio RGBA con brillos diagonales), `crearTexturaGotas` (gotas RGBA), `DynamicTexture` 256×128 | `emissiveTexture` + `opacityTexture`; gotas con alfa `lluvia · 0,8` auto / `0,62` moto; panel cian `#7df9ff` / ámbar `#ffd27a` con nitro (`PanelDigital`) |
| Materiales de vehículo (`crearMateriales`) | Pintura `carroceria`/`secundario` (PBR clearcoat), `negro`, `cristal`, `llanta`, `llamaNitro`, `luzBlanca` y `luzRoja` | — | Por color de categoría/rival; `luzBlanca` (faros) y `luzRoja` (freno) emisivas variables; `llamaNitro` emisiva |
| Materiales GLB (`ModelosGLB.ts` · `pintarMateriales`) | El GLB trae `Carroceria`, `Secundario`, `Negro`, `Cristal`, `Metal`, `Oro`, `Faro` y `Piloto`; por vehículo se clonan `Carroceria`/`Secundario` y se repintan con el color de equipo, y `Faro`/`Piloto` se sustituyen por `luzBlanca`/`luzRoja` | — | Las copias por vehículo evitan que dos rivales del mismo modelo compartan color; las luces responden al clima y al freno |
| Humo / rocío / chispas | Partículas | `crearTexturaHumo`, `crearTexturaRocio`, `crearTexturaChispa` | `ParticleSystem`: humo `BLENDMODE_STANDARD` 160; rocío `BLENDMODE_STANDARD` 90; chispas `BLENDMODE_ADD` 220 (impacto) y 110 (caída) |

### 5. Shaders y capas
- No hay `ShaderMaterial`, `NodeMaterial` ni shaders personalizados; todo es `StandardMaterial`/`PBRMaterial` + pipeline estándar de Babylon. No se usan shaders de distorsión: las gotas y el cristal de cabina son texturas RGBA procedurales sobre `StandardMaterial`.
- `GlowLayer("menuGlow")` solo en el menú (anillo de neón y acentos del expositor); en carrera el brillo viene del bloom del pipeline.
- Sin `HighlightLayer`, sin SSAO2, sin HDR externo ni `CubeTexture`.

### 6. Calidad
| Ajuste | Bajo | Medio | Alto |
|---|---|---|---|
| Sombras | 1024 móvil / 2048 escritorio (activas) | Igual | Igual |
| Post-proceso | Off | FXAA + bloom + ACES | FXAA + bloom + ACES + aberración + grano + sharpen |
| MSAA | Off (sin pipeline) | Off (1 muestra; solo FXAA) | 4× |
| SSAO | Off | Off | Off |
| Escala de render | 1.5 móvil / 2 escritorio (limitada por DPR) | Igual | Igual |
| Exposición / contraste | — | 1,15 / 1,2 | 1,25 / 1,28 |
| Bloom | — | umbral 0,8, peso 0,24, kernel 48 | umbral 0,72, peso 0,34, kernel 64 |

- Valores por defecto: `medio` en escritorio y `bajo` en móvil (si no hay calidad guardada). En móvil, por tanto, la primera carrera no crea pipeline; si el usuario sube a `medio` o `alto`, se aplica.

## VFX
### 7. Inventario de efectos
| Efecto | Disparador | Partículas / malla | Duración | Capa | Coste |
|---|---|---|---|---|---|
| Humo de derrape | `derrape` del jugador > 0,5 con velocidad > 3 m/s, o freno de mano a velocidad > 3 m/s (intensidad 0,85) | 2 `ParticleSystem` (`humoIzq`, `humoDer`), 160 partículas cada uno, textura radial procedural; emisores en ruedas traseras (moto: medio ancho 0,5, atras 0,9) | Partículas de 0,35–0,9 s; `emitRate = 25 + (intensidad − 0,5)·140` (0 si ≤ 0,5) | Mundo 3D | Bajo–medio |
| Rocío / estela de agua | Lluvia > 0,05 y `|velocidad|/34 > 0,12` | 2 `ParticleSystem` (`rocioIzq`, `rocioDer`), 90 partículas cada uno (`crearTexturaRocio`), emisores en ruedas traseras | Partículas 0,42–0,95 s; `emitRate = 58 · lluvia · clamp(|v|/34, 0, 1)` | Mundo 3D | Bajo |
| Chispas de impacto | Evento `choque` (fuerza 0,12–1) | `chispasImpacto` (220 partículas, aditivo, `crearTexturaChispa`) en el punto `(x, 0,35, z)` | Ráfaga `round(14 + 30·fuerza)` partículas, vida 0,22–0,55 s | Mundo 3D | Bajo |
| Chispas de caída | Caída de moto (`caida > 0`) | `chispasCaida` (110 partículas, aditivo) siguiendo a la moto a `y = 0,2` | `emitRate = 95` mientras dura la caída (1,5 s) | Mundo 3D | Bajo |
| Lluvia | Clima con `lluvia > 0,02` | `ParticleSystem` `lluvia` (560 escritorio / 240 móvil), `crearTexturaLluvia`, emisor delante de la cámara | Partículas 0,32–0,62 s; `emitRate` hasta ~616 escrito / ~264 móvil | Mundo 3D | Medio |
| Gotas en cristal | Cabina con `lluvia > 0,02` | Plano de cabina con `crearTexturaGotas` (RGBA, `opacityTexture`) | Continuo; escurrimiento vertical según velocidad | Hija de cámara/cabina | Bajo |
| Panel digital | Cabina activa | `DynamicTexture` 256×128 (velocidad, rpm, barra de nitro) | Redibujo ~12 Hz si cambia km/h o nitro | Hija de cámara/cabina | Bajo |
| Llamas de nitro | `usandoNitro` del jugador (y estado `nitro` en `VehiculoVisual`) | Conos `MeshBuilder.CreateCylinder` emisivos (apagados por defecto), 1–2 por vehículo según modelo | Continuo mientras hay nitro; escala parpadeante 0,75–1,4 en largo | Hijas del vehículo | Bajo |
| Luces de vehículo | Noche o lluvia (`Clima`) y frenada/aceleración | Faros y luz de freno emisivos (`matFaros`, `matLuzRoja`) | Continuo; luz de freno suavizada | Vehículo | Bajo |
| Inclinación / cabeceo | Giro y aceleración del vehículo | Rotación `root.rotation.z` (hasta `inclinacionMax`) y `root.rotation.x` (cabeceo ±0,055–0,065) | Suavizado exponencial (8/s) | Vehículo | Bajo |
| Caída de moto | Evento `choque` con `caidaMoto` | Vuelco de la raíz (`rotation.z → 0,95`), giro de rumbo `+0,35 rad`, humo y `chispasCaida` | 1,5 s de caída + 1,5 s de invulnerabilidad con parpadeo | Vehículo + mundo | Bajo |
| Giro y dirección de ruedas | Velocidad y giro | Rotación de ruedas y pivotes delanteros | Continuo | Vehículo | Bajo |
| Aumento de FOV | Velocidad y nitro | Persecución: `fov = fovBase + vel·0,15 + (nitro ? 0,1 : 0)`, `fovBase` 0,86 (horizontal) / 1,02 (vertical); cabina: 0,78 / 0,95 | Suavizado 4/s | Cámara | Bajo |
| Humo y estelas apagados | Evento `meta` o pausa | `Efectos.detenerEmisores()` | Inmediato | — | — |

### 8. Feedback de pantalla
| Evento | Screen shake (`CamaraPersecucion.sacudir`) | Hit-stop | Flash | Nota |
|---|---|---|---|---|
| Inicio de nitro | 0,35 | No | No | Además +0,1 de FOV y SFX `nitro` |
| Salida de pista (entrada) | 0,32 | No | No | Aviso "¡VUELVE A LA PISTA!" |
| Choque con rival | 0,22 + fuerza·0,35 | No | No | SFX `choque`; chispa en el punto si es impacto fuerte |
| Choque contra muro | 0,22 + fuerza·0,4 | No | No | Rebote lateral, pérdida `16 %·fuerza` de velocidad, evento `choque` con chispas |
| Caída de moto | 0,6 | No | No | Vuelco 1,5 s, chispas continuas, «¡CAÍDA!», luego parpadeo 1,5 s |
| Cruce de meta | 0,25 | No | No | SFX `meta`, overlay de fin |
| ¡YA! | 0,18 | No | No | SFX `salida` |
| Vuelta rápida / récord | No | No | No | Mensaje HUD verde/amarillo + SFX `vuelta`/`click` |
| Última vuelta | No | No | No | Mensaje "¡ÚLTIMA VUELTA!" |

- No hay hit-stop ni flash de pantalla en el MVP. Las sacudidas son aleatorias decrecientes durante 0,25 s y no se pueden desactivar (mejora de accesibilidad pendiente).

### 9. API
- **VFX:** `Efectos.actualizarDerrape(x, z, yaw, intensidad, medioAncho?, atras?)`, `Efectos.actualizarRocio(x, z, yaw, velocidad, lluvia, medioAncho?, atras?)`, `Efectos.chispasEn(x, z, fuerza, altura?)`, `Efectos.actualizarCaida(x, z, activa)`, `Efectos.detenerEmisores()` y `Efectos.dispose()`. No existe un `playEffect(nombre, posicion)` genérico ni funciones `screenShake`/`hitStop`/`flash`/`distorsion` independientes; la sacudida es `CamaraPersecucion.sacudir(fuerza)`. En cabina, `CabinaPrimeraPersona.actualizar(dt, camara, datos)` anima volante, gotas y panel digital.
- **Gráficos:** `aplicarCalidad(scene, camara, calidad)` devuelve `DefaultRenderingPipeline | null` (en `alto` con `samples = 4`; en `medio`, 1); `calidadPorDefecto(esMovil)`, `siguienteCalidad(actual)`; `crearEntorno(scene, pista, esMovil)` devuelve luces/sombras, materiales de detalles y `centrarSombras(x, z)`; `ClimaEntorno` expone `noche`, `lluvia`, `esNoche`, `llueve`, `alternarNoche()`, `alternarLluvia()`, `fijarNoche(activa)`, `fijarLluvia(activa)`, `actualizar(dt, vista)` y `dispose()`.
- **Vehículos GLB:** `cargarModeloVehiculoGLB(scene, tipo, color, colorSecundario, numero?)` devuelve `Promise<ModeloVehiculo | null>` (caché de contenedores por escena; `numero` solo se usa en NASCAR para el panel del techo); `crearRueda(...)` construye las ruedas en Babylon con 2 mallas fusionadas (goma y llanta).

### 10. Accesibilidad
- El preset `bajo` elimina por completo el post-proceso (bloom, grano, aberración), útil en móviles modestos o para personas sensibles al brillo.
- No hay flashes estroboscópicos ni fotosensibles: las sacudidas son de baja amplitud y duración (≤ 0,25 s), la lluvia es tenue y las gotas son estáticas/escurren suavemente. El parpadeo de invulnerabilidad de la moto es un blink de opacidad a 14 Hz limitado a 1,5 s tras la caída.
- Pendiente: opción de desactivar sacudida de cámara, lluvia/gotas y partículas de humo, y mover parámetros de VFX/gráficos (intensidades de clima, tasas de partículas) a JSON (`PENDIENTES.md`).
