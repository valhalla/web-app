import { decode } from './polyline';
import { ELEVATION_INTERVAL } from './valhalla';

type Coordinate = [number, number]; // [longitude, latitude]
type RangeHeightPoint = [number, number]; // [distance, elevation]
type LineStringCoordinate = [number, number, number, number]; // [longitude, latitude, elevation, distance]
type HeightClass = -5 | -4 | -3 | -2 | -1 | 0 | 1 | 2 | 3 | 4 | 5;

interface HeightGraphFeature {
  type: 'Feature';
  geometry: {
    type: 'LineString';
    coordinates: LineStringCoordinate[];
  };
  properties: {
    attributeType: HeightClass;
  };
}

interface HeightGraphFeatureCollection {
  type: 'FeatureCollection';
  features: HeightGraphFeature[];
  properties: {
    summary: 'steepness';
  };
}

const deriveHeightClass = (slope: number): HeightClass => {
  let heightClass: HeightClass;
  switch (true) {
    case slope < -15:
      heightClass = -5;
      break;
    case -15 <= slope && -10 > slope:
      heightClass = -4;
      break;
    case -10 <= slope && -7 > slope:
      heightClass = -3;
      break;
    case -7 <= slope && -4 > slope:
      heightClass = -2;
      break;
    case -4 <= slope && -1 > slope:
      heightClass = -1;
      break;
    case -1 <= slope && 1 > slope:
      heightClass = 0;
      break;
    case 1 <= slope && 3 > slope:
      heightClass = 1;
      break;
    case 3 <= slope && 6 > slope:
      heightClass = 2;
      break;
    case 6 <= slope && 9 > slope:
      heightClass = 3;
      break;
    case 9 <= slope && 15 > slope:
      heightClass = 4;
      break;
    case slope >= 15:
      heightClass = 5;
      break;
    default:
      heightClass = 0;
      break;
  }
  return heightClass;
};

/**
 * Splits the profile into LineStrings of constant steepness class, each
 * covering the segments between consecutive samples. Neighbouring features
 * share their boundary sample, so the graph has no gaps and ends at the last
 * sample.
 */
export const buildHeightgraphData = (
  coordinates: Coordinate[],
  rangeHeightData: RangeHeightPoint[]
): HeightGraphFeatureCollection[] => {
  const features: HeightGraphFeature[] = [];

  const toLineStringCoordinate = (index: number): LineStringCoordinate => [
    coordinates[index]![0], // lng
    coordinates[index]![1], // lat
    rangeHeightData[index]![1], // elevation
    rangeHeightData[index]![0], // distance from start
  ];

  for (let index = 0; index < rangeHeightData.length - 1; index++) {
    const [startDistance, startElevation] = rangeHeightData[index]!;
    const [endDistance, endElevation] = rangeHeightData[index + 1]!;
    const slope =
      ((endElevation - startElevation) / (endDistance - startDistance)) * 100;
    const heightClass: HeightClass = isNaN(slope)
      ? 0
      : deriveHeightClass(slope);

    const currentFeature = features.at(-1);
    if (currentFeature?.properties.attributeType === heightClass) {
      currentFeature.geometry.coordinates.push(
        toLineStringCoordinate(index + 1)
      );
    } else {
      features.push({
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: [
            toLineStringCoordinate(index),
            toLineStringCoordinate(index + 1),
          ],
        },
        properties: { attributeType: heightClass },
      });
    }
  }

  return [
    {
      type: 'FeatureCollection',
      features: features,
      properties: {
        summary: 'steepness',
      },
    } as HeightGraphFeatureCollection,
  ];
};

const EARTH_RADIUS_M = 6371008.8;

const haversineDistance = (
  [lat1, lng1]: [number, number],
  [lat2, lng2]: [number, number]
) => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
};

/**
 * Valhalla returns a leg's `elevation` sampled every `elevation_interval`
 * meters along the leg, starting at its first shape point. This pairs each
 * sample with its position on the leg shape (linear interpolation) and its
 * distance from the route start, ready for `buildHeightgraphData`.
 *
 * Shapes are [lat, lng]; returned coordinates are [lng, lat].
 */
