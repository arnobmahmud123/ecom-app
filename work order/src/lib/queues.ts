import { Queue } from "bullmq";

import { redis } from "@/lib/redis";

export const notificationQueue = new Queue("notifications", {
  connection: redis
});

export const auditQueue = new Queue("audit-log", {
  connection: redis
});
