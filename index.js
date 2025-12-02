const ErrorZen = require('@errorzen/node').default;
const express = require("express");

/**
 * ErrorZen Demo Application
 *
 * This application demonstrates how to use the ErrorZen SDK for Node.js
 * to track errors with AI-powered classification.
 */

class DemoApp {
  constructor() {
    this.app = express();
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  async init() {
    console.log("🚀 Starting ErrorZen Demo App...\n");

    // Initialize ErrorZen
    try {
      await ErrorZen.init({
        // DSN format: grpc://AccessKey@host:port or just AccessKey
        dsn: "esprit-demozIHCpK5kykodUM-cpH6ix",
        environment: process.env.NODE_ENV || "development",
        debug: true,
        autoCapture: true,
        timeout: 10000,
      });

      console.log("✅ ErrorZen initialized successfully\n");

      // Show system information
      console.log("📊 System Information:");
      console.log("   System ID:", ErrorZen.systemId);
      console.log("   Reporter ID:", ErrorZen.reporterId);
      console.log("   Authenticated:", ErrorZen.isAuthenticated());
      console.log("   Project ID:", ErrorZen.projectId);
      console.log("   Organization ID:", ErrorZen.organizationId);
      console.log();
    } catch (error) {
      console.error("❌ Failed to initialize ErrorZen:", error.message);
      console.log("📝 Running in demo mode without server connection\n");
    }

    return this;
  }

  setupMiddleware() {
    // Parse JSON bodies
    this.app.use(express.json());

    // Request logging
    this.app.use((req, res, next) => {
      console.log(`${req.method} ${req.path} - ${new Date().toISOString()}`);
      next();
    });
  }

  setupRoutes() {
    // Health check endpoint
    this.app.get("/health", (req, res) => {
      res.json({
        status: "healthy",
        timestamp: new Date().toISOString(),
        errorzen: {
          authenticated: ErrorZen.isAuthenticated(),
          systemId: ErrorZen.systemId,
          reporterId: ErrorZen.reporterId,
        },
      });
    });

    // Test error logging endpoints
    this.app.post("/test-error", async (req, res) => {
      try {
        const { type, message, severity } = req.body;

        let errorId = null;

        switch (type) {
          case "exception":
            try {
              throw new Error(message || "Test exception error");
            } catch (error) {
              // Get stack trace to extract file, line, and code context
              const stack = error.stack || '';
              const stackLines = stack.split('\n');
              const callerLine = stackLines[1] || '';
              
              errorId = await ErrorZen.captureException(
                error,
                {
                  tags: { source: "api-test", endpoint: "/test-error" },
                  user: { id: "test-user", email: "test@example.com" },
                  request: {
                    url: req.url,
                    method: req.method,
                    headers: req.headers,
                  },
                  extra: {
                    file: __filename,
                    line: callerLine,
                    codeBlock: stack,
                    errorMessage: error.message,
                    errorName: error.name,
                  },
                },
                severity || "error"
              );
            }
            break;

          case "message":
            errorId = await ErrorZen.captureMessage(
              message || "Test custom message",
              {
                tags: { source: "api-test", endpoint: "/test-error" },
                extra: {
                  requestBody: req.body,
                  timestamp: new Date().toISOString(),
                },
              },
              severity || "info"
            );
            break;

          default:
            return res.status(400).json({
              error: 'Invalid type. Use "exception" or "message"',
            });
        }

        res.json({
          success: true,
          errorId,
          message: `${type} logged successfully`,
        });
      } catch (error) {
        res.status(500).json({
          error: "Failed to log error",
          details: error.message,
        });
      }
    });

    // Simulate different types of errors
    this.app.get("/simulate/:errorType", async (req, res) => {
      const { errorType } = req.params;

      try {
        switch (errorType) {
          case "database":
            await this.simulateDatabaseError();
            break;

          case "network":
            await this.simulateNetworkError();
            break;

          case "validation":
            await this.simulateValidationError();
            break;

          case "auth":
            await this.simulateAuthError();
            break;

          case "critical":
            await this.simulateCriticalError();
            break;

          case "comment":
            await this.simulateCommentError();
            break;

          case "like":
            await this.simulateLikeError();
            break;

          case "share":
            await this.simulateShareError();
            break;

          case "post":
            await this.simulatePostError();
            break;

          case "user-count":
            await this.simulateUserCountError();
            break;

          case "media":
            await this.simulateMediaUploadError();
            break;

          case "rate-limit":
            await this.simulateRateLimitError();
            break;

          case "content-moderation":
            await this.simulateContentModerationError();
            break;

          case "notification":
            await this.simulateNotificationError();
            break;

          case "analytics":
            await this.simulateAnalyticsError();
            break;

          default:
            return res.status(404).json({
              error: "Unknown error type",
              availableTypes: [
                "database",
                "network",
                "validation",
                "auth",
                "critical",
                "comment",
                "like",
                "share",
                "post",
                "user-count",
                "media",
                "rate-limit",
                "content-moderation",
                "notification",
                "analytics",
              ],
            });
        }

        res.json({ message: "This should not be reached" });
      } catch (error) {
        // Error will be automatically captured by auto-capture or middleware
        res.status(500).json({
          error: `Simulated ${errorType} error`,
          message: error.message,
        });
      }
    });

    // Dashboard/demo page
    this.app.get("/", (req, res) => {
      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>ErrorZen Demo App</title>
          <style>
            body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
            .endpoint { background: #f5f5f5; padding: 10px; margin: 10px 0; border-radius: 5px; }
            .method { font-weight: bold; color: #007acc; }
            button { padding: 8px 15px; margin: 5px; background: #007acc; color: white; border: none; border-radius: 3px; cursor: pointer; }
            button:hover { background: #005999; }
            .response { background: #e8f4f8; padding: 10px; margin: 10px 0; border-radius: 5px; white-space: pre-wrap; }
          </style>
        </head>
        <body>
          <h1>🛡️ ErrorZen Demo Application</h1>
          <p>This application demonstrates error tracking with AI-powered classification using the ErrorZen SDK.</p>
          
          <h2>Available Endpoints:</h2>
          
          <div class="endpoint">
            <div><span class="method">GET</span> /health - Health check and ErrorZen status</div>
            <button onclick="testEndpoint('/health')">Test Health Check</button>
          </div>
          
          <div class="endpoint">
            <div><span class="method">POST</span> /test-error - Manually log errors</div>
            <button onclick="testError('exception', 'error')">Test Exception</button>
            <button onclick="testError('message', 'info')">Test Message</button>
            <button onclick="testError('exception', 'warning')">Test Warning</button>
            <button onclick="testError('exception', 'fatal')">Test Fatal</button>
          </div>
          
          <div class="endpoint">
            <div><span class="method">GET</span> /simulate/:type - Simulate different error types</div>
            <button onclick="testEndpoint('/simulate/database')">Database Error</button>
            <button onclick="testEndpoint('/simulate/network')">Network Error</button>
            <button onclick="testEndpoint('/simulate/validation')">Validation Error</button>
            <button onclick="testEndpoint('/simulate/auth')">Auth Error</button>
            <button onclick="testEndpoint('/simulate/critical')">Critical Error</button>
          </div>
          
          <div class="endpoint">
            <div><span class="method">GET</span> /simulate/:type - Social Media Specific Errors</div>
            <button onclick="testEndpoint('/simulate/comment')">Comment Error</button>
            <button onclick="testEndpoint('/simulate/like')">Like Error</button>
            <button onclick="testEndpoint('/simulate/share')">Share Error</button>
            <button onclick="testEndpoint('/simulate/post')">Post Error</button>
            <button onclick="testEndpoint('/simulate/user-count')">User Count Error</button>
          </div>
          
          <div class="endpoint">
            <div><span class="method">GET</span> /simulate/:type - Media & Content Errors</div>
            <button onclick="testEndpoint('/simulate/media')">Media Upload Error</button>
            <button onclick="testEndpoint('/simulate/rate-limit')">Rate Limit Error</button>
            <button onclick="testEndpoint('/simulate/content-moderation')">Content Moderation Error</button>
            <button onclick="testEndpoint('/simulate/notification')">Notification Error</button>
            <button onclick="testEndpoint('/simulate/analytics')">Analytics Error</button>
          </div>
          
          <h2>Response:</h2>
          <div id="response" class="response">Click a button above to test an endpoint...</div>
          
          <script>
            async function testEndpoint(url) {
              try {
                document.getElementById('response').textContent = 'Loading...';
                const response = await fetch(url);
                const data = await response.json();
                document.getElementById('response').textContent = JSON.stringify(data, null, 2);
              } catch (error) {
                document.getElementById('response').textContent = 'Error: ' + error.message;
              }
            }
            
            async function testError(type, severity) {
              try {
                document.getElementById('response').textContent = 'Logging error...';
                const response = await fetch('/test-error', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ 
                    type, 
                    severity, 
                    message: \`Test \${type} with \${severity} severity\` 
                  })
                });
                const data = await response.json();
                document.getElementById('response').textContent = JSON.stringify(data, null, 2);
              } catch (error) {
                document.getElementById('response').textContent = 'Error: ' + error.message;
              }
            }
          </script>
        </body>
        </html>
      `);
    });
  }

  setupErrorHandling() {
    // Express error handling middleware
    this.app.use(async (err, req, res, next) => {
      console.error("🚨 Express Error Handler:", err.message);

      try {
        // Extract file, line, and code context from stack trace
        const stack = err.stack || '';
        const stackLines = stack.split('\n');
        const callerLine = stackLines[1] || '';
        
        // Parse stack trace to get file and line number
        const stackMatch = callerLine.match(/\((.+):(\d+):(\d+)\)/) || callerLine.match(/at (.+):(\d+):(\d+)/);
        const fileName = stackMatch ? stackMatch[1] : 'unknown';
        const lineNumber = stackMatch ? stackMatch[2] : 'unknown';
        const columnNumber = stackMatch ? stackMatch[3] : 'unknown';
        
        // Log error to ErrorZen with request context
        await ErrorZen.captureException(err, {
          tags: {
            source: "express-middleware",
            endpoint: req.path,
            method: req.method,
          },
          request: {
            url: req.url,
            method: req.method,
            headers: req.headers,
            body: req.body,
          },
          extra: {
            userAgent: req.get("User-Agent"),
            ip: req.ip,
            timestamp: new Date().toISOString(),
            file: fileName,
            line: lineNumber,
            column: columnNumber,
            codeBlock: stack,
            errorMessage: err.message,
            errorName: err.name,
            errorCode: err.code || 'N/A',
          },
        });
      } catch (logError) {
        console.error("❌ Failed to log error to ErrorZen:", logError.message);
      }

      res.status(500).json({
        error: "Internal server error",
        message: err.message,
        timestamp: new Date().toISOString(),
      });
    });

    // Handle 404s
    this.app.use("*", (req, res) => {
      res.status(404).json({
        error: "Not found",
        path: req.path,
        method: req.method,
      });
    });
  }

  // Error simulation methods
  async simulateDatabaseError() {
    const error = new Error(
      "Connection pool exhausted - unable to connect to database"
    );
    error.code = "DB_POOL_EXHAUSTED";
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "database",
        severity: "error",
        category: "infrastructure"
      },
      extra: {
        errorCode: error.code,
        poolSize: 10,
        activeConnections: 10,
        waitingConnections: 15,
        timestamp: new Date().toISOString(),
      },
    }, "error");
    
    throw error;
  }

  async simulateNetworkError() {
    const error = new Error(
      "Network timeout - failed to reach external API after 30 seconds"
    );
    error.code = "NETWORK_TIMEOUT";
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "network",
        severity: "warning",
        category: "external_api"
      },
      extra: {
        errorCode: error.code,
        apiEndpoint: "https://api.example.com/v1/data",
        timeoutDuration: 30000,
        retryAttempts: 3,
        timestamp: new Date().toISOString(),
      },
    }, "warning");
    
    throw error;
  }

  async simulateValidationError() {
    const error = new Error(
      "Validation failed - email field is required but was not provided"
    );
    error.code = "VALIDATION_ERROR";
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "validation",
        severity: "warning",
        category: "user_input"
      },
      extra: {
        errorCode: error.code,
        field: "email",
        validationRule: "required",
        receivedValue: null,
        timestamp: new Date().toISOString(),
      },
    }, "warning");
    
