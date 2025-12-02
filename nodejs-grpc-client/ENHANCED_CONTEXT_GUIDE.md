# Enhanced Error Context - ErrorZen Client Guide

This guide explains how to use the enhanced error context features in the ErrorZen Node.js gRPC client.

## 🎯 What's New

The ErrorZen client now automatically captures and sends:

- ✅ **File location**: Exact file path where the error occurred
- ✅ **Line & Column numbers**: Precise error location in the code
- ✅ **Code block**: Stack trace for debugging context
- ✅ **Error details**: Error name and error code
- ✅ **Custom tags**: Categorize and filter errors
- ✅ **Extra metadata**: Additional context data
- ✅ **User information**: Track which user experienced the error
- ✅ **Request context**: Full HTTP request details including headers, body, IP, etc.

---

## 📋 Updated Proto Schema

The `error.proto` file has been enhanced with the following structure:

```protobuf
message ErrorLogRequest {
  string id = 1;
  string system_id = 2;
  string reporter_id = 3;
  string message = 4;
  string stack_trace = 5;
  string severity = 6;
  string project_id = 7;
  string organization_id = 8;
  
  // NEW: Enhanced error context
  ErrorContext context = 9;
}

message ErrorContext {
  string file_name = 1;
  int32 line_number = 2;
  int32 column_number = 3;
  string code_block = 4;
  string error_name = 5;
  string error_code = 6;
  map<string, string> tags = 7;
  map<string, string> extra = 8;
  UserInfo user = 9;
  RequestInfo request = 10;
  string timestamp = 11;
}
```

---

## 🚀 Usage Examples

### 1. Basic Error Capture (Automatic Context)

The client **automatically extracts** file location and stack trace:

```typescript
import ErrorZen from '@errorzen/node';

await ErrorZen.init({
  dsn: 'your-access-key',
  environment: 'production',
  debug: true
});

try {
  throw new Error('Something went wrong');
} catch (error) {
  await ErrorZen.captureException(error);
  // Automatically includes:
  // - file name, line number, column number
  // - full stack trace
  // - error name and message
}
```

### 2. Error with Custom Tags

```typescript
try {
  await connectToDatabase();
} catch (error) {
  await ErrorZen.captureException(error, {
    tags: {
      database: 'postgres',
      environment: 'production',
      retry_attempt: '3'
    }
  });
}
```

### 3. Error with Extra Metadata

```typescript
try {
  await processPayment(orderId);
} catch (error) {
  await ErrorZen.captureException(error, {
    tags: {
      component: 'payment',
      payment_provider: 'stripe'
    },
    extra: {
      order_id: orderId,
      amount: '99.99',
      currency: 'USD',
      customer_id: customerId,
      transaction_id: transactionId
    }
  });
}
```

### 4. Error with User Context

```typescript
try {
  await userService.updateProfile(userId, data);
} catch (error) {
  await ErrorZen.captureException(error, {
    user: {
      id: userId,
      email: 'user@example.com',
      username: 'john_doe'
    },
    tags: {
      action: 'profile_update',
      user_role: 'premium'
    }
  });
}
```

### 5. Error with Full HTTP Request Context

```typescript
import express from 'express';

app.post('/api/users', async (req, res) => {
  try {
    await createUser(req.body);
  } catch (error) {
    await ErrorZen.captureException(error, {
      user: {
        id: req.user?.id,
        email: req.user?.email,
        username: req.user?.username
      },
      request: {
        url: req.originalUrl,
        method: req.method,
        headers: req.headers,
        data: req.body,
        userAgent: req.get('user-agent'),
        ipAddress: req.ip
      },
      tags: {
        endpoint: '/api/users',
        http_method: 'POST'
      }
    }, 'error');

    res.status(500).json({ error: 'Failed to create user' });
  }
});
```

### 6. Error with Custom File Location

You can override the automatically extracted location:

```typescript
try {
  // ... some code
} catch (error) {
  await ErrorZen.captureException(error, {
    fileName: '/custom/path/module.js',
    lineNumber: 42,
    columnNumber: 15,
    codeBlock: 'Custom code context here',
    errorName: 'CustomError',
    errorCode: 'ERR_CUSTOM_001'
  });
}
```

### 7. Complete Example with All Context

```typescript
try {
  await complexOperation();
} catch (error) {
  await ErrorZen.captureException(error, {
    // Error details
    errorName: 'DatabaseQueryError',
    errorCode: 'DB_QUERY_TIMEOUT',
    
    // Tags for filtering
    tags: {
      database: 'postgres',
      query_type: 'select',
      environment: 'production',
      region: 'us-east-1'
    },
    
    // Extra context
    extra: {
      query: 'SELECT * FROM users WHERE ...',
      execution_time_ms: '5000',
      affected_rows: '0',
      connection_pool_size: '10'
    },
    
    // User info
    user: {
      id: 'user_12345',
      email: 'admin@example.com',
      username: 'admin'
    },
    
    // Request context
    request: {
      url: '/api/reports/generate',
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-version': 'v1'
      },
      data: { report_type: 'monthly', format: 'pdf' },
      userAgent: 'Mozilla/5.0...',
      ipAddress: '192.168.1.100'
    }
  }, 'error');
}
```

