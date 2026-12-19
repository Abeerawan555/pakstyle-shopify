module.exports = {
  dashboard: `
    query Dashboard {
      shop { name myshopifyDomain }
      productsCount { count }
      currentAppInstallation { accessScopes { handle } }
    }
  `,
  orders: `query OrderCount { ordersCount { count } }`,
  stock: `
    query Stock($first: Int!) {
      products(first: $first) {
        nodes { id title variants(first: 10) { nodes { id inventoryQuantity } } }
      }
    }
  `,
  tag: `
    mutation TagProduct($id: ID!, $tags: [String!]!) {
      tagsAdd(id: $id, tags: $tags) { node { id } userErrors { field message } }
    }
  `,
  discount: `
    mutation CreateDiscount($input: DiscountCodeBasicInput!) {
      discountCodeBasicCreate(basicCodeDiscount: $input) {
        codeDiscountNode { id }
        userErrors { field message }
      }
    }
  `,
};
