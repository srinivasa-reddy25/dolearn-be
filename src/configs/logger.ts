import pino from 'pino';
import { env } from './env';

const pinoConfig: pino.LoggerOptions = {
    level: env.LOG_LEVEL,
    ...(env.isDevelopment && {
        transport: {
            target: 'pino-pretty',
            options: {
                colorize: true,
                translateTime: 'SYS:standard',
                ignore: 'pid,hostname',
                singleLine: false,
            },
        },
    }),
    ...(!env.isDevelopment && {
        formatters: {
            level: (label) => {
                return { level: label };
            },
        },
        timestamp: pino.stdTimeFunctions.isoTime,
    }),
};

export const logger = pino(pinoConfig);

// Create child loggers for different modules
export const createLogger = (module: string) => {
    return logger.child({ module });
};

