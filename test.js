const ErrorZen = require("@errorzen/node").default;

/**
 * Test script for ErrorZen SDK
 *
 * This script demonstrates various ways to use ErrorZen for error tracking
 * without requiring a web server.
 */

async function runTests() {
  console.log("🧪 ErrorZen SDK Test Suite\n");

  try {
    // Initialize ErrorZen
    console.log("1️⃣ Initializing ErrorZen...");
    try {
      await ErrorZen.init({
        dsn: "grpc://test-project@localhost:50051",
        environment: "testing",
        debug: true,
        autoCapture: true,
      });
      console.log("✅ Initialization complete\n");
    } catch (initError) {
      console.log("⚠️ Server connection failed:", initError.message);
      console.log(
        "   Running in demo mode - this is normal if no ErrorZen server is running\n"
      );

      // For demo purposes, we'll simulate the SDK functionality without server
      console.log("🔧 Running in offline demo mode\n");
    }

    // Test 1: Exception capturing
    console.log("2️⃣ Testing exception capture...");
    try {
      throw new Error("This is a test exception for demonstration purposes");
    } catch (error) {
      const errorId = await ErrorZen.captureException(error, {
        tags: { test: "exception-capture", suite: "automated" },
        user: { id: "test-user-123", email: "tester@example.com" },
        extra: { testCase: "exception-capture", timestamp: Date.now() },
      });
      console.log("   Error ID:", errorId);
    }

    // Test 2: Message capturing
    console.log("\n3️⃣ Testing message capture...");
    const messageId = await ErrorZen.captureMessage(
      "User completed important workflow step",
      {
        tags: { action: "workflow", step: "completion" },
        extra: {
          workflowId: "wf-12345",
          duration: 1500,
          success: true,
        },
      },
      "info"
    );
    console.log("   Message ID:", messageId);

    // Test 3: Different severity levels
    console.log("\n4️⃣ Testing different severity levels...");

    const levels = [
      { severity: "debug", message: "Debug information logged" },
      { severity: "info", message: "Informational message logged" },
      { severity: "warning", message: "Warning condition detected" },
      { severity: "error", message: "Standard error occurred" },
      { severity: "fatal", message: "Fatal system error detected" },
    ];

    for (const level of levels) {
      const id = await ErrorZen.captureMessage(
        level.message,
        {
          tags: { test: "severity-levels", level: level.severity },
        },
        level.severity
      );
      console.log(`   ${level.severity.toUpperCase()}: ${id}`);
    }

    // Test 4: Complex error with full context
    console.log("\n5️⃣ Testing complex error with full context...");
    try {
      // Simulate payment processing error
      throw new Error("Payment gateway timeout during credit card processing");
    } catch (error) {
      const complexErrorId = await ErrorZen.captureException(
        error,
        {
          tags: {
            service: "payment-processor",
            gateway: "stripe",
            operation: "charge",
            environment: "testing",
          },
          user: {
            id: "user-456",
            email: "john.doe@example.com",
          },
          request: {
            url: "/api/v1/payments/charge",
            method: "POST",
            headers: { "content-type": "application/json" },
          },
          extra: {
            orderId: "order-789",
            amount: 299.99,
            currency: "USD",
            paymentMethod: "card",
            attemptCount: 3,
            gatewayResponse: "timeout",
            processingTime: 30000,
          },
        },
        "error"
      );
      console.log("   Complex Error ID:", complexErrorId);
    }

    // Test 5: Auto-capture simulation
    console.log("\n6️⃣ Testing auto-capture (unhandled errors)...");
    console.log("   Triggering unhandled promise rejection...");

    // This will be automatically captured by auto-capture
    Promise.reject(new Error("Unhandled promise rejection for testing"));

    // Give auto-capture a moment to process
    await new Promise((resolve) => setTimeout(resolve, 1000));

    console.log("\n✅ All tests completed successfully!");
    console.log("\n📊 System Information:");
    console.log("   System ID:", ErrorZen.systemId);
    console.log("   Reporter ID:", ErrorZen.reporterId);
    console.log("   Authenticated:", ErrorZen.isAuthenticated());

    if (ErrorZen.isAuthenticated()) {
      console.log("   Project ID:", ErrorZen.projectId);
      console.log("   Organization ID:", ErrorZen.organizationId);
    }
  } catch (error) {
    console.error("❌ Test failed:", error.message);

    if (
      error.message.includes("ECONNREFUSED") ||
      error.message.includes("UNAVAILABLE")
    ) {
      console.log(
        "\n💡 Tip: Make sure the ErrorZen gRPC server is running on localhost:50051"
      );
      console.log(
        "   The tests will still demonstrate SDK usage even without server connection."
      );
    }
  } finally {
    // Clean shutdown
    console.log("\n🔄 Shutting down ErrorZen...");
    await ErrorZen.shutdown();
    console.log("👋 Test suite complete");
  }
}

// Performance test
async function performanceTest() {
  console.log("\n⚡ Performance Test (100 errors in batch)...");

  const startTime = Date.now();
  const promises = [];

  for (let i = 0; i < 100; i++) {
    promises.push(
      ErrorZen.captureMessage(
        `Performance test message ${i + 1}`,
        {
          tags: { test: "performance", batch: "batch-1" },
          extra: { messageIndex: i + 1, batchSize: 100 },
        },
        "debug"
      )
    );
  }

  const results = await Promise.allSettled(promises);
  const endTime = Date.now();

  const successful = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;

  console.log(`   Completed in ${endTime - startTime}ms`);
  console.log(`   Successful: ${successful}, Failed: ${failed}`);
  console.log(
    `   Average: ${((endTime - startTime) / 100).toFixed(2)}ms per error`
  );
}

// Run tests
if (require.main === module) {
  runTests()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Test suite failed:", error);
      process.exit(1);
    });
}

module.exports = { runTests, performanceTest };
