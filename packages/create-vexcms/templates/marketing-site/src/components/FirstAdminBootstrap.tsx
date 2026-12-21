"use client"

import { api } from "@convex/_generated/api"
import { useMutation, useQuery } from "convex/react"
import { useRouter } from "next/navigation"
import { useEffect, useRef } from "react"

import { useSession } from "~/auth/client"

/**
 * Promotes the first signed-in user to admin when no admin exists yet, then
 * redirects to `/admin`. Headless — renders nothing.
 */
export function FirstAdminBootstrap() {
  const { data: session } = useSession()
  const isBootstrapped = useQuery(api.vex.firstUser.isBootstrapped, session?.user ? {} : "skip")
  const promoteFirstAdmin = useMutation(api.vex.firstUser.promoteFirstAdmin)
  const router = useRouter()
  const promotingRef = useRef(false)

  useEffect(() => {
    if (!session?.user || isBootstrapped !== false || promotingRef.current) {return}

    promotingRef.current = true
    promoteFirstAdmin()
      .then((result) => {
        if (result.promoted) {
          router.push("/admin")
        } else {
          promotingRef.current = false
        }
      })
      .catch(() => {
        promotingRef.current = false
      })
  }, [session, isBootstrapped, promoteFirstAdmin, router])

  return null
}
