import { json } from "@sveltejs/kit"

import * as s from "@/lib/db/schema"
import { handleApiError, requireApiAuth } from "@/lib/server/api"
import { db } from "@/lib/server/db"
import { desc } from "drizzle-orm"

import type { RequestHandler } from "./$types"

/**
 * GET /api/app/version/latest
 * @returns The latest app version from the database
 */
export const GET: RequestHandler = async ({ request, url, locals }) => {
  const TAG = "GET /api/app/version/latest"
  console.time(TAG)

  try {
    const { user, apiSupabase } = await requireApiAuth(request, locals.supabase)

    const [latest] = await db
      .select()
      .from(s.appRelease)
      .orderBy(desc(s.appRelease.buildNumber))
      .limit(1)

    if (!latest) {
      return json({ success: true, data: null })
    }

    console.log(
      `Found latest app version (${latest.id}) ${latest.versionName}-${latest.buildNumber}`
    )

    let fileSizeMb = 0
    if (latest.fileSizeBytes) {
      fileSizeMb = latest.fileSizeBytes / 1024 / 1024
    }

    return json({
      success: true,
      data: {
        versionName: latest.versionName,
        buildNumber: latest.buildNumber,
        releaseNotes: latest.releaseNotes,
        isMandatory: latest.isMandatory,
        // TODO: Avoid Breaking change for old client versions. Remove this in next update.
        // 1 month expiry URL of prod apk
        // FIXME: Set the actual new version apk download url here (supabase.co prod url)
        downloadUrl:
          "https://jxohgigcnnubddmzvske.supabase.co/storage/v1/object/sign/apk_releases/0.4.0-7/freyza-employee-app-v0.4.0-pre-7.apk?token=eyJraWQiOiIzYjMwOWRhMS1kZTJjLTRiNTMtOTg1Zi05YzFmYjUxYTgzNmIiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJhcGtfcmVsZWFzZXMvMC40LjAtNy9mcmV5emEtZW1wbG95ZWUtYXBwLXYwLjQuMC1wcmUtNy5hcGsiLCJzY29wZSI6ImRvd25sb2FkIiwiaWF0IjoxNzk3MzUwNDE4LCJleHAiOjE3OTc5NTUyMTh9.Tg0TTl7wuwd_y1Y3KfXC4aW4IJRM4VQ2H_iho6_J934",
        fileSizeMb
      }
    })
  } catch (e) {
    throw handleApiError(e)
  } finally {
    console.timeEnd(TAG)
  }
}
