# Guía Rápida (Sin Tecnicismos) — Cómo Poner «Fuerza» en tu iPhone Gratis (0 €)

Tu aplicación ya está **100 % terminada, probada y lista**. Como Apple exige que una aplicación web instalable se abra la primera vez desde una dirección segura (`https://...`), vamos a usar **GitHub Pages** (100 % gratuito para siempre, sin tarjeta bancaria y sin caducidad semanal).

> **Privacidad total:** Aunque la página se cargue la primera vez desde ese enlace, **ninguno de tus entrenamientos ni rutinas se sube a internet**. Todo se guarda única y exclusivamente dentro de la memoria interna de tu iPhone.

---

## Paso 1: Crear tu cuenta y espacio gratuito en GitHub (2 minutos)

1. En tu MacBook, entra en **[https://github.com](https://github.com)** y crea una cuenta gratuita (o inicia sesión si ya tienes una).
2. Arriba a la derecha, pulsa el botón **`+`** y elige **«New repository»** (Nuevo repositorio).
3. Rellena solo dos cosas:
   - **Repository name:** escribe `fuerza-app` (sin espacios).
   - Marca **Public** (es necesario para que GitHub Pages sea gratis; recuerda que ahí solo está el diseño vacío de la app, jamás tus datos personales).
4. Pulsa el botón verde **«Create repository»** abajo del todo.

---

## Paso 2: Subir la carpeta desde tu MacBook (1 minuto)

En la pantalla que te acaba de abrir GitHub verás tu enlace del repositorio (algo como `https://github.com/TU_USUARIO/fuerza-app.git`).

1. En tu MacBook, abre la aplicación **Terminal** (puedes buscarla con `Cmd + Espacio` escribiendo *Terminal*).
2. Copia y pega estos **3 comandos** (cambiando `TU_USUARIO` por tu nombre de usuario de GitHub) y pulsa `Intro`:

```bash
cd "/Users/jesusmartinez96/Desktop/FITNESS APP"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/fuerza-app.git
git push -u origin main
```

*(Si te pide contraseña al hacer `git push`, GitHub te guiará en el navegador para autorizar tu MacBook; o si prefieres no usar Terminal en absoluto, puedes descargar gratis **[GitHub Desktop](https://desktop.github.com)**, arrastrar la carpeta `FITNESS APP` del Escritorio y pulsar **Publish repository**).*

---

## Paso 3: Activar el enlace web gratuito en GitHub Pages (30 segundos)

1. En la web de tu repositorio en GitHub, entra en la pestaña **Settings** (arriba a la derecha).
2. En el menú lateral izquierdo, haz clic en **Pages**.
3. Donde dice **Source** (Origen), cambia *Deploy from a branch* por **«GitHub Actions»**.
4. Espera **1 minuto** a que termine de ponerse en verde en la pestaña **Actions**. Tu dirección gratuita ya estará activa en:
   `https://TU_USUARIO.github.io/fuerza-app/`

---

## Paso 4: Instalarla en la pantalla de inicio de tu iPhone (30 segundos)

1. Coge tu **iPhone** y abre ese enlace (`https://TU_USUARIO.github.io/fuerza-app/`) usando **Safari** *(importante: usa Safari, no Chrome)*.
2. Pulsa el icono central inferior de **Compartir** (el cuadrado con la flecha hacia arriba).
3. Desliza hacia abajo y toca **«Añadir a pantalla de inicio»** → pulsa **«Añadir»** arriba a la derecha.

¡Listo! Ya tienes el icono oscuro de **Fuerza** junto al resto de tus apps en el iPhone:
- Se abre a **pantalla completa** sin barras del navegador.
- Funciona al **100 % en Modo Avión o en sótanos de gimnasio sin cobertura**.
- No caduca nunca ni cuesta un solo euro.

---

## Consejo de Oro para No Perder Nunca tu Historial
Como todos tus datos viven solo en tu iPhone (sin cuentas ni nube), entra de vez en cuando (por ejemplo, una vez al mes o antes de cambiar de iPhone) en la pestaña **«Datos»** de la app y pulsa **«Exportar copia de seguridad (.json)»** para guardarla en tu carpeta **Archivos / iCloud Drive**. Con ese archivo podrás restaurar todo tu historial en cualquier momento con un toque.
