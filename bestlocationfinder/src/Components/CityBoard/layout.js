import { distanceKm } from "../../services/placesService";

export const CELL = 0.8;
const RINGS = 4;
const REACH = Math.sqrt(3) * CELL * (RINGS - 0.4);

const cellPosition = (q, r) => [Math.sqrt(3) * CELL * (q + r / 2), 1.5 * CELL * r];

export const boardCells = [];
for (let q = -RINGS; q <= RINGS; q += 1) {
  for (let r = Math.max(-RINGS, -q - RINGS); r <= Math.min(RINGS, -q + RINGS); r += 1) {
    const [x, z] = cellPosition(q, r);
    boardCells.push({ x, z, centre: q === 0 && r === 0 });
  }
}

// Extra distance a tile may cost to avoid standing right beside a neighbour.
const CROWDING = CELL * 0.8;

// Gives every place its own tile, as close as possible to its true direction
// and distance from the city centre. North is at the back of the board.
export const placeOnBoard = (items, city) => {
  const spots = items.map((item) => {
    if (item.latitude === null) return { x: 0, z: 0, distance: 0 };
    const distance = distanceKm(city, item);
    const east = (item.longitude - city.longitude) * Math.cos((city.latitude * Math.PI) / 180);
    const angle = Math.atan2(item.latitude - city.latitude, east);
    return { x: Math.cos(angle), z: -Math.sin(angle), distance };
  });
  // One far-away place should not squeeze all the others into the middle.
  const sorted = spots.map(({ distance }) => distance).sort((a, b) => a - b);
  const range = Math.max(0.3, sorted[Math.floor((sorted.length - 1) * 0.85)] || 0);

  const free = new Set(boardCells.filter((cell) => !cell.centre));
  const taken = [];
  return spots.map((spot) => {
    const reach = Math.min(1, spot.distance / range) * REACH;
    let best = null;
    let bestDistance = Infinity;
    free.forEach((cell) => {
      const neighbours = taken.filter((other) =>
        Math.hypot(cell.x - other.x, cell.z - other.z) < CELL * 2).length;
      const distance = Math.hypot(cell.x - spot.x * reach, cell.z - spot.z * reach) +
        neighbours * CROWDING;
      if (distance < bestDistance) {
        best = cell;
        bestDistance = distance;
      }
    });
    free.delete(best);
    taken.push(best);
    return best;
  });
};
