import { app } from "./app";
import env from "./config/env";

async function startServer() {
  try {
    
    app.listen(env.PORT, () => {
      console.log(
        `Jay Shree Krishna🙏. DeepL Tool Server running on port ${env.PORT}`
      );
    });
  } catch (error) {
    console.error("❌ failed", error);
    process.exit(1);
  }
}

startServer();
