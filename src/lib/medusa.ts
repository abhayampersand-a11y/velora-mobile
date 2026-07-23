import AsyncStorage from "@react-native-async-storage/async-storage"
import Medusa from "@medusajs/js-sdk"

export const MEDUSA_BACKEND_URL =
  process.env.EXPO_PUBLIC_MEDUSA_BACKEND_URL ?? ""

export const MEDUSA_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? ""

export const sdk = new Medusa({
  baseUrl: MEDUSA_BACKEND_URL,
  publishableKey: MEDUSA_PUBLISHABLE_KEY,
  auth: {
    type: "jwt",
    jwtTokenStorageKey: "medusa_auth_token",
    // React Native has no localStorage — AsyncStorage satisfies the SDK's
    // CustomStorage interface (async getItem/setItem/removeItem).
    jwtTokenStorageMethod: "custom",
    storage: AsyncStorage,
  },
})
