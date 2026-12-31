import { buildAPP } from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/database.js";
import { verifyEmailConnection } from "./modules/auth/email.service.js";
import { setup_delivery_socket } from "./modules/delivery/delivery.socket.js";

async function main() {
  try {
    await connectDB();
    await verifyEmailConnection();

    const app = buildAPP();

    const server = app.listen(env.PORT, () => {
      console.log(`Server running at http://localhost:${env.PORT}`);
    });

    setup_delivery_socket(server);
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

main();
