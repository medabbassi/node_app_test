# Go Error Service Client - Node.js gRPC Client

A Node.js/TypeScript client library for interacting with the Go Error Service via gRPC. This client provides error logging capabilities with AI-powered error classification.

## Features

- ✅ **TypeScript Support** - Full type definitions included
- ✅ **Promise-based API** - Modern async/await interface
- ✅ **AI Classification** - Automatic error classification via DeepSeek API
- ✅ **Flexible Configuration** - Custom credentials and connection options
- ✅ **Error Severity Levels** - Built-in severity constants
- ✅ **Connection Management** - Health checks and graceful shutdown

## Installation

```bash
npm install @go-server/error-service-client
```

Or with yarn:

```bash
yarn add @go-server/error-service-client
```

## Quick Start

```javascript
const { GoErrorServiceClient, ErrorSeverity } = require('@go-server/error-service-client');

// Create client instance
const client = new GoErrorServiceClient({
  host: 'localhost',
  port: 50051
});

// Log an error
async function logError() {
  try {
    const response = await client.logError({
      system_id: 'my-nodejs-app',
      message: 'Database connection failed',
      stack_trace: new Error().stack,
      severity: ErrorSeverity.ERROR,
      project_id: 'proj-123',
      organization_id: 'org-456'
    });
    
    console.log('Error logged:', response.error_id);
    console.log('Status:', response.status);
  } catch (error) {
    console.error('Failed to log error:', error);
  }
}

logError();
```

## TypeScript Usage

```typescript
import { GoErrorServiceClient, ErrorLogRequest, ErrorSeverity } from '@go-server/error-service-client';

const client = new GoErrorServiceClient({
  host: 'localhost',
  port: 50051
});

const errorRequest: ErrorLogRequest = {
  system_id: 'typescript-app',
  message: 'Payment processing failed',
  severity: ErrorSeverity.CRITICAL,
  project_id: 'proj-789',
  organization_id: 'org-123',
  reporter_id: 'user-456',
  stack_trace: new Error().stack || ''
};

client.logError(errorRequest)
  .then(response => {
    console.log('Error ID:', response.error_id);
  })
  .catch(error => {
    console.error('Error:', error);
  });
```

## API Reference

### Constructor

```typescript
new GoErrorServiceClient(config: ClientConfig)
```

**ClientConfig:**
- `host` (string, required): Server hostname (e.g., 'localhost')
- `port` (number, required): Server port (e.g., 50051)
- `credentials` (grpc.ChannelCredentials, optional): Custom credentials (default: insecure)
- `options` (grpc.ChannelOptions, optional): Additional channel options

### Methods

#### logError(request: ErrorLogRequest): Promise<ErrorLogResponse>

Log an error to the service.

**ErrorLogRequest:**
- `id` (string, optional): Custom error ID
- `system_id` (string, required): System identifier
- `reporter_id` (string, optional): User/reporter ID
- `message` (string, required): Error message
- `stack_trace` (string, optional): Stack trace
- `severity` (string, required): Error severity (use ErrorSeverity constants)
- `project_id` (string, optional): Project identifier
- `organization_id` (string, optional): Organization identifier

**Returns:** `ErrorLogResponse`
- `status` (string): Response status
- `error_id` (string): Generated error ID

#### logErrorWithMetadata(request: ErrorLogRequest, metadata: grpc.Metadata): Promise<ErrorLogResponse>

Log an error with custom gRPC metadata.

#### waitForReady(deadline?: number): Promise<void>

Wait for the client connection to be ready.

- `deadline` (number, optional): Timeout in milliseconds (default: 5000)

#### close(): void

Close the gRPC connection.

### Constants

```typescript
ErrorSeverity.CRITICAL  // Critical errors
ErrorSeverity.ERROR     // Standard errors
ErrorSeverity.WARNING   // Warnings
ErrorSeverity.INFO      // Informational
ErrorSeverity.DEBUG     // Debug messages
```

## Advanced Usage

### Custom Credentials (TLS)

```javascript
const grpc = require('@grpc/grpc-js');
const fs = require('fs');

const client = new GoErrorServiceClient({
  host: 'production-server.com',
  port: 50051,
  credentials: grpc.credentials.createSsl(
    fs.readFileSync('path/to/ca.crt'),
    fs.readFileSync('path/to/client.key'),
    fs.readFileSync('path/to/client.crt')
  )
});
```

### Connection Health Check

```javascript
async function checkConnection() {
  const client = new GoErrorServiceClient({
    host: 'localhost',
    port: 50051
  });

  try {
    await client.waitForReady(3000);
    console.log('✅ Connected to error service');
  } catch (error) {
    console.error('❌ Connection failed:', error);
  }
}
```

### Express.js Middleware

```javascript
const express = require('express');
const { GoErrorServiceClient, ErrorSeverity } = require('@go-server/error-service-client');

const app = express();
const errorClient = new GoErrorServiceClient({
  host: 'localhost',
  port: 50051
});

// Global error handler
app.use(async (err, req, res, next) => {
  try {
    await errorClient.logError({
      system_id: 'express-api',
      message: err.message,
      stack_trace: err.stack,
      severity: ErrorSeverity.ERROR,
      project_id: process.env.PROJECT_ID,
      organization_id: process.env.ORG_ID,
      reporter_id: req.user?.id
    });
  } catch (logError) {
    console.error('Failed to log error:', logError);
  }

  res.status(500).json({ error: 'Internal server error' });
});

app.listen(3000);
```

### Graceful Shutdown

```javascript
const client = new GoErrorServiceClient({
  host: 'localhost',
  port: 50051
});

process.on('SIGTERM', () => {
  console.log('Closing error service client...');
  client.close();
  process.exit(0);
});
```

## Error Handling

The client throws standard gRPC errors. Common error codes:

- `UNAVAILABLE`: Server is down or unreachable
- `DEADLINE_EXCEEDED`: Request timeout
- `INVALID_ARGUMENT`: Invalid request parameters
- `UNAUTHENTICATED`: Authentication failed

```javascript
const grpc = require('@grpc/grpc-js');

try {
  await client.logError(request);
} catch (error) {
  if (error.code === grpc.status.UNAVAILABLE) {
    console.error('Server is unavailable');
  } else if (error.code === grpc.status.DEADLINE_EXCEEDED) {
    console.error('Request timeout');
  } else {
    console.error('Unexpected error:', error);
  }
}
```

## Examples

See the `examples/` directory for more usage examples:

- `examples/basic-usage.js` - Simple error logging
- `examples/express-integration.js` - Express.js middleware
- `examples/typescript-example.ts` - TypeScript usage
- `examples/batch-logging.js` - Logging multiple errors

## Server Requirements

This client requires the Go Error Service running with gRPC enabled on the specified port (default: 50051).

The server provides:
- Error logging with AI classification
- Error storage in PostgreSQL
- DeepSeek API integration for intelligent error analysis
- Usage tracking and billing

## Development

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run tests
npm test

# Run example
npm run example
```

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
