import { AppError } from "./AppError.js";

export class InternalServerError extends AppError {
  constructor(message = "Unexpected application failure") {
    super(message, 500);
  }
}
