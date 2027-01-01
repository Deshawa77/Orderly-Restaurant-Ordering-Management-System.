import { MapContainer, TileLayer, ZoomControl } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "../../styles/map.css";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "../../config.js";

// The OpenStreetMap map every page uses. map.css tints the tiles dark.
// Scrolling the page doesn't zoom the map; use the buttons or pinch.
export default function BaseMap({ center, zoom = 15, label, className = "", children }) {
  return (
    <div className={"map-frame " + className} role="region" aria-label={label}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} zoomControl={false}>
        <TileLayer url={MAP_TILE_URL} attribution={MAP_ATTRIBUTION} maxZoom={19} />
        <ZoomControl position="topright" />
        {children}
      </MapContainer>
    </div>
  );
}
