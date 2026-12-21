# Astrophotography Checklist

An offline-capable progressive web app (PWA) for guided imaging checklists.

## Run on Windows

Double-click Start-Checklist.cmd, or run the following from this directory:

    python -m http.server 8765 --bind 127.0.0.1

Open http://localhost:8765 in your browser. Python 3 is the only development prerequisite. The app has no third-party JavaScript dependencies.

The startup checklist incorporates the source PDF and subsequent refinements, including selectable NINA and SharpCap focusing procedures. The additional profiles initially share these steps, and the shutdown checklist is a proposed starter procedure. Review and adapt the procedures for your equipment before using them.

The app saves data in browser local storage. Export a JSON backup in Settings to transfer data to another device or keep a backup. Restore replaces the existing data.

## Install on iPhone and Windows

Host this directory through an HTTPS static hosting service. Open the HTTPS address on each device and use the browser's install or Add to Home Screen option. After the initial successful load, the service worker caches the application for offline use. Localhost is also supported for development.

No hosting or cross-device synchronization is configured in this repository. NINA integration is a future enhancement.
