import { AppError } from "./AppError.js";

export class ValidationError extends AppError {
  constructor(message = "Invalid input data") {
    super(message, 400);
  }
}
