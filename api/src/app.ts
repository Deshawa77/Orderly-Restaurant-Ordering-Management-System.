import express from "express";
import type { Request, Response } from "express";
import { error_handler } from "./middleware/errorHandler.js";
import { auth } from "./modules/auth/auth.routes.js";

export function buildAPP() {
  const app = express();

  app.use(express.json());

  app.use("./api/auth", auth);

  app.get("/", (req: Request, res: Response) => {
    res.send("Hello, world!");
  });

  app.get("/health", (req: Request, res: Response) => {
    res.send("The server is running");
  });

  app.use(error_handler);

  return app;
}
