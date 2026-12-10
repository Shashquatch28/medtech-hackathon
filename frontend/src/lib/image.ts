/** Downscale an image file to a JPEG data URL (keeps localStorage + request size small). */
export async function toJpegDataUrl(blob: Blob, max = 1024, quality = 0.88): Promise<string> {
  const bmp = await createImageBitmap(blob);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}
export const stripDataUrl = (d: string) => d.slice(d.indexOf(",") + 1);
