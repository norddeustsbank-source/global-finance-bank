/**
 * Domain error carrying an HTTP status code so routes and the
 * application error handler can map failures to the correct
 * response status (404 not found, 422 validation/funds, ...).
 */
export class DomainError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'DomainError';
    this.statusCode = statusCode;
  }
}
