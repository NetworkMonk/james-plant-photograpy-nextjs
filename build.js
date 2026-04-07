const esbuild = require("esbuild");
const fs = require("fs");

const watch = process.argv.includes("--watch");
const SITE_URL = "https://jamesplantphotography.co.uk";

// Ensure output dirs exist
fs.mkdirSync("public/js",  { recursive: true });
fs.mkdirSync("public/css", { recursive: true });

// ---- Gallery HTML generation -----------------------------------

function buildGallery() {
  const collectionsPath = "public/data/collections.json";
  const templatePath    = "src/gallery.html";
  const outputPath      = "public/gallery.html";

  if (!fs.existsSync(collectionsPath) || !fs.existsSync(templatePath)) return;

  const data     = JSON.parse(fs.readFileSync(collectionsPath, "utf8"));
  const template = fs.readFileSync(templatePath, "utf8");

  // Flatten all photos with their collection metadata.
  // Each entry in col.photos is a path relative to /img/photos/
  // e.g. "unsorted/DSC00058.jpg" or "portraits/DSC00058.jpg"
  const allPhotos = [];
  data.collections.forEach((col) => {
    col.photos.forEach((filepath) => {
      allPhotos.push({
        src: `/img/photos/${filepath}`,
        collection: col.id,
        label: col.label,
        alt: `${col.label} photography by James Plant`,
      });
    });
  });

  // ---- Static gallery grid HTML --------------------------------
  // Each item is a <button> with data attributes the JS reads for
  // filtering and lightbox — no runtime fetch needed.
  const gridHTML = allPhotos.length === 0
    ? '<p class="gallery-empty">Photos coming soon.</p>'
    : allPhotos.map((photo, i) => `
      <button
        class="gallery-item"
        data-collection="${photo.collection}"
        data-src="${photo.src}"
        data-alt="${photo.alt}"
        data-index="${i}"
        aria-label="${photo.alt}"
        role="listitem"
      ><img
          src="${photo.src}"
          alt="${photo.alt}"
          loading="${i < 6 ? "eager" : "lazy"}"
          decoding="async"
          width="600"
          height="400"
        /></button>`.trim()
    ).join("\n      ");

  // ---- ImageGallery schema markup ------------------------------
  const imageObjects = allPhotos.map((photo) => ({
    "@type": "ImageObject",
    contentUrl: `${SITE_URL}${photo.src}`,
    description: photo.alt,
    author: {
      "@type": "Person",
      name: "James Plant",
    },
  }));

  const schema = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: "Gallery — James Plant Photography",
    description:
      "Portrait, maternity, family, newborn and fashion photography by James Plant, Essex and London.",
    url: `${SITE_URL}/gallery.html`,
    author: {
      "@type": "Person",
      name: "James Plant",
      url: SITE_URL,
    },
    image: imageObjects,
  };

  const schemaTag = `<script type="application/ld+json">\n  ${JSON.stringify(schema, null, 2)}\n  </script>`;

  // ---- Inject into template ------------------------------------
  let html = template
    .replace("<!-- GALLERY:START --><!-- GALLERY:END -->", `<!-- GALLERY:START -->\n      ${gridHTML}\n      <!-- GALLERY:END -->`)
    .replace("<!-- SCHEMA:START --><!-- SCHEMA:END -->",   `<!-- SCHEMA:START -->\n  ${schemaTag}\n  <!-- SCHEMA:END -->`);

  fs.writeFileSync(outputPath, html, "utf8");
  console.log(`[gallery] Built ${allPhotos.length} photos → public/gallery.html`);
}

// ---- esbuild options -------------------------------------------

const jsOptions = {
  entryPoints: {
    main:    "src/js/main.js",
    gallery: "src/js/gallery.js",
    booking: "src/js/booking.js",
  },
  bundle:   true,
  minify:   true,
  outdir:   "public/js",
  target:   ["es2018"],
  logLevel: "info",
};

const cssOptions = {
  entryPoints: ["src/css/main.css"],
  bundle:   true,
  minify:   true,
  outdir:   "public/css",
  logLevel: "info",
};

// ---- Watch or build --------------------------------------------

if (watch) {
  // Initial gallery build
  buildGallery();

  // Watch collections.json and gallery template for changes
  const watchTargets = ["public/data/collections.json", "src/gallery.html"];
  watchTargets.forEach((file) => {
    if (fs.existsSync(file)) {
      fs.watch(file, () => {
        console.log(`[gallery] ${file} changed, rebuilding…`);
        buildGallery();
      });
    }
  });

  Promise.all([
    esbuild.context(jsOptions).then((ctx) => ctx.watch()),
    esbuild.context(cssOptions).then((ctx) => ctx.watch()),
  ]).then(() => {
    console.log("Watching for changes...");
  });
} else {
  buildGallery();
  Promise.all([esbuild.build(jsOptions), esbuild.build(cssOptions)]).then(() => {
    console.log("Build complete.");
  });
}
