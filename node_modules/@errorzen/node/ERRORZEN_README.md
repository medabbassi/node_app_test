# ErrorZen SDK for Node.js

**Advanced error tracking SDK with AI-powered classification and real-time monitoring.**

## 🚀 Features

- ✨ **Auto-Capture** - Automatically captures unhandled errors and promise rejections  
- 🔐 **Secure Authentication** - gRPC-based authentication with access keys  
- 📊 **Rich Context** - Capture tags, user info, request data, and custom metadata  
- 🎯 **AI Classification** - Automatic error categorization and severity detection  
- 🚀 **Zero Dependencies** - Minimal footprint with only gRPC and UUID  
- 📱 **Device Tracking** - Automatic system and reporter ID generation  
- 🔒 **TypeScript Support** - Full type definitions included  

## 📦 Installation

```bash
npm install @errorzen/node
# or
yarn add @errorzen/node
```

## 🎯 Quick Start

```javascript
const ErrorZen = require('@errorzen/node').default;
// or ES6
import ErrorZen from '@errorzen/node';

// Initialize ErrorZen
await ErrorZen.init({
  dsn: 'newpjz3kBMMxX0fZidxqNwuWe0BCLLeb',  // Your access key
  environment: process.env.NODE_ENV || 'production'
});

// Capture an exception
try {
  // Your application code
} catch (error) {
  ErrorZen.captureException(error);
}

// Capture custom message
ErrorZen.captureMessage('User completed checkout');
```

## 📖 Usage Examples

### 1. Basic Exception Capture

```javascript
try {
  throw new Error('Database connection failed');
} catch (error) {
  ErrorZen.captureException(error);
}
```

### 2. Capture with Context

```javascript
ErrorZen.captureException(error, {
  tags: { 
    module: 'database',
    action: 'connect'
  },
  extra: { 
    connectionString: 'postgresql://localhost:5432',
    timeout: 5000
  }
});
```

### 3. Capture with User Info

```javascript
ErrorZen.captureException(error, {
  user: {
    id: 'user_123',
    email: 'user@example.com',
    username: 'john_doe'
  }
});
```

### 4. Custom Messages with Severity

```javascript
// Info
ErrorZen.captureMessage('User logged in', {
  tags: { action: 'auth' }
}, 'info');

// Warning
ErrorZen.captureMessage('Memory usage: 85%', {
  tags: { type: 'performance' }
}, 'warning');

// Error
ErrorZen.captureMessage('API request failed', {
  tags: { service: 'payment' }
}, 'error');
```

### 5. Express Integration

```javascript
const express = require('express');
const ErrorZen = require('@errorzen/node').default;

const app = express();

// Initialize
await ErrorZen.init({
  dsn: 'your-access-key',
  environment: process.env.NODE_ENV
});

// Your routes
app.get('/api/users', async (req, res) => {
  try {
    const users = await getUsers();
    res.json(users);
  } catch (error) {
    ErrorZen.captureException(error, {
      request: {
        url: req.url,
        method: req.method
      }
    });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Global error handler
app.use((error, req, res, next) => {
  ErrorZen.captureException(error, {
    request: {
      url: req.url,
      method: req.method,
      headers: req.headers
    }
  });
  res.status(500).json({ error: 'Internal server error' });
});
```

## ⚙️ Configuration

```typescript
interface ErrorZenConfig {
  /** Access key or full DSN (grpc://key@host:port) */
  dsn: string;
  
  /** Environment (production, development, staging) */
  environment?: string;  // default: 'production'
  
  /** Enable debug logging */
  debug?: boolean;  // default: false
  
  /** gRPC timeout in milliseconds */
  timeout?: number;  // default: 10000
  
  /** Auto-capture unhandled errors */
  autoCapture?: boolean;  // default: true
}
```

## 🎭 Severity Levels

```javascript
'fatal'    // Critical errors that crash the application
'error'    // Regular errors (default for exceptions)
'warning'  // Warning messages
'info'     // Informational messages (default for messages)
'debug'    // Debug information
```

## 🔍 Context Options

