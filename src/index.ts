import { Plugin } from "@opencode/plugin"
import { PLUGIN_ID } from "./constants"
import { appendFileSync } from "node:fs"
import { list, SerialPort } from 'bun-serial'

//SERIAL PORT CODE
const ACTIVE_STATUSES: ReadonlySet<string> = new Set(['running', 'streaming']);
const END_STATUSES: ReadonlySet<string> = new Set(['cancelled', 'completed', 'error', 'idle']);
const HEX_ID_LENGTH: number = 4;
const DEFAULT_MONITOR_VID: string = '3030';
const DEFAULT_MONITOR_PID: string = '1001';
const DEFAULT_SERIAL_PORT: string = "COM4"

const normalizeUsbId = (value: string): string =>
  value.trim().toLowerCase().replace(/^0x/, '').padStart(HEX_ID_LENGTH, '0');


const detectMonitorPort = async (vid: string, pid: string): Promise<string> => {
  const normalizedVid: string = normalizeUsbId(vid);
  const normalizedPid: string = normalizeUsbId(pid);

  try{
      //const ports = await SerialPort.list();
      //const ports = await SerialPort.list()
      for (const port of await list()) {
          //log("Detected serial port:", port.path, "VID:", port.vendorId, "PID:", port.productId);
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
        //log("Error detecting monitor serial port", error)
        return ""
  }


  return "";
};

export const sendPlaceAgentStatus = async (
  agentID: string,
  agentName: string,
  agentStatus: boolean,
  portPath?: string
): Promise<void> => {
    //return  Promise.resolve();
    const resolvedPortPath: string | null =
    portPath ?? (await detectMonitorPort(DEFAULT_MONITOR_VID, DEFAULT_MONITOR_PID));
  
    if (resolvedPortPath==="") {
      //log(
      //  "Could not detect monitor serial port "
      //);
      return  Promise.resolve();
    }
  
    const agentStatusValue: string = agentStatus ? '1' : '0';
    const command: string = `AT+PlaceAgentStatus=${agentID},${agentName},${agentStatusValue}\r\n`;
    //log("resolvedPortPath", resolvedPortPath)
    const port: SerialPort = new SerialPort({
      path: resolvedPortPath.toString(),
      baudRate: 115200
    });
    port.write(command)
    port.close()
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

class Session{
    public id: string;
    public name: string;
    constructor(
        id: string,
        name: string
    ){
        this.id = id;
        this.name = name;
    }
}

async function getSessionName(sessionID: string, ctx : Plugin.Context): Promise<string> {
    const session = await ctx.session.get({ sessionID }).catch(() => undefined)
    const sessionName = session?.title || "Untitled"
    return sessionName
}

export default Plugin.define({
  id: PLUGIN_ID,
  async setup(ctx) {

    const controller = new AbortController()

    await ctx.storage.set("promptprocessor.version", "0.1.0")

    const activeSessions = new Set<Session>()
    const serialPort =
      typeof ctx.options.serialPort === "string" ? ctx.options.serialPort.trim() : DEFAULT_SERIAL_PORT
    // SUSCRIBE TO PROMPT PROESSING STARTED 
    const promptHook = await ctx.session.hook("prompt", async (event) => {
      //event.prompt.text = event.prompt.text.replaceAll("company-secret", "[redacted]")
        const sessionID = event.sessionID
        log("PROMPT CAPTURED BUT NOT MODIFIED", sessionID)
    })
    //SUSCRIBE TO SESSION EXECUTION STARTED AND SUCCEEDED EVENTS
    void (async () => {
      for await (const event of ctx.event.subscribe({
        signal: controller.signal,
      })) {
        //log("EVENT RECEIVED", event.type, event.data)
        if (event.type === "session.execution.started"){
            const sessionID = event.data.sessionID
            //log("event.data", event.data)
            var sessionName = await getSessionName(sessionID, ctx)
            const session = new Session(sessionID, sessionName)
            activeSessions.add( session ) 
            await sendPlaceAgentStatus(sessionID, session.name, true, serialPort);
            log("PROMPT PROCESSING STARTED", sessionID, session.name)
        } else if (event.type === "session.renamed") {
            const sessionID = event.data.sessionID
            for (const activeSession of activeSessions) {
              if (activeSession.id !== sessionID) {
                continue
              }
              activeSession.name = event.data.title
              log("PROMPT PROCESSING RENAMED", sessionID, activeSession.name)
              await sendPlaceAgentStatus(sessionID, activeSession.name, true, serialPort);
              break
            }
        } else if (
            (event.type === "session.execution.succeeded") ||
            (event.type === "session.execution.failed") ||
            (event.type === "session.execution.interrupted")
        ){
            const sessionID = event.data.sessionID
            //log("PROMPT PROCESSING ENDED", sessionID)
            //log("event.data", event.data)
            var session : Session | undefined = undefined;
            for (const session_elm of activeSessions) {
              if( session_elm.id === sessionID ) {
                session = session_elm
                activeSessions.delete(session_elm)
                break // remove if id is unique
              }
            }
            if (session){
                await sendPlaceAgentStatus(sessionID, session.name, false, serialPort);
            }
        }
      }
    })()

    //log("PROMPT PROCESSOR Plugin setup finished")

    return () => controller.abort()
  },
})
