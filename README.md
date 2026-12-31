# Ventana de voz de AM

Página que se abre desde el bot de Telegram. Convierte la pregunta hablada en texto **en el propio teléfono**. El audio no se envía: la política de seguridad de `index.html` solo permite conexiones a este mismo sitio. Al bot le llega únicamente el texto que la persona confirma.

- `index.html`, `estilo.css`, `app.js`, `motor.js`: propios.
- `tinyasr.wasm` y `es.tzf.gz` (modelo `en-es-it-pt`): [TinyASR](https://github.com/dkaraush/tinyasr), versión `c2e03f26442ab2e4b9e14c3919a85eede2f86d84`, sin modificar. Licencia Apache 2.0, en `LICENSE-tinyasr`.
- `vad.onnx.gz`: [Silero VAD](https://github.com/snakers4/silero-vad), licencia MIT, copiado de TinyASR.

No contiene leyes, claves ni datos de usuarios.

`videos/`: dos videos de presentación de AM (cómo usarlo y de qué trata). No muestran datos de usuarios.

`leyes/`: buscador de leyes de El Salvador con los textos y PDF publicados por la Asamblea Legislativa. Necesita internet. PDF.js: Apache 2.0, en `leyes/LICENSE-pdfjs.txt`.
