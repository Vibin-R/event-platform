/** An expected failure that maps to an HTTP response. */
export class AppError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields; // { fieldName: "message" } for form errors
  }
}

export const notFound = (what = "Resource") => new AppError(404, `${what} not found`);