export const sampleLegElevations = (
  legs: { shape: [number, number][]; elevation?: number[] }[],
  interval: number
) => {
  const coordinates: Coordinate[] = [];
  const rangeHeight: RangeHeightPoint[] = [];
  let legStartDistance = 0;

  for (const { shape, elevation = [] } of legs) {
    if (shape.length === 0) continue;

    let segmentIndex = 0;
    let segmentStartDistance = 0;
    let segmentLength =
      shape.length > 1 ? haversineDistance(shape[0]!, shape[1]!) : 0;

    elevation.forEach((height, sampleIndex) => {
      const sampleDistance = sampleIndex * interval;
      while (
        segmentStartDistance + segmentLength < sampleDistance &&
        segmentIndex < shape.length - 2
      ) {
        segmentStartDistance += segmentLength;
        segmentIndex++;
        segmentLength = haversineDistance(
          shape[segmentIndex]!,
          shape[segmentIndex + 1]!
        );
      }

      const [startLat, startLng] = shape[segmentIndex]!;
      const [endLat, endLng] = shape[segmentIndex + 1] ?? shape[segmentIndex]!;
      const fraction =
        segmentLength > 0
          ? Math.min(
              1,
              Math.max(
                0,
                (sampleDistance - segmentStartDistance) / segmentLength
              )
            )
          : 0;

      coordinates.push([
        startLng + (endLng - startLng) * fraction,
        startLat + (endLat - startLat) * fraction,
      ]);
      rangeHeight.push([legStartDistance + sampleDistance, height]);
    });

    for (let i = 1; i < shape.length; i++) {
      legStartDistance += haversineDistance(shape[i - 1]!, shape[i]!);
    }
  }

  return { coordinates, rangeHeight };
};

/**
 * Heightgraph data for a route, built from the `elevation` Valhalla returns
 * per leg when the request sets `elevation_interval`.
 */
export const buildRouteHeightgraphData = (
  legs: { shape: string; elevation?: number[]; elevation_interval?: number }[]
): HeightGraphFeatureCollection[] => {
  const { coordinates, rangeHeight } = sampleLegElevations(
    legs.map((leg) => ({
      shape: decode(leg.shape, 6) as [number, number][],
      elevation: leg.elevation,
    })),
    legs[0]?.elevation_interval ?? ELEVATION_INTERVAL
  );
  return buildHeightgraphData(coordinates, rangeHeight);
};

export const getInclineDeclineTotals = (legs: { elevation?: number[] }[]) => {
  const elevations = legs.flatMap((leg) => leg.elevation ?? []);
  if (elevations.length === 0) return null;
  let inclineTotal = 0;
  let declineTotal = 0;
  for (let i = 1; i < elevations.length; i++) {
    const rise = elevations[i]! - elevations[i - 1]!;
    if (rise > 0) {
      inclineTotal += rise;
    } else {
      declineTotal -= rise;
    }
  }
  return {
    inclineTotal: Math.round(inclineTotal),
    declineTotal: Math.round(declineTotal),
  };
};

export const colorMappings = {
  steepness: {
    '-5': {
      text: '16%+',
      color: '#028306',
    },
    '-4': {
      text: '10-15%',
      color: '#2AA12E',
    },
    '-3': {
      text: '7-9%',
      color: '#53BF56',
    },
    '-2': {
      text: '4-6%',
      color: '#7BDD7E',
    },
    '-1': {
      text: '1-3%',
      color: '#A4FBA6',
    },
    0: {
      text: '0%',
      color: '#ffcc99',
    },
    1: {
      text: '1-3%',
      color: '#F29898',
    },
    2: {
      text: '4-6%',
      color: '#E07575',
    },
    3: {
      text: '7-9%',
      color: '#CF5352',
    },
    4: {
      text: '10-15%',
      color: '#BE312F',
    },
    5: {
      text: '16%+',
      color: '#AD0F0C',
    },
  },
};
