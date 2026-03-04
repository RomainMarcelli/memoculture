import { Prisma } from "@prisma/client";

export function isMissingColumnError(error: unknown, columnName: string) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return false;
  }

  if (error.code !== "P2022") {
    return false;
  }

  const metaColumn = typeof error.meta?.column === "string" ? error.meta.column : "";
  return metaColumn.includes(columnName) || String(error.message).includes(columnName);
}
