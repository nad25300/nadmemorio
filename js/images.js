/* Prépare une photo de la galerie pour le jeu :
 * recadrage au format carte (3:4), redimensionnement et compression JPEG.
 * Une photo de 4 Mo devient ~60 Ko : rapide et léger. */
const OUT_W = 480;
const OUT_H = 640;

function loadImg(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Image illisible")); };
    img.src = url;
  });
}

/** Photo entière (sans recadrage), en plus grand : pour le calendrier de l'Avent où l'on cherche des détails. */
export async function processImageFull(file, maxSide = 1600) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch (_) { src = await loadImg(file); }
  const k = Math.min(1, maxSide / Math.max(src.width, src.height));
  const w = Math.round(src.width * k), h = Math.round(src.height * k);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, w, h);
  if (src.close) src.close();
  const blob = await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Compression impossible"))), "image/jpeg", 0.86));
  return { blob, w, h };
}

export async function processImage(file) {
  let src;
  try {
    src = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch (_) {
    src = await loadImg(file);
  }
  const w = src.width, h = src.height;
  const target = OUT_W / OUT_H;
  let sw, sh, sx, sy;
  if (w / h > target) {           // photo plus large que la carte : on coupe les côtés
    sh = h; sw = h * target; sx = (w - sw) / 2; sy = 0;
  } else {                        // photo plus haute : on garde plutôt le haut (visages)
    sw = w; sh = w / target; sx = 0; sy = (h - sh) * 0.3;
  }
  const canvas = document.createElement("canvas");
  canvas.width = OUT_W; canvas.height = OUT_H;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, OUT_W, OUT_H);
  if (src.close) src.close();
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Compression impossible"))), "image/jpeg", 0.85));
}
