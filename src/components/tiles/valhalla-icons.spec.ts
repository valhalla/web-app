import { describe, it, expect, vi } from 'vitest';
import type { Map as MaplibreMap } from 'maplibre-gl';
import { addValhallaIcons, TURN_RESTRICTION_HEAD_ICON } from './valhalla-icons';

type IconImage = { width: number; height: number; data: Uint8Array };

const createMockMap = () => {
  const images = new Map<string, IconImage>();
  return {
    hasImage: vi.fn((id: string) => images.has(id)),
    addImage: vi.fn((id: string, image: IconImage) => {
      images.set(id, image);
    }),
    images,
  };
};

const alphaAt = (image: IconImage, x: number, y: number) =>
  image.data[(y * image.width + x) * 4 + 3]!;

describe('addValhallaIcons', () => {
  it('should add the arrow head icon as an SDF image once', () => {
    const map = createMockMap();

    addValhallaIcons(map as unknown as MaplibreMap);
    addValhallaIcons(map as unknown as MaplibreMap);

    expect(map.addImage).toHaveBeenCalledTimes(1);
    expect(map.addImage).toHaveBeenCalledWith(
      TURN_RESTRICTION_HEAD_ICON,
      expect.anything(),
      { pixelRatio: 2, sdf: true }
    );
  });

  it('should render the arrow head inside the SDF edge and the corners outside', () => {
    const map = createMockMap();
    addValhallaIcons(map as unknown as MaplibreMap);
    const head = map.images.get(TURN_RESTRICTION_HEAD_ICON)!;

    expect(alphaAt(head, 10, 12)).toBeGreaterThan(192);
    expect(alphaAt(head, 0, 0)).toBeLessThan(192);
    expect(alphaAt(head, 23, 23)).toBeLessThan(192);
  });
});
