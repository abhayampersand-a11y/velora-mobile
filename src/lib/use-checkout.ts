import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { HttpTypes } from "@medusajs/types"

import { sdk } from "@/lib/medusa"
import { getStoredCart, removeStoredCart } from "@/lib/storage"
import { DEFAULT_CART_FIELDS } from "@/lib/use-cart"

const cartKey = ["cart"]

export type CheckoutAddress = {
  first_name: string
  last_name: string
  address_1: string
  address_2?: string
  postal_code: string
  city: string
  country_code: string
  province?: string
  phone?: string
}

export const useSetCartAddresses = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      email,
      shipping_address,
    }: {
      email: string
      shipping_address: CheckoutAddress
    }) => {
      const cartId = getStoredCart()
      if (!cartId) throw new Error("No cart found")

      const { cart } = await sdk.store.cart.update(
        cartId,
        {
          shipping_address,
          // Billing mirrors shipping on mobile — same default as the web form.
          billing_address: shipping_address,
          email,
        },
        { fields: DEFAULT_CART_FIELDS },
      )
      return cart
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: cartKey })
    },
  })
}

export const useShippingOptions = ({ cart_id }: { cart_id?: string }) => {
  return useQuery({
    queryKey: ["shipping-options", cart_id],
    queryFn: async () => {
      const { shipping_options } = await sdk.store.fulfillment.listCartOptions({
        cart_id: cart_id!,
      })
      return shipping_options
    },
    enabled: !!cart_id,
    staleTime: 0,
  })
}

export const useSetCartShippingMethod = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      shipping_option_id,
    }: {
      shipping_option_id: string
    }) => {
      const cartId = getStoredCart()
      if (!cartId) throw new Error("No cart found")
      const { cart } = await sdk.store.cart.addShippingMethod(cartId, {
        option_id: shipping_option_id,
      })
      return cart
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: cartKey })
    },
  })
}

export const usePaymentProviders = ({ region_id }: { region_id?: string }) => {
  return useQuery({
    queryKey: ["payment-providers", region_id],
    queryFn: async () => {
      const { payment_providers } = await sdk.store.payment.listPaymentProviders(
        { region_id: region_id! },
      )
      return payment_providers
    },
    enabled: !!region_id,
    staleTime: 0,
  })
}

export const useInitiatePaymentSession = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ provider_id }: { provider_id: string }) => {
      const cartId = getStoredCart()
      if (!cartId) throw new Error("No cart found")

      const { cart } = await sdk.store.cart.retrieve(cartId, {
        fields: DEFAULT_CART_FIELDS,
      })
      if (!cart) throw new Error("Cart not found")

      const { payment_collection } =
        await sdk.store.payment.initiatePaymentSession(cart, { provider_id })
      return payment_collection
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: cartKey })
    },
  })
}

/** Adds/removes the flat ₹50 Cash-on-Delivery fee. */
export const useApplyCodFee = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ enabled }: { enabled: boolean }) => {
      const cartId = getStoredCart()
      if (!cartId) throw new Error("No cart found")
      await sdk.client.fetch(`/store/carts/${cartId}/cod-fee`, {
        method: "POST",
        body: { enabled },
      })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: cartKey })
    },
  })
}

export const useCompleteCartOrder = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const cartId = getStoredCart()
      if (!cartId) throw new Error("No cart found")

      const cartRes = await sdk.store.cart.complete(cartId, {})

      if (cartRes.type !== "order") {
        throw new Error("Order creation failed")
      }

      removeStoredCart()
      return cartRes.order as HttpTypes.StoreOrder
    },
    onSuccess: () => {
      queryClient.setQueryData(cartKey, null)
      queryClient.invalidateQueries({ queryKey: cartKey })
      queryClient.invalidateQueries({ queryKey: ["customer", "orders"] })
      queryClient.removeQueries({ queryKey: ["shipping-options"] })
      queryClient.removeQueries({ queryKey: ["payment-providers"] })
    },
  })
}
