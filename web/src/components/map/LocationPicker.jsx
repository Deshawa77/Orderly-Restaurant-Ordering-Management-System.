import { useEffect, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import BaseMap from "./BaseMap.jsx";
import { homePin, restaurantPin } from "./markers.js";
import { formatDistance, getDistance, toLatLng } from "../../utils/geo.js";
import { RESTAURANT } from "../../config.js";

const FAR_AWAY_METERS = 25000;

function toLocation(latLng) {
  const { lat, lng } = latLng.wrap();
  return { latitude: lat, longitude: lng };
}

function PickOnClick({ onPick }) {
  useMapEvents({ click: (event) => onPick(toLocation(event.latlng)) });
  return null;
}

// Moves the map after "Use my location"
function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.setView(toLatLng(target), 17);
  }, [map, target]);
  return null;
}

// The customer taps the map (or uses the phone's location) to show where the
// food should go. value: { latitude, longitude } or null.
export default function LocationPicker({ value, onChange, error, disabled }) {
  const [flyTarget, setFlyTarget] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  function pick(location) {
    if (disabled) return;
    setLocationError("");
    onChange(location);
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setLocationError("This browser can't share a location. Tap the map instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const location = { latitude: coords.latitude, longitude: coords.longitude };
        setLocating(false);
        setFlyTarget(location);
        pick(location);
      },
      () => {
        setLocating(false);
        setLocationError("We couldn't get your location. Tap the map to place the pin instead.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  const distance = value ? getDistance(toLatLng(RESTAURANT), toLatLng(value)) : 0;
  let hint = "Tap the map where the rider should come. You can drag the pin to adjust it.";
  if (value) hint = `Pin set, ${formatDistance(distance)} from the restaurant in a straight line.`;
  const message = locationError || (!value && error);

  return (
    <div className="location-picker">
      <div className="location-picker-head">
        <span className="field-label" id="pin-label">
          Delivery pin
        </span>
        <button type="button" className="btn-link" onClick={useMyLocation} disabled={disabled || locating}>
          {locating ? "Finding you…" : "Use my location"}
        </button>
      </div>
      <BaseMap
        center={toLatLng(value || RESTAURANT)}
        zoom={15}
        label="Choose where to deliver"
        className={message ? "is-picker has-error" : "is-picker"}
      >
        <PickOnClick onPick={pick} />
        <FlyTo target={flyTarget} />
        <Marker position={toLatLng(RESTAURANT)} icon={restaurantPin} interactive={false} />
        {value && (
          <Marker
            position={toLatLng(value)}
            icon={homePin}
            draggable={!disabled}
            eventHandlers={{ dragend: (event) => pick(toLocation(event.target.getLatLng())) }}
          />
        )}
      </BaseMap>
      <p className={message ? "field-error" : "field-hint"} role={message ? "alert" : undefined} id="pin-hint">
        {message || hint}
      </p>
      {value && distance > FAR_AWAY_METERS && (
        <p className="field-hint is-warning">That's a long way from the restaurant. Check the pin is in the right place.</p>
      )}
    </div>
  );
}
