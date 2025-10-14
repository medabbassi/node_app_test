#!/usr/bin/env node

const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");

console.log("🔨 Building ErrorZen SDK...\n");

const packageDir = path.join(__dirname, "nodejs-grpc-client");

try {
  // Check if package directory exists
  if (!fs.existsSync(packageDir)) {
    console.error("❌ ErrorZen package directory not found:", packageDir);
    process.exit(1);
  }

  // Change to package directory and install dependencies
  process.chdir(packageDir);

  console.log("📦 Installing dependencies...");
  execSync("npm install", { stdio: "inherit" });

  console.log("\n🔨 Building TypeScript...");
  execSync("npm run build", { stdio: "inherit" });

  console.log("\n✅ ErrorZen SDK built successfully!");
  console.log("📁 Output directory:", path.join(packageDir, "dist"));

  // Return to original directory
  process.chdir(__dirname);

  console.log("\n📦 Installing demo app dependencies...");
  execSync("npm install", { stdio: "inherit" });

  console.log("\n🎉 Setup complete! You can now run:");
  console.log("   npm start  - Start the demo web app");
  console.log("   npm test   - Run the test suite");
} catch (error) {
  console.error("\n❌ Build failed:", error.message);
  process.exit(1);
}
