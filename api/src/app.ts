import express from "express";
import type { Request, Response } from "express";
import { error_handler } from "./middleware/errorHandler.js";
import { auth } from "./modules/auth/auth.routes.js";
import { users } from "./modules/users/users.routes.js";
import { categories } from "./modules/categories/categories.routes.js";
import { menu } from "./modules/menu/menu.routes.js";
import { orders } from "./modules/orders/orders.routes.js";
import { cart } from "./modules/cart/cart.routes.js";
import { notification } from "./modules/notifications/notifications.routes.js";
import { delivery } from "./modules/delivery/delivery.routes.js";
import cookieParser from "cookie-parser";
import helmet from "helmet";


export function buildAPP() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
      strictTransportSecurity: false,
      referrerPolicy: {
        policy: "strict-origin-when-cross-origin",
      },
      xFrameOptions: {
        action: "sameorigin",
      },
    })
  );

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use("/api/auth", auth);
  app.use("/api/users", users);
  app.use("/api/categories", categories);
  app.use("/api/menu", menu);
  app.use("/api/orders", orders);
  app.use("/api/cart", cart);
  app.use("/api/notification", notification);
  app.use("/api/delivery", delivery);

  app.get("/", (req: Request, res: Response) => {
    res.send("Hello, world!");
  });

  app.get("/health", (req: Request, res: Response) => {
    res.send("The server is running");
  });

  app.use(error_handler);

  return app;
}
