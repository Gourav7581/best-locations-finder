import {
  fetchPhotoCredit, fetchPlace, formatOpeningHours, groupElements, searchCities, searchPlaces,
} from "./placesService";

const reply = (data, ok = true) => ({ ok, status: ok ? 200 : 502, json: async () => data });
const node = (id, tags) => ({ type: "node", id, lat: 26.9, lon: 75.8, tags });

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn();
});

test("groups results by category and drops duplicates and unnamed entries", () => {
  const result = groupElements([
    node(1, { name: "Hawa Mahal", tourism: "attraction" }),
    node(2, { name: "hawa mahal", tourism: "attraction" }),
    node(3, { name: "Raj Hotel", tourism: "hotel" }),
    node(4, { name: "Chai Cafe", amenity: "cafe", cuisine: "tea;snacks" }),
    node(5, { amenity: "cafe" }),
    node(6, { name: "house of chai", tourism: "museum" }),
  ]);
  expect(result.places.map((p) => p.name)).toEqual(["Hawa Mahal", "House of Chai"]);
  expect(result.hotels).toHaveLength(1);
  expect(result.cafes).toHaveLength(1);
  expect(result.cafes[0].cuisine).toBe("tea, snacks");
});

test("moves to the next server when one fails, then serves from cache", async () => {
  let overpassCalls = 0;
  fetch.mockImplementation(async (url) => {
    if (url.includes("wiki")) return reply({});
    overpassCalls += 1;
    if (overpassCalls === 1) return reply({}, false);
    return reply({ elements: [node(1, { name: "Fort", tourism: "attraction" })] });
  });
  expect((await searchPlaces(26.9, 75.8)).places[0].name).toBe("Fort");
  const callsSoFar = fetch.mock.calls.length;
  await searchPlaces(26.9, 75.8);
  expect(overpassCalls).toBe(2);
  expect(fetch).toHaveBeenCalledTimes(callsSoFar);
});

test("falls back to Photon when every Overpass server is down", async () => {
  fetch.mockImplementation(async (url) => {
    if (url.includes("wiki")) return reply({});
    if (!url.includes("photon")) return reply({}, false);
    if (!url.includes("hotel")) return reply({ features: [] });
    return reply({
      features: [{
        properties: { osm_type: "N", osm_id: 9, osm_key: "tourism", osm_value: "hotel", name: "Backup Inn" },
        geometry: { coordinates: [75.8, 26.9] },
      }],
    });
  });
  expect((await searchPlaces(26.9, 75.8)).hotels[0].name).toBe("Backup Inn");
  expect(localStorage).toHaveLength(0);
});

test("prefers cities in the selected state and surfaces GeoNames errors", async () => {
  fetch.mockResolvedValueOnce(reply({ geonames: [
    { geonameId: 1, name: "Jaipur", adminName1: "Bihar", lat: "24", lng: "86" },
    { geonameId: 2, name: "Jaipur", adminName1: "Rajasthan", lat: "26", lng: "75" },
  ] }));
  expect((await searchCities("jaipur", "Rajasthan")).map((c) => c.placeId)).toEqual(["2"]);
  fetch.mockResolvedValueOnce(reply({ status: { message: "limit exceeded" } }));
  await expect(searchCities("delhi", "Delhi")).rejects.toThrow("limit exceeded");
});

test("ranks documented sights first and rejects Wikipedia namesakes elsewhere", async () => {
  const page = (title, lat, lon) => ({
    title, coordinates: [{ lat, lon }], thumbnail: { source: `https://img/${title}` },
  });
  fetch.mockImplementation(async (url) => {
    if (url.includes("commons")) return reply({});
    if (url.includes("wikipedia")) {
      return reply({ query: { pages: { 1: page("City Palace", 10, 70), 2: page("Hawa Mahal", 26.9, 75.8),
        3: { ...page("Pink City", 26.9, 75.8), description: "Capital of Rajasthan, India" } } } });
    }
    return reply({ elements: [
      node(1, { name: "City Palace", tourism: "attraction" }),
      node(2, { name: "Hawa Mahal", tourism: "attraction" }),
      node(3, { name: "M", tourism: "attraction" }),
      node(4, { name: "Pink city", tourism: "attraction" }),
    ] });
  });
  const { places } = await searchPlaces(26.9, 75.8);
  expect(places.map((p) => [p.name, p.image])).toEqual([
    ["Hawa Mahal", "https://img/Hawa Mahal"],
    ["City Palace", null],
    ["Pink City", null],
  ]);
});

test("makes opening hours readable", () => {
  expect(formatOpeningHours("Mo-Sa 09:00-17:00; Su,PH off")).toEqual([
    "Mon to Sat 09:00 to 17:00", "Sun, Public holidays closed",
  ]);
  expect(formatOpeningHours("Mo-Su 10:00-22:00")).toEqual(["Every day 10:00 to 22:00"]);
  expect(formatOpeningHours("24/7")).toEqual(["Open all day, every day"]);
  expect(formatOpeningHours(null)).toBeNull();
});

test("opens a shared link from the place id", async () => {
  fetch.mockResolvedValueOnce(reply([{
    name: "raj hotel", lat: "26.9", lon: "75.8", class: "tourism", type: "hotel",
    address: { road: "MI Road", city: "Jaipur" }, extratags: { stars: "3" },
  }]));
  expect(await fetchPlace("osm-way-42")).toMatchObject({
    id: "osm-way-42", name: "Raj Hotel", description: "Hotel", stars: "3", cityName: "Jaipur", latitude: 26.9,
  });
  expect(fetch.mock.calls[0][0]).toContain("osm_ids=W42");
  await expect(fetchPlace("nonsense")).rejects.toThrow("Unknown place");
});

test("credits the photographer as plain text", async () => {
  fetch.mockResolvedValueOnce(reply({ query: { pages: { 1: { imageinfo: [{
    descriptionurl: "https://commons.wikimedia.org/wiki/File:Fort.jpg",
    extmetadata: { Artist: { value: "<a href='x'>Asha  Rao</a>" }, LicenseShortName: { value: "CC BY-SA 4.0" } },
  }] } } } }));
  expect(await fetchPhotoCredit("https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Fort.jpg/960px-Fort.jpg?x=1"))
    .toMatchObject({ artist: "Asha Rao", license: "CC BY-SA 4.0", licenseUrl: null });
  expect(fetch.mock.calls[0][0]).toContain("File%3AFort.jpg");
  expect(await fetchPhotoCredit("https://example.com/a.jpg")).toBeNull();
});
