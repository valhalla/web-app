import { describe, it, expect, vi, beforeEach } from 'vitest';
import type {
  LineLayerSpecification,
  CircleLayerSpecification,
  VectorSourceSpecification,
} from 'maplibre-gl';
import {
  VALHALLA_SOURCE_ID,
  VALHALLA_EDGES_LAYER_ID,
  VALHALLA_SHORTCUTS_LAYER_ID,
  VALHALLA_NODES_LAYER_ID,
  VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER_ID,
  VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER_ID,
  VALHALLA_EDGES_LAYER,
  VALHALLA_SHORTCUTS_LAYER,
  VALHALLA_NODES_LAYER,
  VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER,
  VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER,
  VALHALLA_LAYERS,
  VALHALLA_INTERACTIVE_LAYER_IDS,
  VALHALLA_TURN_RESTRICTIONS_LAYER,
  VALHALLA_TURN_RESTRICTIONS_LAYER_ID,
  VALHALLA_TURN_RESTRICTIONS_HEADS_LAYER,
  VALHALLA_TURN_RESTRICTIONS_HEADS_LAYER_ID,
  getValhallaTileUrl,
  getValhallaSourceSpec,
} from './valhalla-layers';

vi.mock('@/utils/base-url', () => ({
  getBaseUrl: vi.fn(() => 'https://valhalla.example.com'),
  normalizeBaseUrl: vi.fn((url: string) => url.replace(/\/$/, '')),
}));

