// Builds the stylised relief model of India as a grid of hexagonal columns.
// The outline and ridges are simplified by hand; heights are exaggerated.

const OUTLINE = [
  [68.2, 23.7], [68.8, 24.3], [70, 24.2], [71, 24.4], [70.6, 25.4], [70.1, 25.9], [69.5, 26.8],
  [70.4, 28], [71.9, 27.95], [72.9, 29], [73.4, 29.95], [74.5, 31], [74.6, 31.8], [75.3, 32.3],
  [74.7, 32.6], [73.6, 33], [73.35, 34.4], [73.8, 35], [72.6, 35.9], [72.6, 36.3], [73.8, 36.9],
  [74.9, 37.05], [75.9, 36.6], [77.8, 35.6], [79, 35.9], [80.2, 35.5], [79.7, 34.4], [78.9, 33.4],
  [79.4, 32.6], [78.7, 31.9], [78.8, 31.2], [79.6, 30.9], [81, 30.2], [80.4, 29.7], [80.1, 28.85],
  [81.2, 28.4], [82, 27.9], [83.3, 27.4], [84.2, 27.4], [84.7, 26.8], [85.8, 26.6], [87, 26.45],
  [88.1, 26.45], [88, 27.2], [88.15, 27.9], [88.8, 28.05], [88.9, 27.3], [89, 26.85], [89.9, 26.72],
  [91.5, 26.8], [92.1, 26.87], [92.05, 27.5], [91.65, 27.75], [92.6, 28.1], [93.5, 28.7], [94.6, 29.3],
  [95.9, 29.4], [96.6, 28.9], [97.35, 28.3], [97.1, 27.6], [95.9, 27], [95.2, 26.6], [95.1, 26],
  [94.6, 25.2], [94.7, 24.9], [94.2, 23.9], [93.4, 24], [93.35, 23.1], [93, 22], [92.6, 21.98],
  [92.3, 23.2], [91.9, 23.5], [91.6, 22.95], [91.15, 23.6], [91.2, 24.05], [91.9, 24.3], [92.2, 24.8],
  [92.4, 25.05], [91.6, 25.15], [90.4, 25.15], [89.85, 25.3], [89.8, 26], [89.1, 26.35], [88.5, 26.3],
  [88.2, 25.8], [88.9, 25.2], [88.2, 24.9], [88.1, 24.5], [88.7, 24.2], [88.7, 23.3], [89, 22.3],
  [89.05, 21.65], [88.2, 21.6], [87.2, 21.5], [86.9, 20.8], [86.7, 20.2], [86.3, 19.9], [85.2, 19.4],
  [84.1, 18.3], [83.3, 17.6], [82.3, 16.7], [81.3, 16.3], [80.9, 15.8], [80.1, 15.5], [80.1, 14.5],
  [80.35, 13.2], [79.9, 12], [79.85, 10.3], [79.3, 10.25], [78.9, 9.4], [78.2, 8.8], [78, 8.3],
  [77.55, 8.05], [76.9, 8.4], [76.2, 9.8], [75.7, 11.2], [74.8, 12.8], [74.35, 14.4], [73.75, 15.6],
  [73.15, 17.2], [72.8, 18.8], [72.7, 20], [72.65, 21.2], [72.5, 22.2], [72.1, 21.3], [71, 20.75],
  [70.2, 21], [69, 22.3], [70.2, 22.9], [69, 22.8],
];

const ISLANDS = [
  [92.95, 13.3], [92.9, 12.9], [92.8, 12.5], [92.75, 12.1], [92.7, 11.7], [92.5, 10.7],
  [92.8, 9.2], [93.5, 8], [93.8, 7.1], [72.8, 11.2], [72.65, 10.55], [73.05, 8.3],
];

// path, height, width in degrees
const RIDGES = [
  [[[73.5, 36.3], [76, 35.9], [78, 35], [79.8, 35.2]], 1, 1.3],
  [[[74, 34.6], [76.2, 33.4], [77.8, 32.2], [79.2, 30.9], [80.8, 30.3]], 0.92, 1.15],
  [[[88.1, 27.9], [88.8, 27.8]], 0.95, 0.6],
  [[[91.8, 27.9], [93.5, 28.7], [95.5, 29.2], [97.1, 28.2]], 0.8, 0.85],
  [[[95, 26.6], [94.3, 25.2], [93.2, 23], [92.8, 22.2]], 0.32, 0.7],
  [[[90.3, 25.5], [92.2, 25.5]], 0.27, 0.4],
  [[[73.9, 20.6], [73.7, 17.5], [74.4, 15], [75.4, 12.8], [76.6, 11.3], [77.1, 9.9], [77.3, 8.7]], 0.36, 0.55],
  [[[78.4, 11.6], [78.9, 14.5], [80.8, 17.6], [83, 18.6], [84.3, 19.8]], 0.2, 0.7],
  [[[74, 21.6], [77.5, 22.3], [81.5, 22.6]], 0.2, 0.7],
  [[[84, 23.4], [85.6, 23.4]], 0.18, 0.9],
  [[[72.8, 24.5], [73.8, 25.4], [75.6, 27.4]], 0.18, 0.5],
];

