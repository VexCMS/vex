/**
 * Builds an absolute link into www's admin panel, for a collection's list or
 * one of its documents, from the deployment's `SITE_URL`.
 *
 * @param props.collection - The collection slug.
 * @param props.id - A document ID; omit for the list.
 * @returns The URL, or `null` when `SITE_URL` is unset.
 */
export function adminUrl(props: { collection: string; id?: string }): null | string {
  const siteUrl = process.env.SITE_URL
  if (!siteUrl) {
    return null
  }
  const path = props.id ? `/admin/collections/${props.collection}/${props.id}` : `/admin/collections/${props.collection}`
  return new URL(path, siteUrl).toString()
}
