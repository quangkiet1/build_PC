// Catalog values are copied from prisma/seed.ts on test1. This seed only inserts
// missing catalog records; it never resets stock, changes users, or deletes data.
const { PrismaClient } = require('@prisma/client')
const catalog = require('../prisma/catalog.json')

async function seedCatalog(prisma) {
  return prisma.$transaction(async (tx) => {
    // DanhMuc.tenDanhMuc is not unique, so serialize catalog initialization.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(7342149)`
    let productsAdded = 0

    for (const group of catalog) {
      let category = await tx.danhMuc.findFirst({ where: { tenDanhMuc: group.name } })
      if (!category) {
        category = await tx.danhMuc.create({
          data: { tenDanhMuc: group.name, moTa: group.description },
        })
      }

      const inserted = await tx.sanPham.createMany({
        data: group.products.map((product) => ({
          ...product,
          soLuongTon: group.stock,
          danhMucId: category.id,
        })),
        skipDuplicates: true,
      })
      productsAdded += inserted.count
    }

    // Include brands from existing products too, without renaming existing data.
    const products = await tx.sanPham.findMany({
      where: { thuongHieu: { not: null } },
      select: { thuongHieu: true },
      distinct: ['thuongHieu'],
    })
    for (const product of products) {
      const name = product.thuongHieu.trim().replace(/\s+/g, ' ')
      if (!name) continue
      const existing = await tx.thuongHieu.findFirst({
        where: { tenThuongHieu: { equals: name, mode: 'insensitive' } },
      })
      if (!existing) await tx.thuongHieu.create({ data: { tenThuongHieu: name } })
    }

    return { productsAdded }
  }, { maxWait: 10000, timeout: 60000 })
}

module.exports = { seedCatalog }

if (require.main === module) {
  const prisma = new PrismaClient()
  seedCatalog(prisma)
    .then((result) => console.log('Catalog seed complete:', result))
    .catch((error) => {
      console.error(error)
      process.exitCode = 1
    })
    .finally(() => prisma.$disconnect())
}
