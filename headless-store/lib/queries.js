import { handles } from './catalog.mjs';

export const getPakstyleCatalog = `
  query getPakstyleCatalog @inContext(country: US) {
    ${handles.map((handle, index) => `
      p${index}: product(handle: "${handle}") {
        id handle availableForSale
        variants(first: 20) { edges { node {
          id sku availableForSale currentlyNotInStock
          selectedOptions { name value } price { amount currencyCode }
        } } }
      }`).join('\n')}
  }
`;

const productFields = `
  fragment ProductFields on Product {
    id
    title
    handle
    description
    descriptionHtml
    availableForSale
    priceRange { minVariantPrice { amount currencyCode } }
    images(first: 10) { edges { node { url altText } } }
    variants(first: 20) {
      edges {
        node {
          id title sku availableForSale
          selectedOptions { name value }
          price { amount currencyCode }
        }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

const productConnection = `
  edges { node { ...ProductFields } }
  pageInfo { hasNextPage endCursor }
`;

export const getProducts = `
  query getProducts($first: Int!, $after: String) {
    products(first: $first, after: $after) { ${productConnection} }
  }
  ${productFields}
`;

export const getProductByHandle = `
  query getProductByHandle($handle: String!) {
    product(handle: $handle) { ...ProductFields }
  }
  ${productFields}
`;

export const getVariant = `
  query getVariant($id: ID!) {
    node(id: $id) { ... on ProductVariant { id availableForSale } }
  }
`;

const collectionFields = `
  id title handle description
  image { url altText }
`;

export const getCollections = `
  query getCollections($first: Int!, $after: String) {
    collections(first: $first, after: $after) {
      edges { node { ${collectionFields} } }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

export const getCollectionByHandle = `
  query getCollectionByHandle($handle: String!, $first: Int!, $after: String) {
    collection(handle: $handle) {
      ${collectionFields}
      products(first: $first, after: $after) { ${productConnection} }
    }
  }
  ${productFields}
`;

export const searchProducts = `
  query searchProducts($query: String!, $first: Int!, $after: String) {
    products(query: $query, first: $first, after: $after) { ${productConnection} }
  }
  ${productFields}
`;

const cartFields = (pagination = '') => `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    cost { subtotalAmount { amount currencyCode } }
    lines(first: 250${pagination}) {
      edges {
        node {
          id quantity
          merchandise { ... on ProductVariant { id title product { title handle } } }
        }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

const result = `
  cart { ...CartFields }
  userErrors { field code message }
`;

export const getCart = `
  query getCart($id: ID!, $after: String) {
    cart(id: $id) { ...CartFields }
  }
  ${cartFields(', after: $after')}
`;

export const createCart = `
  mutation createCart($input: CartInput!) {
    cartCreate(input: $input) { ${result} }
  }
  ${cartFields()}
`;

export const addCartLines = `
  mutation addCartLines($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) { ${result} }
  }
  ${cartFields()}
`;

export const updateCartLines = `
  mutation updateCartLines($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) { ${result} }
  }
  ${cartFields()}
`;

export const removeCartLines = `
  mutation removeCartLines($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { ${result} }
  }
  ${cartFields()}
`;
