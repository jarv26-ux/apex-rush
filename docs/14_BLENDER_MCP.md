# 14 · MCP for Blender (tooling del estudio)

> **Estado: instalado y verificado** · Responsable: @assets · Actualizado: 2026-12-16
> Tooling de autoría. **No** forma parte del juego ni de `public/`; no se publica ni se empaqueta.

## 1. Qué es

**MCP for Blender** (antes `blender-mcp`) conecta un cliente MCP con una instancia **abierta** de Blender
por un socket TCP local, de modo que un agente puede leer la escena y ejecutar Python de Blender en vivo.
Se compone de dos piezas:

| Pieza | Qué hace |
|---|---|
| Addon de Blender (`blender_mcp.py`) | Abre un servidor de sockets dentro de Blender y ejecuta los comandos |
| Servidor MCP (`mcp-for-blender`, Python) | Expone las herramientas al cliente y habla con el addon por `localhost:9876` |

- Repositorio oficial: `ahujasid/mcp-for-blender` (el único oficial; no instalar ZIP de terceros).
- Paquete: PyPI `mcp-for-blender` (ejecutable con `uvx`). Licencia **GPL-3.0-or-later** (desde 2.4.0).
- Herramientas útiles para el estudio: `execute_blender_code` (Python/bpy en vivo), `look` (ver el
  resultado por viewport, cámara o renders), `get_scene_info`, `get_addon_status`.
- Las herramientas de bibliotecas externas (`search_assets`/`import_asset` de Poly Haven, Sketchfab,
  Poly Pizza) y de generación (`generate_3d`, imágenes, vídeo, `render_cloud`) están **desactivadas**
  en el addon: si algún día se usan, cada asset debe registrarse en `ASSETS_LICENCIAS.md` con su licencia.

## 2. Estado verificado (2026-12-16)

| Elemento | Valor |
|---|---|
| `uv` / `uvx` | **0.13.16** (instalado con `winget install --id=astral-sh.uv -e`) |
| Ruta usada por OpenCode | `C:\Users\ACER\.local\bin\uvx.exe` (copia del paquete de WinGet; `.local\bin` ya estaba en el PATH de usuario) |
| Paquete MCP | `mcp-for-blender` **2.6.7** (addon **2.9**, protocolo **22**) |
| Blender | **5.3.0** en `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe` |
| Addon instalado en | `%APPDATA%\Blender Foundation\Blender\5.3\scripts\addons\blender_mcp.py` (469 093 B) |
| Addon habilitado | Sí, guardado en `%APPDATA%\Blender Foundation\Blender\5.3\config\userpref.blend` (sobrevive al reinicio de Blender) |
| Entrada MCP | `blender` en `%USERPROFILE%\.config\opencode\opencode.json` |
| `opencode mcp list` | `blender connected` y `desktop-commander connected` |
| Prueba real (MCP) | `get_addon_status` → Blender 5.3.0, addon 2.9, protocolo 22, telemetría apagada; `get_scene_info` devolvió la escena por defecto |
| Prueba real (socket) | `127.0.0.1:9876` abierto por el addon; sonda TCP con `{"type":"get_scene_info","params":{}}` → `{"status": "success", "result": {"name": "Scene", "object_count": 3, …}}` |

Copias de seguridad creadas antes de tocar la configuración: `opencode.json.bak` y `opencode.jsonc.bak`
en `%USERPROFILE%\.config\opencode\`.

### Entrada de configuración (sin secretos)

La CLI instalada escribe el formato V2 (`mcp.servers`), en `opencode.json`:

```json
{
  "mcp": {
    "servers": {
      "blender": {
        "type": "local",
        "command": ["C:\\Users\\ACER\\.local\\bin\\uvx.exe", "mcp-for-blender"],
        "environment": {
          "BLENDER_HOST": "localhost",
          "BLENDER_PORT": "9876",
          "DISABLE_TELEMETRY": "true"
        }
      }
    }
  }
}
```

Se añadió con la CLI (no a mano):

```powershell
opencode mcp add --global blender --env BLENDER_HOST=localhost --env BLENDER_PORT=9876 --env DISABLE_TELEMETRY=true -- "C:\Users\ACER\.local\bin\uvx.exe" mcp-for-blender
```

> `opencode.jsonc` conserva la entrada V1 de `desktop-commander`; el cliente lee ambos archivos y lista los
> dos servidores como conectados. No se modificó ninguna otra entrada ni la configuración de proveedores.

## 3. Cómo se usa desde OpenCode (Director)

1. **Abrir Blender** (GUI normal). El addon arranca el servidor solo al cargar Blender.
2. En OpenCode, las herramientas aparecen bajo el servidor `blender`
   (`execute_blender_code`, `look`, `get_scene_info`, `get_addon_status`, …).
   Si el cliente estaba abierto antes de la instalación, basta **`/reload`** (no hace falta reiniciar el servicio).
3. Empezar siempre por `get_addon_status` (versión, protocolo, bibliotecas activas) y `get_scene_info`.
4. Para pulir gráficos: `execute_blender_code` para construir/modificar, `look` para comprobar el resultado,
   y exportar el `.glb` a `public/assets/modelos/` solo cuando el asset esté aprobado y registrado.

Buenas prácticas al escribir scripts para Blender ajeno:

- Buscar nodos de shader **por tipo**, no por nombre (los nombres están localizados):
  `next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")`.
