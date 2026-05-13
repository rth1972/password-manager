import type { PasswordEntry } from "./generated/prisma";
import { prisma } from "./prisma";
import { encrypt, decrypt, isEncrypted } from "./encryption";

export type { PasswordEntry };

export type Category = "All" | "Social" | "Work" | "Finance" | "Shopping" | "Other";

// Encrypt sensitive fields before writing, decrypt after reading
function encryptEntry(data: { password: string; username: string; notes?: string | null }) {
  return {
    password: encrypt(data.password),
    username: encrypt(data.username),
    notes:    data.notes ? encrypt(data.notes) : "",
  };
}

function decryptEntry(entry: PasswordEntry): PasswordEntry {
  return {
    ...entry,
    password: isEncrypted(entry.password) ? decrypt(entry.password) : entry.password,
    username: isEncrypted(entry.username) ? decrypt(entry.username) : entry.username,
    notes:    entry.notes && isEncrypted(entry.notes) ? decrypt(entry.notes) : (entry.notes ?? ""),
  };
}

export async function getAllPasswords(userId: string, filters?: {
  favoritesOnly?: boolean;
  category?: string;
  search?: string;
}): Promise<PasswordEntry[]> {
  const where: any = { userId };
  
  if (filters?.favoritesOnly) where.favorite = true;
  if (filters?.category && filters.category !== "All") where.category = filters.category;
  if (filters?.search) {
    where.OR = [
      { title: { contains: filters.search, mode: "insensitive" } },
      { username: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.passwordEntry.findMany({
    where,
    orderBy: [
      { favorite: "desc" },
      { lastUsed: "desc" },
      { createdAt: "desc" },
    ],
  });
  return rows.map(decryptEntry);
}

export async function getPasswordById(id: string, userId: string): Promise<PasswordEntry | null> {
  const row = await prisma.passwordEntry.findFirst({ where: { id, userId } });
  return row ? decryptEntry(row) : null;
}

export async function createPassword(userId: string, data: {
  title: string;
  username: string;
  password: string;
  url?: string;
  notes?: string;
  category: string;
}): Promise<PasswordEntry> {
  const encrypted = encryptEntry(data);
  const row = await prisma.passwordEntry.create({
    data: {
      title:    data.title,
      url:      data.url ?? "",
      category: data.category,
      userId,
      ...encrypted,
    },
  });
  return decryptEntry(row);
}

export async function updatePassword(
  id: string,
  userId: string,
  data: Partial<{
    title: string;
    username: string;
    password: string;
    url: string;
    notes: string;
    category: string;
    favorite: boolean;
  }>
): Promise<PasswordEntry | null> {
  try {
    // Only re-encrypt fields that are actually being updated
    const encryptedFields: Partial<{ password: string; username: string; notes: string }> = {};
    if (data.password !== undefined) encryptedFields.password = encrypt(data.password!);
    if (data.username !== undefined) encryptedFields.username = encrypt(data.username!);
    if (data.notes    !== undefined) encryptedFields.notes    = data.notes ? encrypt(data.notes) : "";
    
    const row = await prisma.passwordEntry.update({
      where: { id, userId },
      data:  { ...data, ...encryptedFields },
    });
    return decryptEntry(row);
  } catch {
    return null;
  }
}

export async function toggleFavorite(id: string, userId: string): Promise<PasswordEntry | null> {
  const entry = await prisma.passwordEntry.findFirst({ where: { id, userId } });
  if (!entry) return null;
  
  const row = await prisma.passwordEntry.update({
    where: { id, userId },
    data: { favorite: !entry.favorite },
  });
  return decryptEntry(row);
}

export async function updateLastUsed(id: string, userId: string): Promise<void> {
  await prisma.passwordEntry.update({
    where: { id, userId },
    data: { lastUsed: new Date() },
  }).catch(() => {}); // Ignore errors
}

export async function deletePassword(id: string, userId: string): Promise<boolean> {
  try {
    await prisma.passwordEntry.delete({ where: { id, userId } });
    return true;
  } catch {
    return false;
  }
}
