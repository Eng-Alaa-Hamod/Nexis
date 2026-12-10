export const AppError = (message, statusCode, statusText) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    error.statusText = statusText;
    return error;
}