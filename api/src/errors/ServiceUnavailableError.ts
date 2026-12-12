import { AppError } from "./AppError.js";

export class ServiceUnavailableError extends AppError {
  constructor(message = "Database or external service unavailable") {
    super(message, 503);
  }
}
