# Igui en internet — cuentas + vídeos

Servidor público **pequeño y seguro** de Igui. Solo hace dos cosas: **crear cuenta / entrar** (con la contraseña guardada como hash scrypt) y, al entrar, mostrar los **vídeos de presentación de uno en uno**. No incluye nada del taller (ni crear, ni borrar, ni apagar): eso se queda en tu PC.

Sin dependencias: solo Node (>= 20).

## Probarlo en tu PC

```
cd web-cuentas
node construye.mjs   # arma public/ desde ../studio (hazlo cada vez que cambie el login o los vídeos)
node server.js       # abre http://localhost:8080
```

## Subirlo a Render (gratis)

1. Entra en https://render.com y crea una cuenta (puedes usar tu GitHub).
2. Sube esta carpeta `web-cuentas` a un repositorio de GitHub (yo te ayudo con eso). **Importante:** la carpeta `public/` debe estar subida (ya va hecha); Render no la reconstruye.
3. En Render: **New +** → **Blueprint**, elige el repo. Detecta `render.yaml` y crea el servicio `igui-cuentas` en plan **Free**.
   - (O **New +** → **Web Service**, repo, Build: `npm install`, Start: `node server.js`.)
4. Espera a que ponga **Live**. Te da una dirección tipo `https://igui-cuentas.onrender.com`. ¡Esa es tu página!

### Avisos del plan gratis
- La página **se duerme** tras un rato sin visitas: la primera carga luego tarda ~30 s.
- El disco **no es permanente**: las cuentas se **reinician** cuando Render reinicia o actualiza.

### Cuentas que no se borran (cuando quieras)
Sube el servicio a un plan de pago, añade un **Disk** montado en `/datos` y la variable `IGUI_DATOS=/datos`. En `render.yaml` está el ejemplo comentado.

## Qué hay aquí
- `server.js` — el servidor público (solo cuentas + estáticos, con freno anti-fuerza-bruta y cookies seguras tras HTTPS).
- `cuentas.js` — registro/entrada con hash scrypt (igual que en Igui).
- `construye.mjs` — copia el login, el arte y los vídeos del estudio a `public/`.
- `public/` — lo que se sirve (generado).
