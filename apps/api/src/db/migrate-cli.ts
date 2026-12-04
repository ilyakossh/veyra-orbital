import { connect } from './client.js';
import { seedMissions } from './seed.js';

const handle = await connect({ databaseUrl: process.env.DATABASE_URL });
await seedMissions(handle.db);
console.log(`Migrated and seeded (${handle.driver}).`);
await handle.close();
