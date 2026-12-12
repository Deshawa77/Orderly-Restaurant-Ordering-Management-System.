import { AppError } from "./AppError.js";

export class TooManyRequestsError extends AppError {
  constructor(message = "Too many attempts") {
    super(message, 429);
  }
}
