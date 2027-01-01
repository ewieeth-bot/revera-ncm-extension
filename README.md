# NCM Stream for Revera

A Revera extension that matches a track against NetEase Cloud Music, then returns
a stream or download URL. It uses `ncm.squid.wtf` for search and URL resolution
and serves the returned audio directly from NetEase's `music.126.net` CDN.

## Features

- Audio playback and downloads
- Hi-Res (24-bit), lossless, 320 kbps, 192 kbps, and 128 kbps quality selection
- Falls back to the next lower quality when the requested quality is unavailable
- Matches by title, artist, and track duration when available

## Install

For package installation, download the ZIP with `manifest.json` at its root:

[NCM Stream 1.1.1 package](https://github.com/ewieeth-bot/revera-ncm-extension/releases/download/v1.1.1/ncm-stream-v1.1.1.zip)

Alternatively, add this manifest URL to Revera's extension manager:

`https://raw.githubusercontent.com/ewieeth-bot/revera-ncm-extension/main/manifest.json`

Do not use GitHub's automatically generated source-code archives as install packages.

## Notes

Hi-Res is requested first by default and falls back to lossless when it is
unavailable. The extension does not include audio files; it returns links
supplied by the NetEase API. Availability and quality depend on the track and
the upstream service.
