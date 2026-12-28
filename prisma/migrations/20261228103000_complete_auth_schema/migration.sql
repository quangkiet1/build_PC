-- Complete the migration history for the password-reset model already in schema.prisma.
CREATE TYPE "LoaiMaXacNhan" AS ENUM ('QUEN_MAT_KHAU');

ALTER TABLE "khuyen_mai" ALTER COLUMN "phanTramGiam" SET DEFAULT 0;
ALTER TABLE "thuong_hieu" ALTER COLUMN "updatedAt" DROP DEFAULT;

CREATE TABLE "ma_xac_nhan" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "ma" TEXT NOT NULL,
    "loai" "LoaiMaXacNhan" NOT NULL DEFAULT 'QUEN_MAT_KHAU',
    "hetHan" TIMESTAMP(3) NOT NULL,
    "daXacNhan" BOOLEAN NOT NULL DEFAULT false,
    "soLanThu" INTEGER NOT NULL DEFAULT 0,
    "ngayTao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ma_xac_nhan_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ma_xac_nhan_email_loai_idx" ON "ma_xac_nhan"("email", "loai");
