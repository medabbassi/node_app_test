/**
 * ErrorZen Configuration
 */
export interface ErrorZenConfig {
    /** DSN format: grpc://AccessKey@host:port or just the access key */
    dsn: string;
    /** Environment name (production, development, staging, etc.) */
    environment?: string;
    /** Enable debug logging */
    debug?: boolean;
    /** gRPC timeout in milliseconds */
    timeout?: number;
    /** Auto-capture unhandled errors */
    autoCapture?: boolean;
}
/**
 * Error severity levels
 */
export type ErrorSeverity = 'fatal' | 'error' | 'warning' | 'info' | 'debug';
/**
 * Error context data
 */
export interface ErrorContext {
    /** File location information */
    fileName?: string;
    lineNumber?: number;
    columnNumber?: number;
    codeBlock?: string;
    /** Error details */
    errorName?: string;
    errorCode?: string;
    /** Custom tags */
    tags?: Record<string, string>;
    /** Extra metadata */
    extra?: Record<string, any>;
    /** User information */
    user?: {
        id?: string;
        email?: string;
        username?: string;
    };
    /** Request context */
    request?: {
        url?: string;
        method?: string;
        headers?: Record<string, string>;
        data?: any;
        userAgent?: string;
        ipAddress?: string;
    };
}
/**
 * ErrorZen - Advanced Error Tracking SDK for Node.js
 *
 * @example
 * ```typescript
 * import ErrorZen from '@errorzen/node';
 *
 * ErrorZen.init({
 *   dsn: 'grpc://MyProject_abc123@localhost:50051',
 *   environment: 'production',
 *   autoCapture: true
 * });
 *
 * try {
 *   // Your code
 * } catch (error) {
 *   ErrorZen.captureException(error);
 * }
 * ```
 */
declare class ErrorZen {
    private static instance;
    private static initialized;
    private config;
    private authClient;
    private errorClient;
    private systemId;
    private reporterId;
    private projectId;
    private organizationId;
    private projectName;
    private constructor();
    /**
     * Initialize ErrorZen SDK
     *
     * @param config ErrorZen configuration
     *
     * @example
     * ```typescript
     * ErrorZen.init({
     *   dsn: 'grpc://MyProject_abc123@localhost:50051',
     *   environment: process.env.NODE_ENV || 'production'
     * });
     * ```
     */
    static init(config: ErrorZenConfig): Promise<void>;
    /**
     * Internal initialization
     */
    private initialize;
    /**
     * Parse DSN string
     * Supports formats:
     * - grpc://AccessKey@host:port
     * - AccessKey (defaults to localhost:50051)
     */
    private parseDSN;
    /**
     * Authenticate with access key
     */
    private authenticate;
    /**
     * Generate system ID (device identifier)
     * Format: id_<hostname>_<mac_hash>
     */
    private generateSystemId;
    /**
     * Generate reporter ID (platform identifier)
     * Format: nodejs_YYYYMM
     */
    private generateReporterId;
    /**
     * Capture an exception
     *
     * @param exception Error object or string
     * @param context Additional context
     * @param severity Error severity level
     *
     * @example
     * ```typescript
     * try {
     *   throw new Error('Something went wrong');
     * } catch (error) {
     *   ErrorZen.captureException(error, {
     *     tags: { feature: 'checkout' },
     *     user: { id: '123', email: 'user@example.com' }
     *   });
     * }
     * ```
     */
    static captureException(exception: Error | string, context?: ErrorContext, severity?: ErrorSeverity): Promise<string | null>;
    /**
     * Capture a custom message
     *
     * @param message Message string
     * @param context Additional context
     * @param severity Message severity level
     *
     * @example
     * ```typescript
     * ErrorZen.captureMessage('User completed checkout', {
     *   tags: { action: 'checkout' },
     *   extra: { orderId: '12345', amount: 99.99 }
     * }, 'info');
     * ```
     */
    static captureMessage(message: string, context?: ErrorContext, severity?: ErrorSeverity): Promise<string | null>;
    /**
     * Send error to server
     */
    private sendError;
    /**
     * Convert any object to a string map for proto compatibility
     */
    private convertToStringMap;
    /**
     * Setup auto-capture for unhandled errors
     */
    private setupAutoCapture;
    /**
     * Check if ErrorZen is authenticated
     */
    static isAuthenticated(): boolean;
    /**
     * Get current system ID
     */
    static get systemId(): string;
    /**
     * Get current reporter ID
     */
    static get reporterId(): string;
    /**
     * Get current project ID
     */
    static get projectId(): string | null;
    /**
     * Get current organization ID
     */
    static get organizationId(): string | null;
    /**
     * Debug logging
     */
    private log;
    /**
     * Check if ErrorZen is initialized
     */
    private static checkInitialized;
    /**
     * Shutdown ErrorZen
     */
    static shutdown(): Promise<void>;
}
export default ErrorZen;
