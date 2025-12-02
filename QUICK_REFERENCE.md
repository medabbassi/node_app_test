# 🚀 ErrorZen Enhanced Context - Quick Reference

## Updated Files ✅

```
✅ nodejs-grpc-client/proto/error.proto       (Enhanced schema)
✅ nodejs-grpc-client/src/errorzen.ts         (Auto-context extraction)
✅ index.js                                    (Enhanced error handlers)
✅ PROTO_UPDATE_GUIDE.md                      (Backend integration guide)
✅ nodejs-grpc-client/ENHANCED_CONTEXT_GUIDE.md (Client usage guide)
✅ UPDATE_SUMMARY.md                          (Complete summary)
```

## Proto Schema Overview

```protobuf
ErrorLogRequest {
  // Basic fields (unchanged)
  id, system_id, reporter_id, message, stack_trace, severity
  project_id, organization_id
  
  // NEW: Enhanced context
  ErrorContext context {
    file_name, line_number, column_number, code_block
    error_name, error_code
    tags (map), extra (map)
    UserInfo user { id, email, username }
    RequestInfo request { url, method, headers, body, user_agent, ip_address }
    timestamp
  }
}
```

## Automatic Features 🤖

The client **automatically** extracts:

- 📂 File name from stack trace
- 📍 Line & column numbers
- 📋 Full stack trace as code block
- 🏷️ Error name (TypeError, ReferenceError, etc.)

## Usage Patterns

### Pattern 1: Minimal (Auto Context)
```javascript
await ErrorZen.captureException(error);
```
**Sends**: file, line, column, stack, error name

### Pattern 2: With Tags
```javascript
await ErrorZen.captureException(error, {
  tags: { environment: 'prod', component: 'db' }
});
```
**Sends**: Auto context + tags

### Pattern 3: With User
```javascript
await ErrorZen.captureException(error, {
  user: { id: userId, email: userEmail }
});
```
**Sends**: Auto context + user info

### Pattern 4: Full Context
```javascript
await ErrorZen.captureException(error, {
  tags: { component: 'api' },
  extra: { query: '...', timeout: '5000' },
  user: { id, email, username },
  request: {
    url: req.url,
    method: req.method,
    headers: req.headers,
    data: req.body,
    userAgent: req.get('user-agent'),
    ipAddress: req.ip
  }
});
```
**Sends**: Everything!

## Express Middleware Template

```javascript
app.use(async (err, req, res, next) => {
  await ErrorZen.captureException(err, {
    tags: {
      endpoint: req.path,
      method: req.method
    },
    user: req.user ? {
      id: req.user.id,
      email: req.user.email
    } : undefined,
    request: {
      url: req.originalUrl,
      method: req.method,
      headers: req.headers,
      data: req.body,
      userAgent: req.get('user-agent'),
      ipAddress: req.ip
    }
  });
  next(err);
});
```

## Backend Requirements ⚠️

To receive enhanced context, your Go backend must:

1. ✅ Update `proto/error.proto` with new schema
2. ✅ Regenerate proto files: `protoc --go_out=. --go-grpc_out=. proto/error.proto`
3. ✅ Update error handler to process `req.GetContext()`
4. ✅ Add database columns for new fields
5. ✅ Create indexes: `file_name`, `error_code`, `user_id`

See `PROTO_UPDATE_GUIDE.md` for details.

## Testing Checklist

- [ ] Application starts without errors
- [ ] Test error endpoint works: `POST /test-error`
- [ ] Simulate errors work: `GET /simulate/database`
- [ ] Backend receives context data
- [ ] Database stores new fields
- [ ] UI displays enhanced error info

## Test Commands

```bash
# Start application
npm run start

# Test basic error
curl -X POST http://localhost:3000/test-error \
  -H "Content-Type: application/json" \
  -d '{"type": "exception", "message": "Test", "severity": "error"}'

# Test database error
curl http://localhost:3000/simulate/database

# Check health
curl http://localhost:3000/health
```

## Common Issues & Solutions

### Issue: "context is not defined"
**Solution**: Rebuild client
```bash
cd nodejs-grpc-client && npm run build && cd .. && npm install
```

### Issue: Backend doesn't show new fields
**Solution**: Update backend proto and regenerate files

### Issue: Proto version mismatch
**Solution**: Ensure client and server use same proto schema

## Data Flow

```
Error occurs → Client captures
    ↓
Auto-extract: file, line, column, stack
    ↓
Add manual context: tags, extra, user, request
    ↓
Send via gRPC to backend
    ↓
Backend processes ErrorContext
    ↓
Store in database with indexes
    ↓
Display in UI with enhanced debugging info
```

## Field Size Limits (Recommended)

```
file_name:     500 chars (VARCHAR)
line_number:   int32
column_number: int32
code_block:    TEXT (unlimited)
error_name:    255 chars
error_code:    100 chars
tags:          JSONB
extra:         JSONB
request_body:  TEXT
user_agent:    TEXT
ip_address:    45 chars (IPv6)
```

## Documentation Files

| File | Purpose |
|------|---------|
| `PROTO_UPDATE_GUIDE.md` | Backend integration steps |
| `ENHANCED_CONTEXT_GUIDE.md` | Client usage examples |
| `UPDATE_SUMMARY.md` | Complete change summary |
| `QUICK_REFERENCE.md` | This file |

## Version Info

- **Client Version**: 2.0.0
- **Proto Version**: Enhanced with ErrorContext
- **Node.js**: 16+
- **TypeScript**: 4.5+
- **Date**: December 1, 2025

---

**Status**: ✅ Client Updated | ⏳ Backend Update Pending

**Next**: Follow `PROTO_UPDATE_GUIDE.md` to update your Go backend
