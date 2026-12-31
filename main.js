var NCM_API = 'https://ncm.squid.wtf/api';
var QUALITIES = [
  { name: 'Hi-Res (24-bit)', br: 1999000 },
  { name: 'Lossless', br: 999000 },
  { name: '320 kbps', br: 320000 },
  { name: '192 kbps', br: 192000 },
  { name: '128 kbps', br: 128000 }
];

function text(value) {
  return String(value || '').trim();
}

function normalize(value) {
  var result = text(value).toLowerCase();
  if (result.normalize) result = result.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  return result.replace(/[^\w\u3400-\u9fff]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function artistsOf(track) {
  var list = track && track.artists;
  if (Array.isArray(list)) {
    return list.map(function (artist) {
      return typeof artist === 'string' ? text(artist) : text(artist && artist.name);
    }).filter(Boolean);
  }
  var artist = text(track && (track.artist || track.artistNames));
  return artist ? artist.split(/\s*(?:,|;|\/|&|\bfeat\.?|\bft\.?)\s*/i).filter(Boolean) : [];
}

function durationMs(track) {
  if (!track) return 0;
  if (Number(track.durationMs) > 0) return Number(track.durationMs);
  if (Number(track.durationSec) > 0) return Number(track.durationSec) * 1000;
  return 0;
}

function requestJson(url) {
  var response = myspoti.http.get(url, {
    'Accept': 'application/json',
    'Referer': 'https://music.163.com/'
  });
  if (!response || !response.ok) return null;
  return response.json();
}

function searchSongs(query) {
  var params = myspoti.query({ keywords: query, type: 1, limit: 30 });
  var body = requestJson(NCM_API + '/search?' + params);
  if (!body || (body.code !== undefined && body.code !== 200)) return [];
  var songs = body.result && body.result.songs;
  return Array.isArray(songs) ? songs : [];
}

function songArtists(song) {
  var list = song && (song.artists || song.ar);
  if (!Array.isArray(list)) return [];
  return list.map(function (artist) {
    return typeof artist === 'string' ? text(artist) : text(artist && artist.name);
  }).filter(Boolean);
}

function matchingSong(track, songs) {
  var wantedTitle = normalize(track.title);
  var wantedArtists = artistsOf(track).map(normalize).filter(Boolean);
  var wantedDuration = durationMs(track);
  var best = null;
  var bestScore = -1;

  for (var i = 0; i < songs.length; i++) {
    var song = songs[i];
    if (!song || !song.id || normalize(song.name) !== wantedTitle) continue;

    var foundArtists = songArtists(song).map(normalize);
    var artistMatch = !wantedArtists.length;
    for (var j = 0; !artistMatch && j < wantedArtists.length; j++) {
      for (var k = 0; k < foundArtists.length; k++) {
        if (wantedArtists[j] === foundArtists[k]) {
          artistMatch = true;
          break;
        }
      }
    }
    if (!artistMatch) continue;

    var songDuration = Number(song.dt || song.duration || 0);
    if (songDuration > 0 && songDuration < 100000) songDuration *= 1000;
    var difference = wantedDuration && songDuration ? Math.abs(wantedDuration - songDuration) : 0;
    if (difference > 10000) continue;

    var score = (wantedArtists.length ? 2 : 0) + (songDuration ? 1 : 0) - difference / 10000;
    if (score > bestScore) {
      best = song;
      bestScore = score;
    }
  }
  return best;
}

function findSong(track) {
  var title = text(track && track.title);
  if (!title) return null;

  var artists = artistsOf(track);
  var queries = [];
  if (artists.length) queries.push(title + ' ' + artists[0]);
  queries.push(title);

  for (var i = 0; i < queries.length; i++) {
    var song = matchingSong(track, searchSongs(queries[i]));
    if (song) return song;
  }
  return null;
}

function qualityStart(value) {
  var setting = text(value).toLowerCase();
  if (setting.indexOf('hi-res') >= 0 || setting.indexOf('24-bit') >= 0) return 0;
  if (setting.indexOf('lossless') >= 0) return 1;
  if (setting.indexOf('320') >= 0) return 2;
  if (setting.indexOf('192') >= 0) return 3;
  return 4;
}

function resolveMedia(track, qualitySetting) {
  var song = findSong(track);
  if (!song) return null;

  var start = qualityStart(qualitySetting);
  for (var i = start; i < QUALITIES.length; i++) {
    var params = myspoti.query({ id: String(song.id), br: QUALITIES[i].br });
    var body = requestJson(NCM_API + '/song/url?' + params);
    var row = body && body.data && body.data[0];
    var url = text(row && row.url);
    if (!url || !/^https?:\/\//i.test(url)) continue;

    url = url.replace(/^http:\/\//i, 'https://');
    var format = text(row.type).toLowerCase();
    if (!format) format = /\.flac(?:[?#]|$)/i.test(url) ? 'flac' : 'mp3';
    return {
      url: url,
      format: format,
      bitrate: Number(row.br) || QUALITIES[i].br,
      durationMs: durationMs(track) || undefined,
      provider: 'NetEase Cloud Music'
    };
  }
  return null;
}

myspoti.provide('audio-source', function (track) {
  if (!track) return null;
  var media = resolveMedia(track, myspoti.settings.get('quality'));
  if (!media) return null;
  return {
    url: media.url,
    mimeType: media.format === 'flac' ? 'audio/flac' : 'audio/mpeg',
    durationMs: media.durationMs,
    codec: media.format,
    source: media.provider + ' · ' + Math.round(media.bitrate / 1000) + ' kbps'
  };
});

myspoti.provide('download-source', function (track) {
  if (!track) return null;
  var media = resolveMedia(track, myspoti.settings.get('dlQuality'));
  if (!media) return null;
  return [{
    url: media.url,
    format: media.format,
    kbps: Math.round(media.bitrate / 1000),
    durationMs: media.durationMs,
    provider: media.provider
  }];
});