describe('valhalla-layers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('constants', () => {
    it('should export correct source ID', () => {
      expect(VALHALLA_SOURCE_ID).toBe('valhalla-tiles');
    });

    it('should export correct layer IDs', () => {
      expect(VALHALLA_EDGES_LAYER_ID).toBe('valhalla-edges');
      expect(VALHALLA_SHORTCUTS_LAYER_ID).toBe('valhalla-shortcuts');
      expect(VALHALLA_NODES_LAYER_ID).toBe('valhalla-nodes');
      expect(VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER_ID).toBe(
        'valhalla-access-restrictions-permanent'
      );
      expect(VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER_ID).toBe(
        'valhalla-access-restrictions-timed'
      );
    });

    it('should export VALHALLA_LAYERS array with all layers', () => {
      expect(VALHALLA_LAYERS).toHaveLength(7);
      expect(VALHALLA_LAYERS).toContain(VALHALLA_EDGES_LAYER);
      expect(VALHALLA_LAYERS).toContain(VALHALLA_SHORTCUTS_LAYER);
      expect(VALHALLA_LAYERS).toContain(VALHALLA_NODES_LAYER);
      expect(VALHALLA_LAYERS).toContain(
        VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER
      );
      expect(VALHALLA_LAYERS).toContain(
        VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER
      );
      expect(VALHALLA_LAYERS).toContain(VALHALLA_TURN_RESTRICTIONS_LAYER);
      expect(VALHALLA_LAYERS).toContain(VALHALLA_TURN_RESTRICTIONS_HEADS_LAYER);
    });

    it('should make every layer but the turn restriction heads interactive', () => {
      expect(VALHALLA_INTERACTIVE_LAYER_IDS).toEqual(
        VALHALLA_LAYERS.map((layer) => layer.id).filter(
          (layerId) => layerId !== VALHALLA_TURN_RESTRICTIONS_HEADS_LAYER_ID
        )
      );
      expect(VALHALLA_INTERACTIVE_LAYER_IDS).toContain(
        VALHALLA_TURN_RESTRICTIONS_LAYER_ID
      );
    });
  });

  describe('VALHALLA_TURN_RESTRICTIONS_LAYER', () => {
    const turnRestrictionsLayer =
      VALHALLA_TURN_RESTRICTIONS_LAYER as LineLayerSpecification;

    it('should draw only the LineString features of turn_restrictions', () => {
      expect(turnRestrictionsLayer.id).toBe(
        VALHALLA_TURN_RESTRICTIONS_LAYER_ID
      );
      expect(turnRestrictionsLayer['source-layer']).toBe('turn_restrictions');
      expect(turnRestrictionsLayer.filter).toEqual([
        '==',
        ['geometry-type'],
        'LineString',
      ]);
      expect(turnRestrictionsLayer.minzoom).toBe(16);
    });
  });

  describe('VALHALLA_EDGES_LAYER', () => {
    const edgesLayer = VALHALLA_EDGES_LAYER as LineLayerSpecification;

    it('should have correct id', () => {
      expect(edgesLayer.id).toBe(VALHALLA_EDGES_LAYER_ID);
    });

    it('should be a line type layer', () => {
      expect(edgesLayer.type).toBe('line');
    });

    it('should reference correct source', () => {
      expect(edgesLayer.source).toBe(VALHALLA_SOURCE_ID);
    });

    it('should have edges source-layer', () => {
      expect(edgesLayer['source-layer']).toBe('edges');
    });

    it('should have correct zoom range', () => {
      expect(edgesLayer.minzoom).toBe(7);
      expect(edgesLayer.maxzoom).toBe(22);
    });

    it('should have visible layout', () => {
      expect(edgesLayer.layout).toEqual({ visibility: 'visible' });
    });

    it('should have paint properties', () => {
      expect(edgesLayer.paint).toBeDefined();
      expect(edgesLayer.paint).toHaveProperty('line-color');
      expect(edgesLayer.paint).toHaveProperty('line-width');
      expect(edgesLayer.paint).toHaveProperty('line-opacity');
    });
  });

  //Shortcut is now a separate map layer.
  //It uses the same styling as edges.
  describe('VALHALLA_SHORTCUTS_LAYER', () => {
    const shortcutsLayer = VALHALLA_SHORTCUTS_LAYER as LineLayerSpecification;

    it('should have correct id', () => {
      expect(shortcutsLayer.id).toBe(VALHALLA_SHORTCUTS_LAYER_ID);
    });

    it('should be a line type layer', () => {
      expect(shortcutsLayer.type).toBe('line');
    });

    it('should reference correct source', () => {
      expect(shortcutsLayer.source).toBe(VALHALLA_SOURCE_ID);
    });

    it('should have shortcuts source-layer', () => {
      expect(shortcutsLayer['source-layer']).toBe('shortcuts');
    });

    it('should clone edges paint and layout styling', () => {
      expect(shortcutsLayer.paint).toEqual(VALHALLA_EDGES_LAYER.paint);
      expect(shortcutsLayer.layout).toEqual(VALHALLA_EDGES_LAYER.layout);
    });
  });

  describe('VALHALLA_NODES_LAYER', () => {
    const nodesLayer = VALHALLA_NODES_LAYER as CircleLayerSpecification;

    it('should have correct id', () => {
      expect(nodesLayer.id).toBe(VALHALLA_NODES_LAYER_ID);
    });

    it('should be a circle type layer', () => {
      expect(nodesLayer.type).toBe('circle');
    });

    it('should reference correct source', () => {
      expect(nodesLayer.source).toBe(VALHALLA_SOURCE_ID);
    });

    it('should have nodes source-layer', () => {
      expect(nodesLayer['source-layer']).toBe('nodes');
    });

    it('should have correct zoom range', () => {
      expect(nodesLayer.minzoom).toBe(16);
      expect(nodesLayer.maxzoom).toBe(22);
    });

    it('should have paint properties', () => {
      expect(nodesLayer.paint).toBeDefined();
      expect(nodesLayer.paint).toHaveProperty('circle-radius');
      expect(nodesLayer.paint).toHaveProperty('circle-color');
      expect(nodesLayer.paint).toHaveProperty('circle-stroke-color');
      expect(nodesLayer.paint).toHaveProperty('circle-stroke-width');
      expect(nodesLayer.paint).toHaveProperty('circle-opacity');
    });
  });

  describe('VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER', () => {
    const layer =
      VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER as LineLayerSpecification;

    it('should have correct id', () => {
      expect(layer.id).toBe(VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER_ID);
    });

    it('should be a line type layer', () => {
      expect(layer.type).toBe('line');
    });

    it('should reference correct source', () => {
      expect(layer.source).toBe(VALHALLA_SOURCE_ID);
    });

    it('should have access_restrictions source-layer', () => {
      expect(layer['source-layer']).toBe('access_restrictions');
    });

    it('should filter out timed restrictions', () => {
      expect(layer.filter).toEqual([
        '!',
        ['in', ['get', 'type'], ['literal', [6, 7]]],
      ]);
    });

    it('should have paint properties', () => {
      expect(layer.paint).toHaveProperty('line-color');
      expect(layer.paint).toHaveProperty('line-width');
      expect(layer.paint).toHaveProperty('line-opacity');
    });
  });

  describe('VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER', () => {
    const layer =
      VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER as LineLayerSpecification;

    it('should have correct id', () => {
      expect(layer.id).toBe(VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER_ID);
    });

    it('should be a line type layer', () => {
      expect(layer.type).toBe('line');
    });

    it('should reference correct source', () => {
      expect(layer.source).toBe(VALHALLA_SOURCE_ID);
    });

    it('should have access_restrictions source-layer', () => {
      expect(layer['source-layer']).toBe('access_restrictions');
    });

    it('should filter to timed restrictions only', () => {
      expect(layer.filter).toEqual([
        'in',
        ['get', 'type'],
        ['literal', [6, 7]],
      ]);
    });

    it('should have a dash array for visual distinction', () => {
      expect(layer.paint).toHaveProperty('line-dasharray');
    });
  });

  describe('getValhallaTileUrl', () => {
    it('should return correctly formatted tile URL', () => {
      const url = getValhallaTileUrl();

      expect(url).toContain('https://valhalla.example.com/tile?json=');
    });

    it('should include encoded JSON with xyz placeholders', () => {
      const url = getValhallaTileUrl();

      expect(url).toContain('{z}');
      expect(url).toContain('{x}');
      expect(url).toContain('{y}');
    });

    it('should have properly encoded JSON structure', () => {
      const url = getValhallaTileUrl();
      const expectedEncoded =
        '%7B%22verbose%22%3A%20true%2C%20%22tile%22%3A%7B%22z%22%3A{z}%2C%22x%22%3A{x}%2C%22y%22%3A{y}%7D%7D';

      expect(url).toContain(expectedEncoded);
    });
  });

  describe('getValhallaSourceSpec', () => {
    it('should return vector source type', () => {
      const spec = getValhallaSourceSpec() as VectorSourceSpecification;

      expect(spec.type).toBe('vector');
    });

    it('should include tile URL', () => {
      const spec = getValhallaSourceSpec() as VectorSourceSpecification;

      expect(spec.tiles).toHaveLength(1);
      expect(spec.tiles![0]).toContain('https://valhalla.example.com/tile');
    });

    it('should have correct zoom range', () => {
      const spec = getValhallaSourceSpec() as VectorSourceSpecification;

      expect(spec.minzoom).toBe(7);
      expect(spec.maxzoom).toBe(14);
    });

    it('should use xyz scheme', () => {
      const spec = getValhallaSourceSpec() as VectorSourceSpecification;

      expect(spec.scheme).toBe('xyz');
    });
  });
});
