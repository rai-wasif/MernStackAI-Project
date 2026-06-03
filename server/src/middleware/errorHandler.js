function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = err.statusCode || err.status || 500;
  const message = status === 500 ? "Something went wrong on the server." : err.message;

  if (status === 500) {
    console.error(err);
  }

  return res.status(status).json({ message });
}

module.exports = { errorHandler, notFound };

