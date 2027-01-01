// Map helpers. Leaflet uses [latitude, longitude] pairs, the API uses
// { latitude, longitude } objects.

export function toLatLng(place) {
  return [place.latitude, place.longitude];
}

// Decodes the road line the API sends (Google's "encoded polyline" format,
// also used by OSRM) into [latitude, longitude] pairs
export function decodePolyline(text) {
  const points = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  function readNumber() {
    let result = 0;
    let shift = 0;
    let byte;
    do {
      byte = text.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    return result & 1 ? ~(result >> 1) : result >> 1;
  }

  while (text && index < text.length) {
    latitude += readNumber();
    longitude += readNumber();
    points.push([latitude / 1e5, longitude / 1e5]);
  }
  return points;
}

// Straight-line distance in metres (haversine formula)
export function getDistance(from, to) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDiff = toRadians(to[0] - from[0]);
  const longitudeDiff = toRadians(to[1] - from[1]);
  const a =
    Math.sin(latitudeDiff / 2) ** 2 +
    Math.cos(toRadians(from[0])) * Math.cos(toRadians(to[0])) * Math.sin(longitudeDiff / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Splits a path into `count` evenly spaced points, ending at the last one.
// The demo ride uses it so the rider moves at a steady speed.
export function getStepsAlong(path, count) {
  if (path.length < 2) return path;
  const lengths = path.slice(1).map((point, index) => getDistance(path[index], point));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  if (total === 0) return [path[path.length - 1]];

  const steps = [];
  let part = 0;
  let walked = 0; // length of the parts already passed
  for (let step = 1; step <= count; step++) {
    const target = (total * step) / count;
    while (part < lengths.length - 1 && walked + lengths[part] < target) {
      walked += lengths[part];
      part++;
    }
    const share = lengths[part] === 0 ? 1 : Math.min(1, (target - walked) / lengths[part]);
    const [from, to] = [path[part], path[part + 1]];
    steps.push([from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]);
  }
  return steps;
}

// "850 m" or "2.1 km"
export function formatDistance(meters) {
  if (meters < 995) return Math.max(10, Math.round(meters / 10) * 10) + " m";
  return (meters / 1000).toFixed(meters < 9950 ? 1 : 0) + " km";
}