---

## 🔧 Express Middleware Integration

Here's a complete middleware that captures all errors with full context:

```typescript
import { Request, Response, NextFunction } from 'express';
import ErrorZen from '@errorzen/node';

export function errorZenMiddleware() {
  return async (err: Error, req: Request, res: Response, next: NextFunction) => {
    // Extract file and line from stack trace
    const stack = err.stack || '';
    const stackLines = stack.split('\n');
    const callerLine = stackLines[1] || '';
    const stackMatch = callerLine.match(/\((.+):(\d+):(\d+)\)/) || 
                       callerLine.match(/at (.+):(\d+):(\d+)/);
    
    const fileName = stackMatch ? stackMatch[1] : 'unknown';
    const lineNumber = stackMatch ? parseInt(stackMatch[2]) : 0;
    const columnNumber = stackMatch ? parseInt(stackMatch[3]) : 0;

    // Log to ErrorZen with full context
    await ErrorZen.captureException(err, {
      fileName,
      lineNumber,
      columnNumber,
      codeBlock: stack,
      errorName: err.name,
      errorCode: (err as any).code || '',
      
      tags: {
        source: 'express-middleware',
        endpoint: req.path,
        method: req.method,
        route: req.route?.path || 'unknown'
      },
      
      extra: {
        user_agent: req.get('user-agent') || '',
        ip: req.ip || '',
        timestamp: new Date().toISOString(),
        query: JSON.stringify(req.query),
        params: JSON.stringify(req.params)
      },
      
      user: req.user ? {
        id: (req.user as any).id,
        email: (req.user as any).email,
        username: (req.user as any).username
      } : undefined,
      
      request: {
        url: req.originalUrl,
        method: req.method,
        headers: req.headers as Record<string, string>,
        data: req.body,
        userAgent: req.get('user-agent') || '',
        ipAddress: req.ip || req.connection.remoteAddress || ''
      }
    }, 'error');

    next(err);
  };
}

// Usage
app.use(errorZenMiddleware());
```

---

## 📊 What Gets Sent to the Backend

When you call `ErrorZen.captureException()`, the following data is sent:

```json
{
  "id": "uuid-v4",
  "system_id": "id_hostname_hash",
  "reporter_id": "nodejs_202512",
  "message": "Error message",
  "stack_trace": "Full stack trace...",
  "severity": "error",
  "project_id": "project-uuid",
  "organization_id": "org-uuid",
  "context": {
    "file_name": "/path/to/file.js",
    "line_number": 42,
    "column_number": 15,
    "code_block": "Stack trace or code snippet",
    "error_name": "TypeError",
    "error_code": "ERR_CODE_001",
    "tags": {
      "environment": "production",
      "component": "database"
    },
    "extra": {
      "custom_field": "custom_value"
    },
    "user": {
      "id": "user_123",
      "email": "user@example.com",
      "username": "john"
    },
    "request": {
      "url": "/api/endpoint",
      "method": "POST",
      "headers": {...},
      "body": "...",
      "user_agent": "...",
      "ip_address": "192.168.1.1"
    },
    "timestamp": "2025-12-01T12:00:00.000Z"
  }
}
```

---

## 🎨 Best Practices

### 1. Use Consistent Error Codes

Define error codes in one place:

```typescript
export enum ErrorCodes {
  DB_CONNECTION = 'DB_CONN_001',
  DB_QUERY = 'DB_QUERY_001',
  AUTH_INVALID = 'AUTH_001',
  AUTH_EXPIRED = 'AUTH_002',
  VALIDATION = 'VAL_001',
  EXTERNAL_API = 'EXT_API_001'
}

await ErrorZen.captureException(error, {
  errorCode: ErrorCodes.DB_CONNECTION
});
```

### 2. Filter Sensitive Data

Always sanitize sensitive information:

```typescript
function sanitizeHeaders(headers: Record<string, any>): Record<string, string> {
  const safe = { ...headers };
  delete safe.authorization;
  delete safe.cookie;
  delete safe['x-api-key'];
  return safe;
}

await ErrorZen.captureException(error, {
  request: {
    headers: sanitizeHeaders(req.headers),
    // ... other fields
  }
});
```

### 3. Add Contextual Tags

Use tags for easy filtering and searching:

