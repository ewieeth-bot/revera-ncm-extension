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

Add this repository's `manifest.json` URL to Revera's extension manager:

`https://raw.githubusercontent.com/ewieeth-bot/revera-ncm-extension/main/manifest.json`

## Notes

Hi-Res is requested first by default and falls back to lossless when it is
unavailable. The extension does not include audio files; it returns links
supplied by the NetEase API. Availability and quality depend on the track and
the upstream service.
