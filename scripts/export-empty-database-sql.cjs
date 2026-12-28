// Fallback for SQL editors without Prisma CLI access. The entire DO statement is
// atomic and refuses any database with existing public tables.
const { readFileSync, readdirSync } = require('node:fs')
const { join } = require('node:path')
const { createHash, randomUUID } = require('node:crypto')
const catalog = require('../prisma/catalog.json')

const quote = (value) => value == null ? 'NULL' : `'${String(value).replaceAll("'", "''")}'`

function exportEmptyDatabaseSql() {
  const migrationsDir = join(__dirname, '../prisma/migrations')
  const statements = [
    'DO $pcbuilder_bootstrap$',
    'BEGIN',
    'PERFORM pg_advisory_xact_lock(7342149);',
    "IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public') THEN",
    "  RAISE EXCEPTION 'Refusing bootstrap: public already contains tables. Use prisma migrate deploy instead.';",
    'END IF;',
    `CREATE TABLE "_prisma_migrations" (
      "id" VARCHAR(36) NOT NULL PRIMARY KEY,
      "checksum" VARCHAR(64) NOT NULL,
      "finished_at" TIMESTAMPTZ,
      "migration_name" VARCHAR(255) NOT NULL,
      "logs" TEXT,
      "rolled_back_at" TIMESTAMPTZ,
      "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
      "applied_steps_count" INTEGER NOT NULL DEFAULT 0
    );`,
  ]

  for (const name of readdirSync(migrationsDir).filter((name) => /^\d/.test(name)).sort()) {
    const sql = readFileSync(join(migrationsDir, name, 'migration.sql'), 'utf8')
    const checksum = createHash('sha256').update(sql).digest('hex')
    statements.push(sql)
    statements.push(`INSERT INTO "_prisma_migrations"
      ("id", "checksum", "finished_at", "migration_name", "applied_steps_count")
      VALUES (${quote(randomUUID())}, ${quote(checksum)}, now(), ${quote(name)}, 1);`)
  }

  for (const group of catalog) {
    const categoryId = `catalog_${group.name.toLowerCase()}`
    statements.push(`INSERT INTO "danh_muc" ("id", "tenDanhMuc", "moTa")
      VALUES (${quote(categoryId)}, ${quote(group.name)}, ${quote(group.description)});`)
    for (const product of group.products) {
      statements.push(`INSERT INTO "san_pham"
        ("id", "tenSanPham", "slug", "gia", "hinhAnh", "moTa", "soLuongTon", "thuongHieu", "thongSoKyThuat", "danhMucId", "createdAt", "updatedAt")
        VALUES (${quote(`catalog_${product.slug}`)}, ${quote(product.tenSanPham)}, ${quote(product.slug)},
          ${Number(product.gia)}, ${quote(product.hinhAnh)}, ${quote(product.moTa)}, ${Number(group.stock)},
          ${quote(product.thuongHieu)}, ${quote(JSON.stringify(product.thongSoKyThuat ?? null))}::jsonb,
          ${quote(categoryId)}, now(), now());`)
    }
  }
  const names = [...new Set(catalog.flatMap((group) => group.products.map((product) => product.thuongHieu)).filter(Boolean))]
  names.forEach((name, index) => statements.push(`INSERT INTO "thuong_hieu"
    ("id", "tenThuongHieu", "createdAt", "updatedAt") VALUES (${quote(`catalog_brand_${index}`)}, ${quote(name)}, now(), now());`))
  statements.push('END', '$pcbuilder_bootstrap$;')
  return statements.join('\n')
}

module.exports = { exportEmptyDatabaseSql }
if (require.main === module) console.log(exportEmptyDatabaseSql())
