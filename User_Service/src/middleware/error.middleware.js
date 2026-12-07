

// const {AppError} = require('../utils/error');

// module.exports = (err, req, res, next) => {
//     if (err instanceof AppError) {
//        return res.status(err.statusCode).json({
//             success: false,
//             error: err.code,
//             message: err.message
//         });
//     }
//     console.error("UNHANDLED ERROR:", err);
//     return res.status(500).json({
//         success: false,
//         error: "INTERNAL_SERVER_ERROR",
//         message: "An unexpected error occurred."
//     });
// };

const { AppError } = require('../utils/error');

module.exports = (err, req, res, next) => {

    // Log the actual error
    console.error("UNHANDLED ERROR:", err);
    console.error("ERROR STACK:", err.stack);

    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            success: false,
            error: err.code,
            message: err.message
        });
    }

    return res.status(500).json({
        success: false,
        error: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred."
    });
};