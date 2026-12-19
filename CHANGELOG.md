# Changelog

Todos los cambios relevantes de APEX RUSH se documentan en este archivo.
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado `MAYOR.MENOR.PARCHE`.

## [0.5.0] - 2026-12-19

Acabado de libreas de los 12 vehículos: calcomanías conformes a la carrocería dentro de cada GLB, atlas de librea por instancia, pintura a dos tonos en los modelos de Blender y ruedas de aleación rediseñadas. Sin cambios en mecánicas, pista, modos, controles, menú, audio ni guardado.

### Añadido
- **Malla `Calcos` en los 12 GLB** (`tools/blender/lib_calcos.py` + `generar_autos.py`, `generar_pistas.py`, `generar_moto.py`): calcomanías como geometría conforme a la superficie (loft de la carrocería, pontones, carenado, techo, capó, maletero y endplates) con UV hacia un atlas de 1024×1024; una sola malla fusionada por vehículo con material `Calco`.
- **Atlas de librea en tiempo de ejecución** (`src/graphics/AtlasLibrea.ts`, `src/graphics/Calcomanias.ts`): `aplicarLibreaGLB` crea una `DynamicTexture` 1024×1024 por instancia (celdas `num`, `num2`, `lat1`, `lat2`, `capo`, `tras`, `extra`) con número de carrera, bandas de patrocinador y sellos; jugador y 5 rivales reciben su propio número y colores, y el material se libera al desechar el vehículo. Se conserva `aplicarLibrea` procedural como respaldo.
- **Textos de patrocinadores en JSON** (`src/data/libreas.json` vía `Catalogo.LIBREAS`): genéricos (APEX, NITRO, TURBO, GP, VELOCIDAD, RUSH) y alias alusivos por categoría (TORO/V10, POTRO/V8, ALEMAN/GT, JAPON/TURBO, PISTA/FLAT6, ROTOR, COBRA, OVALO, PODIO, MOTO…), sin logotipos registrados.

### Cambiado
- **Pintura a dos tonos en los GLB:** `generar_autos.py` asigna `Secundario` a la franja central de la carrocería y al techo de la cabina; el color secundario de `categorias.json`/`rivales.json` gana presencia frente a los detalles.
- **Colores PBR en espacio lineal:** los hexadecimales de `categorias.json`/`rivales.json` se convierten con `toLinearSpace()` en `ModelosGLB.ts` y `PiezasVehiculo.ts`; pintura `carroceria` (metalizado 0,08, rugosidad 0,30, clearcoat 0,8, emisivo 0,05) y `secundario` (0,14, 0,32, clearcoat 0,65, emisivo 0,035).
- **Ruedas (`src/graphics/Rueda.ts`):** barril central estrechado (30 % del ancho), llanta al 72 % del radio, 10 radios de aleación clara en 5 pares visibles por ambas caras, buje y 5 pernos por cara; siguen siendo 2 mallas fusionadas por rueda. Material `llanta` `#cfd5df`, metalizado 0,35, rugosidad 0,30, emisivo `#aab3c2` 0,12.
- **GLB regenerados:** 12 archivos, 6 050 008 B (≈ 6,05 MB; F1 917 KB, NASCAR 351 KB, MotoGP 1,52 MB).
- Versión del proyecto a `0.5.0`; bundle principal 8 349,93 kB (1 845,59 kB gzip).

### Pruebas
- `npx tsc --noEmit`, `npm run build` y `npx vitest run`: OK (9 archivos, 60 pruebas).
- QA dev en las 12 categorías (menú, laterales, 3/4, capó, cola, techo y ruedas; 120 capturas en `capturas/verificacion-libreas-dev/`): libreas legibles y orientadas en autos, F1, NASCAR y MotoGP; 53,3–60,7 FPS; 0 errores y 0 excepciones (12 avisos `GL_INVALID_VALUE` de ANGLE al compilar shaders, ya presentes en dev).
- QA pública (`https://jarv26-ux.github.io/apex-rush/`, `gh-pages` `34190b2`): 12 GLB HTTP 200 con los bytes exactos, bundle `index-BWnslnos.js`, 8 capturas, 0 errores/excepciones, 55,5–59,8 FPS; libreas visibles en Lamborghini, F1, NASCAR y MotoGP.

## [0.4.0] - 2026-12-18

Acabado de vehículos: ruedas rediseñadas, pintura a dos tonos con más contraste y libreas/calcomanías de estilo NASCAR alusivas a cada marca (sin logotipos registrados). Sin cambios en mecánicas, pista, modos, controles, menú, audio ni guardado.

