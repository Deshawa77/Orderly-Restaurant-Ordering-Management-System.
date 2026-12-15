import { buildAPP } from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/database.js";
import { verifyEmailConnection } from "./modules/auth/email.service.js";

async function main() {
  try {
    await connectDB();
    await verifyEmailConnection();
    const app = buildAPP();

    app.listen(env.PORT, () => {
      console.log(`Server running at http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

main();
