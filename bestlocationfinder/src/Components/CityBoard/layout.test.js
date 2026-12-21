import { placeOnBoard } from "./layout";

const city = { latitude: 28, longitude: 73.3 };

test("keeps true directions and never stacks two places on one tile", () => {
  const items = [
    { latitude: 28.02, longitude: 73.3 },
    { latitude: 28, longitude: 73.32 },
    ...Array.from({ length: 10 }, () => ({ latitude: 28.001, longitude: 73.301 })),
    { latitude: null, longitude: null },
  ];
  const tiles = placeOnBoard(items, city);
  expect(tiles[0].z).toBeLessThan(-1); // north is at the back
  expect(tiles[1].x).toBeGreaterThan(1); // east is on the right
  expect(new Set(tiles).size).toBe(items.length);
});
