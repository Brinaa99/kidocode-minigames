export const VALLEY_BOUNDS = 46;

export const ZONES = [
  { id: 'station', name: 'Ranger Lookout', x: -16, z: -15, radius: 10 },
  { id: 'river', name: 'Silver Creek', x: 1, z: 0, radius: 14 },
  { id: 'meadow', name: 'Sunlit Meadow', x: -16, z: 12, radius: 13 },
  { id: 'hollow', name: 'Mossy Hollow', x: 18, z: 10, radius: 13 },
];

export const PLANT_PLOTS = [
  { id: 'plot_m1', x: -18, z: 8, zone: 'Sunlit Meadow' },
  { id: 'plot_m2', x: -13, z: 12, zone: 'Sunlit Meadow' },
  { id: 'plot_m3', x: -21, z: 15, zone: 'Sunlit Meadow' },
  { id: 'plot_m4', x: -11, z: 18, zone: 'Sunlit Meadow' },
  { id: 'plot_r1', x: -5, z: -6, zone: 'Creek Bank' },
  { id: 'plot_h1', x: 14, z: 6, zone: 'Mossy Hollow' },
  { id: 'plot_h2', x: 20, z: 15, zone: 'Mossy Hollow' },
];

export const RIVER_DEBRIS_SPOTS = [
  { id: 'debris_1', x: 1.5, z: 6.5 },
  { id: 'debris_2', x: -0.5, z: 13.0 },
  { id: 'debris_3', x: 3.5, z: 19.5 },
];

export const RIVER_FILTER_SPOT = { id: 'river_filter', x: -1.8, z: 9.8 };

export const INVASIVE_SPOTS = [
  { id: 'inv_1', x: -15.5, z: 5.5 },
  { id: 'inv_2', x: -22.0, z: 10.5 },
  { id: 'inv_3', x: 14.5, z: 12.5 },
  { id: 'inv_4', x: 22.0, z: 7.5 },
];

export const HABITAT_SHELTER_SPOTS = [
  { id: 'shelter_1', x: 17.5, z: 10.5 },
  { id: 'shelter_2', x: 23.5, z: 14.0 },
];

export const RESOURCE_NODES = [
  { id: 'res_seed_1', type: 'treeSeeds', label: 'Pine & Oak Seeds', x: -12, z: -9 },
  { id: 'res_seed_2', type: 'treeSeeds', label: 'Oak Acorns', x: 13, z: -12 },
  { id: 'res_bulb_1', type: 'flowerBulbs', label: 'Wildflower Bulbs', x: -24, z: 18 },
  { id: 'res_bulb_2', type: 'flowerBulbs', label: 'Clover & Fern Spores', x: -8, z: 22 },
  { id: 'res_filter_1', type: 'bioFilters', label: 'Reed Bio-Filter Kit', x: -7, z: -14 },
  { id: 'res_compost_1', type: 'compost', label: 'Rich Leaf Compost', x: 11, z: -4 },
  { id: 'res_compost_2', type: 'compost', label: 'Forest Loam Bag', x: 24, z: -9 },
];

export const OBSERVATION_STATION = { id: 'station_desk', x: -15.5, z: -14.5 };

export function terrainHeightAt(x, z) {
  // Carve smooth river channel meandering roughly around x ≈ 1 + sin(z * 0.14) * 3.2
  const riverCenter = 1 + Math.sin(z * 0.14) * 3.2;
  const distToRiver = Math.abs(x - riverCenter);
  let y = 0.25 * Math.sin(x * 0.08) * Math.cos(z * 0.08) + 0.18 * Math.cos((x + z) * 0.05);

  // Subtle hills around the valley rim
  const rimDist = Math.hypot(x * 0.9, z * 0.9);
  if (rimDist > 26) {
    y += Math.pow((rimDist - 26) / 14, 1.55) * 3.2;
  }

  // Gentle elevated north-west ridge for the Ranger Observation Station
  const dStation = Math.hypot(x + 15.5, z + 14.5);
  if (dStation < 8.5) {
    y += Math.max(0, (1 - dStation / 8.5)) * 1.15;
  }

  // Carve creek depression cleanly
  if (distToRiver < 5.2) {
    const t = distToRiver / 5.2;
    const smooth = t * t * (3 - 2 * t);
    y -= (1 - smooth) * 1.35;
  }
  return y;
}

export function riverCenterX(z) {
  return 1 + Math.sin(z * 0.14) * 3.2;
}

export function getZoneName(x, z) {
  let best = 'Forgotten Valley';
  let bestD = Infinity;
  for (const zone of ZONES) {
    const d = Math.hypot(x - zone.x, z - zone.z);
    if (d < zone.radius && d < bestD) {
      bestD = d;
      best = zone.name;
    }
  }
  return best;
}
