# Launch notifications — sources

All fetched 2026-12-09. "Unconfirmed" marks a detail the page didn't state; `vendor-setup.md`
asks for a check on first use wherever one of those matters.

## Discord

| Fact used | Source |
| --------- | ------ |
| Execute Webhook body (`content` ≤ 2000, `allowed_mentions`, `flags`), `?wait=true` reports failures | https://docs.discord.com/developers/resources/webhook |
| `SUPPRESS_EMBEDS` flag (`1 << 2`), message limits | https://docs.discord.com/developers/resources/message |
| 429 body `retry_after` (seconds), `Retry-After` header; 401/403/429 count toward the invalid-request ban, so a 4xx isn't retried | https://docs.discord.com/developers/topics/rate-limits |
| `/github` endpoint renders `issues`, `issue_comment`, `discussion`, `discussion_comment`, `pull_request` (+ reviews), `release`, `fork`, `watch`, `push`, `create`, `delete`, `member`, `public`, `check_run`, `check_suite`, `commit_comment`; not `star`, `sponsorship`, `dependabot_alert`, `repository_advisory`, `workflow_run` | https://docs.discord.com/developers/resources/webhook |
| Channel notification overrides (All / Only @mentions / Nothing) on mobile; webhook posts push like any message | https://support.discord.com/hc/en-us/articles/215253258-Notifications-Settings-101, https://support.discord.com/hc/en-us/articles/218892547--Mobile-Notifications-Settings-101 |
| Community mode requirements | https://support.discord.com/hc/en-us/articles/360047132851-Enabling-Your-Community-Server |
| Announcement channels: Follow, manual Publish, 10 publishes/hour | https://support.discord.com/hc/en-us/articles/360032008192-Announcement-Channel-FAQ |
| Onboarding / Channels & Roles (for the public opening) | https://support.discord.com/hc/en-us/articles/11074987197975-Community-Onboarding-FAQ |
| Category permission sync, Administrator bypasses overwrites | https://support.discord.com/hc/en-us/articles/206029707-Setting-Up-Permissions-FAQ, https://support.discord.com/hc/en-us/articles/115001580171-Channel-Categories-101, https://docs.discord.com/developers/topics/permissions |
| Linked Roles need an OAuth2 app, `role_connections.write`, a verification URL | https://docs.discord.com/developers/tutorials/configuring-app-metadata-for-linked-roles, https://docs.discord.com/developers/resources/application-role-connection-metadata |
| OSS servers publish no channel lists; Payload and Supabase opened public servers (layout follows Discord's guidance) | https://payloadcms.com/posts/blog/announcing-public-discord-server, https://github.com/orgs/supabase/discussions/2316 |

## GitHub

| Fact used | Source |
| --------- | ------ |
| Repo webhooks (admin) vs org webhooks (owner); Sponsors webhooks are a separate type on the sponsored account | https://docs.github.com/en/webhooks/types-of-webhooks, https://docs.github.com/en/sponsors/integrating-with-github-sponsors/configuring-webhooks-for-events-in-your-sponsored-account |
| `watch` fires on starring; `discussion`/`discussion_comment` are public preview | https://docs.github.com/en/webhooks/webhook-events-and-payloads |
| Dependabot alert emails, failed-workflow emails, GitHub Mobile push options | https://docs.github.com/en/subscriptions-and-notifications/get-started/configuring-notifications, https://docs.github.com/en/get-started/using-github/github-mobile |
| Sponsors and private-vulnerability-report email senders and subjects | unconfirmed |

## Monitoring and hosting

| Fact used | Source |
| --------- | ------ |
| UptimeRobot Discord integration on every plan, Free included | https://uptimerobot.com/integrations/discord-integration/ |
| Pausing a monitor doesn't alert; use Test notification | https://help.uptimerobot.com/en/articles/11602913-how-to-test-notifications-in-uptimerobot-quick-guide |
| Vercel notification channels (web, email, push, SMS for spend); no Discord/Slack channel; Account Webhooks (`deployment.error`) on Pro | https://vercel.com/docs/notifications, https://vercel.com/docs/webhooks |
| Convex exception reporting is Pro-only | https://docs.convex.dev/production/integrations/exception-reporting |
| Convex log streams need Pro | https://docs.convex.dev/production/log-streams |
| Convex spending-limit warning and disable thresholds | https://docs.convex.dev/dashboard/teams/teams |

## Payments and email

| Fact used | Source |
| --------- | ------ |
| Paddle seller alerts: Notifications → email destination | https://www.paddle.com/help/sell/set-up-subscriptions/subscribing-to-seller-alerts-via-emailwebhook |
| Paddle sandbox emails only reach the account's main address; dashboards `sandbox-vendors.paddle.com` / `vendors.paddle.com` | https://developer.paddle.com/sdks/sandbox |
| Paddle transaction page path `/transactions-v2/<txn_id>` | unconfirmed; production test row 1 clicks it |
| Buy Me a Coffee webhooks exist (not used) | https://help.buymeacoffee.com/en/articles/15743173-how-to-setup-and-use-buy-me-a-coffee-webhooks |
| npm publish emails can't be disabled | https://github.com/npm/feedback/discussions/424 (npm staff, secondary) |
| Gmail on iPhone: per-account levels only (All / Primary / High priority / None), no per-label push | https://support.google.com/mail/answer/1075549?co=GENIE.Platform%3DiOS |
| Gmail filters and search operators | https://support.google.com/mail/answer/6579, https://support.google.com/mail/answer/7190 |
