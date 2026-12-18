
class AppError extends Error {
    constructor(message, statusCode, code) {
        super(message);

        this.statusCode = statusCode;
        this.code = code;
        this.name = this.constructor.name;

        Error.captureStackTrace(this, this.constructor);
    }
}

class BadRequestError extends AppError {
    constructor(message, code = 'BAD_REQUEST') {
        super(message, 400, code);
    }
}

class ConflictError extends AppError {
    constructor(message, code = 'CONFLICT') {
        super(message, 409, code);
    }
}

class ForbiddenError extends AppError {
    constructor(message, code = 'FORBIDDEN') {
        super(message, 403, code);
    }
}

class NotFoundError extends AppError {
    constructor(message, code = 'NOT_FOUND') {
        super(message, 404, code);
    }
}

class TooManyRequestsError extends AppError {
    constructor(message, code = 'TOO_MANY_REQUESTS') {
        super(message, 429, code);
    }
}

class InternalServerError extends AppError {
    constructor(message, code = 'INTERNAL_SERVER_ERROR') {
        super(message, 500, code);
    }
}

class UnhandledError extends AppError {
    constructor(message = 'Unhandled Error', code = 'UNHANDLED_ERROR') {
        super(message, 500, code);
    }
}
class UnauthorizedError extends AppError {
    constructor(message, code = 'UNAUTHORIZED') {
        super(message, 401, code);
    }
}

module.exports = {
    AppError,
    BadRequestError,
    ConflictError,
    ForbiddenError,
    NotFoundError,
    TooManyRequestsError,
    InternalServerError,
    UnhandledError,
    UnauthorizedError
};
