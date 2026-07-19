export default () => ({
  env: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  // Comma-separated list of allowed origins in production (e.g. "https://example.com"). Left
  // unset in dev so the API stays open to any localhost port the frontend happens to run on.
  corsOrigin: process.env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()),
  database: {
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME ?? 'avtoschoole',
    password: process.env.DB_PASSWORD ?? 'avtoschoole',
    name: process.env.DB_NAME ?? 'avtoschoole',
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'change-me-access-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'change-me-refresh-secret',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '30d',
  },
});
