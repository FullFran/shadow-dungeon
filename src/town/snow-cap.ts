/** Snow, its shaded lower edge. */
const SNOW = [240, 246, 254] as const;
const SHADE = [150, 172, 208] as const;

/**
 * Lays winter on a sprite in place: moss and leaves (every green pixel) freeze
 * to a pale blue of the same lightness, and each column keeps its outline and
 * gets two or three pixels of snow under it with a blue lower edge, so the
 * sprite still reads against a snowy ground. Transparent pixels stay so.
 */
export function snowCap(data: Uint8ClampedArray, width: number, height: number): void {
  for (let i = 0; i < width * height * 4; i += 4) {
    const [r, g, b, a] = [data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!];
    if (a < 128 || g < b + 24 || g < r * 0.92) continue;
    const light = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    data[i] = 40 + light * 190;
    data[i + 1] = 58 + light * 200;
    data[i + 2] = 92 + light * 210;
  }
  const thick = height < 20 ? 2 : 3;
  for (let x = 0; x < width; x++) {
    let top = 0;
    while (top < height && data[(top * width + x) * 4 + 3]! < 128) top++;
    const depth = thick + ((x * 7 + 3) % 5 >> 1);
    for (let y = top + 1; y <= top + depth && y < height; y++) {
      const i = (y * width + x) * 4;
      if (data[i + 3]! < 128) break;
      const colour = y >= top + depth - 1 ? SHADE : SNOW;
      for (let c = 0; c < 3; c++) data[i + c] = colour[c]!;
    }
  }
}
