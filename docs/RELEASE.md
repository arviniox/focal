# Focal v1.2.1 · Side panel loading fix

[Open Focal](https://arviniox.github.io/focal/) · [Privacy policy](https://arviniox.github.io/focal/privacy.html) · [Support](https://github.com/arviniox/focal/issues)

## Fixes

- Show the embedded app even if Chrome does not inject a content script. This fixes a false loading error that could hide an available workspace.
- Keep loading and offline messages readable in dark mode.
- Change the List and Board button backgrounds immediately to maintain contrast while switching views.
- Check the loading indicator and offline text contrast in the panel smoke test.

## Update an unpacked installation

Download **focal-extension-1.2.1.zip** and extract its contents over the files in your existing extension folder. Open `chrome://extensions`, click Reload on the Focal card, then reopen the side panel. If you load the extension from a checkout, update the checkout and reload the extension.

For a first installation, extract the ZIP to a permanent folder. In Chrome 123 or later, open `chrome://extensions`, enable Developer mode and choose **Load unpacked**. Select the folder containing manifest.json.

The panel still needs a connection to start and uses the same local projects as the website in your browser profile. No storage migration or new permissions are required.

[Changes since v1.2.0](https://github.com/arviniox/focal/compare/v1.2.0...v1.2.1)
