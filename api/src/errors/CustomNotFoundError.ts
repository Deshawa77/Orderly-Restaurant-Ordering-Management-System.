import { AppError } from "./AppError.js";

export class CustomNotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, 404);
  }
}
