const { GoErrorServiceClient, ErrorSeverity } = require("../dist");

async function main() {
  // Create client
  const client = new GoErrorServiceClient({
    host: "localhost",
    port: 50051,
  });

  console.log("🔌 Connecting to error service...");

  try {
    // Wait for connection
    await client.waitForReady(5000);
    console.log("✅ Connected successfully!\n");

    // Example 1: Log a simple error
    console.log("📝 Logging a simple error...");
    const response1 = await client.logError({
      system_id: "nodejs-example",
      message: "Example error from Node.js client",
      severity: ErrorSeverity.ERROR,
      project_id: "example-project",
      organization_id: "example-org",
    });
    console.log("Response:", response1);
    console.log("Error ID:", response1.error_id, "\n");

    // Example 2: Log an error with stack trace
    console.log("📝 Logging error with stack trace...");
    try {
      throw new Error("This is a test error with stack trace");
    } catch (err) {
      const response2 = await client.logError({
        system_id: "nodejs-example",
        message: err.message,
        stack_trace: err.stack,
        severity: ErrorSeverity.WARNING,
        project_id: "example-project",
        organization_id: "example-org",
        reporter_id: "user-123",
      });
      console.log("Response:", response2);
      console.log("Error ID:", response2.error_id, "\n");
    }

    // Example 3: Log a critical error
    console.log("📝 Logging critical error...");
    const response3 = await client.logError({
      system_id: "nodejs-example",
      message: "Database connection pool exhausted",
      severity: ErrorSeverity.CRITICAL,
      project_id: "example-project",
      organization_id: "example-org",
      stack_trace: "at Database.connect (db.js:45:10)\nat main (index.js:12:5)",
    });
    console.log("Response:", response3);
    console.log("Error ID:", response3.error_id, "\n");

    console.log("✅ All errors logged successfully!");
    console.log("💡 Check your error dashboard to see AI classifications");
  } catch (error) {
    console.error("❌ Error:", error.message);
    if (error.code) {
      console.error("   Code:", error.code);
    }
  } finally {
    // Clean up
    client.close();
    console.log("\n👋 Connection closed");
  }
}

main();
