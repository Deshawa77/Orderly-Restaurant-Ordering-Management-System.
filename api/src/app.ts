import express from "express";
import { Request, Response } from "express";

export function buildAPP() {
  const app = express();

  app.use(express.json());

  app.get("/", (req: Request, res: Response) => {
    res.send("Hello, world!");
  })

  app.get("/health", (req: Request, res: Response) => {
    res.send("The server is running");
  })

  return app;
}
