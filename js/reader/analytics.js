  function analyticsPath(hash) {
    // Build public paths from known catalog entries, never from arbitrary hash text.
    if (!hash || hash === "#/") return "/#/";
    if (/^#\/(gwgz|zztj|shiji|rjch|daode|lunyu|tang|ci|ke)$/.test(hash)) return "/" + hash;
    let match = readRoute(hash);
    if (match) {
      const meta = findArticleMeta(match[1]);
      return meta ? "/#/read/" + meta.id : null;
    }
    match = hash.match(/^#\/(gwgz|zztj)\/(\d{1,2})$/);
    if (match) {
      const data = match[1] === "gwgz" ? state.catalog : state.zztj;
      const volume = data && data.volumes.find(function (item) { return item.volume === Number(match[2]); });
      return volume ? "/#/" + match[1] + "/" + volume.volume : null;
    }
    match = hash.match(/^#\/(tang|ci|ke)\/(?:author\/(.+)|([a-z0-9-]+))$/);
    if (match) {
      const data = state.collections[match[1]];
      if (!data) return null;
      if (match[2]) {
        let name;
        try { name = decodeURIComponent(match[2]); } catch (_) { return null; }
        const piece = data.pieces.find(function (item) { return item.author.s === name || item.author.t === name; });
        return piece ? "/#/" + match[1] + "/author/" + encodeURIComponent(piece.author.s) : null;
      }
      const piece = data.pieces.find(function (item) { return item.id === match[3]; });
      return piece ? "/#/" + match[1] + "/" + piece.id : null;
    }
    return null;
  }

  function signedInUserId() {
    try {
      const token = localStorage.getItem("gwgz-session-v1") || "";
      const userId = localStorage.getItem("gwgz-user-v1") || "";
      if (!token || !/^[a-f0-9]{32}$/.test(userId)) return "";
      return userId;
    } catch (err) {
      return "";
    }
  }

  function trackPageview(hash) {
    try {
      const path = analyticsPath(hash);
      if (!path || path === trackPageview.last) return;
      const userId = signedInUserId();
      const hmt = (window._hmt = window._hmt || []);
      if (userId) hmt.push(["_setUserId", userId]);
      hmt.push(["_trackPageview", path]);
      trackPageview.last = path;
    } catch (err) {}
  }
