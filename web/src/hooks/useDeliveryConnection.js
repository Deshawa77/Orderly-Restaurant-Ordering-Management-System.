import { useEffect } from "react";
import { connectDeliverySocket, disconnectDeliverySocket } from "../services/deliverySocket.js";

// Keeps the live connection open while someone is signed in. Used once in
// each signed-in layout (AppLayout and AdminLayout).
export function useDeliveryConnection() {
  useEffect(() => {
    connectDeliverySocket();
    return disconnectDeliverySocket;
  }, []);
}
