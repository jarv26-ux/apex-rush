# 13 · Publicación

> **Estado: publicado (0.3.0)** · Responsable: @release · Actualizado: 2026-12-17

## 1. URL pública
| Campo | Valor |
|---|---|
| Jugar ahora | **https://jarv26-ux.github.io/apex-rush/** |
| Repositorio | https://github.com/jarv26-ux/apex-rush (público) |
| Cuenta propietaria | `jarv26-ux` |
| Rama de código fuente | `main` |
| Rama publicada (sitio) | `gh-pages` (huérfana, solo contenido de `dist/`) |
| Protocolo | HTTPS (forzado por GitHub Pages) |
| Versión publicada | `0.3.0` (2026-12-17; 12 vehículos con GLB propios de Blender, ruedas fusionadas y MSAA solo en `alto`) |
| Alcance | PC (teclado) y móvil (táctil, vertical y horizontal), navegador |

## 2. Infraestructura
| Elemento | Detalle |
|---|---|
| Hosting | GitHub Pages (plan gratuito, repositorio público) |
| Build | Vite 8.4.3 con `base: "./"` en `vite.config.ts` → rutas relativas `./assets/...` |
| Salida | `dist/` (index.html, assets JS, GLB, manifest, iconos, robots.txt, `.nojekyll`) |
| Publicación | Contenido de `dist/` copiado a la rama huérfana `gh-pages`; `main` conserva el código fuente |
| Jekyll | Desactivado con `.nojekyll` en la raíz de `gh-pages` (copia de `public/.nojekyll`) |
| CDN | Infraestructura de GitHub Pages (compresión gzip/brotli y caché HTTP) |
| Modelos GLB | `src/graphics/ModelosGLB.ts` usa `${import.meta.env.BASE_URL}assets/modelos/` → `./assets/modelos/` en el build, válido en subdirectorio `/apex-rush/` |
| PWA | `manifest.webmanifest`, `icon.svg` e iconos PNG 192×192 y 512×512; sin service worker (no se requiere offline) |

## 3. Cómo republicar una nueva versión
Requisitos: estar en `C:\Users\ACER\game-studio` con credenciales de git configuradas (credential helper; nunca escribir tokens en el repo).

```powershell
# 1) Validación obligatoria en orden
npx tsc --noEmit
npm run build
npx vitest run

# 2) Commit del código en main
git add -A
git commit -m "APEX RUSH x.y.z: descripción"
git push origin main

# 3) Publicar el contenido de dist/ en gh-pages (rama huérfana o directorio temporal)
$pub = "$env:TEMP\apex-gh-pages"
if (Test-Path $pub) { Remove-Item -Recurse -Force $pub }
New-Item -ItemType Directory -Force -Path $pub | Out-Null
Get-ChildItem dist -Force | Copy-Item -Destination $pub -Recurse -Force
git -C $pub init -b gh-pages
git -C $pub config user.name "jarv26-ux"
git -C $pub config user.email "jarv26-ux@users.noreply.github.com"
git -C $pub add -A
git -C $pub commit -m "Publicar APEX RUSH x.y.z"
git -C $pub push https://github.com/jarv26-ux/apex-rush.git gh-pages --force
```

> Alternativa sin `--force`: si ya existe la rama `gh-pages` en el remoto, clonarla en un directorio temporal, reemplazar su contenido por `dist/` (incluido `.nojekyll`), commit y push normal. No usar `--force` sobre `main`.

Tras el push, GitHub Pages reconstruye el sitio automáticamente en 1–5 minutos. La rama publicada debe contener `.nojekyll`; los archivos empiezan por `_` o `.` solo se sirven si Jekyll está desactivado.

