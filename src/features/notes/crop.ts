/** Where to place a full page image inside a frame so only the box [ymin, xmin, ymax, xmax] (0–1000) shows. */
export function cropLayout(box: [number, number, number, number], frameWidth: number, imageAspect: number) {
  const [ymin, xmin, ymax, xmax] = box;
  const bw = Math.max(0.04, (xmax - xmin) / 1000);
  const bh = Math.max(0.04, (ymax - ymin) / 1000);
  const imageWidth = frameWidth / bw;
  const imageHeight = imageWidth / imageAspect;
  return {
    imageWidth: Math.round(imageWidth),
    imageHeight: Math.round(imageHeight),
    frameHeight: Math.round(bh * imageHeight),
    left: Math.round((-xmin / 1000) * imageWidth) || 0,
    top: Math.round((-ymin / 1000) * imageHeight) || 0,
  };
}
