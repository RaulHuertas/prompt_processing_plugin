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
    console.log("PROMPT PROCESSOR Plugin setup started")
    await ctx.storage.set("promptprocessor.version", "0.1.0")

    const promptHook = await ctx.session.hook("prompt", async (event) => {


      //event.prompt.text = event.prompt.text.replaceAll("company-secret", "[redacted]")
      log("Prompt event:", event.prompt.text)
    })

    return async () => {
      await promptHook.dispose()
    }
  },
})
