// Error thrown when an API request fails. `status` is the HTTP status code,
// or 0 when the server couldn't be reached at all.
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}
