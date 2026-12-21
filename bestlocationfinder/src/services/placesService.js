// Browser-only discovery: talks to the free GeoNames and OpenStreetMap
// services directly, so the site needs no backend for searching.

const GEONAMES_URL = "https://secure.geonames.org/searchJSON";
// Public by design: a GeoNames username only identifies a free account.
const GEONAMES_USERNAME = process.env.REACT_APP_GEONAMES_USERNAME || "gourav95";

const OVERPASS_URLS = [
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const PHOTON_URL = "https://photon.komoot.io/reverse";
const WIKIPEDIA_URL = "https://en.wikipedia.org/w/api.php";
const WIKIPEDIA_SUMMARY_URL = "https://en.wikipedia.org/api/rest_v1/page/summary/";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/lookup";
const COMMONS_URL = "https://commons.wikimedia.org/w/api.php";

const REQUEST_TIMEOUT = 20000;
const NEXT_SERVER_DELAY = 3000;
// After this long, stop waiting for Overpass and use the Photon backup.
const OVERPASS_DEADLINE = 10000;
const HOUR = 60 * 60 * 1000;
const CACHE_PREFIX = "exploreplace-api:";
const RESULTS_PER_CATEGORY = 12;

const TAGS = {
  places: { tourism: ["attraction", "museum", "viewpoint", "gallery", "theme_park", "zoo"] },
  hotels: { tourism: ["hotel", "guest_house", "hostel", "motel", "resort"] },
  cafes: { amenity: ["restaurant", "cafe", "fast_food", "food_court"] },
};

const readCache = (key, ttl) => {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_PREFIX + key));
    return saved && Date.now() - saved.createdAt < ttl ? saved.value : null;
  } catch {
    return null; // Unreadable storage simply means a fresh request.
  }
};

const writeCache = (key, value) => {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ createdAt: Date.now(), value }));
  } catch {
    // Storage can be full or blocked; results still work without caching.
  }
};

const fetchJson = async (url, options = {}, signal) => {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, REQUEST_TIMEOUT);
  signal?.addEventListener("abort", abort);

  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    // Overloaded Overpass servers can answer 200 with an HTML error page,
    // which fails to parse here and is treated like any other failure.
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
};

// Starts with the first server, moves on as soon as one fails or is slow,
// and uses whichever answers first.
const fetchOverpass = (query) =>
  new Promise((resolve, reject) => {
    const controller = new AbortController();
    let next = 0;
    let failed = 0;
    let done = false;
    let timer;

    const finish = (settle, value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(deadline);
      settle(value);
      controller.abort();
    };
    const deadline = setTimeout(
      () => finish(reject, new Error("Overpass is too slow")),
      OVERPASS_DEADLINE
    );

    const startNext = () => {
      clearTimeout(timer);
      if (done || next >= OVERPASS_URLS.length) return;
      const url = OVERPASS_URLS[next++];
      timer = setTimeout(startNext, NEXT_SERVER_DELAY);

      fetchJson(url, { method: "POST", body: new URLSearchParams({ data: query }) }, controller.signal)
        .then((data) => {
          // A timed-out query also returns 200, with a remark and no elements.
          if (!Array.isArray(data.elements) || (data.remark && !data.elements.length)) {
            throw new Error("Incomplete response");
          }
          finish(resolve, data.elements);
        })
        .catch((error) => {
          if (done) return;
          failed += 1;
          if (failed === OVERPASS_URLS.length) {
            finish(reject, error);
          } else {
            startNext();
          }
        });
    };

    startNext();
  });

