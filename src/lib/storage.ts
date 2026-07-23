import AsyncStorage from "@react-native-async-storage/async-storage"

const CART_KEY = "medusa_cart_id"

// AsyncStorage is async, but the data layer (ported from the web app) expects
// synchronous getStoredCart(). We hydrate into memory once at app start —
// the root layout gates rendering on hydrateStorage() resolving.
let cartId: string | null = null
let hydrated = false

export async function hydrateStorage() {
  if (hydrated) return
  cartId = await AsyncStorage.getItem(CART_KEY)
  hydrated = true
}

export function getStoredCart(): string | null {
  return cartId
}

export function setStoredCart(id: string) {
  cartId = id
  AsyncStorage.setItem(CART_KEY, id).catch(() => {})
}

export function removeStoredCart() {
  cartId = null
  AsyncStorage.removeItem(CART_KEY).catch(() => {})
}
