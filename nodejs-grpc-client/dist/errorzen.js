"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const grpc = __importStar(require("@grpc/grpc-js"));
const protoLoader = __importStar(require("@grpc/proto-loader"));
const uuid_1 = require("uuid");
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const crypto = __importStar(require("crypto"));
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
class ErrorZen {
    constructor(config) {
        this.projectId = null;
        this.organizationId = null;
        this.projectName = null;
        this.config = {
            dsn: config.dsn,
            environment: config.environment || 'production',
            debug: config.debug || false,
            timeout: config.timeout || 10000,
            autoCapture: config.autoCapture !== false,
        };
        // Generate system and reporter IDs
        this.systemId = this.generateSystemId();
        this.reporterId = this.generateReporterId();
        this.log('📱 System ID:', this.systemId);
        this.log('📱 Reporter ID:', this.reporterId);
    }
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
    static async init(config) {
        if (this.initialized) {
            console.warn('⚠️ ErrorZen already initialized');
            return;
        }
        this.instance = new ErrorZen(config);
        await this.instance.initialize();
        this.initialized = true;
        if (this.instance.config.debug) {
            console.log('✅ ErrorZen initialized successfully');
        }
    }
    /**
     * Internal initialization
     */
    async initialize() {
        const { host, port, accessKey } = this.parseDSN(this.config.dsn);
        // Load proto files
        const PROTO_PATH = path.join(__dirname, '..', 'proto', 'auth.proto');
        const ERROR_PROTO_PATH = path.join(__dirname, '..', 'proto', 'error.proto');
        const authPackageDefinition = protoLoader.loadSync(PROTO_PATH, {
            keepCase: true,
            longs: String,
            enums: String,
            defaults: true,
            oneofs: true,
        });
        const errorPackageDefinition = protoLoader.loadSync(ERROR_PROTO_PATH, {
            keepCase: true,
            longs: String,
            enums: String,
            defaults: true,
            oneofs: true,
        });
        const authProto = grpc.loadPackageDefinition(authPackageDefinition).auth;
        const errorProto = grpc.loadPackageDefinition(errorPackageDefinition).error;
        // Create gRPC clients
        const serverAddress = `${host}:${port}`;
        this.authClient = new authProto.AuthService(serverAddress, grpc.credentials.createInsecure());
        this.errorClient = new errorProto.ErrorService(serverAddress, grpc.credentials.createInsecure());
        this.log(`🔌 Connected to gRPC server: ${serverAddress}`);
        // Authenticate if access key is provided
        if (accessKey) {
            await this.authenticate(accessKey);
        }
        // Setup auto-capture
        if (this.config.autoCapture) {
            this.setupAutoCapture();
        }
    }
    /**
     * Parse DSN string
     * Supports formats:
     * - grpc://AccessKey@host:port
     * - AccessKey (defaults to localhost:50051)
     */
    parseDSN(dsn) {
        // If DSN starts with grpc://, parse it
        if (dsn.startsWith('grpc://')) {
            const url = new URL(dsn);
            const accessKey = url.username || null;
            const host = url.hostname;
            const port = parseInt(url.port) || 50051;
            return { host, port, accessKey };
        }
        // Otherwise, treat it as just an access key
        return {
            host: '192.168.0.159',
            port: 50051,
            accessKey: dsn,
        };
    }
    /**
     * Authenticate with access key
     */
    async authenticate(accessKey) {
        return new Promise((resolve, reject) => {
            this.authClient.ValidateAPIKey({ key: accessKey }, { deadline: Date.now() + this.config.timeout }, (error, response) => {
                if (error) {
                    this.log('❌ Authentication failed:', error.message);
                    reject(error);
                    return;
                }
                if (response.valid) {
                    this.projectId = response.project_id;
                    this.organizationId = response.organization_id;
                    this.projectName = response.project_name;
                    this.log('✅ Authenticated successfully');
                    this.log('   Project ID:', this.projectId);
                    this.log('   Organization ID:', this.organizationId);
                    this.log('   Project Name:', this.projectName || '(not set)');
                    resolve();
                }
                else {
                    this.log('❌ Authentication failed:', response.error_message);
                    reject(new Error(response.error_message));
                }
            });
        });
    }
    /**
     * Generate system ID (device identifier)
     * Format: id_<hostname>_<mac_hash>
     */
    generateSystemId() {
        const hostname = os.hostname();
        const networkInterfaces = os.networkInterfaces();
        // Get first non-internal MAC address
        let macAddress = 'unknown';
        for (const [, interfaces] of Object.entries(networkInterfaces)) {
            if (!interfaces)
                continue;
            for (const iface of interfaces) {
                if (!iface.internal && iface.mac !== '00:00:00:00:00:00') {
                    macAddress = iface.mac;
                    break;
                }
            }
            if (macAddress !== 'unknown')
                break;
        }
        const hash = crypto.createHash('md5').update(macAddress).digest('hex').substring(0, 8);
        return `id_${hostname}_${hash}`;
    }
    /**
     * Generate reporter ID (platform identifier)
     * Format: nodejs_YYYYMM
     */
    generateReporterId() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        return `nodejs_${year}${month}`;
    }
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
    static captureException(exception, context, severity) {
        this.checkInitialized();
        return this.instance.sendError(exception, context, severity || 'error');
    }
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
    static captureMessage(message, context, severity) {
        this.checkInitialized();
        return this.instance.sendError(message, context, severity || 'info');
    }
    /**
     * Send error to server
     */
    async sendError(error, context, severity = 'error') {
        const errorId = (0, uuid_1.v4)();
        const message = error instanceof Error ? error.message : error;
        const stackTrace = error instanceof Error ? error.stack || '' : '';
        // Extract file and line information from stack trace
        const stack = stackTrace;
        const stackLines = stack.split('\n');
        const callerLine = stackLines[1] || '';
        const stackMatch = callerLine.match(/\((.+):(\d+):(\d+)\)/) ||
            callerLine.match(/at (.+):(\d+):(\d+)/);
        const fileName = stackMatch ? stackMatch[1] : 'unknown';
        const lineNumber = stackMatch ? parseInt(stackMatch[2]) : 0;
        const columnNumber = stackMatch ? parseInt(stackMatch[3]) : 0;
        // Build enhanced context object
        const errorContext = {
            file_name: context?.fileName || fileName,
            line_number: context?.lineNumber || lineNumber,
            column_number: context?.columnNumber || columnNumber,
            code_block: context?.codeBlock || stack,
            error_name: context?.errorName || (error instanceof Error ? error.name : 'Error'),
            error_code: context?.errorCode || error.code || '',
            tags: this.convertToStringMap(context?.tags || {}),
            extra: this.convertToStringMap(context?.extra || {}),
            user: context?.user ? {
                id: context.user.id || '',
                email: context.user.email || '',
                username: context.user.username || '',
            } : undefined,
            request: context?.request ? {
                url: context.request.url || '',
                method: context.request.method || '',
                headers: this.convertToStringMap(context.request.headers || {}),
                body: typeof context.request.data === 'string'
                    ? context.request.data
                    : JSON.stringify(context.request.data || ''),
                user_agent: context.request.userAgent || context.request.headers?.['user-agent'] || '',
                ip_address: context.request.ipAddress || '',
            } : undefined,
            timestamp: new Date().toISOString(),
        };
        const request = {
            id: errorId,
            system_id: this.systemId,
            reporter_id: this.reporterId,
            message,
            stack_trace: stackTrace,
            severity,
            project_id: this.projectId || '',
            organization_id: this.organizationId || '',
            context: errorContext,
        };
        return new Promise((resolve, reject) => {
            this.errorClient.LogError(request, { deadline: Date.now() + this.config.timeout }, (error, response) => {
                if (error) {
                    this.log('❌ Failed to log error:', error.message);
                    resolve(null);
                    return;
                }
                this.log('✅ Error logged:', response.error_id || errorId);
                resolve(response.error_id || errorId);
            });
        });
    }
    /**
     * Convert any object to a string map for proto compatibility
     */
    convertToStringMap(obj) {
        const result = {};
        for (const [key, value] of Object.entries(obj)) {
            result[key] = typeof value === 'string' ? value : JSON.stringify(value);
        }
        return result;
    }
    /**
     * Setup auto-capture for unhandled errors
     */
    setupAutoCapture() {
        // Unhandled Promise rejections
        process.on('unhandledRejection', (reason) => {
            this.sendError(reason, {}, 'error');
        });
        // Uncaught exceptions
        process.on('uncaughtException', (error) => {
            this.sendError(error, {}, 'fatal');
        });
        this.log('🛡️ Auto-capture enabled for unhandled errors');
    }
    /**
     * Check if ErrorZen is authenticated
     */
    static isAuthenticated() {
        this.checkInitialized();
        return this.instance.projectId !== null && this.instance.organizationId !== null;
    }
    /**
     * Get current system ID
     */
    static get systemId() {
        this.checkInitialized();
        return this.instance.systemId;
    }
    /**
     * Get current reporter ID
     */
    static get reporterId() {
        this.checkInitialized();
        return this.instance.reporterId;
    }
    /**
     * Get current project ID
     */
    static get projectId() {
        this.checkInitialized();
        return this.instance.projectId;
    }
    /**
     * Get current organization ID
     */
    static get organizationId() {
        this.checkInitialized();
        return this.instance.organizationId;
    }
    /**
     * Debug logging
     */
    log(...args) {
        if (this.config.debug) {
            console.log('[ErrorZen]', ...args);
        }
    }
    /**
     * Check if ErrorZen is initialized
     */
    static checkInitialized() {
        if (!this.initialized || !this.instance) {
            throw new Error('ErrorZen is not initialized. Call ErrorZen.init() first.');
        }
    }
    /**
     * Shutdown ErrorZen
     */
    static async shutdown() {
        if (this.instance) {
            // Close gRPC clients
            if (this.instance.authClient) {
                grpc.closeClient(this.instance.authClient);
            }
            if (this.instance.errorClient) {
                grpc.closeClient(this.instance.errorClient);
            }
            this.instance = null;
            this.initialized = false;
            console.log('👋 ErrorZen shutdown complete');
        }
    }
}
ErrorZen.instance = null;
ErrorZen.initialized = false;
exports.default = ErrorZen;