export const searchCities = async (input, state) => {
  const text = input.trim();
  if (text.length < 2) return [];

  const cacheKey = `cities:${state}:${text}`.toLowerCase();
  const saved = readCache(cacheKey, 24 * HOUR);
  if (saved) return saved;

  const params = new URLSearchParams({
    name_startsWith: text,
    country: "IN",
    featureClass: "P",
    maxRows: "20",
    orderby: "relevance",
    username: GEONAMES_USERNAME,
  });
  const data = await fetchJson(`${GEONAMES_URL}?${params}`);
  // GeoNames reports problems such as quota limits with a 200 response.
  if (!Array.isArray(data.geonames)) {
    throw new Error(data.status?.message || "City search failed");
  }

  const matching = data.geonames.filter(
    (city) => !state || city.adminName1?.toLowerCase() === state.toLowerCase()
  );

  const cities = (matching.length ? matching : data.geonames)
    .sort((a, b) => (b.population || 0) - (a.population || 0))
    .slice(0, 10)
    .map((city) => ({
      placeId: String(city.geonameId),
      name: city.name,
      label: `${city.name}, ${city.adminName1 || state}, India`,
      latitude: Number(city.lat),
      longitude: Number(city.lng),
    }));

  writeCache(cacheKey, cities);
  return cities;
};

const categoryFor = (tags) => {
  if (TAGS.hotels.tourism.includes(tags.tourism)) return "hotels";
  if (TAGS.cafes.amenity.includes(tags.amenity)) return "cafes";
  return "places";
};

const STAY_LABELS = ["Hotel", "Guest House", "Hostel", "Motel", "Resort"];
const EAT_LABELS = ["Restaurant", "Cafe", "Fast Food", "Food Court"];

export const kindOf = ({ description }) => {
  if (STAY_LABELS.includes(description)) return "stay";
  return EAT_LABELS.includes(description) ? "eat" : "see";
};

const labelFor = (tags) =>
  (tags.tourism || tags.amenity || "place")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

// Returns null when OpenStreetMap links no photo; addPhotos looks for one next.
const imageFor = (tags) => {
  if (tags.image?.startsWith("http")) return tags.image;
  if (tags.wikimedia_commons?.startsWith("File:")) {
    const filename = encodeURIComponent(tags.wikimedia_commons.slice(5));
    return `https://commons.wikimedia.org/wiki/Special:Redirect/file/${filename}`;
  }
  return null;
};

// Many mapped names are typed in lower case, such as "shanti house".
const capitalizeName = (name) =>
  name?.replace(/(^|\s)(?!(?:and|of|the|by|in|at)\s)[a-z]/g, (match) => match.toUpperCase());

const normalizeElement = (element) => {
  const tags = element.tags || {};
  const latitude = element.lat ?? element.center?.lat ?? null;
  const longitude = element.lon ?? element.center?.lon ?? null;
  const address = [
    tags["addr:housename"],
    tags["addr:street"],
    tags["addr:suburb"],
    tags["addr:city"],
  ].filter(Boolean).join(", ");

  return {
    id: `osm-${element.type}-${element.id}`,
    name: capitalizeName(tags.name || tags["name:en"]),
    location: address || "Location available on OpenStreetMap",
    description: labelFor(tags),
    about: tags.description || tags["description:en"] || null,
    address: address || null,
    latitude,
    longitude,
    openingHours: tags.opening_hours || null,
    phone: tags.phone || tags["contact:phone"] || null,
    email: tags.email || tags["contact:email"] || null,
    website: tags.website || tags["contact:website"] || null,
    fee: tags.fee || tags.charge || null,
    wheelchair: tags.wheelchair || null,
    operator: tags.operator || null,
    heritage: tags.heritage || tags["heritage:operator"] || null,
    stars: tags.stars || null,
    rooms: tags.rooms || null,
    cuisine: tags.cuisine?.replace(/;/g, ", ") || null,
    outdoorSeating: tags.outdoor_seating || null,
    takeaway: tags.takeaway || null,
    delivery: tags.delivery || null,
    internetAccess: tags.internet_access || null,
    wikipedia: tags.wikipedia || null,
    wikidata: tags.wikidata || null,
    image: imageFor(tags),
    imageCredit: tags.wikimedia_commons?.startsWith("File:") && !tags.image?.startsWith("http")
      ? `https://commons.wikimedia.org/wiki/${encodeURIComponent(tags.wikimedia_commons)}`
      : tags.image?.startsWith("http") ? tags.image : null,
    googleMapsUri:
      latitude !== null && longitude !== null
        ? `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`
        : `https://www.openstreetmap.org/${element.type}/${element.id}`,
  };
};

