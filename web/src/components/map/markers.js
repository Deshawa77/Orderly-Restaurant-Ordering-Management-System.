import L from "leaflet";

// Map pins drawn with HTML and SVG, so they match the theme and there are no
// image files to load. Only fixed markup goes in here, never user text.
const SHAPES = {
  restaurant: '<path d="M5 3v5a3 3 0 0 0 6 0V3M8 3v18M17 21V3c-2 1.5-3 4.5-3 8.5h3"/>',
  home: '<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-6h4v6"/>',
  rider:
    '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h5l2-8h-3M16 9l2 5M6 14l3-4h4M15 6h2"/>',
};

function makePin(kind, extraClass = "") {
  return L.divIcon({
    className: "map-pin-wrap",
    html: `<span class="map-pin is-${kind} ${extraClass}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SHAPES[kind]}</svg></span>`,
    iconSize: [42, 42],
    // The rider's circle sits on the point; the other pins stand on their tip
    iconAnchor: kind === "rider" ? [21, 21] : [21, 48],
    popupAnchor: [0, kind === "rider" ? -22 : -46],
  });
}

export const restaurantPin = makePin("restaurant");
export const homePin = makePin("home");
export const homePinQuiet = makePin("home", "is-quiet");
export const riderPin = makePin("rider");
export const riderPinQuiet = makePin("rider", "is-quiet");
