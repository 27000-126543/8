/**
 * local server entry file, for local development
 */
import app from './app.js';
import { initWebSocket, closeWebSocket } from './services/WebSocketService.js';
import { initScheduler, stopScheduler } from './services/ScheduleService.js';

/**
 * start server with port
 */
const PORT = process.env.PORT || 3002;

const server = app.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`);
  
  initWebSocket(server);
  console.log('WebSocket server initialized');
  
  initScheduler();
});

/**
 * close server
 */
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received');
  stopScheduler();
  closeWebSocket();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received');
  stopScheduler();
  closeWebSocket();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;
