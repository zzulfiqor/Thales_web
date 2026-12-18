export function productImageUrl(value) {
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.href.length <= 1000
    )
      return url.href;
  } catch {
    // An empty or malformed field has no usable image URL.
  }
  return "";
}

export function companionImages(recommendations) {
  const images = new Map();
  for (const product of recommendations) {
    if (!product.image) continue;
    for (const ref of [product.key, product.productUrl, product.affiliateUrl])
      if (ref) images.set(ref, product.image);
  }
  return images;
}

export function applyMissingPhotos(products, photos) {
  const byId = new Map(photos.map((p) => [p.id, p]));
  return products.map((product) => {
    const update = byId.get(product.id);
    if (
      !product.image &&
      update?.image &&
      product.url === update.url &&
      product.sourceKey === update.sourceKey
    )
      return { ...product, image: update.image };
    return product;
  });
}

export async function readLocalPhoto(file) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8 * 1024 * 1024 ||
    !file.size
  )
    throw new Error("Pilih foto JPG, PNG, atau WebP hingga 8 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(ratio * bitmap.width));
    canvas.height = Math.max(1, Math.round(ratio * bitmap.height));
    canvas
      .getContext("2d")
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const photo = canvas.toDataURL("image/webp", 0.76);
    if (photo.length > 160000)
      throw new Error(
        "Pilih foto yang lebih kecil agar muat di penyimpanan browser.",
      );
    return photo;
  } finally {
    bitmap.close();
  }
}
