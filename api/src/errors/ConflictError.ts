import { AppError } from "./AppError.js";

export class ConflictError extends AppError {
  constructor(message = "Duplicate inputs") {
    super(message, 409);
  }
}
