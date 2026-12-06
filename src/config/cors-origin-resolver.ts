export function createCorsOriginResolver(allowedOriginsRaw?: string) {
  const allowedOrigins = (allowedOriginsRaw || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

  return (
    origin: string | undefined,
    callback: (error: Error | null, allow?: boolean) => void
  ) => {
    if (!origin) {
      callback(null, true);
      return;
    }

    if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error(`CORS origin not allowed: ${origin}`), false);
  };
}
