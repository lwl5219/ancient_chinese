  const TONE_MARKS = {
    "ā": ["a", "1"], "á": ["a", "2"], "ǎ": ["a", "3"], "à": ["a", "4"],
    "ē": ["e", "1"], "é": ["e", "2"], "ě": ["e", "3"], "è": ["e", "4"],
    "ī": ["i", "1"], "í": ["i", "2"], "ǐ": ["i", "3"], "ì": ["i", "4"],
    "ō": ["o", "1"], "ó": ["o", "2"], "ǒ": ["o", "3"], "ò": ["o", "4"],
    "ū": ["u", "1"], "ú": ["u", "2"], "ǔ": ["u", "3"], "ù": ["u", "4"],
    "ǖ": ["v", "1"], "ǘ": ["v", "2"], "ǚ": ["v", "3"], "ǜ": ["v", "4"],
  };

  function syllableKey(syl) {
    let tone = "5";
    let out = "";
    String(syl || "").toLowerCase().split("").forEach(function (ch) {
      if (TONE_MARKS[ch]) {
        out += TONE_MARKS[ch][0];
        tone = TONE_MARKS[ch][1];
      } else if (ch === "ü") out += "v";
      else out += ch;
    });
    return out + tone;
  }

  let syllableAudio = null;
  let syllableRequest = 0;
  let audioManifestPromise = null;

  function audioPath(syl) {
    const key = String(syl || "").normalize("NFC").toLowerCase();
    const manifest = state.audioManifest;
    const file = manifest && Object.prototype.hasOwnProperty.call(manifest, key) ? manifest[key] : "";
    return typeof file === "string" && /^[a-z]+[1-5]$/.test(file) ? "audio/" + file + ".ogg" : "";
  }

  function loadAudioManifest() {
    if (state.audioManifest) return Promise.resolve(state.audioManifest);
    if (!audioManifestPromise) {
      audioManifestPromise = fetchJson("audio/manifest.json").then(function (manifest) {
        state.audioManifest = manifest;
        refreshPopup();
        return manifest;
      }).finally(function () { audioManifestPromise = null; });
    }
    return audioManifestPromise;
  }

  async function playSyllable(syl) {
    if (!syl) return false;
    const request = ++syllableRequest;
    let audio;
    try {
      await loadAudioManifest();
      if (request !== syllableRequest) return false;
      const url = audioPath(syl);
      if (!url) {
        showNotice("这个读音暂无录音。");
        return false;
      }
      if (syllableAudio) syllableAudio.pause();
      audio = new Audio(url);
      syllableAudio = audio;
      await audio.play();
      return request === syllableRequest;
    } catch (_) {
      // A later tap pauses the previous audio, rejecting its pending play().
      // That cancellation is not a playback failure for the current syllable.
      if (request !== syllableRequest) return false;
      if (syllableAudio === audio) syllableAudio = null;
      showNotice("录音暂时无法播放，请稍后重试。");
      return false;
    }
  }
