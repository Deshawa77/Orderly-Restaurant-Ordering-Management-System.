import { Server } from "socket.io";
import type { Server as HttpServer } from "node:http";
import { env } from "../../config/env.js";
import { role_permissions } from "../../config/rolePermissions.js";
import { validateJWT } from "../../middleware/authenticate.js";
import { ACCESS_TOKEN_EXPIRY, INACTIVITY_TIMEOUT } from "../auth/auth.service.js";
import { RefreshToken } from "../../models/refreshToken.model.js";
import { User } from "../../models/users.model.js";
import { UnauthorizedError } from "../../errors/UnauthorizedError.js";
import type { IDelivery } from "../../models/delivery.model.js";

const STAFF_ROOM = "delivery:staff";

let io: Server | undefined;

// Called once from index.ts. The path starts with /api so the Vite and Nginx
// proxies already forward it to this server.
export function setup_delivery_socket(http_server: HttpServer) {
  io = new Server(http_server, { path: "/api/socket.io", serveClient: false });

  io.use(async (socket, next) => {
    try {
      socket.data.user = await get_socket_user(socket.handshake.auth.token);
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const { user_id, role } = socket.data.user as SocketUser;

    // Users only ever receive events for their own room, so nobody can
    // listen to another customer's delivery.
    socket.join(get_user_room(user_id));

    if (role_permissions[role].includes("DELIVERY_VIEW_ALL")) {
      socket.join(STAFF_ROOM);
    }

    // Close the connection when the access token would run out. The browser
    // reconnects by itself and has to send a valid token again.
    const timer = setTimeout(
      () => socket.conn.close(),
      ACCESS_TOKEN_EXPIRY * 1000
    );

    socket.on("disconnect", () => clearTimeout(timer));
  });

  return io;
}

type SocketUser = Awaited<ReturnType<typeof get_socket_user>>;

// Same checks as the authenticate middleware, for a socket connection.
async function get_socket_user(token: unknown) {
  if (typeof token !== "string") {
    throw new UnauthorizedError();
  }

  const { user_id, session_id } = validateJWT(token, env.JWT_SECRET);

  const [session, user] = await Promise.all([
    RefreshToken.findById(session_id),
    User.findById(user_id).select("role is_active"),
  ]);

  const now = Date.now();

  if (
    !session ||
    session.user_id.toString() !== user_id ||
    session.revoked_at !== null ||
    session.expires_at.getTime() <= now ||
    now - session.last_activity_at.getTime() >= INACTIVITY_TIMEOUT ||
    !user ||
    !user.is_active
  ) {
    throw new UnauthorizedError();
  }

  return { user_id, role: user.role };
}

function get_user_room(user_id: string) {
  return `user:${user_id}`;
}

// Everyone allowed to follow this delivery: its customer, its rider and staff.
function get_delivery_rooms(delivery: IDelivery) {
  const rooms = [STAFF_ROOM];

  for (const user of [delivery.customer, delivery.rider]) {
    if (user) {
      rooms.push(get_user_room(user._id.toString()));
    }
  }

  return rooms;
}

// Sent when the status, rider or route changes.
export function emit_delivery_updated(delivery: IDelivery) {
  io?.to(get_delivery_rooms(delivery)).emit("delivery:updated", { delivery });
}

// Sent every time the rider moves. Kept small because it is sent often.
export function emit_rider_location(delivery: IDelivery) {
  io?.to(get_delivery_rooms(delivery)).emit("delivery:location", {
    delivery_id: delivery._id.toString(),
    rider_location: delivery.rider_location,
  });
}

// Tells a rider that the delivery was given to someone else.
export function emit_delivery_removed(rider_id: string, delivery_id: string) {
  io?.to(get_user_room(rider_id)).emit("delivery:removed", { delivery_id });
}
