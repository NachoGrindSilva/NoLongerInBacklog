# No Longer In Backlog

Diario personal de videojuegos terminados, multiples funcionalidades.

## Características

- **Portada animada 3D** con las portadas de tus juegos terminados del año.
- **Now Playing**: carrusel frontal 3D para hasta 6 títulos en curso.
- **Colecciones de favoritos**: *De toda la vida*, *Soundtracks*, *Por año* y *Década* (en abanico interactivo, cuadrícula o lista).
- **Creación imagenes HD**: exportación en 9:16 (1080×1920) y 16:9 (1600×900) con color de acento adaptable a la portada.
- **Modo lectura automático en GitHub Pages**: publica tu diario en línea, solo lectura.

## Uso local (para editar o usar tu propia instancia)

1. Clona este repositorio e instala dependencias:
   ```bash
   git clone https://github.com/NachoGrindSilva/NoLongerInBacklog.git
   cd NoLongerInBacklog
   npm install
   ```

2. Obtén una API key gratuita en [RAWG API](https://rawg.io/apidocs).

3. Copia `.env.example` a `.env` y coloca tu clave:
   ```bash
   cp .env.example .env
   ```
   Edita `.env`:
   ```env
   RAWG_API_KEY=tu_api_key_de_rawg
   PORT=3000
   JWT_SECRET=una_clave_secreta_aleatoria
   ```

4. Inicia el servidor local:
   ```bash
   npm start
   ```
   Abre `http://localhost:3000`.

## Publicar tu diario en GitHub Pages (solo lectura)

1. En tu PC local, registra y actualiza tus juegos normalmente en `http://localhost:3000`.
2. Cuando quieras actualizar tu página pública, genera el snapshot estático:
   ```bash
   npm run export-static
   ```
   Esto exporta tu biblioteca actual a `public/data/site-data.json` (sin exponer `.env` ni `backlog.db`).
3. Sube los cambios a GitHub:
   ```bash
   git add .
   git commit -m "Actualizar diario de juegos"
   git push
   ```
4. En tu repositorio de GitHub, ve a **Settings → Pages → Build and deployment → Source** y selecciona **GitHub Actions**. El workflow incluido (`.github/workflows/pages.yml`) publicará la carpeta `public/` automáticamente en modo solo lectura.
