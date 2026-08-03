// electron/database/seeds/product.seed.js
import databaseConnection from '../databaseConnection.js';
import { DEFAULT_PRODUCTS } from '../constants.js';

export function seedDefaultProducts() {
  const count = databaseConnection.prepare('SELECT COUNT(*) as count FROM products').get().count;
  if (count > 0) return;

  const insert = databaseConnection.prepare(`
    INSERT INTO products (name, category, price_per_trolley, price_per_dumper)
    VALUES (?, ?, ?, ?)
  `);

  const seedTx = databaseConnection.transaction((products) => {
    for (const p of products) {
      insert.run(p.name, p.category, p.pricePerTrolley, p.pricePerDumper);
    }
  });

  seedTx(DEFAULT_PRODUCTS);
  console.log(`[DB] Seeded ${DEFAULT_PRODUCTS.length} default products.`);
}