// OpenStreetMap lists places in no useful order. Well-documented ones, with an
// encyclopedia entry, heritage status or contact details, are better known.
const prominence = (item) =>
  (item.wikipedia ? 6 : 0) +
  (item.wikidata ? 3 : 0) +
  (item.heritage ? 2 : 0) +
  (item.image ? 2 : 0) +
  ["website", "phone", "openingHours", "about", "stars", "cuisine"].filter((key) => item[key]).length;

export const groupElements = (elements) => {
  const grouped = { places: [], hotels: [], cafes: [] };
  const seen = new Set();

  for (const element of elements) {
    const category = categoryFor(element.tags || {});
    const item = normalizeElement(element);
    const key = `${item.name?.toLowerCase()}:${category}`;
    // One- and two-letter names are mapping leftovers rather than real places.
    if (!item.name || item.name.trim().length < 3 || seen.has(key)) continue;
    seen.add(key);
    grouped[category].push(item);
  }

  for (const items of Object.values(grouped)) items.sort((a, b) => prominence(b) - prominence(a));
  return grouped;
};

export const distanceKm = (from, to) => {
  const radians = Math.PI / 180;
  const x = (to.longitude - from.longitude) * radians *
    Math.cos(((from.latitude + to.latitude) / 2) * radians);
  const y = (to.latitude - from.latitude) * radians;
  return Math.hypot(x, y) * 6371;
};

const wikiParams = (params) =>
  new URLSearchParams({ action: "query", format: "json", origin: "*", ...params });

// Articles about a whole town would put its general photo on a single sight.
const SETTLEMENT = /^(capital|city|town|village|metropolis|district|municipality|human settlement|neighbou?rhood)\b/i;

// Looks up the sights on Wikipedia by title. An article found by name alone
// must also sit at the same spot, so a namesake elsewhere is never used.
const addWikipedia = async (items) => {
  const candidates = items.slice(0, 50).map((item) => ({
    item,
    tagged: Boolean(item.wikipedia?.startsWith("en:")),
    title: item.wikipedia?.startsWith("en:") ? item.wikipedia.slice(3) : item.name,
  })).filter(({ title }) => !/[|#<>[\]{}]/.test(title));
  if (!candidates.length) return items;

  const { query } = await fetchJson(`${WIKIPEDIA_URL}?${wikiParams({
    redirects: "1",
    prop: "pageimages|coordinates|description",
    piprop: "thumbnail",
    pithumbsize: "960",
    pilimit: "50",
    colimit: "50",
    titles: candidates.map(({ title }) => title).join("|"),
  })}`);

  const renamed = new Map(
    [...(query?.normalized || []), ...(query?.redirects || [])].map(({ from, to }) => [from, to])
  );
  const pages = new Map(Object.values(query?.pages || {}).map((page) => [page.title, page]));

  const found = new Map();
  for (const { item, tagged, title } of candidates) {
    const normalized = renamed.get(title) || title;
    const page = pages.get(renamed.get(normalized) || normalized);
    if (!page || page.missing !== undefined || SETTLEMENT.test(page.description || "")) continue;
    const spot = page.coordinates?.[0];
    const nearby = spot && distanceKm(item, { latitude: spot.lat, longitude: spot.lon }) < 2;
    if (!tagged && !nearby) continue;

    found.set(item.id, {
      ...item,
      wikiTitle: page.title,
      summary: page.description || null,
      image: page.thumbnail?.source || item.image,
      imageCredit: page.thumbnail
        ? `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title)}`
        : item.imageCredit,
    });
  }

  const enriched = items.map((item) => found.get(item.id) || item);
  const seen = new Set();
  return [
    ...enriched.filter((item) => item.wikiTitle && item.image),
    ...enriched.filter((item) => !(item.wikiTitle && item.image)),
  ].filter((item) => {
    if (!item.wikiTitle) return true;
    if (seen.has(item.wikiTitle)) return false;
    seen.add(item.wikiTitle);
    return true;
  });
};

// Uses the closest geotagged Wikimedia Commons photo within 120 metres.
const addNearbyPhoto = async (item) => {
  if (item.image || item.latitude === null) return item;
  const { query } = await fetchJson(`${COMMONS_URL}?${wikiParams({
    generator: "geosearch",
    ggscoord: `${item.latitude}|${item.longitude}`,
    ggsradius: "120",
    ggsnamespace: "6",
    ggslimit: "5",
    prop: "imageinfo",
    iiprop: "url|mime",
    iiurlwidth: "960",
  })}`);
  const photo = Object.values(query?.pages || {})
    .sort((a, b) => a.index - b.index)
    .map((page) => page.imageinfo?.[0])
    .find((info) => info?.mime === "image/jpeg" && info.thumburl);
  if (!photo) return item;
  return { ...item, image: photo.thumburl, imageCredit: photo.descriptionurl, imageNearby: true };
};

const addPhotos = async (grouped) => {
  let complete = true;
  const orKeep = (promise, fallback) => promise.catch(() => {
    complete = false;
    return fallback;
  });

  const ranked = await orKeep(addWikipedia(grouped.places), grouped.places);
  const top = ranked.slice(0, RESULTS_PER_CATEGORY);
  const places = await Promise.all(top.map((item) => orKeep(addNearbyPhoto(item), item)));

  return {
    complete,
    results: {
      places: places.sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image))),
      hotels: grouped.hotels.slice(0, RESULTS_PER_CATEGORY),
      cafes: grouped.cafes.slice(0, RESULTS_PER_CATEGORY),
    },
  };
};

