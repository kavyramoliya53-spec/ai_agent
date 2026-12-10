export function notFound(req, res) {
  res.status(404).json({ success: false, error: 'Route not found.' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  let status = error.status || 500;
  let message = error.message;
  if (error.type === 'entity.parse.failed') message = 'Request body is not valid JSON.';
  else if (error.type === 'entity.too.large') message = 'Request body is too large.';
  else if (error.name !== 'AppError') {
    console.error(error);
    status = 500;
    message = 'Internal server error.';
  }
  res.status(status).json({ success: false, error: message });
}
