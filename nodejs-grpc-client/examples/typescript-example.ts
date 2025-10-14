import { GoErrorServiceClient, ErrorLogRequest, ErrorSeverity, Severity } from '../src';

interface AppError {
  code: string;
  message: string;
  timestamp: Date;
  userId?: string;
}

class ErrorLogger {
  private client: GoErrorServiceClient;
  private systemId: string;
  private projectId: string;
  private organizationId: string;

  constructor(
    systemId: string,
    projectId: string,
    organizationId: string,
    host: string = 'localhost',
    port: number = 50051
  ) {
    this.systemId = systemId;
    this.projectId = projectId;
    this.organizationId = organizationId;

    this.client = new GoErrorServiceClient({ host, port });
  }

  async initialize(): Promise<void> {
    try {
      await this.client.waitForReady(5000);
      console.log('✅ Error logger initialized');
    } catch (error) {
      console.error('❌ Failed to initialize error logger:', error);
      throw error;
    }
  }

  async logApplicationError(
    appError: AppError,
    severity: Severity = ErrorSeverity.ERROR
  ): Promise<string> {
    const request: ErrorLogRequest = {
      system_id: this.systemId,
      message: `[${appError.code}] ${appError.message}`,
      severity: severity,
      project_id: this.projectId,
      organization_id: this.organizationId,
      reporter_id: appError.userId,
      stack_trace: new Error().stack || ''
    };

    try {
      const response = await this.client.logError(request);
      console.log(`📝 Error logged: ${response.error_id}`);
      return response.error_id;
    } catch (error) {
      console.error('Failed to log error:', error);
      throw error;
    }
  }

  async logException(
    error: Error,
    severity: Severity = ErrorSeverity.ERROR,
    userId?: string
  ): Promise<string> {
    const request: ErrorLogRequest = {
      system_id: this.systemId,
      message: error.message,
      stack_trace: error.stack || '',
      severity: severity,
      project_id: this.projectId,
      organization_id: this.organizationId,
      reporter_id: userId
    };

    const response = await this.client.logError(request);
    return response.error_id;
  }

  shutdown(): void {
    this.client.close();
    console.log('👋 Error logger closed');
  }
}

// Example usage
async function main() {
  const logger = new ErrorLogger(
    'typescript-app',
    'ts-project-001',
    'demo-org-123'
  );

  try {
    await logger.initialize();

    // Example 1: Log application error
    const appError: AppError = {
      code: 'AUTH_001',
      message: 'Invalid authentication token',
      timestamp: new Date(),
      userId: 'user-456'
    };

    await logger.logApplicationError(appError, ErrorSeverity.WARNING);

    // Example 2: Log exception
    try {
      throw new Error('Database query failed: connection timeout');
    } catch (error) {
      if (error instanceof Error) {
        await logger.logException(error, ErrorSeverity.CRITICAL, 'user-789');
      }
    }

    // Example 3: Log multiple errors
    const errors: AppError[] = [
      {
        code: 'PAYMENT_001',
        message: 'Payment gateway timeout',
        timestamp: new Date()
      },
      {
        code: 'CACHE_001',
        message: 'Redis connection lost',
        timestamp: new Date()
      },
      {
        code: 'API_001',
        message: 'Third-party API rate limit exceeded',
        timestamp: new Date()
      }
    ];

    for (const err of errors) {
      await logger.logApplicationError(err, ErrorSeverity.ERROR);
    }

    console.log('✅ All errors logged successfully!');
  } catch (error) {
    console.error('❌ Error in main:', error);
  } finally {
    logger.shutdown();
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export { ErrorLogger };
