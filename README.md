# M.I.A.

Asistente personal de voz. Se abre en el navegador de cualquier móvil u ordenador y se puede instalar («Añadir a pantalla de inicio»).

- `publico/`: la app. `servidor/`: cuentas, memoria compartida entre aparatos, cerebro de prueba y panel de administración.
- Cloudflare despliega este repo solo al recibir cambios (`wrangler.jsonc`). La base de datos D1 «mia-datos» se crea sola.
- La clave del panel (`ADMIN_KEY`) es un *Secret* de Cloudflare: nunca va en el código.

Este repo se genera automáticamente desde el repo privado (`tools/build_web.py`). No lo edites a mano.
