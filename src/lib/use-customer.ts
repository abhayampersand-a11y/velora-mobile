import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { HttpTypes } from "@medusajs/types"

import { MEDUSA_BACKEND_URL, MEDUSA_PUBLISHABLE_KEY, sdk } from "@/lib/medusa"
import { getStoredCart } from "@/lib/storage"

const customerKey = ["customer"]
const ordersKey = ["customer", "orders"]

/**
 * Hands the open cart to the customer who just signed in — a cart started while
 * signed out belongs to a guest, and completing it files the order where the
 * customer's account can never see it. (Ported from the web app.)
 */
async function associateCart(
  email?: string | null,
  headers?: Record<string, string>,
) {
  const cartId = getStoredCart()
  if (!cartId) return

  try {
    await sdk.store.cart.transferCart(cartId, {}, headers)
    if (email) {
      await sdk.store.cart.update(cartId, { email }, {}, headers)
    }
  } catch {
    // A cart that's already completed or gone shouldn't block signing in.
  }
}

export function useCustomer() {
  return useQuery({
    queryKey: customerKey,
    queryFn: async () => {
      try {
        const { customer } = await sdk.store.customer.retrieve()
        return customer
      } catch {
        return null
      }
    },
    retry: false,
  })
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (details: {
      first_name?: string
      last_name?: string
      phone?: string
    }) => {
      const { customer } = await sdk.store.customer.update(details)
      return customer
    },
    onSuccess: (customer) => {
      queryClient.setQueryData(customerKey, customer)
    },
  })
}

/**
 * Requests an OTP for a mobile number. In dev the backend echoes the code back
 * so the flow is testable without an SMS gateway.
 */
export function useSendOtp() {
  return useMutation({
    mutationFn: async ({ phone, email }: { phone: string; email?: string }) => {
      const res = await fetch(`${MEDUSA_BACKEND_URL}/store/otp/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-publishable-api-key": MEDUSA_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ phone, email }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || "Couldn't send the code. Try again.")
      }
      return data as { phone: string; dev_otp?: string }
    },
  })
}

export type VerifyOtpResult = {
  customer: HttpTypes.StoreCustomer | null
  needsProfile: boolean
  knownEmail: string | null
  token: string
}

export function useVerifyOtp() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      phone,
      otp,
    }: {
      phone: string
      otp: string
    }): Promise<VerifyOtpResult> => {
      const token = await sdk.auth.login("customer", "otp", { phone, otp })

      if (typeof token !== "string") {
        throw new Error("Unexpected authentication response")
      }

      const authHeader = { Authorization: `Bearer ${token}` }

      // An existing account signs in directly; a first-time phone has a valid
      // token but no customer record yet.
      try {
        const { customer } = await sdk.store.customer.retrieve({}, authHeader)
        await associateCart(customer.email, authHeader)
        return { customer, needsProfile: false, knownEmail: null, token }
      } catch {
        let knownEmail: string | null = null
        try {
          const { email } = await sdk.client.fetch<{ email: string | null }>(
            "/store/auth-identity/me",
            { headers: authHeader },
          )
          knownEmail = email
        } catch {
          // Prefill is best-effort.
        }
        return { customer: null, needsProfile: true, knownEmail, token }
      }
    },
    onSuccess: (result) => {
      if (result.customer) {
        queryClient.setQueryData(customerKey, result.customer)
        queryClient.invalidateQueries({ queryKey: ordersKey })
      }
    },
  })
}

/**
 * Finishes a first-time OTP sign-in: creates the customer record, then
 * refreshes the token so it's bound to the new customer.
 */
export function useCompleteProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      email,
      first_name,
      last_name,
      phone,
      token,
    }: {
      email: string
      first_name: string
      last_name?: string
      phone?: string
      token: string
    }) => {
      const { customer } = await sdk.store.customer.create(
        { email, first_name, last_name, phone },
        {},
        { Authorization: `Bearer ${token}` },
      )
      await sdk.auth.refresh()
      await associateCart(customer.email)
      return customer
    },
    onSuccess: (customer) => {
      queryClient.setQueryData(customerKey, customer)
      queryClient.invalidateQueries({ queryKey: ordersKey })
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      await sdk.auth.logout()
    },
    onSuccess: () => {
      queryClient.setQueryData(customerKey, null)
      queryClient.invalidateQueries({ queryKey: ordersKey })
    },
  })
}

// ============ ORDERS ============

export function useCustomerOrders({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ordersKey,
    queryFn: async () => {
      const { orders } = await sdk.store.order.list({
        limit: 50,
        order: "-created_at",
      } as HttpTypes.StoreOrderFilters)
      return orders
    },
    enabled,
    retry: false,
  })
}

export function useOrder({ id }: { id?: string }) {
  return useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const { order } = await sdk.store.order.retrieve(id!, {
        fields:
          "*items, +items.total, *shipping_address, *billing_address, *shipping_methods, *payment_collections",
      })
      return order
    },
    enabled: !!id,
  })
}

// ============ ADDRESSES ============

export function useCustomerAddresses({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ["customer", "addresses"],
    queryFn: async () => {
      const { addresses } = await sdk.store.customer.listAddress()
      return addresses
    },
    enabled,
    retry: false,
  })
}

export function useAddAddress() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (address: HttpTypes.StoreCreateCustomerAddress) => {
      const { customer } = await sdk.store.customer.createAddress(address)
      return customer
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer", "addresses"] })
    },
  })
}

export function useDeleteAddress() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      await sdk.store.customer.deleteAddress(id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer", "addresses"] })
    },
  })
}
