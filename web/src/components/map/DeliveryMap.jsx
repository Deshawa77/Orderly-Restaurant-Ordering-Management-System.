import { useEffect, useMemo, useRef, useState } from "react";
import { Marker, Polyline, Popup, useMap } from "react-leaflet";
import BaseMap from "./BaseMap.jsx";
import { homePin, homePinQuiet, restaurantPin, riderPin, riderPinQuiet } from "./markers.js";
import { useReducedMotion } from "../../hooks/useReducedMotion.js";
import { decodePolyline, toLatLng } from "../../utils/geo.js";
import { RESTAURANT } from "../../config.js";

const GLIDE_MS = 1800;

// Moves the pin smoothly to each new position instead of jumping
function RiderMarker({ location, icon, name, onClick }) {
  const markerRef = useRef(null);
  const [start] = useState(() => toLatLng(location)); // later moves go through setLatLng
  const reducedMotion = useReducedMotion();
  const { latitude, longitude } = location;

  useEffect(() => {
    const marker = markerRef.current;
    const from = marker.getLatLng();
    if (reducedMotion) {
      marker.setLatLng([latitude, longitude]);
      return undefined;
    }

    let begin = null;
    let frame = requestAnimationFrame(function move(now) {
      if (begin === null) begin = now;
      const progress = Math.min(1, (now - begin) / GLIDE_MS);
      marker.setLatLng([from.lat + (latitude - from.lat) * progress, from.lng + (longitude - from.lng) * progress]);
      if (progress < 1) frame = requestAnimationFrame(move);
    });
    return () => cancelAnimationFrame(frame);
  }, [latitude, longitude, reducedMotion]);

  return (
    <Marker ref={markerRef} position={start} icon={icon} zIndexOffset={1000} eventHandlers={{ click: onClick }}>
      <Popup>{name}</Popup>
    </Marker>
  );
}

// Zooms so everything fits. Runs again only when `viewKey` changes, so the
// map doesn't fight with someone who is moving it while the rider drives.
function FitView({ points, viewKey }) {
  const map = useMap();
  const pointsRef = useRef(points);

  useEffect(() => {
    pointsRef.current = points;
  });

  useEffect(() => {
    if (pointsRef.current.length > 1) {
      map.fitBounds(pointsRef.current, { padding: [54, 54], maxZoom: 16 });
    } else {
      map.setView(pointsRef.current[0], 15);
    }
  }, [map, viewKey]);

  return null;
}

// Shows one or more deliveries: the restaurant, each customer's pin, the
// rider and the road line. With several, `selectedId` is the highlighted one.
export default function DeliveryMap({ deliveries, selectedId, onSelect, label = "Delivery map", className }) {
  const selected = deliveries.find((delivery) => delivery._id === selectedId) || (deliveries.length === 1 ? deliveries[0] : null);
  const pickup = deliveries[0]?.pickup || RESTAURANT;

  const polyline = selected?.route?.polyline;
  const line = useMemo(() => decodePolyline(polyline), [polyline]);

  // Focus on the selected delivery, otherwise show them all
  const focus = selected ? [selected] : deliveries;
  const points = [toLatLng(pickup)];
  for (const delivery of focus) {
    points.push(toLatLng(delivery.dropoff));
    if (delivery.rider_location) points.push(toLatLng(delivery.rider_location));
  }
  points.push(...line);
  const viewKey = focus
    .map((delivery) => delivery._id + delivery.status + Boolean(delivery.rider_location) + Boolean(delivery.route))
    .join();

  return (
    <BaseMap center={toLatLng(pickup)} label={label} className={className}>
      <FitView points={points} viewKey={viewKey} />

      {line.length > 1 && (
        <>
          <Polyline positions={line} pathOptions={{ className: "route-glow", weight: 10, interactive: false }} />
          <Polyline positions={line} pathOptions={{ className: "route-line", weight: 4, interactive: false }} />
        </>
      )}

      <Marker position={toLatLng(pickup)} icon={restaurantPin}>
        <Popup>Orderly, {pickup.address}</Popup>
      </Marker>

      {deliveries.map((delivery) => {
        const quiet = selected && delivery !== selected;
        const select = () => onSelect && onSelect(delivery._id);
        return (
          <Marker
            key={delivery._id}
            position={toLatLng(delivery.dropoff)}
            icon={quiet ? homePinQuiet : homePin}
            eventHandlers={{ click: select }}
          >
            <Popup>{delivery.dropoff.address}</Popup>
          </Marker>
        );
      })}

      {deliveries
        .filter((delivery) => delivery.rider_location)
        .map((delivery) => (
          <RiderMarker
            key={delivery._id}
            location={delivery.rider_location}
            icon={selected && delivery !== selected ? riderPinQuiet : riderPin}
            name={delivery.rider?.name || "Rider"}
            onClick={() => onSelect && onSelect(delivery._id)}
          />
        ))}
    </BaseMap>
  );
}
