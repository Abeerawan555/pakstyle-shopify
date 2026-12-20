const pageInfo = 'pageInfo { hasNextPage endCursor }';
const codeFields = ['Basic', 'Bxgy', 'FreeShipping', 'App'].map(kind =>
  `... on DiscountCode${kind} { title status startsAt endsAt codes(first: 1) { nodes { code } } }`
).join('\n');

module.exports = {
  dashboard: `query Dashboard {
    shop { name currencyCode }
    currentAppInstallation { accessScopes { handle } }
  }`,
  orders: 'query OrderCount { ordersCount { count precision } }',
  products: `query Products($after: String) {
    products(first: 100, after: $after) {
      nodes {
        id title handle productType vendor status tags
        featuredMedia { preview { image { url(transform: {maxWidth: 96}) } } }
      }
      ${pageInfo}
    }
  }`,
  stock: `query Stock($after: String, $inventory: Boolean!) {
    productVariants(first: 100, after: $after) {
      nodes {
        id title sku price product { id }
        inventoryQuantity @include(if: $inventory)
        inventoryItem @include(if: $inventory) { tracked }
      }
      ${pageInfo}
    }
  }`,
  tag: `mutation TagProduct($id: ID!, $tags: [String!]!) {
    tagsAdd(id: $id, tags: $tags) { node { id } userErrors { field message } }
  }`,
  untag: `mutation UntagProduct($id: ID!, $tags: [String!]!) {
    tagsRemove(id: $id, tags: $tags) { node { id } userErrors { field message } }
  }`,
  discounts: `query Discounts($after: String) {
    discountNodes(first: 40, after: $after, query: "method:code") {
      nodes { id discount { __typename ${codeFields} } }
      ${pageInfo}
    }
  }`,
  discount: `mutation CreateDiscount($input: DiscountCodeBasicInput!) {
    discountCodeBasicCreate(basicCodeDiscount: $input) {
      codeDiscountNode { id }
      userErrors { field message }
    }
  }`,
};
