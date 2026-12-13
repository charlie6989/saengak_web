/**
 * 商品列表查詢的共用定義（2026-12-14 由 shopify.ts 拆出）。
 * 前端（shopify.ts、productListPrefetch.ts）與伺服器 middleware 都用這裡，
 * 伺服器內嵌到 /products HTML 的資料才會與前端自己抓的完全相同。這個檔案不可引用其他模組。
 */

/** 列表頁一次載入的商品數，頁面、預抓與伺服器內嵌必須一致。 */
export const PRODUCT_LIST_FIRST = 100;

/** 伺服器內嵌在 /products HTML 的列表資料（Storefront products.edges 原樣）。 */
export const PRODUCT_LIST_DATA_ID = 'product-list-data';

/** 列表頁的查詢變數；與 getShopifyProducts({ first: PRODUCT_LIST_FIRST, fields: 'list' }) 相同。 */
export const PRODUCT_LIST_VARIABLES = { first: PRODUCT_LIST_FIRST, query: null, sortKey: 'BEST_SELLING', reverse: false } as const;

export function productsQuery(fragment: string): string {
  return `
    query GetProducts($first: Int!, $query: String, $sortKey: ProductSortKeys, $reverse: Boolean) {
      products(first: $first, query: $query, sortKey: $sortKey, reverse: $reverse) {
        edges {
          node {
            ${fragment}
          }
        }
      }
    }
  `;
}

/**
 * 商品列表卡片用的精簡欄位（2026-12-01）。
 *
 * 只取列表、卡片、搜尋評分、分類與尺寸／顏色篩選用得到的欄位：純文字描述（搜尋與卡片第一句）、
 * 價格、前兩張圖（主圖與滑鼠移入圖）、規格的可售狀態與選項。不取 descriptionHtml、SEO、
 * 商品頁的 metafield、商品選項與 20 張圖：27 件商品時回應由解壓 526 KB 降為約一成。
 * 另取 subtitle、promotion_badge 兩個短 metafield（2026-12-05）：首頁「私密保養」卡片要顯示，
 * 首頁兩個商品區因此也能改用這組欄位（見 src/lib/homeProducts.ts）。
 * 用這組欄位得到的 ShopifyProduct，商品頁專用欄位（highlights、sizeChart 等）為空，不可拿去顯示商品頁。
 */
export const LIST_PRODUCT_FRAGMENT = `
  id
  title
  description
  handle
  availableForSale
  productType
  vendor
  tags
  metafields(identifiers: [
    { namespace: "custom", key: "subtitle" },
    { namespace: "custom", key: "promotion_badge" }
  ]) {
    namespace
    key
    value
    type
  }
  priceRange {
    minVariantPrice {
      amount
      currencyCode
    }
  }
  compareAtPriceRange {
    minVariantPrice {
      amount
      currencyCode
    }
  }
  images(first: 2) {
    edges {
      node {
        url
        altText
      }
    }
  }
  variants(first: 50) {
    edges {
      node {
        id
        title
        availableForSale
        quantityAvailable
        price {
          amount
          currencyCode
        }
        compareAtPrice {
          amount
          currencyCode
        }
        selectedOptions {
          name
          value
        }
      }
    }
  }
`;
