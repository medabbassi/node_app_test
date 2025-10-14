# ErrorZen Demo Application

A comprehensive Node.js application demonstrating how to use the ErrorZen SDK for advanced error tracking with AI-powered classification via gRPC.

## 📋 Features

- **🛡️ Advanced Error Tracking** - Capture exceptions and custom messages
- **🤖 AI Classification** - Automatic error classification via DeepSeek API
- **🌐 Web Interface** - Interactive demo with Express.js server
- **🧪 Test Suite** - Comprehensive testing of SDK features
- **⚡ Performance Testing** - Batch error logging capabilities
- **🔄 Auto-Capture** - Automatic handling of unhandled errors
- **📊 Rich Context** - User, request, and metadata tracking

## 🚀 Quick Start

### Prerequisites

1. **Node.js** (version 16 or higher)
2. **ErrorZen gRPC Server** running on `localhost:50051` (optional for demo)

### Installation

```bash
# Navigate to the project directory
cd node_app

# Install dependencies
npm install
```

### Running the Application

#### 1. Web Demo (Recommended)

```bash
# Start the web server
npm start

# Or use development mode with auto-restart
npm run dev
```

Open your browser to `http://localhost:3000` for an interactive demo.

#### 2. Test Suite

```bash
# Run the comprehensive test suite
npm test
```

## 📁 Project Structure

```
node_app/
├── index.js          # Main Express.js application
├── test.js           # Comprehensive test suite
├── package.json      # Dependencies and scripts
├── README.md         # This file
└── nodejs-grpc-client/  # ErrorZen SDK package
```

## 🔧 Configuration

### ErrorZen SDK Configuration

The SDK is configured in `index.js`:

```javascript
await ErrorZen.init({
  // DSN format: grpc://AccessKey@host:port or just AccessKey
  dsn: 'grpc://demo-project-key@localhost:50051',
  environment: process.env.NODE_ENV || 'development',
  debug: true,
  autoCapture: true,
  timeout: 10000
});
```

### Configuration Options

| Option | Type | Description | Default |
|--------|------|-------------|---------|
| `dsn` | string | Connection string (required) | - |
| `environment` | string | Environment name | `'production'` |
| `debug` | boolean | Enable debug logging | `false` |
| `autoCapture` | boolean | Auto-capture unhandled errors | `true` |
| `timeout` | number | gRPC timeout (ms) | `10000` |

## 🌐 API Endpoints

### Health Check
- **GET** `/health` - Service status and ErrorZen information

### Error Testing
- **POST** `/test-error` - Manually log errors
  ```json
  {
    "type": "exception|message",
    "message": "Error description",
    "severity": "debug|info|warning|error|fatal"
  }
  ```

### Error Simulation
- **GET** `/simulate/database` - Simulate database error
- **GET** `/simulate/network` - Simulate network timeout
- **GET** `/simulate/validation` - Simulate validation error
- **GET** `/simulate/auth` - Simulate authentication error
- **GET** `/simulate/critical` - Simulate critical system error

## 🧪 Usage Examples

### Basic Exception Capture

```javascript
const ErrorZen = require('@errorzen/node');

try {
  throw new Error('Something went wrong');
} catch (error) {
  const errorId = await ErrorZen.captureException(error, {
    tags: { feature: 'checkout' },
    user: { id: '123', email: 'user@example.com' }
  });
  console.log('Error logged:', errorId);
}
```

### Custom Message Logging

```javascript
const messageId = await ErrorZen.captureMessage(
  'User completed checkout',
  {
    tags: { action: 'checkout' },
    extra: { orderId: '12345', amount: 99.99 }
  },
  'info'
);
```

### Express.js Error Middleware

```javascript
app.use(async (err, req, res, next) => {
  await ErrorZen.captureException(err, {
    tags: { source: 'express-middleware' },
    request: {
      url: req.url,
      method: req.method,
      headers: req.headers
    }
  });
  
  res.status(500).json({ error: 'Internal server error' });
});
```

## 📊 Error Severity Levels

| Level | Description | Use Case |
|-------|-------------|----------|
| `debug` | Debug information | Development debugging |
| `info` | Informational messages | User actions, system events |
| `warning` | Warning conditions | Non-critical issues |
| `error` | Standard errors | Recoverable errors |
| `fatal` | Critical system errors | System failures |

## 🔍 Context and Metadata

ErrorZen supports rich context information:

```javascript
await ErrorZen.captureException(error, {
  // Custom tags for filtering/grouping
  tags: {
    service: 'payment-processor',
    environment: 'production'
  },
  
  // User information
  user: {
    id: 'user-123',
    email: 'user@example.com'
  },
  
  // Request context
  request: {
    url: '/api/payments',
    method: 'POST',
    headers: { 'content-type': 'application/json' }
  },
  
  // Additional metadata
  extra: {
    orderId: 'order-456',
    amount: 99.99,
    processingTime: 1500
  }
});
```

## 🛠️ Development

### Adding New Error Types

1. Add simulation method in `DemoApp` class:
```javascript
async simulateYourError() {
  const error = new Error('Your error description');
  error.code = 'YOUR_ERROR_CODE';
  throw error;
}
```

2. Add route in `setupRoutes()`:
```javascript
case 'yourerror':
  await this.simulateYourError();
  break;
```

### Extending Context Data

Modify the error capture calls to include additional context:

```javascript
await ErrorZen.captureException(error, {
  tags: { /* your tags */ },
  extra: { /* your metadata */ }
});
```

## 📈 Performance Notes

- The SDK uses connection pooling for efficient gRPC communication
- Errors are logged asynchronously to avoid blocking application flow
- Batch operations are supported for high-volume scenarios
- Auto-capture adds minimal overhead to application performance

## 🔧 Troubleshooting

### Common Issues

1. **Connection Refused**
   - Ensure ErrorZen gRPC server is running on localhost:50051
   - Check firewall settings
   - Verify server configuration

2. **Authentication Failed**
   - Verify your access key in the DSN
   - Check project and organization IDs
   - Ensure server authentication is configured

3. **Timeout Errors**
   - Increase timeout value in configuration
   - Check network connectivity
   - Verify server performance

### Debug Mode

Enable debug mode for detailed logging:

```javascript
await ErrorZen.init({
  dsn: 'your-dsn',
  debug: true  // Enable detailed logging
});
```

## 📝 License

MIT License - see the ErrorZen SDK package for details.

## 🆘 Support

- Check the console logs for detailed error information
- Review the test suite for usage examples
- Examine the web interface for interactive testing
- Refer to the ErrorZen SDK documentation in `nodejs-grpc-client/README.md`