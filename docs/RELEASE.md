# RELEASE · APEX RUSH 0.3.0

> **Estado: publicado** · Responsable: @release · Fecha: 2026-12-17
> URL pública: **https://jarv26-ux.github.io/apex-rush/** · Repo: https://github.com/jarv26-ux/apex-rush

## 1. Versión y significado
| Versión | Fecha | Alcance | Significado |
|---|---|---|---|
| `0.1.0` | 2026-12-16 | MAYOR 0 · MENOR 1 · PARCHE 0 | Primera versión pública: MVP completo de APEX RUSH (3 modos, 6 vehículos, 3D en navegador) jugable en PC y móvil desde una URL HTTPS global |
| `0.1.1` | 2026-12-16 | MAYOR 0 · MENOR 1 · PARCHE 1 | Republicación con audio procedural realista: motor por capas, SFX ricos, derrape continuo, perfiles por vehículo y mezcla con compresor (D-022); misma URL |
| `0.2.0` | 2026-12-17 | MAYOR 0 · MENOR 2 · PARCHE 0 | Fases 1–6: catálogo de 12 vehículos, acabado visual de autos/MotoGP, entorno urbano con skyline/farolas/vallas, ciclo día/noche y lluvia, física en mojado, cabina 1.ª persona con panel digital, choques con chispas/rebote y caída de moto con invulnerabilidad (D-023, D-024); misma URL |
| `0.3.0` | 2026-12-17 | MAYOR 0 · MENOR 3 · PARCHE 0 | **12 vehículos con GLB propios de Blender** (9 autos de calle, F1, NASCAR y MotoGP tipo "ninja" con piloto integrado), ruedas fusionadas en 2 mallas con llanta de 10 radios, luces emisivas dinámicas en los GLB, panel de número NASCAR en el techo y MSAA 4× solo en calidad `alto` (D-025); misma URL y misma jugabilidad |

- **MAYOR:** cambios que rompen compatibilidad de guardado o de formato de datos (aún ninguno).
- **MENOR:** funcionalidad nueva visible para el jugador (modos, vehículos, publicación web, PWA).
- **PARCHE:** correcciones de bugs, ajustes de balance y rendimiento.

## 2. Plataformas publicadas
| Plataforma | Estado | Detalle |
|---|---|---|
| Web de escritorio (Windows/macOS/Linux, teclado) | Publicado | Chrome/Edge/Firefox/Safari modernos con WebGL 2; verificado en Chrome headless (0 errores de consola) |
| Web móvil (Android/iOS, táctil) | Publicado | Diseño adaptable vertical/horizontal, controles ≥ 48 px CSS; probado en emulación (pendiente dispositivo físico, ver `PENDIENTES.md`) |
| Android con Capacitor | Pendiente | No incluido en 0.3.0; ver `PENDIENTES.md` |
| PWA instalable | Parcial | Manifest e iconos 192/512 publicados; sin service worker offline |

## 3. Checklist de release
| Elemento | Estado | Responsable |
|---|---|---|
| Arranque (menú 3D → carrera) | OK — canvas activo y 0 errores de consola en la URL pública | @release / @qa |
| Guardado local (`localStorage`, versión 2) | OK — 60 pruebas Vitest, incluida persistencia y fallback | @qa |
| Opciones (calidad y sonido) | OK — ciclo de calidad y ajuste de sonido en menú | @ui_ux / @qa |
| Créditos / marcas de vehículos | OK — nombres descriptivos de vehículos, sin logos ni assets de terceros | @director / @assets |
| Licencias | OK — 12 GLB propios (CC0) generados con Blender y resto procedural; ver `docs/ASSETS_LICENCIAS.md` | @assets |
| Rendimiento mínimo | OK en escritorio (~55–56 FPS con vsync en Intel UHD 630, 1920×1080; QA dev 53–60 FPS en persecución); pendiente medir GPU móvil real | @optimizacion / @qa |
| Assets sin placeholders | OK — GLB propios para los 12 vehículos; modelos procedurales conservados como respaldo | @assets |
| Build relativo en subdirectorio | OK — `index.html` referencia `./assets/...`, GLB vía `BASE_URL` | @release |
| HTTPS y HTTP 200 | OK — raíz, bundle, 12 GLB, manifest, iconos y robots verificados | @release |
| Compresión CDN | OK — gzip en HTML, JS y GLB | @release |
| Sin secretos en el repo | OK — token solo en memoria, remoto sin credenciales | @release |
| Bugs de severidad Alta abiertos | Ninguno | @qa |

## 4. Validación obligatoria (2026-12-17)
| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm run build` | OK — Vite 8.4.3, bundle principal `index-B_HkLgz1.js` 8 340,72 kB (1 842,49 kB gzip) |
| `npx vitest run` | OK — 9 archivos, 60/60 pruebas |

## 5. Publicación
| Paso | Resultado |
|---|---|
| Repositorio | `jarv26-ux/apex-rush` público |
| Rama `main` | Código fuente (sin `node_modules/`, `dist/`, `capturas/`); commit `bdd3381` de la versión 0.3.0 |
| Rama `gh-pages` | Contenido de `dist/` + `.nojekyll`; commit `e9f08db` de la publicación 0.3.0 |
| Verificación HTTP | Raíz 200 gzip; bundle nuevo `index-B_HkLgz1.js` 200 gzip (8 340 727 B); 12 GLB 200 gzip; manifest, iconos y robots 200 |
| Verificación en navegador (0.3.0) | Chrome headless CDP 1920×1080 ANGLE/D3D11: canvas activo, 0 errores, 0 excepciones, 0 avisos `GL_INVALID_VALUE`; menús Lamborghini/F1/NASCAR/MotoGP con GLB, carrera MotoGP (6 GLB), cabina y lluvia verificados con capturas; 56,6–57,1 FPS en menú, 48,7 FPS en carrera MotoGP (tirón de 442 ms al entrar; p95 18,5 ms) y 56,7 FPS en cabina con lluvia; ver `docs/13_PUBLICACION.md` §9 |
| Verificación en navegador (0.2.0) | Chrome headless CDP 1920×1080 ANGLE/D3D11: 0 errores, 0 excepciones, 24 avisos `GL_INVALID_VALUE` de ANGLE al compilar shaders; carrera, cabina, noche y lluvia verificados; ver `docs/13_PUBLICACION.md` §8 |

## 6. Pendientes posteriores a 0.3.0
- Empaquetado Android con Capacitor y service worker PWA offline.
- Medición en GPU móvil real y dispositivos físicos Android/iOS (incluyendo lluvia, cabina, ruedas GLB y táctil).
- Reducción del bundle (~8,34 MB) con carga diferida / code splitting.
- Validación auditiva humana; ajustes de balance con pilotos humanos.
- Detalle completo en `docs/PENDIENTES.md` y guía de republicación en `docs/13_PUBLICACION.md`.
