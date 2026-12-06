/**
 * Typed errors shared by the data client and the UI so failures can be told
 * apart without string matching.
 */
export class HijriError extends Error {
    constructor(code, message, options) {
        super(message, options);
        this.name = 'HijriError';
        this.code = code;
    }
}

export class NetworkError extends HijriError {
    constructor(message, options) {
        super('network', message, options);
        this.name = 'NetworkError';
    }
}

export class HttpError extends NetworkError {
    constructor(route, status) {
        super(`Request for ${route} failed with HTTP ${status}.`);
        this.name = 'HttpError';
        this.status = status;
    }
}

export class DataError extends HijriError {
    constructor(message, options) {
        super('data', message, options);
        this.name = 'DataError';
    }
}

export class CoverageError extends HijriError {
    constructor(message) {
        super('coverage', message);
        this.name = 'CoverageError';
    }
}
