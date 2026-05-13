/**
 * Service Worker registration for PWA / offline support
 */

export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        console.log("SW registered: ", registration);
      })
      .catch((error) => {
        console.log("SW registration failed: ", error);
      });
  });
}

export async function getOfflineVault(): Promise<any[]> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return [];

  try {
    const localForage = await import("localforage");
    const store = localForage.createInstance({ name: "passwordVault" });
    const entries = await store.getItem("offlineVault");
    return (entries as any[]) || [];
  } catch {
    return [];
  }
}

export async function saveOfflineVault(entries: any[]): Promise<void> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return;

  try {
    const localForage = await import("localforage");
    const store = localForage.createInstance({ name: "passwordVault" });
    await store.setItem("offlineVault", entries);
  } catch (err) {
    console.error("Failed to save offline vault:", err);
  }
}

export async function syncOfflineVault(): Promise<void> {
  const offline = await getOfflineVault();
  // In a real app, you'd sync with the server here
  console.log("Syncing offline vault...", offline.length, "entries");
}