### Añadido
- **Libreas procedurales** (`src/graphics/Calcomanias.ts`): `aplicarLibrea` por categoría con números de carrera, franjas deportivas y patrocinadores genéricos (APEX, NITRO, TURBO, GP, VELOCIDAD, RUSH) en capó, puertas, laterales, morro, carenado y techo; se aplica al jugador y a los 5 rivales (colores y números propios de `categorias.json` y `rivales.json`).
- Material de goma `mat.goma` y rueda realista en `src/graphics/Rueda.ts` (`crearRueda`): neumático torneado con `CreateLathe` (banda plana, hombros y flancos), barril interior oscuro, 10 radios en 5 pares, buje, tapa y aros; 2 mallas fusionadas por rueda.

### Cambiado
- **Pintura a dos tonos:** `carroceria` y `secundario` bajan el metalizado (0,08/0,14) y suben el barniz (clearcoat 0,9/0,75) para que el color no se lave con el entorno; `Secundario` deja de ser un detalle oscuro y se usa como segundo color visible.
- **Ruedas:** saneado el perfil y el barril; se mantiene el pivote de dirección y el giro de rodadura.
- Versión del proyecto a `0.4.0`.

### Pruebas
- `npx tsc --noEmit`, `npm run build` y `npx vitest run`: OK (9 archivos, 60 pruebas).

## [0.3.0] - 2026-12-17

Actualización de modelos de vehículos: los 12 vehículos usan carrocerías GLB propias modeladas en Blender, con superficie suavizada, ruedas más realistas y luces emisivas del juego. Sin cambios en mecánicas, pista, modos, controles, menú, audio ni guardado.

### Añadido
- **9 autos de calle GLB propios** (`generar_autos.py` + `lib_modelos.py`): Lamborghini Huracán STO, Mustang Dark Horse, Mercedes-AMG GT 63, Skyline GT-R R34, Supra MK4, Porsche 911 GT3 RS, BMW M3 GTR E46, RX-7 FD y Viper GTS; loft de secciones suavizado, huecos de rueda booleanos, cabina de cristal, faros/pilotos, parrillas, branquias, alerones, escapes, discos/llantas y librea repintable por categoría y rival (206–265 KB cada uno).
- **F1, NASCAR y MotoGP GLB propios** (`generar_pistas.py`, `generar_moto.py`): monoplaza con monocasco, pontones, halo, airbox, alerones multi-elemento y suspensiones (657 KB); stock car con cabina, splitter, spoiler y escapes (238 KB); moto tipo "ninja" con carenado, quilla, winglets, cúpula, horquilla invertida, basculante, escape y piloto en cuero con casco y visor integrado (1,09 MB).
- **Carga e instanciación GLB** (`src/graphics/ModelosGLB.ts`): caché de `AssetContainer` por escena, repintado de `Carroceria`/`Secundario` por vehículo, sustitución de `Faro`/`Piloto` por los materiales emisivos dinámicos (`luzBlanca`/`luzRoja`), ruedas y llamas de nitro creadas en Babylon.
- **Panel del número NASCAR** sobre el techo, compartido entre GLB y modelo procedural (`crearPanelNumero`).

### Cambiado
- **Ruedas** (`crearRueda`): neumático de toro de 28 teselas, barril de 24 y llanta de 10 radios con buje; goma y llanta fusionadas en 2 mallas por rueda (antes 4) → 23–26 mallas hijas por vehículo GLB (antes 32–34).
- **MotoGP:** piloto integrado, sin pivote de dirección; se inclina completa en curva.
- **Antialias:** MSAA 4× solo en calidad `alto`; `medio` queda con 1 muestra y FXAA para sostener los FPS en GPU integrada.
- Los modelos procedurales de `ModelosAutos.ts`/`ModeloMotoGP.ts` se conservan como respaldo si falta un GLB.
- Versión del proyecto a `0.3.0`; bundle principal 8 340,72 kB (1 842,49 kB gzip). Assets registrados en `docs/ASSETS_LICENCIAS.md` (CC0 propias).

### Pruebas
- `npx tsc --noEmit`, `npm run build` y `npx vitest run`: OK (9 archivos, 60 pruebas).
- QA dev (12 categorías, 6 vehículos GLB por carrera) y QA de producción local (Lamborghini y F1): 0 errores de consola, 0 excepciones, GLB HTTP 200, 53–60 FPS en persecución con Intel UHD 630 a 1920×1080.

