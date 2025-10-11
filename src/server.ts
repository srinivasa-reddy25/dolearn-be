import { createApp } from './app';
import { env } from './configs/env';
import { logger } from './configs/logger';
import { connectDB } from './db/connect';
import os from 'os';

// Get local network IP address
const getNetworkIP = (): string | null => {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        const nets = interfaces[name];
        if (nets) {
            for (const net of nets) {
                // Skip internal (127.0.0.1) and non-IPv4 addresses
                if (net.family === 'IPv4' && !net.internal) {
                    return net.address;
                }
            }
        }
    }
    return null;
};

const startServer = async () => {
    try {
        // Connect to MongoDB
        await connectDB();

        // Create Express app
        const app = createApp();

        // Start server
        const server = app.listen(env.PORT, env.HOST, () => {
            const networkIP = getNetworkIP();
            logger.info(`🚀 Server running on ${env.HOST}:${env.PORT}`);
            logger.info(`📝 Environment: ${env.NODE_ENV}`);
            logger.info(`🔗 Local: http://localhost:${env.PORT}${env.API_PREFIX}`);
            if (networkIP) {
                logger.info(`🌐 Network: http://${networkIP}:${env.PORT}${env.API_PREFIX}`);
                logger.info(`📱 Share this URL with devices on your WiFi: http://${networkIP}:${env.PORT}`);
            }
            logger.info(`💚 Health check: http://localhost:${env.PORT}${env.API_PREFIX}/health`);
        });

        // Graceful shutdown
        const gracefulShutdown = async (signal: string) => {
            logger.info(`${signal} signal received: closing HTTP server`);

            server.close(() => {
                logger.info('HTTP server closed');
            });

            // Give server 10 seconds to close before forcing shutdown
            setTimeout(() => {
                logger.error('Forcing shutdown');
                process.exit(1);
            }, 10000);
        };

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

        // Handle unhandled promise rejections
        process.on('unhandledRejection', (reason: Error) => {
            logger.error({ error: reason }, 'Unhandled Rejection');
            throw reason;
        });

        // Handle uncaught exceptions
        process.on('uncaughtException', (error: Error) => {
            logger.error({ error }, 'Uncaught Exception');
            process.exit(1);
        });
    } catch (error) {
        logger.error({ error }, 'Failed to start server');
        process.exit(1);
    }
};

// Start the server
startServer();

