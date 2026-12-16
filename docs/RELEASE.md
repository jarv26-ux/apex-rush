# RELEASE · APEX RUSH 0.1.1

> **Estado: publicado** · Responsable: @release · Fecha: 2026-12-16
> URL pública: **https://jarv26-ux.github.io/apex-rush/** · Repo: https://github.com/jarv26-ux/apex-rush

## 1. Versión y significado
| Versión | Fecha | Alcance | Significado |
|---|---|---|---|
| `0.1.0` | 2026-12-16 | MAYOR 0 · MENOR 1 · PARCHE 0 | Primera versión pública: MVP completo de APEX RUSH (3 modos, 6 vehículos, 3D en navegador) jugable en PC y móvil desde una URL HTTPS global |
| `0.1.1` | 2026-12-16 | MAYOR 0 · MENOR 1 · PARCHE 1 | Republicación con audio procedural realista: motor por capas, SFX ricos, derrape continuo, perfiles por vehículo y mezcla con compresor (D-022); misma URL |

- **MAYOR:** cambios que rompen compatibilidad de guardado o de formato de datos (aún ninguno).
- **MENOR:** funcionalidad nueva visible para el jugador (modos, vehículos, publicación web, PWA).
- **PARCHE:** correcciones de bugs, ajustes de balance y rendimiento.

## 2. Plataformas publicadas
| Plataforma | Estado | Detalle |
|---|---|---|
| Web de escritorio (Windows/macOS/Linux, teclado) | Publicado | Chrome/Edge/Firefox/Safari modernos con WebGL 2; verificado en Chrome headless (0 errores de consola) |
| Web móvil (Android/iOS, táctil) | Publicado | Diseño adaptable vertical/horizontal, controles ≥ 48 px CSS; probado en emulación (pendiente dispositivo físico, ver `PENDIENTES.md`) |
| Android con Capacitor | Pendiente | No incluido en 0.1.1; ver `PENDIENTES.md` |
| PWA instalable | Parcial | Manifest e iconos 192/512 publicados; sin service worker offline |

## 3. Checklist de release
| Elemento | Estado | Responsable |
|---|---|---|
| Arranque (menú 3D → carrera) | OK — canvas activo y 0 errores de consola en la URL pública | @release / @qa |
| Guardado local (`localStorage`, versión 2) | OK — 56 pruebas Vitest, incluida persistencia y fallback | @qa |
| Opciones (calidad y sonido) | OK — ciclo de calidad y ajuste de sonido en menú | @ui_ux / @qa |
| Créditos / marcas de vehículos | OK — nombres descriptivos de vehículos, sin logos ni assets de terceros | @director / @assets |
| Licencias | OK — todo procedural y GLB propios generados con Blender; ver `docs/ASSETS_LICENCIAS.md` | @assets |
| Rendimiento mínimo | OK en escritorio (~60 FPS en Intel UHD 630, 1920×1080); pendiente medir GPU móvil real | @optimizacion / @qa |
| Assets sin placeholders | OK — GLB propios para Lamborghini, Mustang y Mercedes con respaldo procedural; F1, NASCAR y MotoGP procedurales | @assets |
| Build relativo en subdirectorio | OK — `index.html` referencia `./assets/...`, GLB vía `BASE_URL` | @release |
| HTTPS y HTTP 200 | OK — raíz, bundle, GLB, manifest, iconos y robots verificados | @release |
| Compresión CDN | OK — gzip en HTML, JS y GLB | @release |
| Sin secretos en el repo | OK — token solo en memoria, remoto sin credenciales | @release |
| Bugs de severidad Alta abiertos | Ninguno | @qa |

## 4. Validación obligatoria (2026-12-16)
| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm run build` | OK — Vite 8.4.3, bundle principal 8,29 MB (1,83 MB gzip) |
| `npx vitest run` | OK — 8 archivos, 56/56 pruebas (incluye `tests/audio.test.ts`) |

## 5. Publicación
| Paso | Resultado |
|---|---|
| Repositorio | `jarv26-ux/apex-rush` público creado por API |
| Rama `main` | Código fuente (sin `node_modules/`, `dist/`, `capturas/`) |
| Rama `gh-pages` | Contenido de `dist/` + `.nojekyll` (88 archivos); commit `441f0b7` de la republicación 0.1.1 |
| GitHub Pages | Activado desde `gh-pages` `/`; estado verificado 200 |
| Verificación HTTP | Raíz 200; bundle nuevo `index-BHkcmi8S.js` 200 con gzip; GLB 200; manifest 200; iconos 192/512 200; robots 200 |
| Verificación en navegador | Chrome headless CDP (0.1.0): canvas activo, 0 errores de consola, 0 fallos de red |

## 6. Pendientes posteriores a 0.1.1
- Empaquetado Android con Capacitor y service worker PWA offline.
- Medición en GPU móvil real y dispositivos físicos Android/iOS.
- Reducción del bundle (~8,29 MB) con carga diferida / code splitting.
- Modelado GLB de F1, NASCAR y MotoGP; ajustes de balance con pilotos humanos.
- Detalle completo en `docs/PENDIENTES.md` y guía de republicación en `docs/13_PUBLICACION.md`.