const COLOR_STOPS = [
  [0, [0.36, 0.56, 0.36]], [0.12, [0.56, 0.66, 0.36]], [0.24, [0.83, 0.68, 0.33]],
  [0.42, [0.77, 0.45, 0.24]], [0.66, [0.56, 0.36, 0.3]], [0.86, [0.95, 0.96, 0.95]], [1.2, [1, 1, 1]],
];
const SAND = [0.9, 0.77, 0.52];

export const HEX_RADIUS = 0.062;
const BASE_HEIGHT = 0.1;
const HEIGHT_SCALE = 0.72;

export const project = (longitude, latitude) => [
  (longitude - 82.8) * 0.278,
  (22.2 - latitude) * 0.3,
];
const unproject = (x, z) => [x / 0.278 + 82.8, 22.2 - z / 0.3];

export const isInsideIndia = (longitude, latitude) => {
  let inside = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i, i += 1) {
    const [xi, yi] = OUTLINE[i];
    const [xj, yj] = OUTLINE[j];
    if ((yi > latitude) !== (yj > latitude) &&
      longitude < ((xj - xi) * (latitude - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const distanceToSegment = (px, py, [ax, ay], [bx, by]) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};

// Repeatable 0..1 noise so the model looks the same on every visit.
const noise = (a, b) => {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const elevationAt = (longitude, latitude) => {
  let elevation = 0;
  for (const [path, height, width] of RIDGES) {
    let distance = Infinity;
    for (let i = 1; i < path.length; i += 1) {
      distance = Math.min(distance, distanceToSegment(longitude, latitude, path[i - 1], path[i]));
    }
    elevation = Math.max(elevation, height * Math.exp(-((distance / width) ** 2)));
  }
  // The Deccan plateau sits a little above the plains.
  if (latitude < 21.5 && longitude > 74.2 && longitude < 79) elevation = Math.max(elevation, 0.1);
  return Math.min(1.19, elevation * (0.86 + noise(longitude, latitude) * 0.28));
};

export const heightAt = (longitude, latitude) =>
  BASE_HEIGHT + elevationAt(longitude, latitude) * HEIGHT_SCALE;

const colorFor = (elevation, longitude, latitude) => {
  const shade = 0.93 + noise(latitude, longitude) * 0.14;
  const isDesert = latitude > 24.4 && latitude < 29.6 && longitude < 73.6 && elevation < 0.13;
  let color = SAND;
  if (!isDesert) {
    const index = Math.max(1, COLOR_STOPS.findIndex(([stop]) => stop >= elevation));
    const [fromStop, from] = COLOR_STOPS[index - 1];
    const [toStop, to] = COLOR_STOPS[index];
    const mix = (elevation - fromStop) / (toStop - fromStop);
    color = from.map((channel, i) => channel + (to[i] - channel) * mix);
  }
  return color.map((channel) => Math.min(1, channel * shade));
};

const makeColumn = (x, z, longitude, latitude) => {
  const elevation = elevationAt(longitude, latitude);
  return {
    x,
    z,
    height: BASE_HEIGHT + elevation * HEIGHT_SCALE,
    color: colorFor(elevation, longitude, latitude),
  };
};

export const buildColumns = () => {
  const columns = [];
  const stepX = HEX_RADIUS * Math.sqrt(3);
  const stepZ = HEX_RADIUS * 1.5;

  for (let row = 0, z = -4.6; z < 4.4; row += 1, z += stepZ) {
    for (let x = -4.3 + (row % 2) * (stepX / 2); x < 4.3; x += stepX) {
      const [longitude, latitude] = unproject(x, z);
      if (isInsideIndia(longitude, latitude)) columns.push(makeColumn(x, z, longitude, latitude));
    }
  }
  ISLANDS.forEach(([longitude, latitude]) => {
    const [x, z] = project(longitude, latitude);
    columns.push(makeColumn(x, z, longitude, latitude));
  });
  return columns;
};