export const fetchSummary = async (wikiTitle) => {
  const data = await fetchJson(WIKIPEDIA_SUMMARY_URL + encodeURIComponent(wikiTitle.replace(/ /g, "_")));
  return data.extract || null;
};

const overpassQuery = (latitude, longitude) => {
  const around = `(around:10000,${latitude},${longitude})`;
  return `[out:json][timeout:20];(
    nwr${around}["tourism"~"^(${TAGS.places.tourism.join("|")})$"]["name"];
    node${around}["tourism"~"^(${TAGS.hotels.tourism.join("|")})$"]["name"];
    node${around}["amenity"~"^(${TAGS.cafes.amenity.join("|")})$"]["name"];
  );out center tags 180;`;
};

const PHOTON_TYPES = { N: "node", W: "way", R: "relation" };

// Backup with fewer details (no timings or phone), used when Overpass is down.
const fetchPhoton = async (latitude, longitude) => {
  const requests = Object.values(TAGS).map((tags) => {
    const [[key, values]] = Object.entries(tags);
    const params = new URLSearchParams({ lat: latitude, lon: longitude, radius: 10, limit: 50 });
    values.forEach((value) => params.append("osm_tag", `${key}:${value}`));
    return fetchJson(`${PHOTON_URL}?${params}`);
  });

  const responses = await Promise.all(requests);
  return responses.flatMap((data) => data.features).map(({ properties, geometry }) => ({
    type: PHOTON_TYPES[properties.osm_type],
    id: properties.osm_id,
    lon: geometry.coordinates[0],
    lat: geometry.coordinates[1],
    tags: {
      name: properties.name,
      [properties.osm_key]: properties.osm_value,
      "addr:street": properties.street,
      "addr:suburb": properties.district,
      "addr:city": properties.city,
    },
  }));
};

