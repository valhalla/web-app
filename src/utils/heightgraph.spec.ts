import { describe, it, expect } from 'vitest';
import {
  buildHeightgraphData,
  colorMappings,
  getInclineDeclineTotals,
  sampleLegElevations,
} from './heightgraph';

type Coordinate = [number, number]; // [longitude, latitude]
type RangeHeightPoint = [number, number]; // [distance, elevation]

describe('buildHeightgraphData', () => {
  it('should handle empty input arrays', () => {
    const coordinates: Coordinate[] = [];
    const rangeHeightData: RangeHeightPoint[] = [];

    const result = buildHeightgraphData(coordinates, rangeHeightData);

    expect(result).toHaveLength(1);
    expect(result[0]!.type).toBe('FeatureCollection');
    expect(result[0]!.features).toHaveLength(0);
    expect(result[0]!.properties.summary).toBe('steepness');
  });

  it('should handle single point data', () => {
    const coordinates: Coordinate[] = [[40.7128, -74.006]];
    const rangeHeightData: RangeHeightPoint[] = [[0, 10]];

    const result = buildHeightgraphData(coordinates, rangeHeightData);

    expect(result).toHaveLength(1);
    expect(result[0]!.features).toHaveLength(0);
  });

  it('should calculate flat terrain (slope 0%)', () => {
    const coordinates: Coordinate[] = [
      [40.7128, -74.006],
      [40.7129, -74.0061],
      [40.713, -74.0062],
    ];
    const rangeHeightData: RangeHeightPoint[] = [
      [0, 100],
      [100, 100],
      [200, 100],
    ];

    const result = buildHeightgraphData(coordinates, rangeHeightData);

    expect(result[0]!.features).toHaveLength(1);
    expect(result[0]!.features[0]!.properties.attributeType).toBe(0); // flat terrain
  });

  it('should calculate steep uphill terrain (slope > 15%)', () => {
    const coordinates: Coordinate[] = [
      [40.7128, -74.006],
      [40.7129, -74.0061],
      [40.713, -74.0062],
    ];
    const rangeHeightData: RangeHeightPoint[] = [
      [0, 100],
      [100, 120], // 20m rise over 100m = 20% slope
      [200, 140], // 20m rise over 100m = 20% slope
    ];

    const result = buildHeightgraphData(coordinates, rangeHeightData);

    expect(result[0]!.features).toHaveLength(1);
    expect(result[0]!.features[0]!.properties.attributeType).toBe(5);
  });

  it('should calculate steep downhill terrain (slope < -15%)', () => {
    const coordinates: Coordinate[] = [
      [40.7128, -74.006],
      [40.7129, -74.0061],
      [40.713, -74.0062],
    ];
    const rangeHeightData: RangeHeightPoint[] = [
      [0, 100],
      [100, 80], // -20m drop over 100m = -20% slope
      [200, 60], // -20m drop over 100m = -20% slope
    ];

    const result = buildHeightgraphData(coordinates, rangeHeightData);

    expect(result[0]!.features).toHaveLength(1);
    expect(result[0]!.features[0]!.properties.attributeType).toBe(-5);
  });

  it('should handle different slope ranges correctly', () => {
    const coordinates: Coordinate[] = [
      [40.7128, -74.006],
      [40.7129, -74.0061],
      [40.713, -74.0062],
      [40.7131, -74.0063],
      [40.7132, -74.0064],
      [40.7133, -74.0065],
    ];
    const rangeHeightData: RangeHeightPoint[] = [
      [0, 100],
      [100, 102], // 2% slope = height class 1
      [200, 104.5], // 2.5% slope = height class 1
      [300, 106.5], // 2% slope = height class 1
      [400, 110.5], // 4% slope = height class 2
      [500, 115.5], // 5% slope = height class 2
    ];

    const result = buildHeightgraphData(coordinates, rangeHeightData);

    expect(
      result[0]!.features.map((feature) => ({
        heightClass: feature.properties.attributeType,
        distances: feature.geometry.coordinates.map(([, , , d]) => d),
      }))
    ).toEqual([
      { heightClass: 1, distances: [0, 100, 200, 300] },
      { heightClass: 2, distances: [300, 400, 500] },
    ]);
  });

  it('should create separate features for different height classes', () => {
    const coordinates: Coordinate[] = [
      [40.7128, -74.006],
      [40.7129, -74.0061],
      [40.713, -74.0062],
      [40.7131, -74.0063],
      [40.7132, -74.0064],
    ];
    const rangeHeightData: RangeHeightPoint[] = [
      [0, 100],
      [100, 110], // 10% slope = height class 4
      [200, 115], // 5% slope = height class 2
      [300, 112], // -3% slope = height class -1
      [400, 107], // -5% slope = height class -2
    ];

    const result = buildHeightgraphData(coordinates, rangeHeightData);

    expect(result[0]!.features.map((f) => f.properties.attributeType)).toEqual([
      4, 2, -1, -2,
    ]);
  });

  it('should handle NaN slope values gracefully', () => {
    const coordinates: Coordinate[] = [
      [40.7128, -74.006],
      [40.7129, -74.0061],
    ];
    const rangeHeightData: RangeHeightPoint[] = [
      [0, 100],
      [0, 100], // Same distance and elevation = 0/0 slope
    ];

    const result = buildHeightgraphData(coordinates, rangeHeightData);

    expect(result[0]!.features).toHaveLength(1);
    expect(result[0]!.features[0]!.properties.attributeType).toBe(0); // Should default to 0 for NaN
  });

  it('should correctly format LineString coordinates', () => {
    const coordinates: Coordinate[] = [
      [40.7128, -74.006],
      [40.7129, -74.0061],
      [40.713, -74.0062],
    ];
    const rangeHeightData: RangeHeightPoint[] = [
      [0, 100],
      [100, 102],
      [200, 104],
    ];

    const result = buildHeightgraphData(coordinates, rangeHeightData);

    expect(result[0]!.features).toHaveLength(1);
    const feature = result[0]!.features[0]!;
    expect(feature.type).toBe('Feature');
    expect(feature.geometry.type).toBe('LineString');
    // [longitude, latitude, elevation, distance], through the last sample
    expect(feature.geometry.coordinates).toEqual([
      [40.7128, -74.006, 100, 0],
      [40.7129, -74.0061, 102, 100],
      [40.713, -74.0062, 104, 200],
    ]);
  });

  it('should test all height class boundaries', () => {
    const coordinates: Coordinate[] = [
      [40.7128, -74.006],
      [40.7129, -74.0061],
      [40.713, -74.0062],
      [40.7131, -74.0063],
      [40.7132, -74.0064],
      [40.7133, -74.0065],
      [40.7134, -74.0066],
      [40.7135, -74.0067],
      [40.7136, -74.0068],
      [40.7137, -74.0069],
      [40.7138, -74.007],
    ];

    // Test slopes that should result in different height classes
    const rangeHeightData: RangeHeightPoint[] = [
      [0, 100],
      [100, 84], // -16% slope = height class -5
      [200, 88], // 4% slope = height class 2 (since 4/100 * 100 = 4%)
      [300, 85.5], // -2.5% slope = height class -1
      [400, 85.5], // 0% slope = height class 0
      [500, 86.5], // 1% slope = height class 1
      [600, 89.5], // 3% slope = height class 2
      [700, 95.5], // 6% slope = height class 2
      [800, 104.5], // 9% slope = height class 3
      [900, 117.5], // 13% slope = height class 4
      [1000, 133.5], // 16% slope = height class 5
    ];

    const result = buildHeightgraphData(coordinates, rangeHeightData);

    const heightClasses = result[0]!.features.map(
      (f) => f.properties.attributeType
    );
    expect(heightClasses).toEqual([-5, 2, -1, 0, 1, 2, 3, 4, 5]);

    const lastFeatureCoordinates =
      result[0]!.features.at(-1)!.geometry.coordinates;
    expect(lastFeatureCoordinates.at(-1)![3]).toBe(1000);
  });
});

