# VEYRA Windows build

Configured for GitHub repository aerosimaddons-cell/VEYRA and https://vyramovie.pages.dev.

1. Install Node.js LTS on Windows. Extract this ZIP, open PowerShell in the project folder, and run `npm install`.
2. Run `npm start` to test the app. Run `npm run build` to create the NSIS installer and portable EXE in dist/.
3. For updates, increase the version in package.json before building. Publish a GitHub Release with a matching tag (e.g. v18.0.0) and upload the NSIS installer, latest.yml and its blockmap from dist/. The repository must be public for the default updater configuration. The portable EXE does not auto-update.
4. Test an installed older version against a newer release before distributing. No release is published automatically.

The desktop app uses the deployed site for /api/ routes. Verify those endpoints work on the deployed site. Keep API secrets on the server. Local storage is separate from the website and remains on the device. Streaming service embedding and DRM require testing; Windows may warn about unsigned builds.
