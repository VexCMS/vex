import { cronJobs } from "convex/server"

import { internal } from "./_generated/api"

const crons = cronJobs()

crons.hourly("purge expired anonymous users", { minuteUTC: 17 }, internal.auth.anonymousUsers.purgeExpired)

crons.daily("daily digest", { hourUTC: 16, minuteUTC: 0 }, internal.notify.digest.postDigest, { period: "day" })

crons.weekly("weekly digest", { dayOfWeek: "sunday", hourUTC: 16, minuteUTC: 5 }, internal.notify.digest.postDigest, { period: "week" })

export default crons