describe('getInclineDeclineTotals', () => {
  it('should return null when no leg has elevation', () => {
    expect(getInclineDeclineTotals([{}])).toBeNull();
  });

  it('should sum and round the rises and drops', () => {
    expect(
      getInclineDeclineTotals([{ elevation: [10, 12.4, 11.2, 15.5] }])
    ).toEqual({ inclineTotal: 7, declineTotal: 1 });
  });

  it('should join the elevation of consecutive legs', () => {
    expect(
      getInclineDeclineTotals([{ elevation: [10, 20] }, { elevation: [20, 5] }])
    ).toEqual({ inclineTotal: 10, declineTotal: 15 });
  });
});

describe('colorMappings', () => {
  it('should have color mappings for all height classes', () => {
    expect(colorMappings.steepness).toBeDefined();

    // Check that all height classes from -5 to 5 have color mappings
    for (let i = -5; i <= 5; i++) {
      const key = i.toString() as keyof typeof colorMappings.steepness;
      expect(colorMappings.steepness[key]).toBeDefined();
      expect(colorMappings.steepness[key].text).toBeDefined();
      expect(colorMappings.steepness[key].color).toBeDefined();
    }
  });

  it('should have valid color hex codes', () => {
    const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;

    Object.values(colorMappings.steepness).forEach((mapping) => {
      expect(mapping.color).toMatch(hexColorRegex);
    });
  });

  it('should have descriptive text labels', () => {
    Object.values(colorMappings.steepness).forEach((mapping) => {
      expect(mapping.text).toBeTruthy();
      expect(typeof mapping.text).toBe('string');
      expect(mapping.text.length).toBeGreaterThan(0);
    });
  });
});

