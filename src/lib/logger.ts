

type LogLevel = "INFO" | "WARN" | "ERROR";

interface LogPayload {
    message: string;
    level: LogLevel;
    timestamp: string;
    context?: Record<string, any>;
    error?: any;
}

export const logger = {
    info: (message: string, context?: Record<string, any>) => {
        log({ message, level: "INFO", context, timestamp: new Date().toISOString() });
    },
    warn: (message: string, context?: Record<string, any>) => {
        log({ message, level: "WARN", context, timestamp: new Date().toISOString() });
    },
    error: (message: string, context?: Record<string, any>, error?: any) => {
        log({ message, level: "ERROR", context, error, timestamp: new Date().toISOString() });
    },
};

function log(payload: LogPayload) {
    
    console.log(JSON.stringify(payload));
}
