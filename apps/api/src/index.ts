import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { Pool } from "pg";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../../../.env');
dotenv.config({ path: envPath });

async function main() {
  const { createApp } = await import("./app.js");
  const { createPostgresTodoRepository, initializeTodoSchema } = await import("./todos/postgresRepository.js");

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is required");
  }

  const pool = new Pool({ connectionString });
  await initializeTodoSchema(pool);

  const app = createApp(createPostgresTodoRepository(pool));
  const port = Number(process.env.PORT ?? 3001);

  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
