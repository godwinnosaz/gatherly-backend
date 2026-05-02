export const sendSuccess = (res, data = {}, message = 'Request successful', statusCode = 200) => {
    return res.status(statusCode).json({
        status: true,
        status_code: statusCode,
        message,
        data
    });
};

export const sendError = (res, message = 'Error message', statusCode = 400, errors = {}) => {
    return res.status(statusCode).json({
        status: false,
        status_code: statusCode,
        message,
        errors
    });
};
