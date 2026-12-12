import type { Request, Response, ErrorRequestHandler } from "express";
import { AppError } from "../errors/AppError.js";

 export const error_handler: ErrorRequestHandler = (err, req: Request, res: Response, next) => {
    console.error(err);

    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
      });
      return;
    }

    res.status(500).json({
      error: "Internal server error",
    });
  };
