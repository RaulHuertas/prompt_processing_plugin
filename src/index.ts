import { Plugin } from "@opencode/plugin"
import { PLUGIN_ID } from "./constants"
import { appendFileSync } from "node:fs"
import { list } from 'bun-serial'

//SERIAL PORT CODE
const ACTIVE_STATUSES: ReadonlySet<string> = new Set(['running', 'streaming']);
const END_STATUSES: ReadonlySet<string> = new Set(['cancelled', 'completed', 'error', 'idle']);
const HEX_ID_LENGTH: number = 4;
const DEFAULT_MONITOR_VID: string = '3030';
const DEFAULT_MONITOR_PID: string = '1001';
//type SerialPortInfo = Awaited<ReturnType<typeof SerialPort.list>>[number];

const normalizeUsbId = (value: string): string =>
  value.trim().toLowerCase().replace(/^0x/, '').padStart(HEX_ID_LENGTH, '0');


const detectMonitorPort = async (vid: string, pid: string): Promise<string | null> => {
  const normalizedVid: string = normalizeUsbId(vid);
  const normalizedPid: string = normalizeUsbId(pid);
  console.log(Object.getOwnPropertyNames(SerialPort));

  try{
      //const ports = await SerialPort.list();
      //const ports = await SerialPort.list()
      for (const port of await list()) {
          if (!port.vendorId || !port.productId) {
            continue;
          }

          if (normalizeUsbId(port.vendorId) !== normalizedVid) {
            continue;
          }

          if (normalizeUsbId(port.productId) !== normalizedPid) {
            continue;
          }

          return port.path;
      }
  }
  catch (error) {
        log("Error detecting monitor serial port", error)
        return null
  }


  return null;
};

export const sendPlaceAgentStatus = async (
  agentName: string,
  agentStatus: boolean,
  portPath?: string
): Promise<void> => {
    return  Promise.resolve();
    //const resolvedPortPath: string | null =
    //portPath ?? (await detectMonitorPort(DEFAULT_MONITOR_VID, DEFAULT_MONITOR_PID));
  
    //if (!resolvedPortPath) {
    //  log(
    //    "Could not detect monitor serial port "
    //  );
    //  return  Promise.resolve();
    //}
  
    //const agentStatusValue: string = agentStatus ? '1' : '0';
    //const command: string = `AT+PlaceAgentStatus=${agentName},${agentStatusValue}\r\n`;
    //const port: SerialPort = new SerialPort({
    //  path: resolvedPortPath,
    //  baudRate: 115200,
    //  autoOpen: false,
    //});
  
    //await new Promise<void>((resolve, reject) => {
    //  port.open((openError?: Error | null) => {
    //    if (openError) {
    //      reject(openError);
    //      return;
    //    }
  
    //    port.write(command, (writeError?: Error | null) => {
    //      if (writeError) {
    //        void port.close();
    //        reject(writeError);
    //        return;
    //      }
  
    //      port.drain((drainError?: Error | null) => {
    //        if (drainError) {
    //          void port.close();
    //          reject(drainError);
    //          return;
    //        }
  
    //        port.close((closeError?: Error | null) => {
    //          if (closeError) {
    //            reject(closeError);
    //            return;
    //          }
  
    //          resolve();
    //        });
    //      });
    //    });
    //  });
    //});
};

//LOGGING FUNCTION
function log(...args: unknown[]) {
    console.log(
    args.map(String).join(" ") + "\n"
    )
    appendFileSync(
      "plugin-debug.log",
      "\udb85\ude9d"+args.map(String).join(" ") + "\n"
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
        const sessionID = event.sessionID
        activeSessions.add(sessionID)
        log("PROMPT CAPTURED BUT NOT MODIFIED", sessionID)
    })
    //SUSCRIBE TO SESSION EXECUTION STARTED AND SUCCEEDED EVENTS
    void (async () => {
      for await (const event of ctx.event.subscribe({
        signal: controller.signal,
      })) {
        log("EVENT RECEIVED", event.type, event.data)
        if (event.type === "session.execution.started"){
            const sessionID = event.data.sessionID
            log("PROMPT PROCESSING STARTED", sessionID)
            log("event.data", event.data)
            activeSessions.add(sessionID)  
            //await sendPlaceAgentStatus('OpenCode', true);
        } else if (
            (event.type === "session.execution.succeeded") ||
            (event.type === "session.execution.failed") ||
            (event.type === "session.execution.interrupted")
        ){
            const sessionID = event.data.sessionID
            log("PROMPT PROCESSING ENDED", sessionID)
            log("event.data", event.data)
            activeSessions.delete(sessionID)
            //await sendPlaceAgentStatus('OpenCode', false);
        }
      }
    })()

    log("PROMPT PROCESSOR Plugin setup finished")

    return () => controller.abort()
  },
})
