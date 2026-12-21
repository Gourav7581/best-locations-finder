import { buildColumns, isInsideIndia } from "./terrain";

test.each([
  ["Leh", 77.58, 34.16], ["Gilgit", 74.31, 35.92], ["Srinagar", 74.8, 34.08], ["Amritsar", 74.87, 31.63],
  ["Bikaner", 73.31, 28.02], ["Bhuj", 69.67, 23.25], ["Mumbai", 72.88, 19.08], ["Panaji", 73.83, 15.49],
  ["Kochi", 76.27, 9.97], ["Kanyakumari", 77.54, 8.09], ["Chennai", 80.25, 13.08], ["Puri", 85.83, 19.82],
  ["Kolkata", 88.36, 22.57], ["Siliguri", 88.43, 26.72], ["Gangtok", 88.61, 27.33], ["Itanagar", 93.6, 27.1],
  ["Agartala", 91.28, 23.83], ["Aizawl", 92.72, 23.73], ["Imphal", 93.94, 24.82], ["Shillong", 91.88, 25.57],
])("%s is on the map", (_, longitude, latitude) => {
  expect(isInsideIndia(longitude, latitude)).toBe(true);
});

test.each([
  ["Lahore", 74.34, 31.55], ["Karachi", 67, 24.86], ["Kathmandu", 85.32, 27.72], ["Thimphu", 89.64, 27.47],
  ["Dhaka", 90.41, 23.81], ["Colombo", 79.86, 6.93], ["Mandalay", 96.08, 21.97],
])("%s is not on the map", (_, longitude, latitude) => {
  expect(isInsideIndia(longitude, latitude)).toBe(false);
});

test("keeps the model light enough to render on phones", () => {
  const { length } = buildColumns();
  expect(length).toBeGreaterThan(1800);
  expect(length).toBeLessThan(3500);
});
