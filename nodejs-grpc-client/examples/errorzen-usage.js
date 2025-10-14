const ErrorZen = require("../dist").default;

// Initialize ErrorZen with DSN
ErrorZen.init({
  dsn: "grpc://newpjz3kBMMxX0fZidxqNwuWe0BCLLeb@localhost:50051",
  environment: process.env.NODE_ENV || "production",
  debug: true,
  autoCapture: true,
})
  .then(() => {
    console.log("\n✅ ErrorZen initialized!\n");

    // Example 1: Capture an exception
    console.log("📝 Example 1: Capturing an exception...");
    try {
      throw new Error("Database connection failed");
    } catch (error) {
      ErrorZen.captureException(error, {
        tags: { module: "database", action: "connect" },
        extra: { connectionString: "postgresql://localhost:5432" },
      });
    }

    // Example 2: Capture a custom message
    console.log("📝 Example 2: Capturing a custom message...");
    ErrorZen.captureMessage(
      "User completed checkout",
      {
        tags: { action: "checkout", feature: "payment" },
        extra: {
          orderId: "12345",
          amount: 99.99,
          currency: "USD",
        },
        user: {
          id: "user_123",
          email: "user@example.com",
        },
      },
      "info"
    );

    // Example 3: Capture with request context
    console.log("📝 Example 3: Capturing with request context...");
    ErrorZen.captureMessage(
      "API request failed",
      {
        tags: { api: "external", service: "payment-gateway" },
        request: {
          url: "https://api.payment.com/charge",
          method: "POST",
          headers: { "Content-Type": "application/json" },
        },
      },
      "error"
    );

    // Example 4: Capture a warning
    console.log("📝 Example 4: Capturing a warning...");
    ErrorZen.captureMessage(
      "Memory usage high: 85%",
      {
        tags: { type: "performance", subsystem: "memory" },
        extra: { memoryUsage: process.memoryUsage() },
      },
      "warning"
    );

    // Display SDK status
    console.log("\n📊 Status:");
    console.log("  - Authenticated:", ErrorZen.isAuthenticated());
    console.log("  - System ID:", ErrorZen.systemId);
    console.log("  - Reporter ID:", ErrorZen.reporterId);
    console.log("  - Project ID:", ErrorZen.projectId);
    console.log("  - Organization ID:", ErrorZen.organizationId);

    console.log("\n💡 Check your error dashboard to see AI classifications\n");

    // Shutdown after a delay to allow all requests to complete
    setTimeout(() => {
      ErrorZen.shutdown();
      console.log("👋 ErrorZen shutdown complete\n");
    }, 2000);
  })
  .catch((error) => {
    console.error("❌ Failed to initialize ErrorZen:", error.message);
    process.exit(1);
  });
