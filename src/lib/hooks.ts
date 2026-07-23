import { useInfiniteQuery, useQuery } from "@tanstack/react-query"
import type { HttpTypes } from "@medusajs/types"

import { sdk } from "@/lib/medusa"

export const useRegions = () => {
  return useQuery({
    queryKey: ["regions"],
    queryFn: async () => {
      const { regions } = await sdk.store.region.list()
      return regions
    },
    staleTime: 5 * 60 * 1000,
  })
}

/** First region drives pricing/cart, mirroring the web app's default. */
export const useRegion = () => {
  const { data: regions, ...rest } = useRegions()
  const region = regions?.[0]
  const country_code = region?.countries?.[0]?.iso_2 ?? "in"
  return { region, country_code, ...rest }
}

const LIST_FIELDS =
  "id,title,handle,thumbnail,*images,*variants,*variants.calculated_price"

export const useProducts = ({
  region_id,
  limit = 12,
  q,
  category_id,
  collection_id,
  order,
}: {
  region_id?: string
  limit?: number
  q?: string
  category_id?: string
  collection_id?: string
  order?: string
}) => {
  return useInfiniteQuery({
    queryKey: ["products", region_id, limit, q, category_id, collection_id, order],
    queryFn: async ({ pageParam }) => {
      const offset = (pageParam - 1) * limit
      const response = await sdk.store.product.list({
        limit,
        offset,
        region_id,
        fields: LIST_FIELDS,
        ...(q ? { q } : {}),
        ...(category_id ? { category_id } : {}),
        ...(collection_id ? { collection_id } : {}),
        ...(order ? { order } : {}),
      } as HttpTypes.StoreProductListParams)

      return {
        products: response.products,
        count: response.count,
        next_page: offset + limit < response.count ? pageParam + 1 : null,
      }
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.next_page,
    enabled: !!region_id,
  })
}

export const useProduct = ({
  handle,
  region_id,
}: {
  handle?: string
  region_id?: string
}) => {
  return useQuery({
    queryKey: ["product", handle, region_id],
    queryFn: async () => {
      const { products } = await sdk.store.product.list({
        handle,
        region_id,
        fields:
          "*variants, *variants.calculated_price, +variants.inventory_quantity, +variants.manage_inventory, +variants.allow_backorder, *variants.options, *images, *options, *options.values, *collection, *tags, +description, +metadata",
      } as HttpTypes.StoreProductListParams)

      if (!products || products.length === 0) {
        throw new Error(`Product not found`)
      }
      return products[0]
    },
    enabled: !!handle && !!region_id,
  })
}

export const useCategories = () => {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { product_categories } = await sdk.store.category.list({
        fields: "id,name,handle,description",
        limit: 100,
      })
      return product_categories
    },
    staleTime: 5 * 60 * 1000,
  })
}

export const useCollections = () => {
  return useQuery({
    queryKey: ["collections"],
    queryFn: async () => {
      const { collections } = await sdk.store.collection.list({
        fields: "id,title,handle",
        limit: 100,
      })
      return collections
    },
    staleTime: 5 * 60 * 1000,
  })
}
