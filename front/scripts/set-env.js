const fs = require("fs");
const path = require("path");

const envFile = path.join(__dirname, "..", "src", "environments", "environment.ts");
const apiUrl = process.env.API_URL;
const isVercel = process.env.VERCEL === "1" || process.env.VERCEL === true;

if (isVercel && !apiUrl) {
  console.error(
    "FATAL: API_URL environment variable is required when building on Vercel. " +
      "Set API_URL in the Vercel project settings (the backend URL including /api/v1) and redeploy.",
  );
  process.exit(1);
}

const url = apiUrl || "https://api.example.com/api/v1";
const content = `export const environment = {\n  production: true,\n  apiUrl: '${url}',\n};\n`;

fs.writeFileSync(envFile, content);
console.log(`Build-time env: wrote production apiUrl = ${url} to ${envFile}`);
