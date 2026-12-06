# Roll-matched CSS browser printing for Product stickers

We print Product stickers using roll-matched browser CSS (`@page` sized to the physical roll width, `80mm` or `58mm`, by sticker height, with the `50mm` or `46mm` sticker centered inside the page) and rely on the Windows printer driver for orientation (`Portrait`), matching custom paper size (`80 × 25 mm`), and per-page auto-cutting.

## Context

Sending `@page { size: 50mm 25mm; }` to a Posiflow 80 mm continuous-roll thermal receipt printer (72 mm printable width, portrait feed, no gap sensor) caused Windows/Chromium to auto-rotate the landscape `50×25` page 90° and split stickers across driver page breaks. Keeping `50mm × 25mm` `@page` fails even though it looks right in print preview.

## Considered Options

- **Roll-matched CSS browser print (chosen)**: Works directly in the React SPA (Vercel/LAN) using the existing Windows Posiflow driver without installing extra local agents or replacing Windows USB drivers.
- **Direct ESC/POS (QZ Tray, WebUSB/WebSerial, or backend `node-escpos`)**: Rejected for now because QZ Tray requires a separate local Java daemon, WebUSB conflicts with the Windows printer spooler driver, and a hosted Express server cannot reach a shop terminal's local USB port.

## Consequences

- `1-up` receipt roll presets (`80 mm` / `58 mm`) intentionally emit a wider `@page` than the sticker itself so Chromium and the driver do not rotate or rescale; future changes must not shrink `@page` back to `50mm`.
- `2-up` (`102mm × 25mm`) is restricted to the 4-inch `Label Printer` profile and blocked on receipt roll profiles.
- Auto-cut timing and exact `80 × 25 mm` Portrait paper matching remain an OS driver configuration responsibility on each shop terminal.