export const searchPlaces = async (latitude, longitude) => {
  const lat = Number(latitude);
  const lng = Number(longitude);
  const cacheKey = `places-v5:${lat.toFixed(3)}:${lng.toFixed(3)}`;
  const saved = readCache(cacheKey, 24 * HOUR);
  if (saved) return saved;

  let elements;
  let fromBackup = false;
  try {
    elements = await fetchOverpass(overpassQuery(lat, lng));
  } catch {
    fromBackup = true;
    elements = await fetchPhoton(lat, lng);
  }

  const { results, complete } = await addPhotos(groupElements(elements));
  // Partial results are not kept, so the next search can get the full set.
  if (complete && !fromBackup) writeCache(cacheKey, results);
  return results;
};

// Opens a place from its id alone, for links shared without a search.
export const fetchPlace = async (id) => {
  const [, type, number] = /^osm-(node|way|relation)-(\d+)$/.exec(id) || [];
  if (!type) throw new Error("Unknown place");

  const params = new URLSearchParams({
    osm_ids: type[0].toUpperCase() + number,
    format: "json",
    extratags: "1",
    addressdetails: "1",
    "accept-language": "en",
  });
  const [found] = await fetchJson(`${NOMINATIM_URL}?${params}`);
  if (!found?.name) throw new Error("Place not found");

  const { address = {} } = found;
  const cityName = address.city || address.town || address.village || address.state_district || null;
  const item = {
    ...normalizeElement({
      type,
      id: number,
      lat: Number(found.lat),
      lon: Number(found.lon),
      tags: {
        ...found.extratags,
        name: found.name,
        [found.class]: found.type,
        "addr:street": address.road,
        "addr:suburb": address.suburb,
        "addr:city": cityName,
      },
    }),
    cityName,
  };
  if (kindOf(item) !== "see") return item;

  const [described] = await addWikipedia([item]).catch(() => [item]);
  return addNearbyPhoto(described).catch(() => described);
};

const commonsFileName = (url) => {
  const { hostname, pathname } = new URL(url);
  if (!/(^|\.)wikimedia\.org$/.test(hostname)) return null;
  const parts = pathname.split("/");
  if (pathname.includes("/Special:Redirect/file/")) return decodeURIComponent(parts[parts.length - 1]);
  if (!pathname.includes("/commons/")) return null;
  return decodeURIComponent(parts[parts.length - (parts.includes("thumb") ? 2 : 1)]);
};

// Who took a Wikimedia Commons photo, and the licence it is shared under.
export const fetchPhotoCredit = async (imageUrl) => {
  const file = commonsFileName(imageUrl);
  if (!file) return null;
  const { query } = await fetchJson(`${COMMONS_URL}?${wikiParams({
    titles: `File:${file}`,
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl",
  })}`);
  const info = Object.values(query?.pages || {})[0]?.imageinfo?.[0];
  if (!info) return null;

  const { Artist, LicenseShortName, LicenseUrl } = info.extmetadata || {};
  // The artist arrives as HTML; only its text is used.
  const artist = new DOMParser().parseFromString(Artist?.value || "", "text/html").body.textContent;
  return {
    artist: artist.replace(/\s+/g, " ").trim().slice(0, 90) || null,
    license: LicenseShortName?.value || null,
    licenseUrl: /^https?:/.test(LicenseUrl?.value) ? LicenseUrl.value : null,
    source: info.descriptionurl,
  };
};

const DAY_NAMES = { Mo: "Mon", Tu: "Tue", We: "Wed", Th: "Thu", Fr: "Fri", Sa: "Sat", Su: "Sun", PH: "Public holidays" };

// Turns "Mo-Sa 09:00-17:00; Su off" into lines a visitor can read.
export const formatOpeningHours = (value) => {
  if (!value) return null;
  if (value.trim() === "24/7") return ["Open all day, every day"];
  return value.split(";").map((part) => part.trim()).filter(Boolean).map((part) => part
    .replace(/\bMo-Su\b/g, "Every day")
    .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, (day) => DAY_NAMES[day])
    .replace(/\s*-\s*/g, " to ")
    .replace(/,\s*/g, ", ")
    .replace(/\boff\b/g, "closed"));
};
