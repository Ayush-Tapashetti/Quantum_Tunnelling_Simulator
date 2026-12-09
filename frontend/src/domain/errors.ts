/** Named domain errors (domain.json "errors"). Plain classes, no I/O. */
export type DomainErrorCode = 'INVALID_PARAMS' | 'GRID_TOO_LARGE' | 'SINGULAR_SYSTEM';

export class DomainError extends Error {
  readonly code: DomainErrorCode;
  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = new.target.name;
  }
}

export class InvalidParams extends DomainError {
  constructor(message: string) {
    super('INVALID_PARAMS', message);
  }
}

export class GridTooLarge extends DomainError {
  constructor(message: string) {
    super('GRID_TOO_LARGE', message);
  }
}

export class SingularSystem extends DomainError {
  constructor(message: string) {
    super('SINGULAR_SYSTEM', message);
  }
}
