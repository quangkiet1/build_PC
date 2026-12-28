# Database audit — 2026-12-28

Compared every remote branch in `quangkiet1/build_PC`:

| Branch | Models | Migration files | Finding |
| --- | ---: | ---: | --- |
| `back_end` | 0 | 0 | No database schema in this branch. |
| `nam1` | 11 | 1 | Initial store schema. |
| `chatbot` | 14 | 2 | Later schema features lack corresponding migrations. |
| `nam2` | 14 | 3 | Promotions and product/build metadata. |
| `main` | 16 | 4 | Reward points and coupon usage. |
| `fix/vercel-prisma-generate` | 16 | 4 | Same database schema as main. |
| `kiet1` | 17 | 4 | Password-reset model exists without its migration. |
| `test1` | 18 | 5 | Most complete schema; password-reset migration missing. |

`test1` contains all model names and field names present in the other branches.
Replay of its five migrations on isolated PostgreSQL found:

- Missing `LoaiMaXacNhan` enum, `ma_xac_nhan` table, and email/type lookup index.
- Missing default `0` for `khuyen_mai.phanTramGiam`.
- Extra default on `thuong_hieu.updatedAt`, managed by Prisma's `@updatedAt`.

Migration `20261228103000_complete_auth_schema` reconciles these differences. Existing migration files are unchanged.

## Deployment

Configure `DATABASE_URL` for the intended database before running Prisma CLI commands. Prisma 5 CLI reads `.env`; Next.js loading `.env.local` does not automatically apply to Prisma CLI.

```bash
npm ci
npm run prisma:status
npm run prisma:deploy
npm run prisma:status
npm run prisma:seed:catalog
```

The catalog seed inserts the data already present in `test1`: 6 categories and 113 products. Existing product slugs are skipped, retaining existing prices and stock. Missing brand names are inserted too. It does not create users, reset passwords, or delete orders. The original `prisma:seed` remains a destructive local/demo seed and must not be run against a database containing data to preserve.

Vercel project `build-pc` connects Preview and Production to store `prisma-postgres-bronze-village`. A read-only query through its SQL editor found zero tables in `public` before initialization. Migrations are therefore required even though the Preview build is READY.

Database setup remains separate from `npm run build`. A successful build does not validate JWT configuration, email delivery, or chatbot provider credentials.

## Empty-database SQL editor fallback

When the provider exposes only a SQL editor, generate one atomic initialization statement:

```bash
node scripts/export-empty-database-sql.cjs > bootstrap.sql
```

It uses the exact migration files and their SHA-256 checksums, records all six completed migrations, and inserts the catalog without demo users. It refuses a database containing any table in `public`; for existing databases use Prisma Migrate instead. Do not edit previously applied migration files or bypass the empty-database guard.

## Validation

- Replayed the five existing migrations, then applied the corrective migration on isolated PostgreSQL.
- Prisma schema comparison reports no difference after all six migrations.
- Verified 113 catalog products, 6 categories, 17 brands, and no created users.
- Repeated catalog seeding inserts zero products and preserves edited price and stock.
- Verified password-reset table insert/read/delete on the isolated database.
- Replayed the exact exported SQL on a separate empty database; migration checksums match and Prisma reports no pending migrations.
- Re-running the bootstrap refuses the populated database without changing its contents.
- TypeScript and all 19 existing unit tests pass.
