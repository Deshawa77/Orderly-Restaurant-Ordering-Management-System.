import express from "express";
import type { Request, Response } from "express";
import { error_handler } from "./middleware/errorHandler.js";

export function buildAPP() {
  const app = express();

  app.use(express.json());

  app.get("/", (req: Request, res: Response) => {
    res.send("Hello, world!");
  });

  app.get("/health", (req: Request, res: Response) => {
    res.send("The server is running");
  });

  app.use(error_handler);

  return app;
}
