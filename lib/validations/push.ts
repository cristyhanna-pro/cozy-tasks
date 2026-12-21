import { z } from "zod";

// Only known browser push services, so the cron never POSTs to arbitrary hosts.
export const pushEndpointSchema = z
  .url({
    protocol: /^https$/,
    hostname: /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w.-]+\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)$/,
  })
  .max(2048);

export const pushSubscriptionSchema = z.object({
  endpoint: pushEndpointSchema,
  keys: z.object({
    p256dh: z.string().min(1).max(512),
    auth: z.string().min(1).max(512),
  }),
});
