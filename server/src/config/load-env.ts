import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Loads a dotenv-style file into process.env using Node's built-in loader.
 * Variables already present in the environment always win over file values.
 * (When running through Bun, Bun also loads .env files automatically.)
 */
const loadEnvFileIfExists = (fileName: string): void => {
  const filePath = resolve(process.cwd(), fileName);
  if (existsSync(filePath)) {
    try {
      process.loadEnvFile(filePath);
    } catch {
      // ignore - validation below reports missing vars
    }
  }
};

loadEnvFileIfExists(".env");
if (process.env.NODE_ENV === "production") {
  loadEnvFileIfExists(".env.production");
} else {
  loadEnvFileIfExists(".env.development");
}
