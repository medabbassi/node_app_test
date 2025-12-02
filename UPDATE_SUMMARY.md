# ✅ ErrorZen Client Update - Complete

## 🎉 What Was Updated

The ErrorZen gRPC client has been successfully updated with enhanced error context tracking.

### Updated Files

1. **`nodejs-grpc-client/proto/error.proto`**
   - Added `ErrorContext` message with file location, error details, tags, user info, and request context
   - Added `UserInfo` message
   - Added `RequestInfo` message
   - Updated `ErrorLogRequest` to include context field

2. **`nodejs-grpc-client/src/errorzen.ts`**
   - Enhanced `ErrorContext` interface with new fields
   - Updated `sendError()` method to automatically extract and send context
   - Added `convertToStringMap()` helper method for proto compatibility
   - Automatic stack trace parsing for file/line/column extraction

3. **`index.js`**
   - Updated error handlers to send enhanced context
   - Added file location and code block extraction
   - Improved error reporting with detailed metadata

---

## 🚀 New Features

### Automatic Context Extraction

The client now **automatically** captures:

✅ **File location** - Exact file path where error occurred  
✅ **Line & Column** - Precise error position in code  
✅ **Stack trace** - Full call stack for debugging  
✅ **Error name** - Type of error (TypeError, etc.)  
✅ **Error code** - Custom error codes  

### Manual Context Addition

You can also **manually add**:

✅ **Tags** - Categorize errors (environment, component, etc.)  
✅ **Extra metadata** - Any additional context  
✅ **User information** - ID, email, username  
✅ **Request context** - URL, method, headers, body, IP, user agent  

---

## 📋 Quick Usage Examples

### Basic Error (Automatic Context)

```javascript
try {
  throw new Error('Something went wrong');
} catch (error) {
  await ErrorZen.captureException(error);
  // Automatically includes file, line, column, stack trace
}
```

### Error with Tags & Extra Data

```javascript
try {
  await database.query('SELECT...');
} catch (error) {
  await ErrorZen.captureException(error, {
    tags: {
      database: 'postgres',
      operation: 'select'
    },
    extra: {
      query: 'SELECT * FROM users',
      timeout: '5000ms'
    }
  });
}
```

### Error with User Context

```javascript
try {
  await updateUserProfile(userId, data);
} catch (error) {
  await ErrorZen.captureException(error, {
    user: {
      id: userId,
      email: user.email,
      username: user.username
    },
    tags: {
      action: 'profile_update'
    }
  });
}
```

### Error with Full HTTP Request Context

```javascript
app.post('/api/data', async (req, res) => {
  try {
    await processData(req.body);
  } catch (error) {
    await ErrorZen.captureException(error, {
      user: {
        id: req.user?.id,
        email: req.user?.email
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
        endpoint: '/api/data',
        http_method: 'POST'
      }
    });
    
    res.status(500).json({ error: 'Failed to process data' });
  }
});
```

---

## 📊 What Gets Sent to Backend

```json
{
  "id": "error-uuid",
  "system_id": "id_hostname_hash",
  "reporter_id": "nodejs_202512",
  "message": "Error message",
  "stack_trace": "Error: ...\n    at ...",
  "severity": "error",
  "project_id": "project-uuid",
  "organization_id": "org-uuid",
  "context": {
    "file_name": "/path/to/file.js",
    "line_number": 42,
    "column_number": 15,
    "code_block": "Full stack trace",
    "error_name": "TypeError",
    "error_code": "ERR_001",
    "tags": {
      "environment": "production",
      "component": "api"
    },
    "extra": {
      "custom_data": "value"
    },
    "user": {
      "id": "user_123",
      "email": "user@example.com",
      "username": "john_doe"
    },
    "request": {
      "url": "/api/endpoint",
      "method": "POST",
      "headers": {...},
      "body": "{...}",
      "user_agent": "...",
      "ip_address": "192.168.1.1"
    },
    "timestamp": "2025-12-01T12:00:00.000Z"
  }
}
```

---

## 🔧 Backend Integration Required

To fully support the enhanced error format, your **Go backend** needs to be updated:

### 1. Update Proto File

Copy the updated `proto/error.proto` to your Go backend:

```bash
cp nodejs-grpc-client/proto/error.proto go_server/proto/error.proto
```

### 2. Regenerate Go Proto Files

```bash
cd go_server
protoc --go_out=. --go-grpc_out=. proto/error.proto
```

### 3. Update Error Handler

Modify your Go handler to process the new `context` field:

