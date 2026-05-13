/**
 * Bulk operations on password entries
 */

export interface BulkOperation {
  type: "delete" | "updateCategory" | "toggleFavorite";
  entryIds: string[];
  category?: string; // For updateCategory
}

export async function bulkDelete(ids: string[], userId: string): Promise<number> {
  const { prisma } = await import("./prisma");
  const result = await prisma.passwordEntry.deleteMany({
    where: {
      id: { in: ids },
      userId,
    },
  });
  return result.count;
}

export async function bulkUpdateCategory(ids: string[], userId: string, category: string): Promise<number> {
  const { prisma } = await import("./prisma");
  const result = await prisma.passwordEntry.updateMany({
    where: {
      id: { in: ids },
      userId,
    },
    data: { category },
  });
  return result.count;
}

export async function bulkToggleFavorite(ids: string[], userId: string): Promise<number> {
  const { prisma } = await import("./prisma");

  // Get current favorite status
  const entries = await prisma.passwordEntry.findMany({
    where: { id: { in: ids }, userId },
    select: { id: true, favorite: true },
  });

  // Toggle each
  let updated = 0;
  for (const entry of entries) {
    await prisma.passwordEntry.update({
      where: { id: entry.id },
      data: { favorite: !entry.favorite },
    });
    updated++;
  }

  return updated;
}
