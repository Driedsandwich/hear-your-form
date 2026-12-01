# Third-party credits

## Bundled browser assets

| File | Version | License | License text |
| --- | --- | --- | --- |
| `assets/fonts/DejaVuSans.ttf` | 2.37 | Bitstream Vera Font License with DejaVu changes in the public domain | [assets/fonts/LICENSE.txt](assets/fonts/LICENSE.txt) |
| `assets/fonts/DejaVuSans-Bold.ttf` | 2.37 | Bitstream Vera Font License with DejaVu changes in the public domain | [assets/fonts/LICENSE.txt](assets/fonts/LICENSE.txt) |
| `assets/fonts/DejaVuSansMono.ttf` | 2.37 | Bitstream Vera Font License with DejaVu changes in the public domain | [assets/fonts/LICENSE.txt](assets/fonts/LICENSE.txt) |

The font license path refers to the Debian notice already present in the
publication repository. The browser app uses the visitor's own speech
engine and ships no speech engine, voices, or npm packages.

## CLI and test packages

The lockfile pins these versions. `jsdom` and its dependencies support the
CLI and tests. `axe-core`, `dom-accessibility-api`, and Playwright support
the tests. Run `npm ci` to obtain the packages and their distributed notices.
Chromium is an independently installed test tool. Its distributed notices
are available in the browser at `chrome://credits/`.

License identifiers are from the lockfile. The paths in the last column
are relative to the installed package directory under `node_modules/`,
except where noted.

| Package | Version | License | License text |
| --- | --- | --- | --- |
| `@acemir/cssom` | 0.9.33 | MIT | `LICENSE.txt` |
| `@asamuzakjp/css-color` | 4.1.2 | MIT | `LICENSE` |
| `@asamuzakjp/dom-selector` | 6.8.1 | MIT | `LICENSE` |
| `@asamuzakjp/nwsapi` | 2.3.9 | MIT | `LICENSE` |
| `@csstools/color-helpers` | 6.1.3 | MIT-0 | `LICENSE.md` |
| `@csstools/css-calc` | 3.4.4 | MIT | `LICENSE.md` |
| `@csstools/css-color-parser` | 4.2.8 | MIT | `LICENSE.md` |
| `@csstools/css-parser-algorithms` | 4.0.3 | MIT | `LICENSE.md` |
| `@csstools/css-syntax-patches-for-csstree` | 1.1.17 | MIT-0 | `LICENSE.md` |
| `@csstools/css-tokenizer` | 4.0.3 | MIT | `LICENSE.md` |
| `@exodus/bytes` | 1.16.0 | MIT | `LICENSE` |
| `agent-base` | 7.1.4 | MIT | `LICENSE` |
| `axe-core` | 4.11.0 | MPL-2.0 | `LICENSE`, `LICENSE-3RD-PARTY.txt` |
| `bidi-js` | 1.1.0 | MIT | `LICENSE.txt` |
| `css-tree` | 3.2.1 | MIT | `LICENSE` |
| `cssstyle` | 5.3.7 | MIT | `LICENSE` |
| `data-urls` | 6.0.1 | MIT | `LICENSE.txt` |
| `whatwg-mimetype` | 5.0.0 | MIT | `LICENSE.txt` in `node_modules/data-urls/node_modules/whatwg-mimetype` |
| `debug` | 4.4.3 | MIT | `LICENSE` |
| `decimal.js` | 10.6.0 | MIT | `LICENCE.md` |
| `dom-accessibility-api` | 0.7.1 | MIT | `LICENSE.md` |
| `entities` | 9.0.0 | BSD-2-Clause | `LICENSE` |
| `fsevents` | 2.3.2 | MIT | Optional macOS package. License text path unverified. |
| `html-encoding-sniffer` | 6.0.0 | MIT | `LICENSE.txt` |
| `http-proxy-agent` | 7.0.2 | MIT | `LICENSE` |
| `https-proxy-agent` | 7.0.6 | MIT | `LICENSE` |
| `is-potential-custom-element-name` | 1.0.1 | MIT | `LICENSE-MIT.txt` |
| `jsdom` | 27.4.0 | MIT | `LICENSE.txt` |
| `lru-cache` | 11.5.3 | BlueOak-1.0.0 | `LICENSE.md` |
| `mdn-data` | 2.27.1 | CC0-1.0 | `LICENSE` |
| `ms` | 2.1.3 | MIT | `license.md` |
| `parse5` | 8.1.1 | MIT | `LICENSE` |
| `playwright` | 1.58.2 | Apache-2.0 | `LICENSE`, `NOTICE`, `ThirdPartyNotices.txt` |
| `playwright-core` | 1.58.2 | Apache-2.0 | `LICENSE`, `NOTICE`, `ThirdPartyNotices.txt` |
| `punycode` | 2.3.1 | MIT | `LICENSE-MIT.txt` |
| `require-from-string` | 2.0.2 | MIT | `license` |
| `saxes` | 6.0.0 | ISC | Upstream repository listed in the installed manifest. License text location unverified. [saxes source](https://github.com/lddubeau/saxes) |
| `source-map-js` | 1.2.4 | BSD-3-Clause | `LICENSE` |
| `symbol-tree` | 3.2.4 | MIT | `LICENSE` |
| `tldts` | 7.5.5 | MIT | `LICENSE` |
| `tldts-core` | 7.5.5 | MIT | `LICENSE` |
| `tough-cookie` | 6.1.0 | BSD-3-Clause | `LICENSE` |
| `tr46` | 6.0.0 | MIT | `LICENSE.md` |
| `w3c-xmlserializer` | 5.0.0 | MIT | `LICENSE.md` |
| `webidl-conversions` | 8.0.1 | BSD-2-Clause | `LICENSE.md` |
| `whatwg-mimetype` | 4.0.0 | MIT | `LICENSE.txt` |
| `whatwg-url` | 15.1.0 | MIT | `LICENSE.txt` |
| `ws` | 8.23.0 | MIT | `LICENSE` |
| `xml-name-validator` | 5.0.0 | Apache-2.0 | `LICENSE.txt` |
| `xmlchars` | 2.2.0 | MIT | `LICENSE` |
