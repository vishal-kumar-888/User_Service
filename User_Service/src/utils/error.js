

class AppError extends Error {
    constructor(message, statusCode, code) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        Error.captureStackTrace(this, this.constructor);
    }
}

class BadRequestError extends AppError {
    constructor(message, code = 'Bad Request') {
        super(message, 400, 'BAD_REQUEST');
    }
}

class UnahandledError extends AppError {
    constructor(message = 'Unhandled Error', code = 'UNHANDLED_ERROR') {
        super(message, 500, code);
    }
}

class ForbiddenError extends AppError {
    constructor(message = 'Forbidden', code = 'FORBIDDEN') {
        super(message, 403, code);
    }
}

class NotFoundError extends AppError {
    constructor(message = 'Not Found', code = 'NOT_FOUND') {
        super(message, 404, code);
    }
}

class InternalServerError extends AppError {
    constructor(message = 'Internal Server Error', code = 'INTERNAL_SERVER_ERROR') {
        super(message, 500, code);
    }
}

module.exports = {
    AppError,
    BadRequestError,
    NotFoundError,
    InternalServerError
};  