// Places marked on the 3D map. State names match indiaStates.js.
const destination = (name, state, latitude, longitude, minor = false) => ({
  value: `map-${name}`,
  label: `${name}, ${state}, India`,
  name,
  state,
  latitude,
  longitude,
  minor,
});

export const destinations = [
  destination("Leh", "Ladakh", 34.1642, 77.5848),
  destination("Amritsar", "Punjab", 31.634, 74.8723, true),
  destination("Jaipur", "Rajasthan", 26.9196, 75.7878),
  destination("Udaipur", "Rajasthan", 24.5858, 73.7135, true),
  destination("Varanasi", "Uttar Pradesh", 25.3176, 82.9739),
  destination("Shillong", "Meghalaya", 25.5689, 91.8831),
  destination("Kolkata", "West Bengal", 22.5626, 88.363, true),
  destination("Mumbai", "Maharashtra", 19.0728, 72.8826),
  destination("Hyderabad", "Telangana", 17.384, 78.4564, true),
  destination("Panaji", "Goa", 15.4989, 73.8278),
  destination("Mysuru", "Karnataka", 12.2979, 76.6393, true),
  destination("Kochi", "Kerala", 9.9399, 76.2602),
  destination("Chennai", "Tamil Nadu", 13.0878, 80.2785),
];
