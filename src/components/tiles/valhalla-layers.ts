import type {
  ExpressionSpecification,
  LayerSpecification,
  SourceSpecification,
} from 'maplibre-gl';
import { getBaseUrl, normalizeBaseUrl } from '@/utils/base-url';
import { TURN_RESTRICTION_HEAD_ICON } from './valhalla-icons';

export const VALHALLA_SOURCE_ID = 'valhalla-tiles';
export const VALHALLA_EDGES_LAYER_ID = 'valhalla-edges';
export const VALHALLA_SHORTCUTS_LAYER_ID = 'valhalla-shortcuts';
export const VALHALLA_NODES_LAYER_ID = 'valhalla-nodes';
export const VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER_ID =
  'valhalla-access-restrictions-permanent';
export const VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER_ID =
  'valhalla-access-restrictions-timed';
export const VALHALLA_TURN_RESTRICTIONS_LAYER_ID = 'valhalla-turn-restrictions';
export const VALHALLA_TURN_RESTRICTIONS_HEADS_LAYER_ID =
  'valhalla-turn-restrictions-heads';

// Pre-encoded JSON: {"tile":{"z":{z},"x":{x},"y":{y}}}
// Placeholders {z}, {x}, {y} remain unencoded for MapLibre to replace
const TILE_JSON_ENCODED =
  '%7B%22verbose%22%3A%20true%2C%20%22tile%22%3A%7B%22z%22%3A{z}%2C%22x%22%3A{x}%2C%22y%22%3A{y}%7D%7D';

export function getValhallaTileUrl(): string {
  const baseUrl = normalizeBaseUrl(getBaseUrl());
  return `${baseUrl}/tile?json=${TILE_JSON_ENCODED}`;
}

export function getValhallaSourceSpec(): SourceSpecification {
  return {
    type: 'vector',
    tiles: [getValhallaTileUrl()],
    minzoom: 7,
    maxzoom: 14,
    scheme: 'xyz',
  };
}

export const VALHALLA_EDGES_LAYER: LayerSpecification = {
  id: VALHALLA_EDGES_LAYER_ID,
  type: 'line',
  source: VALHALLA_SOURCE_ID,
  'source-layer': 'edges',
  minzoom: 7,
  maxzoom: 22,
  filter: ['all'],
  layout: { visibility: 'visible' },
  paint: {
    'line-color': [
      'match',
      ['get', 'tile_level'],
      0,
      '#ff0000',
      1,
      '#ff8800',
      2,
      '#ffdd00',
      '#ff00ff',
    ],
    'line-width': [
      'interpolate',
      ['exponential', 1.5],
      ['zoom'],
      12,
      ['match', ['get', 'tile_level'], 0, 3, 1, 2, 2, 1, 2],
      14,
      ['match', ['get', 'tile_level'], 0, 4, 1, 3, 2, 2, 3],
      16,
      ['match', ['get', 'tile_level'], 0, 6, 1, 4, 2, 3, 4],
      18,
      ['match', ['get', 'tile_level'], 0, 8, 1, 6, 2, 4, 6],
      20,
      ['match', ['get', 'tile_level'], 0, 10, 1, 8, 2, 6, 8],
      22,
      ['match', ['get', 'tile_level'], 0, 12, 1, 10, 2, 8, 10],
    ],
    'line-opacity': 0.8,
  },
};

// Shortcuts is now a separate tile layer.
// and It uses the same line style as edges.
export const VALHALLA_SHORTCUTS_LAYER: LayerSpecification = {
  id: VALHALLA_SHORTCUTS_LAYER_ID,
  type: 'line',
  source: VALHALLA_SOURCE_ID,
  'source-layer': 'shortcuts',
  minzoom: 7,
  maxzoom: 22,
  filter: ['all'],
  layout: { visibility: 'visible' },
  paint: {
    'line-color': [
      'match',
      ['get', 'tile_level'],
      0,
      '#ff0000',
      1,
      '#ff8800',
      2,
      '#ffdd00',
      '#ff00ff',
    ],
    'line-width': [
      'interpolate',
      ['exponential', 1.5],
      ['zoom'],
      12,
      ['match', ['get', 'tile_level'], 0, 3, 1, 2, 2, 1, 2],
      14,
      ['match', ['get', 'tile_level'], 0, 4, 1, 3, 2, 2, 3],
      16,
      ['match', ['get', 'tile_level'], 0, 6, 1, 4, 2, 3, 4],
      18,
      ['match', ['get', 'tile_level'], 0, 8, 1, 6, 2, 4, 6],
      20,
      ['match', ['get', 'tile_level'], 0, 10, 1, 8, 2, 6, 8],
      22,
      ['match', ['get', 'tile_level'], 0, 12, 1, 10, 2, 8, 10],
    ],
    'line-opacity': 0.8,
  },
};

export const VALHALLA_NODES_LAYER: LayerSpecification = {
  id: VALHALLA_NODES_LAYER_ID,
  type: 'circle',
  source: VALHALLA_SOURCE_ID,
  'source-layer': 'nodes',
  minzoom: 16,
  maxzoom: 22,
  paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 16, 2, 18, 4, 20, 6],
    'circle-color': ['case', ['get', 'traffic_signal'], '#ff0000', '#0088ff'],
    'circle-stroke-color': '#ffffff',
    'circle-stroke-width': 1,
    'circle-opacity': 0.8,
  },
};

