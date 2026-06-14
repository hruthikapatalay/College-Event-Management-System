import app from './app';
import { config } from './config';

const server = app.listen(config.port, () => {
  console.log(`CEMS Backend running on port ${config.port}`);
  console.log(`API Docs: http://localhost:${config.port}/api-docs`);
  console.log(`Environment: ${config.env}`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => process.exit(0));
});