## 4. Límites de GitHub Pages (plan gratuito)
| Límite | Valor | Impacto en APEX RUSH |
|---|---|---|
| Tamaño recomendado del sitio publicado | ≤ 1 GB | El sitio pesa ~12,6 MB (bundle principal 8,34 MB + GLB 4,16 MB + estáticos) |
| Tráfico mensual (límite blando) | 100 GB/mes | Un bundle de 8,34 MB permite ~12 000 cargas/mes; vigilar si se difunde |
| Builds por hora (límite blando) | 10 | Suficiente para publicaciones manuales |
| Tamaño por archivo | ≤ 100 MB | El mayor es `assets/index-*.js` (~8,34 MB) |
| Repositorio recomendado | ≤ 1 GB | `main` excluye `node_modules/`, `dist/` y `capturas/` (medios pesados) |
| Contenido | Solo estático, repositorio público | Juego 100 % cliente; guardado en `localStorage` |
| Cabeceras HTTP | No personalizables | Sin cabeceras propias de caché/seguridad; las gestiona GitHub Pages |
| Caché CDN | ~10 minutos | Una publicación puede tardar en reflejarse en todos los nodos |
| Reescrituras SPA | No disponibles | No se usan rutas SPA; todo es relativo a `/apex-rush/` |

## 5. Seguridad
- El token de GitHub **no** está en el repositorio, en `docs/`, en `CHANGELOG.md`, en `.git/config` ni en la URL del remoto (`origin` es `https://github.com/jarv26-ux/apex-rush.git`).
- La autenticación se toma en memoria del credential helper de git solo durante el comando de push mediante una cabecera `http.extraheader` efímera.
- `.gitignore` excluye `node_modules/`, `dist/`, `capturas/`, `android/`, `ios/`, `.env`, `.env.*` y archivos locales.
- El sitio es público y no contiene secretos ni código de servidor; el juego no envía datos a terceros y los récords se guardan solo en `localStorage`.

## 6. Verificación realizada (0.1.0, 2026-12-16)
| Recurso | URL | Resultado |
|---|---|---|
| Página raíz | `https://jarv26-ux.github.io/apex-rush/` | HTTP 200, `text/html; charset=utf-8` |
| Bundle JS (0.1.0, histórico) | `./assets/index-CweTuFkF.js` | HTTP 200, `application/javascript`, 8 289 104 bytes |
| Modelo Lamborghini | `./assets/modelos/lamborghini.glb` | HTTP 200, `model/gltf-binary`, 114 200 bytes |
| Modelo Mercedes | `./assets/modelos/mercedes.glb` | HTTP 200, `model/gltf-binary`, 173 648 bytes |
| Modelo Mustang | `./assets/modelos/mustang.glb` | HTTP 200, `model/gltf-binary`, 123 460 bytes |
| Manifest | `./manifest.webmanifest` | HTTP 200, `application/manifest+json`, 628 bytes |
| Icono SVG | `./icon.svg` | HTTP 200, `image/svg+xml`, 771 bytes |
| Icono 192 | `./icons/icon-192.png` | HTTP 200, `image/png`, 192×192 reales, 16 596 bytes |
| Icono 512 | `./icons/icon-512.png` | HTTP 200, `image/png`, 512×512 reales, 107 554 bytes |
| robots.txt | `./robots.txt` | HTTP 200, `text/plain`, 23 bytes |
| Rutas del HTML | `href`/`src` del `index.html` publicado | Todas relativas (`./icon.svg`, `./manifest.webmanifest`, `./icons/icon-192.png`, `./assets/...`) y resueltas en `/apex-rush/` |
| Compresión | Cabeceras con `Accept-Encoding: gzip, br` | `Content-Encoding: gzip` en HTML (724 bytes), bundle JS (1 838 365 bytes) y GLB (27 736 bytes); `Strict-Transport-Security` y `Cache-Control: max-age=600` |
| Navegador real (Chrome headless vía CDP) | Carga de la URL pública en 1280×720 | Canvas activo (ancho 1264), título `APEX RUSH · Arcade Racing`, 0 errores de consola; recursos `manifest.webmanifest`, `icon.svg`, `icons/icon-192.png` y `assets/modelos/lamborghini.glb` con estado 200 y 0 fallos de red |

### Comprobación manual rápida
```powershell
Invoke-WebRequest "https://jarv26-ux.github.io/apex-rush/" -UseBasicParsing | Select-Object StatusCode
Invoke-WebRequest "https://jarv26-ux.github.io/apex-rush/assets/modelos/lamborghini.glb" -UseBasicParsing | Select-Object StatusCode, RawContentLength
Invoke-WebRequest "https://jarv26-ux.github.io/apex-rush/manifest.webmanifest" -UseBasicParsing | Select-Object StatusCode
```

