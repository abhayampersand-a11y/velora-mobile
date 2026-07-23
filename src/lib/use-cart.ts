import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { HttpTypes } from "@medusajs/types"

import { sdk } from "@/lib/medusa"
import { getStoredCart, removeStoredCart, setStoredCart } from "@/lib/storage"

// `*region` is required: the checkout payment step gates its provider query on
// `cart.region.id`, and prices are formatted from `cart.region.currency_code`.
export const DEFAULT_CART_FIELDS =
  "+items.total, shipping_methods.name, *region, *payment_collection.payment_sessions"

const cartKey = ["cart"]

export const useCart = () => {
  return useQuery({
    queryKey: cartKey,
    queryFn: async () => {
      const id = getStoredCart()
      if (!id) return null
      try {
        const { cart } = await sdk.store.cart.retrieve(id, {
          fields: DEFAULT_CART_FIELDS,
        })
        return cart
      } catch {
        // Cart was completed/expired on the server — forget it.
        removeStoredCart()
        return null
      }
    },
    staleTime: 0,
  })
}

export const useAddToCart = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      variant_id,
      quantity,
      country_code,
    }: {
      variant_id: string
      quantity: number
      country_code: string
    }) => {
      let cartId = getStoredCart()

      if (!cartId) {
        const { regions } = await sdk.store.region.list({})
        const region =
          regions.find((r) =>
            r.countries?.some((c) => c.iso_2 === country_code.toLowerCase()),
          ) ?? regions[0]
        if (!region) throw new Error("No region configured")
        const { cart } = await sdk.store.cart.create(
          { region_id: region.id },
          { fields: DEFAULT_CART_FIELDS },
        )
        setStoredCart(cart.id)
        cartId = cart.id
      }

      const response = await sdk.store.cart.createLineItem(
        cartId,
        { variant_id, quantity },
        { fields: DEFAULT_CART_FIELDS },
      )
      return response.cart
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(cartKey, cart)
      queryClient.invalidateQueries({ queryKey: cartKey })
    },
  })
}

export const useUpdateLineItem = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      line_id,
      quantity,
    }: {
      line_id: string
      quantity: number
    }) => {
      const cartId = getStoredCart()
      if (!cartId) throw new Error("No cart found")
      const { cart } = await sdk.store.cart.updateLineItem(
        cartId,
        line_id,
        { quantity },
        { fields: DEFAULT_CART_FIELDS },
      )
      return cart
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(cartKey, cart)
    },
  })
}

export const useDeleteLineItem = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ line_id }: { line_id: string }) => {
      const cartId = getStoredCart()
      if (!cartId) throw new Error("No cart found")
      await sdk.store.cart.deleteLineItem(cartId, line_id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKey })
    },
  })
}

export const useApplyPromoCode = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ code }: { code: string }) => {
      const cartId = getStoredCart()
      if (!cartId) throw new Error("No cart found")
      const { cart } = await sdk.client.fetch<{ cart: HttpTypes.StoreCart }>(
        `/store/carts/${cartId}/promotions`,
        { method: "POST", body: { promo_codes: [code] } },
      )
      return cart
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKey })
    },
  })
}

export const useRemovePromoCode = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ code }: { code: string }) => {
      const cartId = getStoredCart()
      if (!cartId) throw new Error("No cart found")
      const { cart } = await sdk.client.fetch<{ cart: HttpTypes.StoreCart }>(
        `/store/carts/${cartId}/promotions`,
        { method: "DELETE", body: { promo_codes: [code] } },
      )
      return cart
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKey })
    },
  })
}
