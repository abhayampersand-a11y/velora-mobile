import type { HttpTypes } from "@medusajs/types"

type FormatPriceParams = {
  amount: number
  currency_code: string
  minimumFractionDigits?: number
  maximumFractionDigits?: number
  locale?: string
}

export const formatPrice = ({
  amount,
  currency_code,
  minimumFractionDigits,
  maximumFractionDigits,
  locale = "en-US",
}: FormatPriceParams): string => {
  if (!currency_code) return amount.toString()
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency_code,
      minimumFractionDigits,
      maximumFractionDigits,
    }).format(amount)
  } catch {
    return `${amount} ${currency_code.toUpperCase()}`
  }
}

export const getPricePercentageDiff = (
  original: number,
  calculated: number,
): string => {
  const diff = original - calculated
  const decrease = (diff / original) * 100
  return decrease.toFixed()
}

export type VariantPrice = {
  calculated_price_number: number
  calculated_price: string
  original_price_number: number
  original_price: string
  currency_code: string
  price_type: string
  percentage_diff: string
}

export const getPricesForVariant = (
  variant: HttpTypes.StoreProductVariant | null | undefined,
): VariantPrice | null => {
  const priceSet = variant?.calculated_price
  const amount = priceSet?.calculated_amount
  const currency = priceSet?.currency_code

  if (amount == null || !currency) {
    return null
  }

  const original = priceSet?.original_amount ?? amount

  return {
    calculated_price_number: amount,
    calculated_price: formatPrice({ amount, currency_code: currency }),
    original_price_number: original,
    original_price: formatPrice({ amount: original, currency_code: currency }),
    currency_code: currency,
    price_type: priceSet?.calculated_price?.price_list_type ?? "default",
    percentage_diff: getPricePercentageDiff(original, amount),
  }
}

export function getProductPrice({
  product,
  variant_id,
}: {
  product: HttpTypes.StoreProduct
  variant_id?: string
}): {
  cheapestPrice: VariantPrice | null
  variantPrice: VariantPrice | null
} {
  const variants = product.variants ?? []

  const cheapestVariant = variants
    .filter((v) => !!v.calculated_price)
    .sort(
      (a, b) =>
        (a.calculated_price?.calculated_amount ?? 0) -
        (b.calculated_price?.calculated_amount ?? 0),
    )[0]

  const variant = variant_id
    ? variants.find((v) => v.id === variant_id || v.sku === variant_id)
    : undefined

  return {
    cheapestPrice: getPricesForVariant(cheapestVariant),
    variantPrice: getPricesForVariant(variant),
  }
}
