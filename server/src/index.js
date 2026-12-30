import 'dotenv/config';
import mongoose from 'mongoose';

for (const k of ['MONGODB_URI', 'JWT_SECRET']) if (!process.env[k]) { console.error(`${k} is missing. Copy .env.example to .env and fill it in.`); process.exit(1); }
if (process.env.JWT_SECRET.length < 32) { console.error('JWT_SECRET must be at least 32 characters'); process.exit(1); }

const { default: app } = await import('./app.js');
const { seed } = await import('./seed.js');
await mongoose.connect(process.env.MONGODB_URI);
await seed();
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Crave API on port ${port}`));
