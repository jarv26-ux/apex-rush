# RELEASE · APEX RUSH 0.2.0

> **Estado: publicado** · Responsable: @release · Fecha: 2026-12-17
> URL pública: **https://jarv26-ux.github.io/apex-rush/** · Repo: https://github.com/jarv26-ux/apex-rush

## 1. Versión y significado
| Versión | Fecha | Alcance | Significado |
|---|---|---|---|
| `0.1.0` | 2026-12-16 | MAYOR 0 · MENOR 1 · PARCHE 0 | Primera versión pública: MVP completo de APEX RUSH (3 modos, 6 vehículos, 3D en navegador) jugable en PC y móvil desde una URL HTTPS global |
| `0.1.1` | 2026-12-16 | MAYOR 0 · MENOR 1 · PARCHE 1 | Republicación con audio procedural realista: motor por capas, SFX ricos, derrape continuo, perfiles por vehículo y mezcla con compresor (D-022); misma URL |
| `0.2.0` | 2026-12-17 | MAYOR 0 · MENOR 2 · PARCHE 0 | Fases 1–6: catálogo de 12 vehículos, acabado visual de autos/MotoGP, entorno urbano con skyline/farolas/vallas, ciclo día/noche y lluvia, física en mojado, cabina 1.ª persona con panel digital, choques con chispas/rebote y caída de moto con invulnerabilidad (D-023, D-024); misma URL |

- **MAYOR:** cambios que rompen compatibilidad de guardado o de formato de datos (aún ninguno).
- **MENOR:** funcionalidad nueva visible para el jugador (modos, vehículos, publicación web, PWA).
- **PARCHE:** correcciones de bugs, ajustes de balance y rendimiento.

## 2. Plataformas publicadas
| Plataforma | Estado | Detalle |
|---|---|---|
| Web de escritorio (Windows/macOS/Linux, teclado) | Publicado | Chrome/Edge/Firefox/Safari modernos con WebGL 2; verificado en Chrome headless (0 errores de consola) |
| Web móvil (Android/iOS, táctil) | Publicado | Diseño adaptable vertical/horizontal, controles ≥ 48 px CSS; probado en emulación (pendiente dispositivo físico, ver `PENDIENTES.md`) |
| Android con Capacitor | Pendiente | No incluido en 0.2.0; ver `PENDIENTES.md` |
| PWA instalable | Parcial | Manifest e iconos 192/512 publicados; sin service worker offline |

## 3. Checklist de release
| Elemento | Estado | Responsable |
|---|---|---|
| Arranque (menú 3D → carrera) | OK — canvas activo y 0 errores de consola en la URL pública | @release / @qa |
| Guardado local (`localStorage`, versión 2) | OK — 60 pruebas Vitest, incluida persistencia y fallback | @qa |
| Opciones (calidad y sonido) | OK — ciclo de calidad y ajuste de sonido en menú | @ui_ux / @qa |
| Créditos / marcas de vehículos | OK — nombres descriptivos de vehículos, sin logos ni assets de terceros | @director / @assets |
| Licencias | OK — todo procedural y GLB propios generados con Blender; ver `docs/ASSETS_LICENCIAS.md` | @assets |
| Rendimiento mínimo | OK en escritorio (~60 FPS con vsync en Intel UHD 630, 1920×1080); QA dev headless 111–121 FPS; pendiente medir GPU móvil real | @optimizacion / @qa |
| Assets sin placeholders | OK — GLB propios para Lamborghini, Mustang y Mercedes; 6 deportivos, F1, NASCAR y MotoGP procedurales con librea propia | @assets |
| Build relativo en subdirectorio | OK — `index.html` referencia `./assets/...`, GLB vía `BASE_URL` | @release |
| HTTPS y HTTP 200 | OK — raíz, bundle, GLB, manifest, iconos y robots verificados | @release |
| Compresión CDN | OK — gzip en HTML, JS y GLB | @release |
| Sin secretos en el repo | OK — token solo en memoria, remoto sin credenciales | @release |
| Bugs de severidad Alta abiertos | Ninguno | @qa |

## 4. Validación obligatoria (2026-12-17)
| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm run build` | OK — Vite 8.4.3, bundle principal `index-D6uKtgrY.js` 8 338,71 kB (1 841,71 kB gzip) |
| `npx vitest run` | OK — 9 archivos, 60/60 pruebas |

## 5. Publicación
| Paso | Resultado |
|---|---|
| Repositorio | `jarv26-ux/apex-rush` público creado por API |
| Rama `main` | Código fuente (sin `node_modules/`, `dist/`, `capturas/`); commit `95b5818` de la versión 0.2.0 |
| Rama `gh-pages` | Contenido de `dist/` + `.nojekyll` (88 archivos versionados); commit `8966bb4` de la publicación 0.2.0 |
| GitHub Pages | Activado desde `gh-pages` `/`; estado verificado 200 |
| Verificación HTTP | Raíz 200 gzip; bundle nuevo `index-D6uKtgrY.js` 200 con gzip; `lamborghini.glb` 200 gzip; manifest, iconos y robots sin cambios |
| Verificación en navegador (0.2.0) | Chrome headless CDP 1920×1080 ANGLE/D3D11: canvas activo, 0 errores, 0 excepciones, 24 avisos `GL_INVALID_VALUE` de ANGLE al compilar shaders (mismos que 0.1.1); carrera, cabina (C), noche (N) y lluvia (R) verificados con capturas; 58,9 FPS en cabina con noche y lluvia (p95 17,0 ms); ver `docs/13_PUBLICACION.md` §8 |
| Verificación en navegador (0.1.0) | Chrome headless CDP: canvas activo, 0 errores de consola, 0 fallos de red |

## 6. Pendientes posteriores a 0.2.0
- Empaquetado Android con Capacitor y service worker PWA offline.
- Medición en GPU móvil real y dispositivos físicos Android/iOS (incluyendo lluvia, cabina y táctil).
- Reducción del bundle (~8,34 MB) con carga diferida / code splitting.
- Modelado GLB de los 6 deportivos procedurales, F1, NASCAR y MotoGP; validación auditiva humana; ajustes de balance con pilotos humanos.
- Detalle completo en `docs/PENDIENTES.md` y guía de republicación en `docs/13_PUBLICACION.md`.
