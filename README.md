# OpenCode 2 Plugin session monitor 


A small plugin that sends the status of the session to a external device for tracking progress

Image of a display showing the 'finished' status of a session named 'starcraft'
![Image of a display showing the 'finished' status of a session named 'starcraft'](images/Sessions.jpeg)


> Version: **1.0.0**  
> Target: **OpenCode 2 native plugin API**  
> Server API: `@opencode/plugin`  
> TUI API: `@opencode/plugin/tui`

## Why this starter exists

Usually while your prompts are being processed you go to do something else in your PC. This will allow you know when a prompt has finished,
so you won't have to look constantly at the opencode screen

## What is included

- `src/index.ts` — main logic.
- `src/tui.tsx` — Template for TUIs(for later use).
- `docs/V2-COMPATIBILITY.md` — OpenCode 2 vs legacy/transitional API rules.
- `scripts/check-v2.mjs` — deterministic guard against known legacy patterns.
- `tests/contracts.test.ts` — entrypoint contract smoke tests and example catalog invariants.

## Quick start

```bash
bun install
bun run verify
```

Then rename:

1. Package name in `package.json`.
2. `PLUGIN_ID` in `src/constants.ts`.
3. Example package names in `examples/`.

For a local project plugin, OpenCode automatically loads plugins placed under:

### Linux:
```text
.opencode/plugins/<your-plugin>/
```
### Windows
```
C:\Users\<YourUserName>\.config\opencode\plugins
```


The native OpenCode 2 package is `@opencode/plugin`.

See `docs/V2-COMPATIBILITY.md` before changing plugin entrypoints or configuration.

## Authoritative references

- OpenCode 2 plugin overview: https://opencode.ai/v2/docs/build/plugins/
- OpenCode 2 CLI/TUI plugins: https://opencode.ai/v2/docs/build/plugins/cli/
- OpenCode 2 migration from V1: https://opencode.ai/v2/docs/build/plugins/migrate-from-v1/

The repository intentionally keeps URLs in documentation rather than copying large API definitions that can become stale.

## Configuration

You can set the port with this settings in your opencode.json/jsonc:

```json
"plugins": [
    ...,
    {
      "package": "./plugins/prompt_processing_plugin",
      "options": {
        "serialPort": "COM4"
      }
    },
    ...
  ]
```



## Testing

This command launches a stand alone instances and runs the prompt 'test prompt'
```
opencode run --standalone --print-logs --log-level debug  --model nvidia/moonshotai/kimi-k3.1-pro  "test prompt"
```

# Static checks
```
bun --check src/index.ts; bun run verify
```
# Monitor de debug file with:
Windows:

```
Get-Content .\plugin-debug.log -Wait
```
Linux/Unix:
```
tail -f plugin-debug.log
```
## External display
The external display is a XIAO Round Display with a XIAO S3 sense. The Arduino repo of the software is in the following URL:
https://github.com/RaulHuertas/OpenCodeXIAORoundDisplayMonitor