## 7. Republicación 0.1.1 (2026-12-16)
Se republicó el mismo enlace con el audio procedural realista (motor por capas, SFX ricos, derrape continuo y perfiles por vehículo; D-022), sin cambiar de infraestructura ni de URL.

| Paso | Resultado |
|---|---|
| Código en `main` | Commit `c84bc62` — audio nuevo, `src/data/audio.json`, `tests/audio.test.ts`, documentación y versión `0.1.1` |
| Sitio en `gh-pages` | Commit `441f0b7` — contenido de `dist/` (88 archivos, `.nojekyll` incluido) |
| Build | `npm run build` OK; bundle `assets/index-BHkcmi8S.js` (8 303 930 bytes; 1 842 702 bytes con gzip) |
| Propagación | El HTML público pasó de `index-CweTuFkF.js` (0.1.0) a `index-BHkcmi8S.js` (0.1.1) tras ~20–30 s y caché CDN `max-age=600` |
| Página raíz | HTTP 200, `text/html`; rutas relativas `./assets/index-BHkcmi8S.js`, `./icon.svg`, `./manifest.webmanifest`, `./icons/icon-192.png` |
| Bundle nuevo | HTTP 200 `application/javascript`, `Content-Encoding: gzip` |
| GLB | `lamborghini.glb` 114 200 B, `mercedes.glb` 173 648 B y `mustang.glb` 123 460 B → HTTP 200 `model/gltf-binary` |
| Manifest, iconos y robots | `manifest.webmanifest` (628 B), `icon.svg` (771 B), `icons/icon-192.png` (16 596 B), `icons/icon-512.png` (107 554 B) y `robots.txt` (23 B) → HTTP 200 |
| URL verificada | **https://jarv26-ux.github.io/apex-rush/** (misma URL, sin bloqueos) |

## 8. Publicación 0.2.0 (2026-12-17)
Se publicaron las fases 1–6 (acabado visual de vehículos, entorno urbano, ciclo día/noche y lluvia, física mojada, cabina 1.ª persona y choques con caída de moto) en el mismo enlace, sin cambiar infraestructura ni URL.

| Paso | Resultado |
|---|---|
| Código en `main` | Commit `95b5818` — 40 archivos (35 modificados y 5 nuevos: `Clima.ts`, `EntornoDetalles.ts`, `CabinaPrimeraPersona.ts`, `PanelDigital.ts` y `docs/14_BLENDER_MCP.md`), docs y versión `0.2.0` |
| Sitio en `gh-pages` | Commit `8966bb4` — contenido de `dist/` (88 archivos versionados, `.nojekyll` incluido) |
| Build | `npx tsc --noEmit` OK · `npm run build` OK · `npx vitest run` 9 archivos / 60 pruebas OK; bundle `assets/index-D6uKtgrY.js` (8 338 714 B; gzip 1 841,71 kB) |
| Propagación | El HTML público pasó a `assets/index-D6uKtgrY.js` en <10 s (comprobado con `Cache-Control: no-cache`) |
| Página raíz y bundle | Raíz HTTP 200 `text/html` gzip; bundle HTTP 200 `application/javascript` gzip; 1 853 549 B transferidos en la carga medida; 0 peticiones a localhost |
| GLB y estáticos | `lamborghini.glb` 200 gzip (28 036 B transferidos en 119–283 ms, 2 peticiones: menú y carrera); manifest, iconos y robots sin cambios (200) |
| Navegador real (QA pública) | Chrome headless 1920×1080, ANGLE/D3D11 Intel UHD 630, sin `window.juego` (`undefined`): canvas 1920×1080, título `APEX RUSH · Arcade Racing`, 0 errores, 0 excepciones, 24 avisos `GL_INVALID_VALUE` de ANGLE al compilar shaders (mismos que 0.1.1, no bloqueantes) |
| Interacción | Clic real en CORRER, W/D para conducir; C → cabina (salpicadero, volante, panel cian); N → noche (cielo azul oscuro, ventanas encendidas); R → lluvia (partículas y gotas); C → persecución con noche y lluvia |
| FPS medido | Persecución inicial: p50 16,7 ms, p95 33,4 ms, medio 40,5 FPS en 3,95 s por un tirón de carga de shaders de 533 ms al entrar en carrera; cabina con noche y lluvia: **58,9 FPS** medios (599 cuadros / 10,18 s, p50 16,7 ms, p95 17,0 ms, máx 33,5 ms) |
| Capturas e informe | `capturas/verificacion-publica-020/`: `pub-01-menu.png` (selector 1/12), `pub-02-persecucion.png`, `pub-03-cabina.png`, `pub-04-cabina-noche.png`, `pub-05-cabina-noche-lluvia.png`, `pub-06-persecucion-noche-lluvia.png` e `informe-publica-020.json` |

