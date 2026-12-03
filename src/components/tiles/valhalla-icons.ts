import type { Map as MaplibreMap } from 'maplibre-gl';

// Turn restriction arrow heads are drawn as an SDF icon instead of a text
// glyph, so they render on every base style (Carto has no `glyphs`, Shortbread has
// different fonts) and can still be tinted via `icon-color` / `icon-halo-*`.

export const TURN_RESTRICTION_HEAD_ICON = 'valhalla-turn-restriction-head';

type Point = [number, number];

const PIXEL_RATIO = 2;
const ICON_SIZE_PX = 12 * PIXEL_RATIO;
// MapLibre reads an SDF's edge at alpha 0.75 and resolves 8 "SDF px" per
// 0.25 of alpha range, which keeps `icon-halo-width` in CSS pixels
const SDF_EDGE_ALPHA = 192;
const SDF_ALPHA_PER_PX = 255 / 8 / PIXEL_RATIO;

function distanceToSegment([px, py]: Point, [ax, ay]: Point, [bx, by]: Point) {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(
    0,
    Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))
  );
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function isInsideTriangle([px, py]: Point, triangle: [Point, Point, Point]) {
  const crossSigns = triangle.map(([ax, ay], i) => {
    const [bx, by] = triangle[(i + 1) % 3]!;
    return Math.sign((bx - ax) * (py - ay) - (by - ay) * (px - ax));
  });
  return (
    crossSigns.every((sign) => sign >= 0) ||
    crossSigns.every((sign) => sign <= 0)
  );
}

/** Renders a signed distance function (negative inside) to SDF image data. */
function renderSdf(signedDistance: (point: Point) => number) {
  const data = new Uint8Array(ICON_SIZE_PX * ICON_SIZE_PX * 4);
  for (let y = 0; y < ICON_SIZE_PX; y++) {
    for (let x = 0; x < ICON_SIZE_PX; x++) {
      const distance = signedDistance([x + 0.5, y + 0.5]);
      const alpha = SDF_EDGE_ALPHA - distance * SDF_ALPHA_PER_PX;
      data[(y * ICON_SIZE_PX + x) * 4 + 3] = Math.max(0, Math.min(255, alpha));
    }
  }
  return { width: ICON_SIZE_PX, height: ICON_SIZE_PX, data };
}

// points right (+x), i.e. east before rotation
const HEAD: [Point, Point, Point] = [
  [6, 4],
  [19, 12],
  [6, 20],
];

const headSdf = (point: Point) => {
  const edgeDistance = Math.min(
    ...HEAD.map((corner, i) =>
      distanceToSegment(point, corner, HEAD[(i + 1) % 3]!)
    )
  );
  return isInsideTriangle(point, HEAD) ? -edgeDistance : edgeDistance;
};

/** Adds the turn restriction icon, needed before adding the layer using it. */
export function addValhallaIcons(map: MaplibreMap) {
  if (!map.hasImage(TURN_RESTRICTION_HEAD_ICON)) {
    map.addImage(TURN_RESTRICTION_HEAD_ICON, renderSdf(headSdf), {
      pixelRatio: PIXEL_RATIO,
      sdf: true,
    });
  }
}
