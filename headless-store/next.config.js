if (Object.keys(process.env).some(name =>
  /^NEXT_PUBLIC_.*(SHOPIFY.*(?:TOKEN|SECRET|PASSWORD)|ADMIN.*(?:TOKEN|PASSWORD|SECRET))/.test(name) && process.env[name]
)) {
  throw new Error('Remove public Shopify or Admin credentials. Use the server-only settings in .env.example.');
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp']
  }
};

module.exports = nextConfig;
