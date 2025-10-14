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
        dsn: "grpc://demo-project-key@localhost:50051",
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

          default:
            return res.status(404).json({
              error: "Unknown error type",
              availableTypes: [
                "database",
                "network",
                "validation",
                "auth",
                "critical",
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
    throw error;
  }

  async simulateNetworkError() {
    const error = new Error(
      "Network timeout - failed to reach external API after 30 seconds"
    );
    error.code = "NETWORK_TIMEOUT";
    throw error;
  }

  async simulateValidationError() {
    const error = new Error(
      "Validation failed - email field is required but was not provided"
    );
    error.code = "VALIDATION_ERROR";
    throw error;
  }

  async simulateAuthError() {
    const error = new Error(
      "Authentication failed - invalid JWT token signature"
    );
    error.code = "AUTH_INVALID_TOKEN";
    throw error;
  }

  async simulateCriticalError() {
    const error = new Error(
      "CRITICAL: Payment processor returned unexpected error - transactions may be at risk"
    );
    error.code = "PAYMENT_CRITICAL";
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
