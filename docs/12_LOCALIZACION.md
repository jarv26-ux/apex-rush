# 12 · Localización

> **Estado: implementado (solo español)** · Responsable: @localizacion · Fuente: `00_VISION.md` · Actualizado: 2026-12-16
> Cadenas: `src/i18n/es.json` · Cargador: `src/i18n/index.ts`

## 1. Idiomas
| Idioma | Código | Prioridad | Estado |
|---|---|---|---|
| Español | `es` | 1 | Implementado (50 claves); `idiomaPorDefecto: "es"` en `config.json` |
| Inglés | `en` | 2 | Pendiente (no hay archivo) |

## 2. Inventario de cadenas
| Grupo | Claves | Texto origen (ejemplo) | Contexto | Límite práctico |
|---|---|---|---|---|
| App | `app.titulo`, `app.subtitulo` | "APEX RUSH", "ARCADE RACING" | Título del menú | 10 / 16 caracteres |
| Menú | `menu.jugar`, `menu.elegir`, `menu.mejorVuelta`, `menu.sinRegistro`, `menu.calidad`, `menu.sonido`, `menu.si`, `menu.no`, `menu.controles`, `menu.controlesTactil`, `menu.pista` | "CORRER", "ELIGE TU CATEGORÍA", "MEJOR VUELTA", "SÍ", "NO" | Botones, etiquetas y ayuda del menú | Botones 6–10; ayuda 2 líneas en vertical |
| Categorías | `cat.hipercar.desc`, `cat.f1.desc`, `cat.nascar.desc`, `cat.motogp.desc` | "Superauto de calle: rápido, estable y fácil de llevar." | Descripción bajo el selector | 1–2 líneas (52·e de alto) |
| Estadísticas | `stat.velocidad`, `stat.aceleracion`, `stat.agarre`, `stat.giro` | "Velocidad", "Aceleración", "Agarre", "Giro" | Barras de estadísticas | ≤ 12 caracteres |
| HUD | `hud.vuelta`, `hud.mejor`, `hud.nitro`, `hud.kmh`, `hud.pausa`, `hud.reanudar`, `hud.reiniciar`, `hud.menu`, `hud.cuenta.3/2/1/ya`, `hud.vueltaRapida`, `hud.record`, `hud.ultimaVuelta`, `hud.meta`, `hud.fueraPista` | "VUELTA", "NITRO", "PAUSA", "¡YA!", "¡VUELTA RÁPIDA!" | HUD en carrera, avisos y overlay de pausa | Mensajes ≤ 24 caracteres; botones ≤ 10 |
| Fin de carrera | `fin.titulo`, `fin.posicion`, `fin.mejorVuelta`, `fin.record`, `fin.sinVuelta` | "CARRERA TERMINADA", "POSICIÓN", "¡NUEVO RÉCORD PERSONAL!", "--:--.--" | Overlay de fin | Título ≤ 20; aviso ≤ 26 |
| Táctil | `touch.izq`, `touch.der`, `touch.gas`, `touch.freno`, `touch.nitro`, `touch.derrape`, `touch.pausa` | "<", ">", "ACELERAR", "FRENO", "NITRO", "DRIFT", "II" | Botones táctiles | `touch.gas` ≤ 8 (ancho de botón dinámico); resto ≤ 5 |

- Claves definidas pero no consumidas actualmente: `menu.elegir` y `menu.pista` (reservadas para futuras pantallas). Las descripciones de categoría se resuelven dinámicamente como `cat.${id}.desc`.
- Nombres de categorías, rivales y números vienen de `categorias.json` y `rivales.json` (no se traducen en el MVP).

## 3. Formato
- JSON plano `clave: texto` con las mismas claves en todos los idiomas; el español es la base y el único idioma registrado.
- `src/i18n/index.ts` expone `t(clave)` y `setIdioma(idioma)`; si falta la clave devuelve la propia clave (visible en pantalla) y avisa por consola en desarrollo.
- No hay dependencia de librería i18n; los textos se resuelven al construir cada UI (el idioma no cambia en caliente en el MVP).
- Para añadir un idioma: crear `src/i18n/<codigo>.json` con las 50 claves, ampliar `Idioma` y `TEXTOS` en `index.ts` y añadir un selector en el menú si se desea.

## 4. Reglas de estilo
- Tratamiento de tú en imperativo ("ELIGE TU CATEGORÍA", "CORRER", "REANUDAR").
- Títulos y botones en MAYÚSCULAS; descripciones en minúsculas con punto final; signos de apertura `¡` y acentos y `ñ` correctos (`POSICIÓN`, `MENÚ`, `AÑO` si se añade).
- Unidades: `km/h` en minúsculas; tiempos como `mm:ss.cc`; posiciones como `1º/6` (ordinal masculino `º`).
- Números y fechas no se muestran al jugador salvo tiempos y posiciones; no hay formato regional pendiente.

## 5. Riesgos
- **Textos que se cortan:** descripciones y ayuda usan `textWrapping = true` con alturas fijas; en inglés suelen ser más cortos, pero conviene revisar en 390×844.
- **Longitudes en botones:** los botones de pausa y fin usan anchos fijos (pila 300·e / 420·e); textos como "REANUDAR" caben, pero traducciones más largas (p. ej. "FORTSETZEN") podrían desbordar. `touchGas` calcula su ancho con la longitud de la etiqueta (`touch.gas`: "ACELERAR", 8 caracteres, ya no aplica el límite de 5); traducciones más largas deben revisarse en 390×844 porque el botón crece hacia la izquierda y puede acercarse a `touchFreno` y a los botones de dirección.
- **Glifos:** la fuente es `Segoe UI, Arial, sans-serif`; los caracteres españoles están verificados. Para otros alfabetos haría falta fuente con cobertura.
- **Concatenaciones:** los textos de vuelta se construyen como `` `${t("hud.vuelta")} ${numero} · ${tiempo}` ``, lo que puede requerir orden distinto en otros idiomas.
- **Fallback visible:** una clave mal escrita devuelve la propia clave (visible en pantalla) y avisa por consola en desarrollo; las pruebas de i18n comprueban las claves críticas.

## 6. Adaptación cultural
- Sin referencias culturales, chistes ni modismos regionales; solo nombres de vehículos y competiciones (Lamborghini Huracán, Ford Mustang, Mercedes-AMG, Fórmula 1, NASCAR, MotoGP), modos (Carrera, Derrape, Mixto) y rivales ficticios (Vega, Nitro, Kira, Rex, Nova).
- Colores y símbolos son neutros; no hay banderas, monedas ni clasificaciones por edad.
- La referencia a Top Gear/Forza Horizon/Asphalt 8 es solo de inspiración en documentación; no aparece ninguna marca en los textos del juego.

## 7. Checklist de QA de idioma
- [x] Longitud de textos en pantalla (revisada en capturas 1280×720, 390×844 y 844×390)
- [x] Acentos, `ñ` y signos `¡` verificados en `es.json` y en capturas
- [ ] RTL si aplica (no aplica por ahora; solo `es`)
- [x] Capturas por pantalla (menú, carrera, pausa, fin; escritorio y móvil)
- [x] Test automático de claves i18n en `tests/catalogo.test.ts`
