# 09 · VFX y shaders

> **Estado: implementado** · Responsables: @graficos y @vfx · Fuente: `05_ARTE_Y_ESTILO.md` · Actualizado: 2026-12-15
> Datos: presets en `src/graphics/Calidad.ts` y `src/data/config.json` (no hay `graficos.json` ni `vfx.json` todavía; ver `PENDIENTES.md`)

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

### 3. Post-proceso (DefaultRenderingPipeline)
| Efecto | Parámetros | Calidad | Coste |
|---|---|---|---|
| FXAA | `fxaaEnabled = true` | Medio y Alto | Bajo |
| Bloom | `bloomEnabled = true`; umbral 0,8 / 0,72; peso 0,24 / 0,34; kernel 48 / 64; escala 0,5 | Medio / Alto | Medio |
| Tone mapping ACES | `imageProcessingEnabled`, `toneMappingEnabled`, ACES; exposición 1,15 / 1,25; contraste 1,2 / 1,28 | Medio / Alto | Bajo |
| Aberración cromática | `aberrationAmount = 14`, `radialIntensity = 0,55` | Solo Alto | Bajo |
| Grano de película | `grain.intensity = 5`, animado | Solo Alto | Bajo |
| Sharpen | `edgeAmount = 0,22`, `colorAmount = 1` | Solo Alto | Bajo |
| DOF / SSAO / HDR externo | No usados | — | — |

- `aplicarCalidad(scene, camara, calidad)` devuelve `null` en `bajo` (no se crea pipeline); en el menú se recrea al cambiar la calidad (`alternarCalidad`), y la calidad se guarda en `Guardado`.
- Ciclo de calidad: `bajo → medio → alto → bajo` (`siguienteCalidad`).

### 4. Materiales
| Material | Uso | Texturas | Parámetros |
|---|---|---|---|
| `matAsfalto` | Pista | `DynamicTexture` asfalto `#343943` | `StandardMaterial`, especular tenue `(0.16, 0.17, 0.2)` |
| `matBordillo` | Bordillos rojo/blanco | `DynamicTexture` `#e63946` / `#f7f4ef` | Especular `(0.08, 0.08, 0.08)` |
| `matMeta` | Línea de meta a cuadros | `DynamicTexture` `#f5f6f8` / `#12141a` | Especular `(0.1, 0.1, 0.1)` |
| `matCielo` | Domo de cielo | `DynamicTexture` degradado atardecer | Emisivo/difuso/especular negros |
| `matFachada` | Skyline fusionado | `DynamicTexture` ventanas encendidas | `emissiveColor (0.75, 0.72, 0.68)` |
| `matNeon` | Tiras de neón de puerta y gradas | — | `emissiveColor (0.15, 1.4, 1.8)`, difuso/especular negros |
| `matCartel` | Cartel "APEX RUSH" de la puerta | `DynamicTexture` 1024×128 | Emisivo y difuso con la textura |
| `matSuelo` / `matTronco` / `matCopaA` / `matCopaB` / `matRoca` | Césped y vegetación | — | `StandardMaterial` colores planos |
| Materiales de vehículo | Carrocería, secundario, neumático, llanta, vidrio, llama | — | `StandardMaterial` por color de categoría/rival; llama emisiva |
| Humo | Partículas | `DynamicTexture` radial | `ParticleSystem` con `BLENDMODE_STANDARD`, colores `(0.93,0.93,0.97,0.36)` → transparente |

### 5. Shaders y capas
- No hay `ShaderMaterial`, `NodeMaterial` ni shaders personalizados; todo es `StandardMaterial` + pipeline estándar de Babylon.
- `GlowLayer("menuGlow")` solo en el menú (anillo de neón y acentos del expositor); en carrera el brillo viene del bloom del pipeline.
- Sin `HighlightLayer`, sin SSAO2, sin HDR externo ni `CubeTexture`.

### 6. Calidad
| Ajuste | Bajo | Medio | Alto |
|---|---|---|---|
| Sombras | 1024 móvil / 2048 escritorio (activas) | Igual | Igual |
| Post-proceso | Off | FXAA + bloom + ACES | FXAA + bloom + ACES + aberración + grano + sharpen |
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
| Llamas de nitro | `usandoNitro` del jugador (y estado `nitro` en `VehiculoVisual`) | Conos `MeshBuilder.CreateCylinder` emisivos (apagados por defecto), 1–2 por vehículo según modelo | Continuo mientras hay nitro; escala parpadeante 0,75–1,4 en largo | Hijas del vehículo | Bajo |
| Inclinación / cabeceo | Giro y aceleración del vehículo | Rotación `root.rotation.z` (hasta `inclinacionMax`) y `root.rotation.x` (cabeceo ±0,055–0,065) | Suavizado exponencial (8/s) | Vehículo | Bajo |
| Giro y dirección de ruedas | Velocidad y giro | Rotación de ruedas y pivotes delanteros | Continuo | Vehículo | Bajo |
| Aumento de FOV | Velocidad y nitro | `fov = fovBase + vel·0,15 + (nitro ? 0,1 : 0)`; `fovBase` 0,86 (horizontal) / 1,02 (vertical) | Suavizado 4/s | Cámara | Bajo |
| Humo apagado al terminar | Evento `meta` | `actualizarDerrape(..., 0)` | Inmediato | — | — |

### 8. Feedback de pantalla
| Evento | Screen shake (`CamaraPersecucion.sacudir`) | Hit-stop | Flash | Nota |
|---|---|---|---|---|
| Inicio de nitro | 0,35 | No | No | Además +0,1 de FOV y SFX `nitro` |
| Salida de pista (entrada) | 0,32 | No | No | Aviso "¡VUELVE A LA PISTA!" |
| Choque con rival | 0,22 + fuerza·0,35 | No | No | SFX `choque` |
| Cruce de meta | 0,25 | No | No | SFX `meta`, overlay de fin |
| ¡YA! | 0,18 | No | No | SFX `salida` |
| Vuelta rápida / récord | No | No | No | Mensaje HUD verde/amarillo + SFX `vuelta`/`click` |
| Última vuelta | No | No | No | Mensaje "¡ÚLTIMA VUELTA!" |

- No hay hit-stop ni flash de pantalla en el MVP. Las sacudidas son aleatorias decrecientes durante 0,25 s y no se pueden desactivar (mejora de accesibilidad pendiente).

### 9. API
- **VFX:** `Efectos.actualizarDerrape(x, z, yaw, intensidad, medioAncho?, atras?)` y `Efectos.dispose()`. No existe un `playEffect(nombre, posicion)` genérico ni funciones `screenShake`/`hitStop`/`flash`/`distorsion` independientes; la sacudida es `CamaraPersecucion.sacudir(fuerza)`.
- **Gráficos:** `aplicarCalidad(scene, camara, calidad)` devuelve `DefaultRenderingPipeline | null`; `calidadPorDefecto(esMovil)`, `siguienteCalidad(actual)`; `crearEntorno(scene, pista, esMovil)` devuelve luces/sombras y `centrarSombras(x, z)`.

### 10. Accesibilidad
- El preset `bajo` elimina por completo el post-proceso (bloom, grano, aberración), útil en móviles modestos o para personas sensibles al brillo.
- No hay flashes ni estroboscopios; las sacudidas son de baja amplitud y duración (≤ 0,25 s).
- Pendiente: opción de desactivar sacudida de cámara y partículas de humo, y mover parámetros de VFX/gráficos a JSON (`PENDIENTES.md`).