## [0.2.0] - 2026-12-17

Actualización visual y de conducción en seis fases sobre el mismo juego, la misma pista y los mismos modos.

### Añadido
- **Catálogo de 12 vehículos:** 9 autos de calle (Lamborghini Huracán STO, Mustang Dark Horse, Mercedes-AMG GT 63, Skyline GT-R R34, Supra MK4, Porsche 911 GT3 RS, BMW M3 GTR E46, RX-7 FD y Viper GTS), F1, NASCAR Cup y MotoGP; los seis deportivos nuevos usan la carrocería procedural (base hipercar) con librea y colores propios.
- **Parrilla mixta dinámica:** en modo mixto alterna autos y motos sin repetir el vehículo del jugador y cicla si faltan rivales.
- **Fase 1 — Acabado visual de vehículos:** faros emisivos, luz de freno variable al frenar/desacelerar, encendido de luces con noche o lluvia, y MotoGP con carenado lateral, frontal, colín, cúpula y franjas cian; branquias, difusor y alerón con aletas en los modelos procedurales.
- **Fase 2 — Entorno urbano sin tocar el trazado:** skyline en dos capas con torres y balizas, farolas laterales, vallas rojas y blancas, postes, manchas de luz de farola en el asfalto y textura de asfalto con parches, juntas, grietas y huellas.
- **Fase 3 — Ciclo día/noche y lluvia:** `ClimaEntorno` con transiciones suaves, ciclo automático cada 60 s y teclas/botones N (noche) y R (lluvia); cielo nocturno, ventanas encendidas, farolas, balizas parpadeantes, niebla, asfalto mojado brillante y partículas de lluvia inclinadas por la velocidad.
- **Fase 4 — Física en mojado y choques:** superficie mojada interpolada por intensidad de lluvia (agarre 0,74; punta 0,98; frenada ×0,66; tracción ×0,86); choque contra muro con rebote, pérdida de velocidad `16 %·fuerza`, chispas, sacudida y evento `choque` ampliado; choque con rival con rebote lateral y pérdida extra; caída de moto de 1,5 s con vuelco, frenada, humo y chispas e invulnerabilidad posterior de 1,5 s con parpadeo.
- **Fase 5 — Cámara de cabina 1.ª persona:** alternador con C o botón CÁM; cabina procedural para auto (salpicadero, volante que gira, columna, pantalla, rejillas, panel digital) y moto (cúpula trapezoidal con brillos, carenado frontal, manillar, panel); gotas en el cristal que escurren con la velocidad; panel digital con velocidad, RPM y nitro en cian o ámbar; roll de la vista en moto al tumbar y caer.
- **Fase 6 — VFX de lluvia y choques:** rocío/estela de agua tras las ruedas, chispas de impacto y de caída, texturas procedurales nuevas (cristal, gotas, chispa, rocío, luz de suelo, cielo nocturno, lluvia, valla) y sonidos de clima según el audio existente.
- Botones táctiles CÁM, NOCHE y LLUVIA, etiqueta táctil **ACELERAR** con ancho dinámico y textos nuevos en `src/i18n/es.json`.

### Cambiado
- `VehiculoVisual` oculta el modelo propio al entrar en cabina (`establecerOculto`) y lo restaura al volver a persecución; roll de la moto en caída reducido a 0,78 rad.
- `FisicaAuto`/`Carrera` aceptan estado mojado y choques con enfriamiento; la IA y el resto de mecánicas no cambian.
- `RaceScene` sincroniza clima, física, luces de vehículos, cabina y efectos; la pausa congela también el clima.
- `Entrada` añade C/N/R consumibles una vez por pulsación; `docs/01, 05, 07, 08, 09, 11, 12` actualizados.
- Versión del proyecto a `0.2.0`; bundle principal ~8,34 MB (aviso de chunk > 2000 kB esperado).

### Corregido
- Panel digital de cabina con nombre de textura único y contexto 2D tipado (`contextoTexto`), redibujado solo si cambian velocidad o nitro.
- Maquetación de cabina de auto y moto sin solapes, sin hueco gris y sin cristales opacos (BUG-008 a BUG-011).
- Charco de luz de farola visible de noche y reforzado con lluvia; faros y luz de freno diferenciados por clima y frenada.

### Pruebas
- `npx vitest run`: 9 archivos, 60 pruebas en verde (catálogo de 12, parrilla mixta, física en mojado, choques, caída, etc.).
- QA dev con Chrome headless + GPU Intel UHD 630: 0 errores de consola, 20 capturas (auto/moto, día/noche/lluvia, cabina, choque y caída), 111–121 FPS headless.

