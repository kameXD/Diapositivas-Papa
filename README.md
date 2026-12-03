# El problema del desarrollo y de la cultura ética

Presentación para la asignatura Ética Profesional de la Maestría en Economía y Finanzas. Incluye 24 diapositivas, 40 minutos de exposición y cinco minutos de preguntas.

## Abrir y descargar

- Abra `Presentacion_Etica.pptx` en PowerPoint. El archivo incluye las notas del presentador. En Impress también puede consultar y editar las diapositivas.
- Abra `Presentacion_Etica.pdf` para consultar o compartir la versión de 24 páginas.
- Extraiga el ZIP completo y abra `index.html` en un navegador de escritorio. Mantenga junto al HTML las carpetas `assets` y `src` y los dos documentos para que las descargas funcionen. Si su navegador administrado bloquea archivos locales, ejecute `npm run serve` o `python3 -m http.server 3000` desde la carpeta del proyecto y abra `http://localhost:3000`. El sitio también admite alojamiento estático.
- Navegue con las flechas, los botones o el selector. Use **Pantalla completa** para proyectar y el botón correspondiente para salir. Inicio y Fin llevan a la primera y última diapositiva.

## Regenerar

Requiere Node.js 22 o posterior, npm y los recursos locales incluidos. La exportación del PDF requiere `soffice` de LibreOffice y `pdfinfo` de Poppler. La comprobación usa Chromium, Python 3 y `pdftoppm` / `pdftotext` de Poppler.

```sh
npm ci
npm run build
npm run export
npm run verify
```

- Edite `src/contenido.json` para actualizar el texto compartido. `src/notas.json` contiene las orientaciones que aparecen en las notas de PowerPoint. El diseño común está en `src/layout.js`. La interfaz web está en `src/plantilla.html`, `src/estilos.css` y `src/navegacion.js`.
- `npm run build` regenera el PowerPoint, el HTML y los iconos locales. `npm run export` exporta el PowerPoint mediante Impress y habilita su descarga en HTML.
- Ajuste `CHROMIUM_PATH` si Chromium no está en `/usr/bin/chromium`. Las capturas de verificación se guardan en `.qa/`.
- Para repetir los recortes de la lámina ilustrada, instale ImageMagick y ejecute `bash scripts/preparar-ilustraciones.sh assets/originales/lamina_editorial.png`. Si se obtienen retratos auténticos con permiso de reutilización, incorpórelos en JPG con los nombres de `Creditos_imagenes.md`, actualice los créditos y regenere.
- No se necesita conexión para exponer. Las direcciones DOI se incluyen como referencias consultables al disponer de conexión.