    throw error;
  }

  async simulateAuthError() {
    const error = new Error(
      "Authentication failed - invalid JWT token signature"
    );
    error.code = "AUTH_INVALID_TOKEN";
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "authentication",
        severity: "warning",
        category: "security"
      },
      user: {
        id: "user_unknown",
        email: "unknown@example.com",
      },
      extra: {
        errorCode: error.code,
        tokenExpired: false,
        tokenMalformed: true,
        authMethod: "JWT",
        timestamp: new Date().toISOString(),
      },
    }, "warning");
    
    throw error;
  }

  async simulateCriticalError() {
    const error = new Error(
      "CRITICAL: Payment processor returned unexpected error - transactions may be at risk"
    );
    error.code = "PAYMENT_CRITICAL";
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "critical",
        severity: "fatal",
        category: "payment",
        urgent: "true"
      },
      extra: {
        errorCode: error.code,
        paymentProcessor: "Stripe",
        affectedTransactions: 23,
        estimatedLoss: "$12,450.00",
        timestamp: new Date().toISOString(),
      },
    }, "fatal");
    
    throw error;
  }

  // Social Media Specific Error Simulations
  async simulateCommentError() {
    const error = new Error(
      "Failed to post comment - comment thread has been locked or deleted. User tried to comment on post ID: 12345"
    );
    error.code = "COMMENT_THREAD_LOCKED";
    error.details = {
      postId: "12345",
      userId: "user_7890",
      commentText: "This is a test comment...",
      threadStatus: "locked",
      attemptedAt: new Date().toISOString(),
    };
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "comment",
        feature: "social_interaction",
        severity: "warning",
        category: "user_action"
      },
      user: {
        id: error.details.userId,
        username: "testuser_7890",
      },
      extra: {
        errorCode: error.code,
        ...error.details,
      },
    }, "warning");
    
    throw error;
  }

  async simulateLikeError() {
    const error = new Error(
      "Like operation failed - concurrent like/unlike detected. User has exceeded maximum like operations per minute (60). Current count: 67"
    );
    error.code = "LIKE_RATE_LIMIT_EXCEEDED";
    error.details = {
      userId: "user_4567",
      targetPostId: "post_8901",
      likeCount: 67,
      limitPerMinute: 60,
      retryAfter: 45,
    };
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "like",
        feature: "social_interaction",
        severity: "warning",
        category: "rate_limit"
      },
      user: {
        id: error.details.userId,
        username: "testuser_4567",
      },
      extra: {
        errorCode: error.code,
        ...error.details,
      },
    }, "warning");
    
    throw error;
  }

  async simulateShareError() {
    const error = new Error(
      "Share failed - target post visibility is set to private and cannot be shared. Post ID: 54321 is not accessible to user."
    );
    error.code = "SHARE_PERMISSION_DENIED";
    error.details = {
      postId: "54321",
      postVisibility: "private",
      userId: "user_1122",
      shareType: "external",
      attemptedPlatform: "twitter",
    };
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "share",
        feature: "social_sharing",
        severity: "warning",
        category: "permissions"
      },
      user: {
        id: error.details.userId,
        username: "testuser_1122",
      },
      extra: {
        errorCode: error.code,
        ...error.details,
      },
    }, "warning");
    
    throw error;
  }

  async simulatePostError() {
    const error = new Error(
      "Post creation failed - content contains prohibited keywords flagged by automated moderation system. 3 violations detected."
    );
    error.code = "POST_CONTENT_VIOLATION";
    error.details = {
      userId: "user_3344",
      violationCount: 3,
      flaggedKeywords: ["spam_keyword_1", "prohibited_term_2", "banned_phrase_3"],
      postLength: 256,
      mediaCount: 2,
      moderationScore: 0.87,
    };
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "post",
        feature: "content_creation",
        severity: "warning",
        category: "content_moderation"
      },
      user: {
        id: error.details.userId,
        username: "testuser_3344",
      },
      extra: {
        errorCode: error.code,
        ...error.details,
      },
    }, "warning");
    
    throw error;
  }

  async simulateUserCountError() {
    const error = new Error(
      "User interaction count synchronization failed - Redis cache returned stale data. Followers count mismatch detected: DB shows 15,234 but cache shows 15,890 (656 difference)"
    );
    error.code = "USER_COUNT_SYNC_ERROR";
    error.details = {
      userId: "user_5566",
      countType: "followers",
      databaseCount: 15234,
      cacheCount: 15890,
      difference: 656,
      lastSyncAt: new Date(Date.now() - 3600000).toISOString(),
      cacheExpiry: 300,
    };
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "user_count",
        feature: "analytics",
        severity: "error",
        category: "data_sync"
      },
      user: {
        id: error.details.userId,
        username: "testuser_5566",
      },
      extra: {
        errorCode: error.code,
        ...error.details,
      },
    }, "error");
    
    throw error;
  }

  async simulateMediaUploadError() {
    const error = new Error(
      "Media upload failed - file size exceeds maximum allowed limit. Uploaded: 25.6MB, Maximum: 20MB. File type: video/mp4"
    );
    error.code = "MEDIA_SIZE_EXCEEDED";
    error.details = {
      userId: "user_7788",
      fileName: "vacation_video.mp4",
      fileSize: 26843546, // bytes
      maxFileSize: 20971520, // 20MB in bytes
      fileType: "video/mp4",
      uploadDuration: 45000, // ms
      uploadProgress: 87, // percentage
    };
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "media_upload",
        feature: "media_management",
        severity: "warning",
        category: "file_validation"
      },
      user: {
        id: error.details.userId,
        username: "testuser_7788",
      },
      extra: {
        errorCode: error.code,
        ...error.details,
        fileSizeMB: (error.details.fileSize / 1048576).toFixed(2),
        maxFileSizeMB: (error.details.maxFileSize / 1048576).toFixed(2),
      },
    }, "warning");
    
    throw error;
  }

  async simulateRateLimitError() {
    const error = new Error(
      "API rate limit exceeded - user has made 1,523 requests in the last hour. Limit is 1,000 per hour. Account temporarily throttled."
    );
    error.code = "API_RATE_LIMIT_EXCEEDED";
    error.details = {
      userId: "user_9900",
      requestCount: 1523,
      limitPerHour: 1000,
      windowStart: new Date(Date.now() - 3600000).toISOString(),
      windowEnd: new Date().toISOString(),
      throttledUntil: new Date(Date.now() + 1800000).toISOString(),
      endpoint: "/api/v1/feed",
    };
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "rate_limit",
        feature: "api_throttling",
        severity: "warning",
        category: "abuse_prevention"
      },
      user: {
        id: error.details.userId,
        username: "testuser_9900",
      },
      extra: {
        errorCode: error.code,
        ...error.details,
        excessRequests: error.details.requestCount - error.details.limitPerHour,
      },
    }, "warning");
    
    throw error;
  }

  async simulateContentModerationError() {
    const error = new Error(
      "Content moderation AI flagged post as potentially harmful - confidence score: 94%. Manual review required before publishing."
    );
    error.code = "CONTENT_MODERATION_FLAG";
    error.details = {
      postId: "pending_post_2233",
      userId: "user_4455",
      moderationScore: 0.94,
      flaggedCategories: ["hate_speech", "graphic_content"],
      requiresManualReview: true,
      aiModel: "moderation-v3.2",
      processingTime: 234, // ms
      queuePosition: 12,
    };
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "content_moderation",
        feature: "safety",
        severity: "warning",
        category: "automated_moderation",
        urgent: "true"
      },
      user: {
        id: error.details.userId,
        username: "testuser_4455",
      },
      extra: {
        errorCode: error.code,
        ...error.details,
        moderationScorePercent: (error.details.moderationScore * 100).toFixed(2) + "%",
      },
    }, "warning");
    
    throw error;
  }

  async simulateNotificationError() {
    const error = new Error(
      "Push notification delivery failed - FCM token expired or invalid for 456 devices. Notification batch ID: notif_6677 could not be delivered."
    );
    error.code = "NOTIFICATION_DELIVERY_FAILED";
    error.details = {
      batchId: "notif_6677",
      notificationType: "new_comment",
      targetUsers: 500,
      deliveredCount: 44,
      failedCount: 456,
      failureReason: "invalid_token",
      retryAttempts: 3,
      lastAttempt: new Date().toISOString(),
    };
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "notification",
        feature: "push_notifications",
        severity: "error",
        category: "delivery_failure"
      },
      extra: {
        errorCode: error.code,
        ...error.details,
        successRate: ((error.details.deliveredCount / error.details.targetUsers) * 100).toFixed(2) + "%",
        failureRate: ((error.details.failedCount / error.details.targetUsers) * 100).toFixed(2) + "%",
      },
    }, "error");
    
    throw error;
  }

  async simulateAnalyticsError() {
    const error = new Error(
      "Analytics aggregation failed - time-series data inconsistency detected. Engagement metrics for last 6 hours are incomplete. Missing data points: 78"
    );
    error.code = "ANALYTICS_AGGREGATION_ERROR";
    error.details = {
      metricType: "engagement",
      timeRange: "6h",
      expectedDataPoints: 360,
      receivedDataPoints: 282,
      missingDataPoints: 78,
      affectedMetrics: ["likes", "comments", "shares", "views"],
      lastValidTimestamp: new Date(Date.now() - 21600000).toISOString(),
      aggregationJobId: "agg_job_8899",
    };
    
    // Capture error in ErrorZen
    await ErrorZen.captureException(error, {
      tags: { 
        errorType: "analytics",
        feature: "data_aggregation",
        severity: "error",
        category: "data_integrity"
      },
      extra: {
        errorCode: error.code,
        ...error.details,
        dataCompleteness: ((error.details.receivedDataPoints / error.details.expectedDataPoints) * 100).toFixed(2) + "%",
      },
    }, "error");
    
    throw error;
  }

  start(port = 3000) {
    return new Promise((resolve) => {
      this.server = this.app.listen(port, () => {
        console.log(`🌐 Demo app running on http://localhost:${port}`);
        console.log(
          "📱 Open the URL in your browser to test the ErrorZen integration\n"
        );
        resolve(this);
      });
    });
  }

  async shutdown() {
    if (this.server) {
      this.server.close();
    }
    await ErrorZen.shutdown();
    console.log("👋 Demo app shutdown complete");
  }
}

// Main application runner
async function main() {
  const app = new DemoApp();

  try {
    await app.init();
    await app.start(3000);

    // Graceful shutdown handlers
    process.on("SIGTERM", async () => {
      console.log("\n🔄 Received SIGTERM, shutting down gracefully...");
      await app.shutdown();
      process.exit(0);
    });

    process.on("SIGINT", async () => {
      console.log("\n🔄 Received SIGINT, shutting down gracefully...");
      await app.shutdown();
      process.exit(0);
    });
  } catch (error) {
    console.error("❌ Failed to start application:", error.message);
    process.exit(1);
  }
}

// Run the application
if (require.main === module) {
  main().catch(console.error);
}

module.exports = DemoApp;
