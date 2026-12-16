# Estudio multiagente · Babylon.js

## Jugar ahora

**APEX RUSH 0.1.0:** https://jarv26-ux.github.io/apex-rush/ (PC y móvil, HTTPS, sin instalación)

Proyecto OpenCode con **18 agentes** (1 Director + 17 especialistas) que desarrollan un
videojuego en **Babylon.js + TypeScript + Vite**, comunicándose solo por archivos en `docs/`.

- Modelo de todos los agentes: `opencode/deepseek-v4.1-flash-free` (DeepSeek V4.1 Flash Free).
- Agente por defecto del proyecto: `director`.
- Validación obligatoria: `npx tsc --noEmit`, `npm run build`, `npx vitest run`.

## Arranque rápido

```bash
npm install      # ya ejecutado; reinstala si borras node_modules
npm run dev      # servidor de desarrollo en http://localhost:5173
npm run build    # typecheck + build de producción en /dist
npm test         # tests con Vitest
```

## Agentes

| Agente | Modo | Qué hace | Salida |
|---|---|---|---|
| `@director` | primary | Entrevista, visión, delega, revisa fases, inicializa el proyecto | `00_VISION`, `DECISIONES`, `PENDIENTES` |
| `@mecanicas` | subagent | Core loop, controles, sistemas, economía, balance | `01_MECANICAS.md` + `src/data/*.json` |
| `@niveles` | subagent | Niveles, ritmo, curva, ASCII | `02_NIVELES.md` + JSON de niveles |
| `@narrativa` | subagent | Mundo, personajes, misiones, diálogos | `03_NARRATIVA.md` + JSON de diálogos |
| `@guionista` | subagent | Guiones de cinemáticas y tráiler | `04_GUION_CINEMATICAS.md` |
| `@cinematografia` | subagent | Planos, cámara, luz, storyboard, CutsceneManager | sección de `04` + `src/cinematics` |
| `@arte` | subagent | Dirección de arte, paleta, especificaciones, prompts | `05_ARTE_Y_ESTILO.md` |
| `@assets` | subagent | Modelos/texturas libres o procedurales, licencias | `ASSETS_LICENCIAS.md` + `public/assets` |
| `@graficos` | subagent | PBR, sombras, post-proceso, calidad Bajo/Medio/Alto | `09` + `src/graphics` |
| `@vfx` | subagent | Partículas, impactos, clima, shake, hit-stop | `09` + `src/vfx` |
| `@animacion` | subagent | AnimationGroup, blending, máquinas de estado, juice | `08_ANIMACION.md` + `src/systems/animation` |
| `@audio` | subagent | SFX, música adaptativa, mezcla, AudioManager | `06_AUDIO.md` + `src/audio` |
| `@ui_ux` | subagent | Menús, HUD, táctil, accesibilidad con @babylonjs/gui | `07_UI_UX.md` + `src/ui` |
| `@programador` | subagent | Bucle, escenas, entrada, estados, guardado, pooling | `src/` |
| `@optimizacion` | subagent | FPS, draw calls, instancias, LOD, hardware scaling | `10_OPTIMIZACION.md` |
| `@qa` | subagent | Casos de prueba, Vitest, Playwright, bugs | `11_QA_REPORTES.md` + `tests/` |
| `@localizacion` | subagent | JSON por idioma, multi-idioma, cultura | `12_LOCALIZACION.md` + `src/i18n` |
| `@release` | subagent | Build Vite, PWA opcional, Android con Capacitor | `dist/` + `CHANGELOG.md` |

## Cómo usarlo

1. Abre OpenCode en esta carpeta; el agente por defecto es `director`.
2. Responde la entrevista (género, 2D/3D, plataforma, estilo, alcance).
3. El Director rellena `docs/00_VISION.md` y busca el **prototipo jugable mínimo** cuanto antes.
4. Invocación directa de un especialista: `@vfx`, `@graficos`, `@ui_ux`, `@qa`...

## Estructura

```text
.opencode/agents/     18 definiciones de agentes (.md)
.opencode/opencode.json
AGENTS.md             reglas globales (se cargan automáticamente)
docs/                 17 documentos de trabajo
src/                  core, scenes, systems, graphics, vfx, cinematics, audio, ui, data, i18n
public/assets/        models, textures, audio
tests/                Vitest (y Playwright si aplica)
dist/                 build de producción
```

## Notas técnicas

- Esta versión de OpenCode (V2) descubre agentes en `.opencode/agents/` (y también en `agent/`).
- Frontmatter nativo V2: `description`, `mode`, `model`, `permissions`, `color`, `steps`.
  El campo `tools` de V1 está obsoleto; `permissions` es su equivalente funcional
  (p. ej. `@mecanicas` no puede lanzar subagentes).
- Si `opencode/deepseek-v4.1-flash-free` no estuviera disponible, borra la línea `model:`
  de cada agente y heredarán el modelo configurado por defecto.
