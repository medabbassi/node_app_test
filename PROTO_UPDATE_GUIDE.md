# Protocol Buffers Update Guide - Enhanced Error Format

This guide explains how to update the `.proto` files and backend code to support the new enhanced error format that includes file location, line numbers, and code blocks.

## 📋 Table of Contents
1. [Current vs New Format](#current-vs-new-format)
2. [Updating the Proto File](#updating-the-proto-file)
3. [Backend Code Changes](#backend-code-changes)
4. [Frontend/Client Changes](#frontendclient-changes)
5. [Testing the Changes](#testing-the-changes)

---

## 🔄 Current vs New Format

### Current Format (error.proto)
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
}
```

### New Enhanced Format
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
  // File information
  string file_name = 1;
  int32 line_number = 2;
  int32 column_number = 3;
  string code_block = 4;
  
  // Error details
  string error_name = 5;
  string error_code = 6;
  
  // Tags and metadata
  map<string, string> tags = 7;
  map<string, string> extra = 8;
  
  // User information (optional)
  UserInfo user = 9;
  
  // Request information (optional)
  RequestInfo request = 10;
}

message UserInfo {
  string id = 1;
  string email = 2;
  string username = 3;
}

message RequestInfo {
  string url = 1;
  string method = 2;
  map<string, string> headers = 3;
  string body = 4;
  string user_agent = 5;
  string ip_address = 6;
}
```

---

## 📝 Updating the Proto File

### Step 1: Update `error.proto`

Replace the content of `/proto/error.proto` with:

```protobuf
syntax = "proto3";

option go_package = "github.com/medabbassi/go_server/pkg/proto";

package error;

service ErrorService {
  rpc LogError(ErrorLogRequest) returns (ErrorLogResponse);
}

message ErrorLogRequest {
  string id = 1;
  string system_id = 2;
  string reporter_id = 3;
  string message = 4;
  string stack_trace = 5;
  string severity = 6;
  string project_id = 7;
  string organization_id = 8;
  
  // Enhanced error context
  ErrorContext context = 9;
}

message ErrorContext {
  // File location information
  string file_name = 1;
  int32 line_number = 2;
  int32 column_number = 3;
  string code_block = 4;
  
  // Error details
  string error_name = 5;
  string error_code = 6;
  
  // Custom tags and extra metadata
  map<string, string> tags = 7;
  map<string, string> extra = 8;
  
  // User information
  UserInfo user = 9;
  
  // Request information
  RequestInfo request = 10;
  
  // Timestamp
  string timestamp = 11;
}

message UserInfo {
  string id = 1;
  string email = 2;
  string username = 3;
}

message RequestInfo {
  string url = 1;
  string method = 2;
  map<string, string> headers = 3;
  string body = 4;
  string user_agent = 5;
  string ip_address = 6;
}

message ErrorLogResponse {
  string status = 1;
  string error_id = 2;
  string message = 3;
}
```

### Step 2: Regenerate Proto Files

After updating the `.proto` file, regenerate the code:

**For Go (Backend):**
```bash
cd go_server
protoc --go_out=. --go-grpc_out=. proto/error.proto
```

**For Node.js (Already auto-loaded):**
The Node.js client uses `@grpc/proto-loader` which dynamically loads `.proto` files at runtime, so no regeneration is needed.

---

## 🔧 Backend Code Changes (Go Server)

### Step 1: Update the Error Handler

In your Go backend, update the `LogError` handler to process the new context data:

```go
// pkg/handlers/error_handler.go

func (s *ErrorServer) LogError(ctx context.Context, req *pb.ErrorLogRequest) (*pb.ErrorLogResponse, error) {
    log.Printf("Received error log request: %s", req.Id)
    
    // Extract context data
    errorContext := req.GetContext()
    
    // Create error record in database
    errorRecord := models.Error{
        ID:             req.Id,
        SystemID:       req.SystemId,
        ReporterID:     req.ReporterId,
        Message:        req.Message,
        StackTrace:     req.StackTrace,
        Severity:       req.Severity,
        ProjectID:      req.ProjectId,
        OrganizationID: req.OrganizationId,
        
        // New fields from context
        FileName:       errorContext.GetFileName(),
        LineNumber:     int(errorContext.GetLineNumber()),
        ColumnNumber:   int(errorContext.GetColumnNumber()),
        CodeBlock:      errorContext.GetCodeBlock(),
        ErrorName:      errorContext.GetErrorName(),
        ErrorCode:      errorContext.GetErrorCode(),
        
        // Convert maps to JSON
        Tags:           mapToJSON(errorContext.GetTags()),
        Extra:          mapToJSON(errorContext.GetExtra()),
        
        // User info
        UserID:         errorContext.GetUser().GetId(),
        UserEmail:      errorContext.GetUser().GetEmail(),
        UserUsername:   errorContext.GetUser().GetUsername(),
        
        // Request info
        RequestURL:     errorContext.GetRequest().GetUrl(),
        RequestMethod:  errorContext.GetRequest().GetMethod(),
        RequestHeaders: mapToJSON(errorContext.GetRequest().GetHeaders()),
        RequestBody:    errorContext.GetRequest().GetBody(),
        UserAgent:      errorContext.GetRequest().GetUserAgent(),
        IPAddress:      errorContext.GetRequest().GetIpAddress(),
        
        Timestamp:      time.Now(),
    }
    
    // Save to database
    if err := s.db.Create(&errorRecord).Error; err != nil {
        log.Printf("Failed to save error: %v", err)
        return &pb.ErrorLogResponse{
            Status:  "error",
            Message: "Failed to save error",
        }, err
    }
    
    // Trigger AI classification (async)
    go s.classifyError(&errorRecord)
    
    return &pb.ErrorLogResponse{
        Status:   "success",
        ErrorId:  req.Id,
        Message:  "Error logged successfully",
    }, nil
}

func mapToJSON(m map[string]string) string {
    if len(m) == 0 {
        return "{}"
    }
    bytes, _ := json.Marshal(m)
    return string(bytes)
}
```

### Step 2: Update Database Schema

Add new columns to your error table:

```sql
-- Migration: Add enhanced error context columns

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
ALTER TABLE errors ADD COLUMN user_username VARCHAR(255);
ALTER TABLE errors ADD COLUMN request_url TEXT;
ALTER TABLE errors ADD COLUMN request_method VARCHAR(10);
ALTER TABLE errors ADD COLUMN request_headers JSONB;
ALTER TABLE errors ADD COLUMN request_body TEXT;
ALTER TABLE errors ADD COLUMN user_agent TEXT;
ALTER TABLE errors ADD COLUMN ip_address VARCHAR(45);

-- Create indexes for better query performance
CREATE INDEX idx_errors_file_name ON errors(file_name);
CREATE INDEX idx_errors_line_number ON errors(line_number);
CREATE INDEX idx_errors_error_code ON errors(error_code);
CREATE INDEX idx_errors_user_id ON errors(user_id);
```

### Step 3: Update Go Model

```go
// pkg/models/error.go

type Error struct {
    ID             string    `gorm:"primaryKey"`
    SystemID       string    `gorm:"index"`
    ReporterID     string    `gorm:"index"`
    Message        string
    StackTrace     string    `gorm:"type:text"`
    Severity       string    `gorm:"index"`
    ProjectID      string    `gorm:"index"`
    OrganizationID string    `gorm:"index"`
    
    // Enhanced context fields
    FileName       string    `gorm:"index"`
    LineNumber     int       `gorm:"index"`
    ColumnNumber   int
    CodeBlock      string    `gorm:"type:text"`
    ErrorName      string
    ErrorCode      string    `gorm:"index"`
    
    // JSON fields
    Tags           string    `gorm:"type:jsonb"`
    Extra          string    `gorm:"type:jsonb"`
    
    // User info
    UserID         string    `gorm:"index"`
    UserEmail      string
    UserUsername   string
    
    // Request info
    RequestURL     string
    RequestMethod  string
    RequestHeaders string    `gorm:"type:jsonb"`
    RequestBody    string    `gorm:"type:text"`
    UserAgent      string
    IPAddress      string
    
    // AI Classification results
    Classification string    `gorm:"index"`
    Confidence     float64
    Category       string    `gorm:"index"`
    
    Timestamp      time.Time `gorm:"index"`
    CreatedAt      time.Time
    UpdatedAt      time.Time
}
```

---

## 💻 Frontend/Client Changes (Node.js)

### Update TypeScript Client (`errorzen.ts`)

Modify the `sendError` method to include the new context:

```typescript
private async sendError(
  error: Error | string,
  context?: ErrorContext,
  severity: ErrorSeverity = 'error'
): Promise<string | null> {
  const errorId = uuidv4();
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

  // Build context object
  const errorContext = {
    file_name: context?.extra?.file || fileName,
    line_number: lineNumber,
    column_number: columnNumber,
    code_block: stack,
    error_name: error instanceof Error ? error.name : 'Error',
    error_code: (error as any).code || '',
    tags: context?.tags || {},
    extra: context?.extra || {},
    user: context?.user ? {
      id: context.user.id || '',
      email: context.user.email || '',
      username: context.user.username || '',
    } : undefined,
    request: context?.request ? {
      url: context.request.url || '',
      method: context.request.method || '',
      headers: context.request.headers || {},
      body: JSON.stringify(context.request.data || ''),
      user_agent: context.request.headers?.['user-agent'] || '',
      ip_address: '',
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
    this.errorClient.LogError(
      request,
      { deadline: Date.now() + this.config.timeout },
      (error: any, response: any) => {
        if (error) {
          this.log('❌ Failed to log error:', error.message);
          resolve(null);
          return;
        }

        this.log('✅ Error logged:', response.error_id || errorId);
        resolve(response.error_id || errorId);
      }
    );
  });
}
```

---

## 🧪 Testing the Changes

### Step 1: Rebuild Node.js Client

```bash
cd nodejs-grpc-client
npm run build
```

### Step 2: Test the Integration

```bash
cd ..
npm run start
```

### Step 3: Test API Endpoints

**Test Exception Logging:**
```bash
curl -X POST http://localhost:3000/test-error \
  -H "Content-Type: application/json" \
  -d '{
    "type": "exception",
    "message": "Test error with enhanced context",
    "severity": "error"
  }'
```

**Test Database Error Simulation:**
```bash
curl http://localhost:3000/simulate/database
```

### Step 4: Verify in Backend

Check your backend logs and database to confirm the new fields are being populated:

```sql
SELECT 
  id,
  message,
  file_name,
  line_number,
  column_number,
  error_code,
  tags,
  extra
FROM errors
ORDER BY timestamp DESC
LIMIT 5;
```

---

## 📊 Expected Results

After implementing these changes, your error logs will include:

✅ **File location**: `/Users/sitemparis/Downloads/node_app_test-main/index.js`  
✅ **Line number**: `87`  
✅ **Column number**: `19`  
✅ **Code block**: Full stack trace  
✅ **Error details**: Name, code, message  
✅ **Custom tags**: `{ source: "api-test", endpoint: "/test-error" }`  
✅ **User info**: ID, email, username  
✅ **Request context**: URL, method, headers, body  

---

## 🔍 Troubleshooting

### Issue: Proto file changes not reflected

**Solution:**
```bash
# Restart your Go backend after regenerating proto files
go run main.go
```

### Issue: Database columns missing

**Solution:**
```bash
# Run migrations
psql -U your_user -d your_database -f migrations/add_error_context.sql
```

### Issue: Client sending old format

**Solution:**
```bash
# Rebuild the Node.js client
cd nodejs-grpc-client
npm run build
cd ..
npm install
```

---

## 📚 Additional Resources

- [Protocol Buffers Guide](https://protobuf.dev/programming-guides/proto3/)
- [gRPC Go Tutorial](https://grpc.io/docs/languages/go/basics/)
- [gRPC Node.js Tutorial](https://grpc.io/docs/languages/node/basics/)

---

## ✅ Checklist

- [ ] Update `error.proto` with new message definitions
- [ ] Regenerate Go proto files
- [ ] Update backend error handler
- [ ] Add database migrations
- [ ] Update Go models
- [ ] Update Node.js client `sendError` method
- [ ] Rebuild Node.js client
- [ ] Test error logging endpoints
- [ ] Verify database entries
- [ ] Update frontend/dashboard to display new fields

---

**Last Updated:** December 1, 2025  
**Version:** 2.0.0
