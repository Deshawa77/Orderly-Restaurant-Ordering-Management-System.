import { useEffect, useRef } from "react";
import { subscribeToDeliveries } from "../services/deliverySocket.js";

// Calls `handler` for every live delivery event while the page is open
// (the event types are listed in services/deliverySocket.js)
export function useDeliveryEvents(handler) {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => subscribeToDeliveries((event) => handlerRef.current(event)), []);
}
