/* Configuración de Eleventy: plantillas en /src, contenido en /contenido, sitio generado en /_site */
const iconos = require("./src/_data/iconos.json");

module.exports = function (eleventyConfig) {
  // Archivos que se copian tal cual al sitio publicado
  eleventyConfig.addPassthroughCopy({ "src/estilos.css": "estilos.css", "src/sitio.js": "sitio.js", "src/red.js": "red.js", "src/admin": "admin", "public": "/" });

  // Al editar el contenido con `npm run dev`, el sitio se vuelve a generar
  eleventyConfig.addWatchTarget("./contenido/");

  // JSON legible para mostrar en la página (Nunjucks lo escapa solo)
  eleventyConfig.addFilter("jsonLindo", (v) => JSON.stringify(v, null, 2));
  // JSON para poner dentro de una etiqueta <script>
  eleventyConfig.addFilter("jsonScript", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));
  // Recorta un texto largo y agrega puntos suspensivos
  eleventyConfig.addFilter("recortar", (s, n) => {
    s = String(s || "");
    return s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, "") + "…";
  });

  // Ícono de área del kit de marca: {{ "adn" | icono("negativo") | safe }}. Versiones: color (fondo claro) y negativo (fondo verde)
  let n = 0;
  eleventyConfig.addFilter("icono", (clave, version) => {
    const dibujo = iconos[clave] && iconos[clave][version || "color"];
    if (!dibujo) return "";
    n++; // los identificadores internos del dibujo no se pueden repetir en la página
    return '<svg class="aico" viewBox="0 0 96 96" aria-hidden="true">' + dibujo.replace(/(\bid="|url\(#)([\w-]+)/g, (m, a, b) => a + b + "n" + n) + "</svg>";
  });

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    templateFormats: ["njk"],
    htmlTemplateEngine: "njk",
  };
};