export const VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER: LayerSpecification =
  {
    id: VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER_ID,
    type: 'line',
    source: VALHALLA_SOURCE_ID,
    'source-layer': 'access_restrictions',
    minzoom: 7,
    maxzoom: 22,
    filter: ['!', ['in', ['get', 'type'], ['literal', [6, 7]]]],
    layout: { visibility: 'visible' },
    paint: {
      'line-color': '#e63946',
      'line-width': [
        'interpolate',
        ['exponential', 1.5],
        ['zoom'],
        12,
        2,
        16,
        4,
        20,
        6,
      ],
      'line-opacity': 0.9,
    },
  };

export const VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER: LayerSpecification = {
  id: VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER_ID,
  type: 'line',
  source: VALHALLA_SOURCE_ID,
  'source-layer': 'access_restrictions',
  minzoom: 7,
  maxzoom: 22,
  filter: ['in', ['get', 'type'], ['literal', [6, 7]]],
  layout: { visibility: 'visible' },
  paint: {
    'line-color': '#f4a261',
    'line-dasharray': [4, 2],
    'line-width': [
      'interpolate',
      ['exponential', 1.5],
      ['zoom'],
      12,
      2,
      16,
      4,
      20,
      6,
    ],
    'line-opacity': 0.9,
  },
};

// Valhalla's kVehicularAccess: restrictions that apply to every vehicle mode
const ALL_VEHICLES_ACCESS_MASK = 1661;

// Ported from Valhalla's example style:
// https://github.com/valhalla/valhalla/blob/nn-mvt-turn-restrictions/docs/docs/api/tile/default_style.json
// Each restriction is a LineString (from edge -> to edge) plus a Point arrow
// head, drawn offset 3px to the right of the travel direction. Purple: applies
// to some modes only, magenta: all vehicles. The style's text glyph arrow head
// is replaced by an SDF icon, see valhalla-icons.ts. The upstream chevrons
// along the line are dropped.
const TURN_RESTRICTION_COLOR: ExpressionSpecification = [
  'case',
  ['!=', ['get', 'modes'], ALL_VEHICLES_ACCESS_MASK],
  '#7b1fa2',
  '#e6007e',
];
const TURN_RESTRICTION_OFFSET_PX = 3;

export const VALHALLA_TURN_RESTRICTIONS_LAYER: LayerSpecification = {
  id: VALHALLA_TURN_RESTRICTIONS_LAYER_ID,
  type: 'line',
  source: VALHALLA_SOURCE_ID,
  'source-layer': 'turn_restrictions',
  minzoom: 16,
  maxzoom: 22,
  filter: ['==', ['geometry-type'], 'LineString'],
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: {
    'line-color': TURN_RESTRICTION_COLOR,
    'line-width': ['interpolate', ['linear'], ['zoom'], 16, 2, 20, 4],
    'line-offset': TURN_RESTRICTION_OFFSET_PX,
    'line-opacity': 0.9,
  },
};

export const VALHALLA_TURN_RESTRICTIONS_HEADS_LAYER: LayerSpecification = {
  id: VALHALLA_TURN_RESTRICTIONS_HEADS_LAYER_ID,
  type: 'symbol',
  source: VALHALLA_SOURCE_ID,
  'source-layer': 'turn_restrictions',
  minzoom: 16,
  maxzoom: 22,
  filter: ['==', ['geometry-type'], 'Point'],
  layout: {
    'icon-image': TURN_RESTRICTION_HEAD_ICON,
    'icon-size': ['interpolate', ['linear'], ['zoom'], 16, 1, 20, 1.6],
    // the icon points east, `bearing` is clockwise from north
    'icon-rotate': ['-', ['get', 'bearing'], 90],
    'icon-rotation-alignment': 'map',
    'icon-offset': [0, TURN_RESTRICTION_OFFSET_PX],
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
  },
  paint: {
    'icon-color': TURN_RESTRICTION_COLOR,
    'icon-halo-color': '#ffffff',
    'icon-halo-width': 1,
  },
};

export const VALHALLA_LAYERS: LayerSpecification[] = [
  VALHALLA_EDGES_LAYER,
  VALHALLA_SHORTCUTS_LAYER,
  VALHALLA_NODES_LAYER,
  VALHALLA_ACCESS_RESTRICTIONS_PERMANENT_LAYER,
  VALHALLA_ACCESS_RESTRICTIONS_TIMED_LAYER,
  VALHALLA_TURN_RESTRICTIONS_LAYER,
  VALHALLA_TURN_RESTRICTIONS_HEADS_LAYER,
];

// Layers that can be hovered/clicked for the info popup. The arrow heads are
// decoration only: the restriction's attributes live on its line feature.
export const VALHALLA_INTERACTIVE_LAYER_IDS = VALHALLA_LAYERS.map(
  (layer) => layer.id
).filter((layerId) => layerId !== VALHALLA_TURN_RESTRICTIONS_HEADS_LAYER_ID);