```go
func (s *ErrorServer) LogError(ctx context.Context, req *pb.ErrorLogRequest) (*pb.ErrorLogResponse, error) {
    errorContext := req.GetContext()
    
    errorRecord := models.Error{
        ID:             req.Id,
        Message:        req.Message,
        StackTrace:     req.StackTrace,
        Severity:       req.Severity,
        
        // New context fields
        FileName:       errorContext.GetFileName(),
        LineNumber:     int(errorContext.GetLineNumber()),
        ColumnNumber:   int(errorContext.GetColumnNumber()),
        CodeBlock:      errorContext.GetCodeBlock(),
        ErrorName:      errorContext.GetErrorName(),
        ErrorCode:      errorContext.GetErrorCode(),
        Tags:           mapToJSON(errorContext.GetTags()),
        Extra:          mapToJSON(errorContext.GetExtra()),
        
        // User info
        UserID:         errorContext.GetUser().GetId(),
        UserEmail:      errorContext.GetUser().GetEmail(),
        
        // Request info
        RequestURL:     errorContext.GetRequest().GetUrl(),
        RequestMethod:  errorContext.GetRequest().GetMethod(),
        UserAgent:      errorContext.GetRequest().GetUserAgent(),
        IPAddress:      errorContext.GetRequest().GetIpAddress(),
    }
    
    // Save to database...
}
```

### 4. Update Database Schema

Add new columns to your errors table:

```sql
ALTER TABLE errors ADD COLUMN file_name VARCHAR(500);
ALTER TABLE errors ADD COLUMN line_number INT;
ALTER TABLE errors ADD COLUMN column_number INT;
ALTER TABLE errors ADD COLUMN code_block TEXT;
ALTER TABLE errors ADD COLUMN error_name VARCHAR(255);
ALTER TABLE errors ADD COLUMN error_code VARCHAR(100);
ALTER TABLE errors ADD COLUMN tags JSONB;
ALTER TABLE errors ADD COLUMN extra JSONB;
ALTER TABLE errors ADD COLUMN user_id VARCHAR(255);
ALTER TABLE errors ADD COLUMN user_email VARCHAR(255);
ALTER TABLE errors ADD COLUMN request_url TEXT;
ALTER TABLE errors ADD COLUMN request_method VARCHAR(10);
ALTER TABLE errors ADD COLUMN user_agent TEXT;
ALTER TABLE errors ADD COLUMN ip_address VARCHAR(45);

CREATE INDEX idx_errors_file_name ON errors(file_name);
CREATE INDEX idx_errors_error_code ON errors(error_code);
CREATE INDEX idx_errors_user_id ON errors(user_id);
```

---

## 📚 Documentation

Detailed guides are available:

1. **`PROTO_UPDATE_GUIDE.md`** - Complete guide for updating proto files and backend
2. **`nodejs-grpc-client/ENHANCED_CONTEXT_GUIDE.md`** - Client usage guide with examples
3. **`NODEJS_GRPC_ERROR_CLIENT_GUIDE.md`** - Comprehensive implementation guide

---

## ✅ Testing

The application is currently running with the updated client. Test it:

### 1. Open Browser

Visit: http://localhost:3000

### 2. Test Error Endpoints

Click the test buttons to verify errors are logged with enhanced context:

- **Test Exception** - Logs an error with automatic context
- **Database Error** - Simulates a database error
- **Network Error** - Simulates a network timeout
- **Validation Error** - Simulates a validation error

### 3. Verify in Backend

Check your backend logs/database to confirm the new fields are populated:

```sql
SELECT 
  id,
  message,
  file_name,
  line_number,
  error_code,
  tags,
  user_email
FROM errors
ORDER BY timestamp DESC
LIMIT 5;
```

### 4. Test via API

```bash
# Test exception with full context
curl -X POST http://localhost:3000/test-error \
  -H "Content-Type: application/json" \
  -d '{
    "type": "exception",
    "message": "Test error with enhanced context",
    "severity": "error"
  }'

# Test simulated database error
curl http://localhost:3000/simulate/database
```

---

## 🎯 Next Steps

1. ✅ **Client updated** - Done!
2. ⏳ **Backend update** - Use `PROTO_UPDATE_GUIDE.md`
3. ⏳ **Database migration** - Add new columns
4. ⏳ **UI update** - Display new error fields
5. ⏳ **Deploy** - Deploy updated client and backend

---

## 🔍 What Changed in Practice

### Before (Old Format)

```javascript
await ErrorZen.captureException(error, {
  tags: { source: "api" }
});
```

Sent only basic info:
- message
- stack_trace
- severity

### After (New Format)

```javascript
await ErrorZen.captureException(error, {
  tags: { source: "api" },
  user: { id: "123", email: "user@example.com" },
  request: { url: "/api/data", method: "POST" }
});
```

Now sends comprehensive data:
- **Automatic**: file_name, line_number, column_number, code_block, error_name
- **Manual**: tags, extra, user info, request context
- **Result**: Better debugging and error tracking!

---

## 📞 Support

For issues or questions:

1. Check the documentation files
2. Review the example code in `index.js`
3. Test with the demo app at http://localhost:3000
4. Verify proto files match between client and server

---

**Status:** ✅ Client Update Complete  
**Version:** 2.0.0  
**Date:** December 1, 2025  
**Next:** Update backend using `PROTO_UPDATE_GUIDE.md`