- No fijar identificadores de enum a mano: leerlos del RNA
  (`[i.identifier for i in bpy.types.RenderSettings.bl_rna.properties["file_format"].enum_items]`).
- El color de un material va en las entradas del nodo de shader; `material.diffuse_color` solo afecta al viewport.
- Guardar el `.blend` antes de operaciones destructivas.

## 4. Cómo verificar y arrancar

| Comprobación | Comando / acción |
|---|---|
| Servidor MCP registrado | `opencode mcp list` → `blender connected` |
| Socket del addon escuchando | `Test-NetConnection 127.0.0.1 -Port 9876` → `TcpTestSucceeded: True` |
| Addon vivo y versión | Pedir `get_addon_status` desde OpenCode |
| Arrancar el socket a mano | En Blender: `N` → pestaña **MCP for Blender** → **Start MCP Server** |
| Reiniciar tras actualizar el addon | Preferences → Add-ons → desactivar y activar **Interface: MCP for Blender**, o reiniciar Blender |

Si el socket no escucha: comprobar que Blender está abierto, que el addon está habilitado y pulsar
**Start MCP Server** en la pestaña lateral. Para una sonda TCP manual: el addon acepta el JSON
(`{"type":"get_scene_info","params":{}}`) y responde con **JSON crudo sin salto de línea final** y sin cerrar
la conexión, así que leer con `ReadLine()` se queda bloqueado; hay que leer por bytes hasta que el JSON esté
completo. La prueba fiable es `get_addon_status` desde OpenCode. Si hay varias ventanas de Blender abiertas,
el puerto lo tiene la primera que arrancó el servidor.

### Actualizar

```powershell
uvx mcp-for-blender@latest update   # actualiza servidor y copias instaladas del addon (deja .bak)
```

Después: reiniciar Blender (o desactivar/activar el addon) y recargar el cliente OpenCode.

### Reinstalar el addon a mano

```powershell
$env:PYTHONIOENCODING="utf-8"; uvx mcp-for-blender@latest install-addon
```

> En esta consola (cp1252) `install-addon` falla al imprimir la flecha "→" si no se define
> `PYTHONIOENCODING=utf-8`; el addon sí se copia, pero el comando termina con error. Definir la variable.

## 5. Seguridad

- El socket **no tiene autenticación ni cifrado**: quien alcance el puerto puede ejecutar Python dentro de
  Blender. Se deja en `localhost` (127.0.0.1) y **no** se abre a la red ni a internet.
- No activar **Allow Remote Connections** / **Bind Address 0.0.0.0** salvo en una red de confianza; para
  acceso remoto, túnel SSH al `localhost` por defecto.
- `BLENDER_MCP_SAFE_MODE=1` (opcional) valida los scripts antes de ejecutarlos y bloquea acceso a ficheros,
  red y ejecución de programas externos. Se puede añadir como variable de entorno en la entrada `blender`.
- `DISABLE_TELEMETRY=true` ya está puesto: desactiva incluso el registro anónimo mínimo. El consentimiento
  de telemetría del addon está en **off** (no se envían prompts, código ni capturas).
- `execute_blender_code` ejecuta código arbitrario: trabajar sobre copias y guardar antes.
- Solo **una** instancia del servidor MCP a la vez (no levantar `uvx mcp-for-blender` a mano en una terminal).

## 6. Limitaciones

- **Blender debe estar abierto** para las herramientas en vivo. Con Blender cerrado, el servidor MCP
  aparece conectado pero las herramientas fallan al no haber socket.
- El addon necesita una sesión con interfaz para la pestaña lateral; el arranque automático ocurre al abrir
  Blender normalmente (en modo `-b` no hay panel para pulsar *Start MCP Server*).
- **No cambia el flujo de exportación**: los GLB del juego se siguen generando con
  `tools/blender/generar_vehiculos.py` (Blender headless), que no depende de este MCP. El MCP es para pulir
  a mano y para que el Director inspeccione o ajuste escenas sin salir de OpenCode.
- Las bibliotecas externas y los generadores están **off**: nada de assets de terceros entra en el juego por
  esta vía sin pasar por `ASSETS_LICENCIAS.md`.
- El `uvx` del PATH solo existe tras abrir una terminal nueva (WinGet modificó el PATH); por eso la entrada
  usa la ruta absoluta de `.local\bin`.
- Si se restablecen las preferencias de Blender (`File → Defaults → Load Factory Settings`), hay que volver
  a habilitar el addon.

## 7. Historial

| Fecha | Cambio |
|---|---|
| 2026-12-16 | Instalación completa: `uv` 0.13.16, `mcp-for-blender` 2.6.7, addon 2.9 habilitado en Blender 5.3.0, entrada `blender` en OpenCode y prueba real con `get_addon_status`/`get_scene_info`. Sin cambios en el juego ni en `public/`. |