## 9. Publicación 0.3.0 (2026-12-17)
Se publicaron los 12 vehículos con GLB propios de Blender, las ruedas fusionadas en 2 mallas, las luces emisivas dinámicas en los GLB y el MSAA 4× solo en calidad `alto` (D-025), en el mismo enlace y sin cambiar infraestructura ni URL.

| Paso | Resultado |
|---|---|
| Código en `main` | Commit `bdd3381` — 12 GLB (9 nuevos + 3 regenerados), 4 scripts de generador en `tools/blender/` (`lib_modelos.py`, `generar_autos.py`, `generar_pistas.py`, `generar_moto.py`), cambios en `ModelosGLB.ts`, `ModelosAutos.ts`, `PiezasVehiculo.ts`, `Calidad.ts`, `MenuScene.ts` y `RaceScene.ts`, docs y versión `0.3.0` |
| Sitio en `gh-pages` | Commit `e9f08db` — contenido de `dist/` + `.nojekyll` |
| Build | `npx tsc --noEmit` OK · `npm run build` OK · `npx vitest run` 9 archivos / 60 pruebas OK; bundle `assets/index-B_HkLgz1.js` (8 340 727 B; gzip 1 842,49 kB) |
| Propagación | El HTML público pasó a `assets/index-B_HkLgz1.js` en ~20 s (comprobado con `Cache-Control: no-cache`) |
| Página raíz y bundle | Raíz HTTP 200 gzip; bundle HTTP 200 `application/javascript` gzip, 8 340 727 B |
| GLB | 12/12 modelos de `public/assets/modelos/` → HTTP 200 gzip con los bytes exactos (205 380–1 087 084 B; total 4 158 508 B) |
| Navegador real (QA pública) | Chrome headless 1920×1080, ANGLE/D3D11 Intel UHD 630, sin `window.juego`: canvas 1920×1080, título `APEX RUSH · Arcade Racing`, **0 errores, 0 excepciones, 0 avisos `GL_INVALID_VALUE`** |
| Interacción | 9 clics reales en `>` (Lamborghini → F1), `>` → NASCAR (número `07` legible), `>` → MotoGP; CORRER con MotoGP (parrilla GLB), W, C (cabina) y R (lluvia) |
| FPS medido | Menú Lamborghini 56,6 FPS (p50 17,7 / p95 18,5 ms) · menú MotoGP 57,1 FPS (p95 18,5 ms) · carrera MotoGP 48,7 FPS en 2,79 s por un tirón de 442 ms al entrar (p50 17,7 / p95 18,5 ms) · cabina MotoGP con lluvia 56,7 FPS en 4,04 s (p95 18,4 ms, máx 25,5 ms) |
| Capturas e informe | `capturas/verificacion-publica-030/`: `pub-01-menu-lamborghini.png`, `pub-02-menu-f1.png`, `pub-03-menu-nascar.png`, `pub-04-menu-motogp.png`, `pub-05-parrilla-motogp.png`, `pub-06-conduciendo-motogp.png`, `pub-07-cabina-motogp.png`, `pub-08-cabina-motogp-lluvia.png` e `informe-publica-030.json` |
