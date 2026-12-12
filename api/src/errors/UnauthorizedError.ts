import { AppError } from "./AppError.js";

export class UnauthorizedError extends AppError {
  constructor(message = "Missing or invalid JWT") {
    super(message, 401);
  }
}
