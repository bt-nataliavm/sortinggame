/* An item's picture, cut from its atlas (art/items/i<n>.webp: 148 x 285 cells, 144 x 281 pictures, 8 x 5). */
export function spriteStyle(k, w) {
  const f = w / 144,
    j = k % 40;
  return (
    `width:${w}px;height:${(281 * f).toFixed(2)}px;background-image:url(art/items/i${Math.floor(k / 40)}.webp);background-size:${(1184 * f).toFixed(2)}px ${(1425 * f).toFixed(2)}px;` +
    `background-position:${(-(((j % 8) * 148 + 2) * f)).toFixed(2)}px ${(-((Math.floor(j / 8) * 285 + 2) * f)).toFixed(2)}px`
  );
}
