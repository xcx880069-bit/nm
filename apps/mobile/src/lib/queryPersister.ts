import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";

export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "@hoxbox_query_cache",
  throttleTime: 1000,
  serialize: JSON.stringify,
  deserialize: JSON.parse,
});
