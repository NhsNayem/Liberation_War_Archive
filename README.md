# Liberation War Archive

This is a local website and contribution intake server. It binds to `127.0.0.1` only and is not configured for public hosting.

## Run locally

1. Install Node.js 20 or newer.
2. In PowerShell, open this folder and run:

   ```powershell
   npm install
   $env:ARCHIVE_CONTACT_EMAIL = "your-archive-email@example.org"
   npm start
   ```

3. Visit <http://127.0.0.1:3000/>.

The contact email is optional; without it, the page displays that no administrator address has been configured. To stop the server, press `Ctrl+C`.

## Live chat

The site loads the supplied Tawk.to widget with its Property ID and Widget ID from `chat.js`. Visitors and the archive administrator use the official Tawk.to widget and dashboard; this app does not generate replies or store chat messages. The widget requires an internet connection and an active Tawk.to property. For human-only operation, review the property's triggers, greeting, and AI/automated-response settings in Tawk.to and disable any automated responses you do not want. Verify visitor messages and manual replies in the Tawk.to dashboard before relying on live chat.

## Local contribution handling

- The form saves each submission as a JSON file in `private-data\submissions` and any accepted attachment in `private-data\uploads`.
- Those folders are not exposed by the web server and are excluded by `.gitignore`. Keep access to the computer and these files restricted.
- Attachments are limited to 10 MB and one file per submission. Accepted types are JPG, PNG, TIFF, PDF, MP3, WAV, and MP4. Files are stored but never served, opened, scanned, or transcribed by this app.
- The form requires the contributor to confirm they have permission to share the material and consent to local storage. Do not collect sensitive originals until your archive has a documented consent, access, retention, and deletion policy.
- Data is stored locally without application-level encryption. Back it up and delete it securely according to your archive's retention policy.
- Before offering this to remote users, add authenticated administration, encrypted storage and transport, malware scanning, backups, access controls, retention/deletion workflows, and a production privacy review. This local server intentionally does not listen on the network.

## Content and attribution

The document catalog links to contextual articles from Banglapedia; it does not host original document scans. No oral-history interviews are published yet, and gallery artwork is original illustration rather than historical photography. Add records, testimony, or photographs only after verifying the source, provenance, permission, and usage rights. The Liberation War Museum is one starting point for research: <https://www.liberationwarmuseumbd.org/>.
