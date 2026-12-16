# Reglas globales del estudio (aplican a todos los agentes)

Estudio multiagente para videojuegos en **Babylon.js + TypeScript + Vite**.
El Director (`@director`) orquesta; los especialistas ejecutan una tarea cada uno.

## 0. Motor y stack (fijo)
- **Babylon.js** con paquetes npm: `@babylonjs/core`, `@babylonjs/loaders`, `@babylonjs/gui`,
  `@babylonjs/havok` solo si hay física, `@babylonjs/inspector` solo en desarrollo.
- **TypeScript** estricto y **Vite** como bundler. Juego en navegador (PC y móvil); Android con Capacitor al final.
- No mezclar versiones de paquetes ni usar builds UMD: solo ESM de npm.
- La versión instalada se registra en `docs/DECISIONES.md`.

## 1. Imports de Babylon.js
- Importar **siempre** desde la raíz del paquete:
  `import { Engine, Scene, MeshBuilder } from "@babylonjs/core";`
- **Nunca** desde rutas profundas (`@babylonjs/core/Meshes/...`): provoca fallos por
  efectos secundarios no importados.
- Si un tipo no se encuentra, revisa los `.d.ts` en `node_modules/@babylonjs/core` antes de improvisar.

## 2. Una sola cosa
Cada agente hace **una sola cosa y la hace bien**. Respuestas concisas (3–5 líneas al cerrar).

## 3. Comunicación solo por archivos en `docs/`
- Antes de trabajar: lee `docs/00_VISION.md` y solo el documento relevante a tu tarea.
- Al terminar: escribe tu resultado en tu archivo de salida (actualiza, no dupliques).
- No hables con el usuario: solo el Director lo hace.

## 4. Una tarea por turno
- Máximo una tarea por turno. No cargues archivos grandes completos: lee solo lo necesario.

## 5. Nada inventado
- No inventes assets, paquetes, APIs ni cifras.
- Si no estás seguro de una API de Babylon.js: usa la más simple y documentada, comprueba que
  compila con `tsc` y, si algo queda en duda, anótalo en `docs/PENDIENTES.md`.
- Si falta un asset: genera geometría/textura procedural (`MeshBuilder`, `DynamicTexture`) o anótalo.

## 6. Ambigüedad
- No asumas género, 2D/3D, plataforma ni estilo: están en `docs/00_VISION.md`.
- Si algo bloquea, escribe la duda para el Director y detente.

## 7. Código TypeScript
- Legible, comentado **en español**, **un archivo por responsabilidad**, máximo ~200 líneas.
- Sin `any` salvo justificación en un comentario.
- Sin duplicar lógica: extrae funciones/módulos reutilizables.
- Arquitectura modular con eventos y object pooling en lo repetitivo.
- Los datos ajustables (balance, VFX, niveles, textos) van en **JSON** dentro de `src/data` o
  `src/i18n`; nunca a fuego en el código.

## 8. Assets
- Todo asset externo debe ser de licencia libre (CC0 u equivalente) y registrarse en
  `docs/ASSETS_LICENCIAS.md` con origen, autor y licencia.
- Si no hay asset, se genera de forma procedural por código.
- Audio: el navegador exige un gesto del usuario antes de reproducir sonido.

## 9. Validación automática (obligatoria)
Tras **cada** cambio ejecuta, en este orden, y corrige hasta que no haya errores:

```bash
npx tsc --noEmit
npm run build
npx vitest run
```

No des una tarea por terminada si falla cualquiera de los tres pasos.

## Mapa de documentos
| Archivo | Contenido | Responsable |
|---|---|---|
| `docs/00_VISION.md` | género, 2D/3D, plataforma, público, pilares, alcance | director |
| `docs/01_MECANICAS.md` | core loop, controles, sistemas, progresión, economía, balance | mecanicas |
| `docs/02_NIVELES.md` | niveles, ritmo, curva, diagramas ASCII | niveles |
| `docs/03_NARRATIVA.md` | mundo, personajes, misiones, diálogos | narrativa |
| `docs/04_GUION_CINEMATICAS.md` | guiones + sección "Planos y cámara" | guionista + cinematografia |
| `docs/05_ARTE_Y_ESTILO.md` | estilo, paleta, especificaciones, prompts | arte |
| `docs/06_AUDIO.md` | SFX, música adaptativa, mezcla, AudioManager | audio |
| `docs/07_UI_UX.md` | menús, HUD, flujos, accesibilidad, táctil | ui_ux |
| `docs/08_ANIMACION.md` | ciclos, transiciones, máquinas de estado, juice | animacion |
| `docs/09_VFX_SHADERS.md` | gráficos ("Gráficos") y VFX ("VFX") | graficos + vfx |
| `docs/10_OPTIMIZACION.md` | rendimiento medido, plan | optimizacion |
| `docs/11_QA_REPORTES.md` | casos de prueba, bugs, balance | qa |
| `docs/12_LOCALIZACION.md` | idiomas, cadenas, adaptación cultural | localizacion |
| `docs/ASSETS_LICENCIAS.md` | inventario y licencias de assets | assets |
| `docs/PENDIENTES.md` | todo lo que falta | director |
| `docs/DECISIONES.md` | registro de decisiones | director |

## Carpetas
- `src/core` motor de juego, bucle, estados, guardado, entrada.
- `src/scenes` escenas de Babylon.js.
- `src/systems` sistemas de juego (animación, combate, progresión...).
- `src/graphics` calidad gráfica, materiales, post-proceso.
- `src/vfx` partículas y feedback de pantalla.
- `src/cinematics` CutsceneManager y secuencias.
- `src/audio` AudioManager y buses.
- `src/ui` GUI de Babylon.js (menús, HUD, táctil).
- `src/data` JSON de datos ajustables.
- `src/i18n` textos por idioma.
- `public/assets` modelos, texturas y audio.
- `tests` pruebas (Vitest y Playwright si aplica).
- `dist` build de producción.

## Flujo por fases
1. **Visión** — director → `00_VISION.md`.
2. **Preproducción** — mecanicas, narrativa, arte, niveles.
3. **Audiovisual** — guionista, cinematografia, audio, animacion, assets.
4. **Producción** — programador, graficos, vfx, ui_ux.
5. **Pulido** — optimizacion, qa, localizacion.
6. **Lanzamiento** — release.

**Prioridad absoluta:** prototipo jugable mínimo (escena + jugador + una mecánica) antes de pulir
arte o efectos. Al cerrar cada fase el Director revisa, actualiza `PENDIENTES.md` y pide confirmación.

## Convenciones
- Markdown en español, con tablas para valores concretos.
- Títulos de sección estables: otros agentes los referencian.
- En `docs/09_VFX_SHADERS.md` y `docs/04_GUION_CINEMATICAS.md` hay dos responsables:
  cada uno escribe **solo su sección**.
- Fechas `AAAA-MM-DD`. IDs estables (`D-001`, `BUG-007`, `N01`...).
