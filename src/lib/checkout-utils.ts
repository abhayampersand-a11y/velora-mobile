import type { HttpTypes } from "@medusajs/types"

export const isManual = (providerId?: string) => {
  return providerId?.startsWith("pp_system_default") || providerId === "manual"
}

/** Razorpay online gateway (UPI / cards / netbanking). */
export const isRazorpay = (providerId?: string) => {
  return providerId?.startsWith("pp_razorpay_") || providerId === "razorpay"
}

/** Cash on Delivery, served by the backend's own `cod-payment` module. */
export const isCod = (providerId?: string) => {
  return providerId?.startsWith("pp_cod_") || providerId === "cod"
}

export const getActivePaymentSession = (
  cart: HttpTypes.StoreCart,
): HttpTypes.StorePaymentSession | undefined => {
  return cart.payment_collection?.payment_sessions?.find(
    (paymentSession) => paymentSession.status === "pending",
  )
}

export type RazorpaySessionData = {
  razorpay_order_id?: string
  key_id?: string
  amount?: number
  currency?: string
}