describe('sampleLegElevations', () => {
  // ~111.2 m due north along the prime meridian, shapes are [lat, lng]
  const northbound: [number, number][] = [
    [0, 0],
    [0.001, 0],
  ];
  const metersPerDegree = 111195.08;

  it('places each sample at its interval along the leg shape', () => {
    const { coordinates, rangeHeight } = sampleLegElevations(
      [{ shape: northbound, elevation: [10, 20, 30, 40] }],
      30
    );

    expect(rangeHeight).toEqual([
      [0, 10],
      [30, 20],
      [60, 30],
      [90, 40],
    ]);
    expect(coordinates).toHaveLength(4);
    expect(coordinates[0]).toEqual([0, 0]);
    expect(coordinates[1]![0]).toBe(0);
    expect(coordinates[1]![1]).toBeCloseTo(30 / metersPerDegree, 7);
  });

  it('offsets later legs by the length of the preceding legs', () => {
    const { rangeHeight, coordinates } = sampleLegElevations(
      [
        { shape: northbound, elevation: [10] },
        {
          shape: [
            [0.001, 0],
            [0.002, 0],
          ],
          elevation: [50, 60],
        },
      ],
      30
    );

    expect(rangeHeight[1]![0]).toBeCloseTo(0.001 * metersPerDegree, 0);
    expect(rangeHeight[2]![0]).toBeCloseTo(0.001 * metersPerDegree + 30, 0);
    expect(rangeHeight.map(([, height]) => height)).toEqual([10, 50, 60]);
    expect(coordinates[1]).toEqual([0, 0.001]);
  });

  it('clamps samples past the shape end to its last point', () => {
    const { coordinates } = sampleLegElevations(
      [{ shape: northbound, elevation: [10, 20, 30, 40, 50] }],
      30
    );

    expect(coordinates[4]![1]).toBeCloseTo(0.001, 9);
  });

  it('skips legs without elevation', () => {
    expect(sampleLegElevations([{ shape: northbound }], 30)).toEqual({
      coordinates: [],
      rangeHeight: [],
    });
  });
});
