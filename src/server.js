const app = require('./app');
const config = require('./config/config');
const connectDB = require('./config/db');

// Handle uncaught exceptions (e.g. referencing an undefined variable)
// We capture these globally and perform a graceful shutdown.
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! Shutting down gracefully...');
  console.error(err.name, err.message, err.stack);
  process.exit(1);
});

// Connect to MongoDB
connectDB();

// Start the Express Server
const server = app.listen(config.port, () => {
  console.log(`Server running in ${config.env} mode at http://localhost:${config.port}`);
});

// Handle unhandled promise rejections (e.g. failed DB connection query elsewhere)
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! Shutting down gracefully...');
  console.error(err.name, err.message, err.stack);
  // Gracefully close server and database connections before exiting
  server.close(() => {
    process.exit(1);
  });
});