```typescript
interface ErrorContext {
  tags?: Record<string, string>;  // Key-value tags
  extra?: Record<string, any>;    // Additional metadata
  user?: {
    id?: string;
    email?: string;
    username?: string;
  };
  request?: {
    url?: string;
    method?: string;
    headers?: Record<string, string>;
    data?: any;
  };
}
```

## 📱 Auto-Generated IDs

### System ID
- **Format**: `id_<hostname>_<mac_hash>`
- **Example**: `id_server-prod-01_a1b2c3d4`
- Uniquely identifies the device/server

### Reporter ID
- **Format**: `nodejs_YYYYMM`
- **Example**: `nodejs_202510`
- Identifies platform and time period

## 🛠️ API Reference

### `ErrorZen.init(config)`
Initialize the ErrorZen SDK.

```javascript
await ErrorZen.init({
  dsn: 'your-access-key',
  environment: 'production',
  debug: true
});
```

### `ErrorZen.captureException(error, context?, severity?)`
Capture an exception.

```javascript
const errorId = await ErrorZen.captureException(
  new Error('Test'),
  { tags: { module: 'payment' } },
  'error'
);
```

**Returns**: `Promise<string | null>` - Error ID if successful

### `ErrorZen.captureMessage(message, context?, severity?)`
Capture a custom message.

```javascript
const errorId = await ErrorZen.captureMessage(
  'User action completed',
  { tags: { action: 'checkout' } },
  'info'
);
```

**Returns**: `Promise<string | null>` - Message ID if successful

### `ErrorZen.isAuthenticated()`
Check if authenticated with server.

```javascript
if (ErrorZen.isAuthenticated()) {
  console.log('✅ Authenticated');
}
```

**Returns**: `boolean`

### Properties

```javascript
ErrorZen.systemId          // string
ErrorZen.reporterId        // string
ErrorZen.projectId         // string | null
ErrorZen.organizationId    // string | null
```

### `ErrorZen.shutdown()`
Shutdown SDK and close connections.

```javascript
await ErrorZen.shutdown();
```

## 🔐 DSN Formats

**Simple** (defaults to localhost:50051):
```javascript
dsn: 'MyProject_abc123'
```

**Full** (custom host/port):
```javascript
dsn: 'grpc://MyProject_abc123@errorzen.example.com:50051'
```

## 📝 Complete Example

```javascript
const ErrorZen = require('@errorzen/node').default;

// Initialize
await ErrorZen.init({
  dsn: 'newpjz3kBMMxX0fZidxqNwuWe0BCLLeb',
  environment: 'production',
  debug: true,
  autoCapture: true
});

console.log('Status:', {
  authenticated: ErrorZen.isAuthenticated(),
  systemId: ErrorZen.systemId,
  reporterId: ErrorZen.reporterId,
  projectId: ErrorZen.projectId
});

// Capture exception
try {
  throw new Error('Database connection failed');
} catch (error) {
  await ErrorZen.captureException(error, {
    tags: { module: 'database', retry: 'attempt_3' },
    extra: { timeout: 5000 }
  });
}

// Capture message
await ErrorZen.captureMessage('Checkout completed', {
  tags: { action: 'checkout' },
  extra: { orderId: '12345', amount: 99.99 },
  user: { id: 'user_123' }
}, 'info');

// Shutdown
await ErrorZen.shutdown();
```

## 🧪 Running Examples

```bash
cd nodejs-grpc-client

# Install dependencies
npm install

# Build TypeScript
npm run build

# Run ErrorZen example
node examples/errorzen-usage.js

# Run legacy example
node examples/basic-usage.js
```

## 📚 TypeScript Support

```typescript
import ErrorZen, { 
  ErrorZenConfig, 
  ErrorContext, 
  ErrorSeverity 
} from '@errorzen/node';

const config: ErrorZenConfig = {
  dsn: 'your-key',
  environment: 'production'
};

await ErrorZen.init(config);

const context: ErrorContext = {
  tags: { module: 'payment' },
  user: { id: '123' }
};

await ErrorZen.captureException(
  new Error('Test'), 
  context, 
  'error'
);
```

## 📄 License

MIT

---

**Made with ❤️ for better error tracking**
