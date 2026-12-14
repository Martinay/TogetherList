#!/usr/bin/env bash
set -euo pipefail
version=159.0.8154.59
destination="${1:-$PWD/.cache/e2e-browser}"
mkdir -p "$destination"
for product in chrome chromedriver; do
  archive="$destination/$product.zip"
  curl --fail --silent --show-error --location --retry 3 \
    "https://storage.googleapis.com/chrome-for-testing-public/$version/linux64/$product-linux64.zip" -o "$archive"
done
(cd "$destination" && sha256sum --check <<'CHECKSUMS'
90a50ae501264dcba9ebacf3986475a8ca4fc42c455d06e431da85bea4cca423  chrome.zip
2c0b1f0fb3d0cbbdbb53616616c28826126e50edf83ef6f52f2688278f8c5c17  chromedriver.zip
CHECKSUMS
)
unzip -q -o "$destination/chrome.zip" -d "$destination"
unzip -q -o "$destination/chromedriver.zip" -d "$destination"
chmod +x "$destination/chrome-linux64/chrome" "$destination/chrome-linux64/chrome_crashpad_handler" "$destination/chromedriver-linux64/chromedriver"
"$destination/chrome-linux64/chrome" --version
"$destination/chromedriver-linux64/chromedriver" --version
if [[ -n "${GITHUB_ENV:-}" ]]; then
  echo "CHROME_BINARY=$destination/chrome-linux64/chrome" >> "$GITHUB_ENV"
  echo "CHROMEDRIVER_BINARY=$destination/chromedriver-linux64/chromedriver" >> "$GITHUB_ENV"
fi
