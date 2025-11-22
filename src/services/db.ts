import { HistoryItem, AvatarItem } from '../types';

const DB_NAME = 'NyxoraDB';
const DB_VERSION = 1;
const STORE_NAME = 'history';

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

          request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result;
                      if (!db.objectStoreNames.contains(STORE_NAME)) {
                              db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                                    }
                                        };

                                            request.onsuccess = (event) => {
                                                  resolve((event.target as IDBOpenDBRequest).result);
                                                      };

                                                          request.onerror = (event) => {
                                                                reject((event.target as IDBOpenDBRequest).error);
                                                                    };
                                                                      });
                                                                      };

                                                                      export const saveToHistoryDB = async (item: HistoryItem): Promise<void> => {
                                                                        const db = await openDB();
                                                                          return new Promise((resolve, reject) => {
                                                                              const transaction = db.transaction([STORE_NAME], 'readwrite');
                                                                                  const store = transaction.objectStore(STORE_NAME);
                                                                                      
                                                                                          // Check count to keep DB performant, though IDB handles a lot.
                                                                                              // We let it grow for "Unlimited" feel, user can manually clear.
                                                                                                  const request = store.add(item);
                                                                                                      request.onsuccess = () => resolve();
                                                                                                          request.onerror = () => reject(request.error);
                                                                                                            });
                                                                                                            };

                                                                                                            export const getHistoryDB = async (): Promise<HistoryItem[]> => {
                                                                                                              const db = await openDB();
                                                                                                                return new Promise((resolve, reject) => {
                                                                                                                    const transaction = db.transaction([STORE_NAME], 'readonly');
                                                                                                                        const store = transaction.objectStore(STORE_NAME);
                                                                                                                            const request = store.getAll();

                                                                                                                                request.onsuccess = () => {
                                                                                                                                      const result = request.result as HistoryItem[];
                                                                                                                                            result.sort((a, b) => b.timestamp - a.timestamp);
                                                                                                                                                  resolve(result);
                                                                                                                                                      };
                                                                                                                                                          request.onerror = () => reject(request.error);
                                                                                                                                                            });
                                                                                                                                                            };

                                                                                                                                                            export const deleteHistoryItem = async (id: string): Promise<void> => {
                                                                                                                                                              const db = await openDB();
                                                                                                                                                                return new Promise((resolve, reject) => {
                                                                                                                                                                    const transaction = db.transaction([STORE_NAME], 'readwrite');
                                                                                                                                                                        const store = transaction.objectStore(STORE_NAME);
                                                                                                                                                                            const request = store.delete(id);
                                                                                                                                                                                
                                                                                                                                                                                    request.onsuccess = () => resolve();
                                                                                                                                                                                        request.onerror = () => reject(request.error);
                                                                                                                                                                                          });
                                                                                                                                                                                          };

                                                                                                                                                                                          export const clearHistoryDB = async (): Promise<void> => {
                                                                                                                                                                                            const db = await openDB();
                                                                                                                                                                                              return new Promise((resolve, reject) => {
                                                                                                                                                                                                  const transaction = db.transaction([STORE_NAME], 'readwrite');
                                                                                                                                                                                                      const store = transaction.objectStore(STORE_NAME);
                                                                                                                                                                                                          const request = store.clear();
                                                                                                                                                                                                              
                                                                                                                                                                                                                  request.onsuccess = () => resolve();
                                                                                                                                                                                                                      request.onerror = () => reject(request.error);
                                                                                                                                                                                                                        });
                                                                                                                                                                                                                        };
                                                                                                                                                                                                                        // --- SECURITY & BACKUP FEATURES ---

                                                                                                                                                                                                                        export interface FullBackup {
                                                                                                                                                                                                                          version: number;
                                                                                                                                                                                                                            timestamp: number;
                                                                                                                                                                                                                              history: HistoryItem[];
                                                                                                                                                                                                                                avatars: AvatarItem[];
                                                                                                                                                                                                                                }

                                                                                                                                                                                                                                export const exportFullBackup = async (): Promise<string> => {
                                                                                                                                                                                                                                  try {
                                                                                                                                                                                                                                      // 1. Get History from IDB
                                                                                                                                                                                                                                          const history = await getHistoryDB();
                                                                                                                                                                                                                                              
                                                                                                                                                                                                                                                  // 2. Get Avatars from LocalStorage
                                                                                                                                                                                                                                                      const avatarsJson = localStorage.getItem('nyxora_avatars');
                                                                                                                                                                                                                                                          const avatars = avatarsJson ? JSON.parse(avatarsJson) : [];

                                                                                                                                                                                                                                                              // 3. Create Backup Object
                                                                                                                                                                                                                                                                  const backup: FullBackup = {
                                                                                                                                                                                                                                                                        version: 1,
                                                                                                                                                                                                                                                                              timestamp: Date.now(),
                                                                                                                                                                                                                                                                                    history,
                                                                                                                                                                                                                                                                                          avatars
                                                                                                                                                                                                                                                                                              };

                                                                                                                                                                                                                                                                                                  return JSON.stringify(backup);
                                                                                                                                                                                                                                                                                                    } catch (e) {
                                                                                                                                                                                                                                                                                                        throw new Error("Failed to create backup");
                                                                                                                                                                                                                                                                                                          }
                                                                                                                                                                                                                                                                                                          };

                                                                                                                                                                                                                                                                                                          export const importFullBackup = async (jsonString: string): Promise<void> => {
                                                                                                                                                                                                                                                                                                            try {
                                                                                                                                                                                                                                                                                                                const backup: FullBackup = JSON.parse(jsonString);
                                                                                                                                                                                                                                                                                                                    
                                                                                                                                                                                                                                                                                                                        if (!backup.history || !Array.isArray(backup.history)) {
                                                                                                                                                                                                                                                                                                                              throw new Error("Invalid backup file format");
                                                                                                                                                                                                                                                                                                                                  }

                                                                                                                                                                                                                                                                                                                                      // 1. Restore Avatars
                                                                                                                                                                                                                                                                                                                                          if (backup.avatars && Array.isArray(backup.avatars)) {
                                                                                                                                                                                                                                                                                                                                                localStorage.setItem('nyxora_avatars', JSON.stringify(backup.avatars));
                                                                                                                                                                                                                                                                                                                                                    }

                                                                                                                                                                                                                                                                                                                                                        // 2. Restore History (Merge strategy: add if not exists, or clear and add all?)
                                                                                                                                                                                                                                                                                                                                                            // Strategy: Clear and Replace to ensure exact state restoration
                                                                                                                                                                                                                                                                                                                                                                await clearHistoryDB();
                                                                                                                                                                                                                                                                                                                                                                    
                                                                                                                                                                                                                                                                                                                                                                        const db = await openDB();
                                                                                                                                                                                                                                                                                                                                                                            const transaction = db.transaction([STORE_NAME], 'readwrite');
                                                                                                                                                                                                                                                                                                                                                                                const store = transaction.objectStore(STORE_NAME);

                                                                                                                                                                                                                                                                                                                                                                                    for (const item of backup.history) {
                                                                                                                                                                                                                                                                                                                                                                                          store.add(item);
                                                                                                                                                                                                                                                                                                                                                                                              }

                                                                                                                                                                                                                                                                                                                                                                                                  return new Promise((resolve, reject) => {
                                                                                                                                                                                                                                                                                                                                                                                                        transaction.oncomplete = () => resolve();
                                                                                                                                                                                                                                                                                                                                                                                                              transaction.onerror = () => reject(transaction.error);
                                                                                                                                                                                                                                                                                                                                                                                                                  });

                                                                                                                                                                                                                                                                                                                                                                                                                    } catch (e) {
                                                                                                                                                                                                                                                                                                                                                                                                                        console.error(e);
                                                                                                                                                                                                                                                                                                                                                                                                                            throw new Error("Failed to restore backup");
                                                                                                                                                                                                                                                                                                                                                                                                                              }
                                                                                                                                                                                                                                                                                                                                                                                                                              };