## [0.1.1] - 2026-12-16

Republicación en el mismo enlace con audio procedural realista.

### Añadido
- Motor sintetizado por capas: banco de sierras desafinadas + sub + armónicos, escape de ruido filtrado, saturación suave, filtro resonante, AM de combustión, turbo y pops de escape al soltar el acelerador.
- Perfiles de motor por vehículo (`motor.perfiles` en `audio.json`): Lamborghini/F1/MotoGP más agudos y brillantes; Mustang/NASCAR más graves y roncos; Mercedes y F1 con más turbo.
- SFX ricos por capas: clic con transitorio, cuenta atrás con cuerpo, salida con quinta y soplo, campana FM de vuelta rápida, fanfarria de meta, quién de nitro y choque metálico.
- Chirrido continuo de derrape (ruido resonante + sierra con vibrato) sincronizado con la intensidad y la velocidad en `RaceScene`.
- Mezcla con buses Motor/SFX/UI/Derrape y compresor limitador antes del máster; API `setVolumen(bus, valor)`, `seleccionarPerfil(id)` y `actualizarDerrape(intensidad, velocidad)`.
- Todos los parámetros de audio en `src/data/audio.json` (leídos vía `Catalogo.AUDIO`) y pruebas `tests/audio.test.ts`.

### Cambiado
- `AudioManager` pasa a ser fachada del grafo de audio; la síntesis vive en `Motor`, `CadenaMotor`, `PerfilMotor`, `Pops`, `Sfx`, `Derrape`, `Utilidades` y `ConfigAudio`.
- `RaceScene` selecciona el perfil del vehículo al montar la carrera y actualiza el derrape cada frame; `Catalogo` expone la configuración de audio.
- Versión del proyecto a `0.1.1`; republicación del sitio en GitHub Pages con el nuevo bundle.

### Corregido
- Sustituido el motor de dos osciladores y los SFX secos ("sonido de 1 bit") por síntesis con cuerpo, armónicos y transitorios.

## [0.1.0] - 2026-12-16

Primera versión pública de APEX RUSH, jugable desde navegador en PC y móvil.

### Añadido
- Juego de carreras arcade 3D en Babylon.js 9.40 + TypeScript 7 + Vite 8 con tres modos: carrera (3 vueltas, 5 rivales IA), derrape (90 s con multiplicador x1–x5) y mixto (parrilla de autos y MotoGP).
- Seis vehículos con prestaciones propias: Lamborghini Huracán STO, Ford Mustang Dark Horse, Mercedes-AMG GT 63, Fórmula 1, NASCAR Cup y Ducati Desmosedici GP.
- Circuito cerrado "Circuito Apex" (~1128 m), cuenta atrás 3-2-1, nitro, derrape con humo, pausa, fin de partida y récords guardados en `localStorage`.
- Carrocerías GLB de Blender para Lamborghini, Mustang y Mercedes con pintura PBR, reflejos procedurales, sombras y bloom; respaldo procedural si falta un GLB.
- Controles de teclado y táctiles multitáctiles, HUD adaptable y calidad gráfica Baja/Media/Alta.
- Publicación web global en GitHub Pages: https://jarv26-ux.github.io/apex-rush/ con build relativo (`base: "./"`), modelos GLB bajo `./assets/modelos/`, manifest PWA, iconos 192×192 y 512×512, `robots.txt` y `.nojekyll`.
- Documentación de publicación en `docs/13_PUBLICACION.md` y registro de release en `docs/RELEASE.md`.

### Cambiado
- `src/graphics/ModelosGLB.ts` carga los GLB con `${import.meta.env.BASE_URL}assets/modelos/` para funcionar en subdirectorio.
- `index.html` incorpora metadatos móviles/PWA, manifest, icono SVG y enlace a `icons/icon-192.png`.
- Guardado local versión 2 con mejores puntuaciones de derrape por categoría.

### Corregido
- Cielo blanco sustituido por degradado de atardecer (BUG-001).
- Controles táctiles ampliados a ≥ 48 px CSS en pantallas con DPR > 1 (BUG-002) y paneles sin solaparse en vertical (BUG-003).
- Coche atascado contra muros a baja velocidad con giro asistido (BUG-004) y pérdida de velocidad independiente de FPS (BUG-005).
- Ritmo de rivales ajustado a ~17–20 s/vuelta (BUG-006) y emisión de humo solo en derrape real (BUG-007).
