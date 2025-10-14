const express = require("express");
const { GoErrorServiceClient, ErrorSeverity } = require("../dist");

const app = express();
const PORT = 3000;

// Create error service client
const errorClient = new GoErrorServiceClient({
  host: "localhost",
  port: 50051,
});

// Middleware to parse JSON
app.use(express.json());

// Request logger middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Sample routes
app.get("/", (req, res) => {
  res.json({ message: "Express app with error logging integration" });
});

app.get("/test-error", async (req, res) => {
  try {
    // Simulate an error
    throw new Error("Test error from endpoint");
  } catch (error) {
    // Log to error service
    await errorClient.logError({
      system_id: "express-api",
      message: error.message,
      stack_trace: error.stack,
      severity: ErrorSeverity.ERROR,
      project_id: "express-example",
      organization_id: "demo-org",
    });

    res.status(500).json({ error: error.message });
  }
});

app.get("/users/:id", async (req, res) => {
  const userId = req.params.id;

  try {
    // Simulate database error
    if (userId === "999") {
      throw new Error(`User not found: ${userId}`);
    }

    res.json({ id: userId, name: "John Doe" });
  } catch (error) {
    // Log error with context
    await errorClient.logError({
      system_id: "express-api",
      message: `User fetch failed: ${error.message}`,
      stack_trace: error.stack,
      severity: ErrorSeverity.WARNING,
      project_id: "express-example",
      organization_id: "demo-org",
      reporter_id: userId,
    });

    res.status(404).json({ error: error.message });
  }
});

// Global error handler middleware
app.use(async (err, req, res, next) => {
  console.error("Global error handler:", err);

  try {
    // Log all unhandled errors
    await errorClient.logError({
      system_id: "express-api",
      message: err.message,
      stack_trace: err.stack,
      severity: ErrorSeverity.CRITICAL,
      project_id: "express-example",
      organization_id: "demo-org",
      reporter_id: req.user?.id || "anonymous",
    });
  } catch (logError) {
    console.error("Failed to log error to service:", logError);
  }

  res.status(err.status || 500).json({
    error: "Internal server error",
    message: err.message,
  });
});

// Start server
async function startServer() {
  try {
    // Wait for error service to be ready
    await errorClient.waitForReady(5000);
    console.log("✅ Connected to error service");

    app.listen(PORT, () => {
      console.log(`🚀 Express server running on http://localhost:${PORT}`);
      console.log(`   Try: http://localhost:${PORT}/test-error`);
      console.log(`   Try: http://localhost:${PORT}/users/999`);
    });
  } catch (error) {
    console.error("❌ Failed to connect to error service:", error);
    console.log("⚠️  Starting without error logging...");

    app.listen(PORT, () => {
      console.log(
        `🚀 Express server running on http://localhost:${PORT} (error logging disabled)`
      );
    });
  }
}

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("\n👋 Shutting down gracefully...");
  errorClient.close();
  process.exit(0);
});

startServer();