```typescript
const tags = {
  environment: process.env.NODE_ENV || 'development',
  version: process.env.APP_VERSION || '1.0.0',
  region: process.env.AWS_REGION || 'us-east-1',
  service: 'user-service',
  component: 'authentication'
};

await ErrorZen.captureException(error, { tags });
```

### 4. Use Severity Levels Appropriately

```typescript
// Fatal: Application crashes
await ErrorZen.captureException(error, {}, 'fatal');

// Error: Serious issues that need attention
await ErrorZen.captureException(error, {}, 'error');

// Warning: Potential issues
await ErrorZen.captureException(error, {}, 'warning');

// Info: Informational messages
await ErrorZen.captureMessage('User logged in', {}, 'info');

// Debug: Development information
await ErrorZen.captureMessage('Cache miss', {}, 'debug');
```

---

## 🔍 Automatic vs Manual Context

### Automatic Context Extraction

The client **automatically** extracts:
- File name from stack trace
- Line number from stack trace
- Column number from stack trace
- Full stack trace as code block
- Error name (e.g., `TypeError`, `ReferenceError`)

### Manual Context Override

You can **override** automatic extraction:

```typescript
await ErrorZen.captureException(error, {
  fileName: '/custom/path.js',      // Override extracted file
  lineNumber: 100,                   // Override extracted line
  columnNumber: 25,                  // Override extracted column
  errorName: 'CustomError',          // Override error.name
  errorCode: 'CUSTOM_001'            // Add custom code
});
```

---

## 🧪 Testing

Test that errors are properly captured:

```typescript
import ErrorZen from '@errorzen/node';

async function testErrorCapture() {
  await ErrorZen.init({
    dsn: 'your-access-key',
    debug: true
  });

  // Test 1: Basic error
  try {
    throw new Error('Test error');
  } catch (error) {
    await ErrorZen.captureException(error);
  }

  // Test 2: Error with full context
  try {
    throw new Error('Complex test error');
  } catch (error) {
    await ErrorZen.captureException(error, {
      errorCode: 'TEST_001',
      tags: { test: 'true' },
      extra: { test_id: '12345' },
      user: { id: 'test_user' },
      request: {
        url: '/test',
        method: 'GET'
      }
    });
  }

  console.log('✅ All tests passed!');
}

testErrorCapture().catch(console.error);
```

---

## 📚 API Reference

### `ErrorZen.captureException(error, context?, severity?)`

Captures an exception with optional context.

**Parameters:**
- `error` (Error | string): The error to capture
- `context` (ErrorContext, optional): Additional context
- `severity` (ErrorSeverity, optional): Error severity level

**Returns:** `Promise<string | null>` - Error ID or null if failed

### `ErrorZen.captureMessage(message, context?, severity?)`

Captures a custom message.

**Parameters:**
- `message` (string): The message to capture
- `context` (ErrorContext, optional): Additional context
- `severity` (ErrorSeverity, optional): Message severity level

**Returns:** `Promise<string | null>` - Error ID or null if failed

### `ErrorContext` Interface

```typescript
interface ErrorContext {
  // File location (auto-extracted if not provided)
  fileName?: string;
  lineNumber?: number;
  columnNumber?: number;
  codeBlock?: string;
  
  // Error details
  errorName?: string;
  errorCode?: string;
  
  // Categorization
  tags?: Record<string, string>;
  extra?: Record<string, any>;
  
  // User information
  user?: {
    id?: string;
    email?: string;
    username?: string;
  };
  
  // Request context
  request?: {
    url?: string;
    method?: string;
    headers?: Record<string, string>;
    data?: any;
    userAgent?: string;
    ipAddress?: string;
  };
}
```

---

## ✅ Checklist for Backend Integration

- [ ] Update backend `error.proto` to match the enhanced schema
- [ ] Regenerate proto files (`protoc --go_out=...`)
- [ ] Update backend handler to process `ErrorContext`
- [ ] Add database columns for new fields
- [ ] Create indexes on frequently queried fields (file_name, error_code, user_id)
- [ ] Update error display UI to show new fields
- [ ] Test end-to-end error logging

---

## 🆘 Troubleshooting

### Error: "context is not defined"

Make sure you've rebuilt the client:
```bash
cd nodejs-grpc-client
npm run build
cd ..
npm install
```

### Proto version mismatch

Ensure backend and client are using the same proto schema version.

### Missing context data

Check that you're passing the context object correctly:
```typescript
// ✅ Correct
await ErrorZen.captureException(error, { tags: {...} });

// ❌ Wrong
await ErrorZen.captureException(error, tags: {...});
```

---

**Version:** 2.0.0  
**Last Updated:** December 1, 2025  
**Compatibility:** Node.js 16+, TypeScript 4.5+
