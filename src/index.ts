import { Plugin } from "@opencode/plugin"
import { PLUGIN_ID } from "./constants"

import { appendFileSync } from "node:fs"

function log(...args: unknown[]) {
    console.log(
        '\nMSG RECEIVED\n'
    )
    console.log(
    args.map(String).join(" ") + "\n"
    )
  appendFileSync(
    "plugin-debug.log",
    args.map(String).join(" ") + "\n"
  )
}

export default Plugin.define({
  id: PLUGIN_ID,
  async setup(ctx) {

    const controller = new AbortController()

    log("PROMPT PROCESSOR Plugin setup started")
    await ctx.storage.set("promptprocessor.version", "0.1.0")


    const activeSessions = new Set<string>()

    // SUSCRIBE TO PROMPT PROESSING STARTED 
    const promptHook = await ctx.session.hook("prompt", async (event) => {
      //event.prompt.text = event.prompt.text.replaceAll("company-secret", "[redacted]")
        const sessionID = event.data.sessionID
        activeSessions.add(sessionID)
        log("PROMPT PROCESSING STARTED", sessionID)
    })
    //SUSCRIBE TO PROMPT PROESSING ENDED
    void (async () => {
      for await (const event of ctx.event.subscribe({
            types: ["session.execution.succeeded"],
        signal: controller.signal,
      })) {
        const sessionID = event.data.sessionID

        if (activeSessions.has(sessionID)) {
            log("PROMPT PROCESSING ENDED", sessionID)
        }
            activeSessions.delete(sessionID)
      }
    })()

    log("PROMPT PROCESSOR Plugin setup finished")
    //return async () => {
    //  await promptHook.dispose()
    //}

    return () => controller.abort()
  },
})
