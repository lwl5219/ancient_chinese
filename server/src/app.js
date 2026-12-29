"use strict";

const crypto = require("node:crypto");
const { mergeHistory } = require("./history");

const DEFAULT_ORIGINS = [
  "https://guwen.lucca.top",
  "https://lucca.top",
  "https://www.lucca.top",
  "https://maruiduan.github.io",
];
const CODE_TTL = 10 * 60 * 1000;
const SESSION_TTL = 180 * 24 * 60 * 60 * 1000;
const EMAIL_GAP = 60 * 1000;
const EMAIL_HOUR = 5;
const IP_HOUR = 20;
const MAX_ATTEMPTS = 5;
const HOUR = 60 * 60 * 1000;
const MAX_SESSIONS = 8;
const MAX_EVENTS = 20;
const USER_EVENTS_HOUR = 120;
const IP_EVENTS_HOUR = 200;
const STATE_GAP = 10 * 1000;
const STATE_HOUR = 30;
const STATE_IP_HOUR = 60;

function sha256(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function normalizeEmail(input) {
  if (typeof input !== "string") return "";
  const email = input.trim().toLowerCase();
  if (email.length < 6 || email.length > 254) return "";
  if (!/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(email)) return "";
  return email;
}

function userIdFor(email) {
  return sha256("user\n" + email).slice(0, 32);
}

function defaultCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, "0");
}

function defaultToken() {
  return crypto.randomBytes(32).toString("base64url");
}

function defaultEventNonce() {
  return crypto.randomBytes(3).toString("hex");
}

function cleanEvent(raw, nowMs) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const type = typeof raw.type === "string" ? raw.type : "";
  if (!/^[a-z][a-z0-9_]{0,31}$/.test(type)) return null;
  let pieceId = "";
  if (raw.pieceId != null && raw.pieceId !== "") {
    if (typeof raw.pieceId !== "string" || !/^[A-Za-z0-9:_-]{1,80}$/.test(raw.pieceId)) return null;
    pieceId = raw.pieceId;
  }
  let payload = {};
  if (raw.payload != null) {
    if (typeof raw.payload !== "object" || Array.isArray(raw.payload)) return null;
    let json = "";
    try { json = JSON.stringify(raw.payload); } catch (_) { return null; }
    if (json.length > 800) return null;
    payload = JSON.parse(json);
  }
  let clientTs = Number(raw.ts);
  if (!Number.isFinite(clientTs)) clientTs = nowMs;
  if (clientTs < nowMs - 24 * HOUR || clientTs > nowMs + 5 * 60 * 1000) clientTs = nowMs;
  return { type: type, pieceId: pieceId, payload: payload, clientTs: clientTs };
}

function lowerHeaders(headers) {
  const out = {};
  Object.keys(headers || {}).forEach(function (key) {
    const value = headers[key];
    out[String(key).toLowerCase()] = Array.isArray(value) ? value[0] : value;
  });
  return out;
}

function clientIp(headers, fallback) {
  const forwarded = String((headers && headers["x-forwarded-for"]) || "");
  const first = forwarded.split(",")[0].trim();
  const ip = first || String(fallback || "unknown");
  return ip.slice(0, 64) || "unknown";
}

function readJson(body) {
  if (body == null || body === "") return {};
  if (typeof body === "object") return body;
  if (typeof body !== "string") return null;
  if (body.length > 200000) return { __tooBig: true };
  try { return JSON.parse(body); } catch (_) { return null; }
}

function bearer(headers) {
  const value = String((headers && headers.authorization) || "");
  const match = /^Bearer\s+([A-Za-z0-9_\-.~+/]+=*)$/.exec(value);
  if (!match) return "";
  if (match[1].length < 20 || match[1].length > 200) return "";
  return match[1];
}

function createApp(options) {
  const store = options.store;
  const mailer = options.mailer;
  const now = options.now || Date.now;
  const authSecret = options.authSecret || "";
  const origins = (options.origins && options.origins.length ? options.origins : DEFAULT_ORIGINS).slice();
  const randomCode = options.randomCode || defaultCode;
  const randomToken = options.randomToken || defaultToken;
  const randomEventNonce = options.randomEventNonce || defaultEventNonce;
  const allowed = new Set(origins);

  // Custom domain (api.lucca.top) lets the FC gateway inject CORS.
  // Emitting our own there duplicates every Access-Control-* header and
  // browsers reject the response. Direct fcapp.run URL needs ours.
  function isCustomDomain(req) {
    const headers = (req && req.headers) || {};
    const host = String(headers.host || headers.Host || "").split(":")[0].toLowerCase();
    const domain = String((req && req.domainName) || "").toLowerCase();
    return host === "api.lucca.top" || domain === "api.lucca.top";
  }

  function cors(origin, req) {
    if (!origin || !allowed.has(origin)) return {};
    if (req && isCustomDomain(req)) return {};
    return {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "600",
      "Vary": "Origin",
    };
  }

  function send(status, payload, origin, req) {
    return {
      status: status,
      headers: Object.assign({
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      }, cors(origin, req)),
      body: payload == null ? "" : JSON.stringify(payload),
    };
  }

  function hashCode(email, code) {
    return sha256(authSecret + "\ncode\n" + email + "\n" + code);
  }

  function hashToken(token) {
    return sha256(authSecret + "\ntoken\n" + token);
  }

  async function retryConflict(change) {
    for (let i = 0; ; i += 1) {
      try { return await change(); }
      catch (err) {
        // Some SDK versions return the HTTP status with the OTS code in the body.
        const conflict = err.code === "OTSConditionCheckFail" || err.code === "OTSRowOperationConflict" ||
          (err.code === 409 || err.code === 400) && /OTSConditionCheckFail|OTSRowOperationConflict/.test(err.message);
        if (!conflict || i >= 31) throw err;
      }
    }
  }

  async function loadLimit(id, nowMs) {
    return currentLimit(await store.getLimit(id), nowMs);
  }

  function currentLimit(row, nowMs) {
    if (!row) return { hourStart: nowMs, hourCount: 0, lastSent: 0 };
    if (nowMs - row.hourStart >= HOUR) {
      return { hourStart: nowMs, hourCount: 0, lastSent: row.lastSent || 0 };
    }
    return {
      hourStart: row.hourStart,
      hourCount: row.hourCount || 0,
      lastSent: row.lastSent || 0,
    };
  }

  function reserveSend(id, nowMs, cap, gap) {
    return retryConflict(async function () {
      const previous = await store.getLimit(id);
      const limit = currentLimit(previous, nowMs);
      if (limit.hourCount >= cap || (gap && (limit.hourCount || limit.lastSent) && nowMs - limit.lastSent < gap)) return false;
      limit.hourCount += 1;
      limit.lastSent = nowMs;
      await store.putLimit(id, limit, previous);
      return true;
    });
  }

  async function closeSession(email, tokenHash) {
    await retryConflict(async function () {
      const user = await store.getUser(email);
      if (!user || !user.sessionHashes.includes(tokenHash)) return;
      const sessionHashes = user.sessionHashes.filter(function (item) { return item !== tokenHash; });
      await store.putUser({ ...user, sessionHashes }, user);
    });
    await store.deleteSession(tokenHash);
  }

  async function userFromToken(headers) {
    const token = bearer(headers);
    if (!token) return null;
    const tokenHash = hashToken(token);
    const session = await store.getSession(tokenHash);
    if (!session || !session.email) return null;
    if (session.expiresAt <= now()) {
      await closeSession(session.email, tokenHash);
      return null;
    }
    return retryConflict(async function () {
      const user = await store.getUser(session.email);
      if (!user || user.userId !== session.userId) return null;
      if (!user.sessionHashes.includes(tokenHash)) {
        // Bootstrap only an unversioned, empty legacy index. A versioned empty
        // index means all sessions have been revoked and must stay empty.
        if (user.revision || user.sessionHashes.length) return null;
        user.sessionHashes = [tokenHash];
        await store.putUser(user, user);
      }
      return { user, tokenHash };
    });
  }

  async function openSession(email) {
    const token = randomToken();
    const tokenHash = hashToken(token);
    const { owner, evicted } = await retryConflict(async function () {
      const previous = await store.getUser(email);
      const owner = previous || { email, userId: userIdFor(email), createdAt: now(), sessionHashes: [] };
      const hashes = owner.sessionHashes.concat(tokenHash);
      const next = { ...owner, sessionHashes: hashes.slice(-MAX_SESSIONS) };
      await store.putUser(next, previous);
      return { owner: next, evicted: hashes.slice(0, -MAX_SESSIONS) };
    });
    await store.putSession(tokenHash, {
      userId: owner.userId,
      email,
      expiresAt: now() + SESSION_TTL,
    });
    for (const old of evicted) await store.deleteSession(old);
    return { token, email, userId: owner.userId };
  }

  async function requestCode(req, body) {
    const email = normalizeEmail(body.email);
    if (!email) return send(400, { error: "请填写有效的邮箱" }, req.origin, req);
    const nowMs = now();
    const ipKey = "ip:" + req.ip;
    const emailKey = "email:" + email;
    if (!await reserveSend(ipKey, nowMs, IP_HOUR, 0)) {
      return send(429, { error: "发送次数过多，请稍后再试" }, req.origin, req);
    }
    if (!await reserveSend(emailKey, nowMs, EMAIL_HOUR, EMAIL_GAP)) {
      return send(429, { error: "发送太频繁，请稍后再试" }, req.origin, req);
    }
    const code = randomCode();
    if (!/^\d{6}$/.test(code)) return send(500, { error: "服务未配置完成" }, req.origin, req);
    const codeId = crypto.randomUUID();
    const saved = await retryConflict(async function () {
      const previous = await store.getCode(email);
      if (previous && previous.sentAt >= nowMs) return false;
      await store.putCode(email, {
        codeId,
        hash: hashCode(email, code),
        expiresAt: nowMs + CODE_TTL,
        attempts: 0,
        sentAt: nowMs,
      }, previous);
      return true;
    });
    if (!saved) return send(429, { error: "发送太频繁，请稍后再试" }, req.origin, req);
    try {
      await mailer({ to: email, code: code });
    } catch (err) {
      await retryConflict(async function () {
        const row = await store.getCode(email);
        if (row && row.codeId === codeId) await store.deleteCode(email, row);
      });
      console.error(err);
      return send(502, { error: "邮件暂时没发出去，请稍后再试" }, req.origin, req);
    }
    return send(200, { ok: true }, req.origin, req);
  }

  async function verify(req, body) {
    const email = normalizeEmail(body.email);
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!email || !/^\d{6}$/.test(code)) {
      return send(400, { error: "邮箱或验证码不正确" }, req.origin, req);
    }
    let verifying;
    const failure = await retryConflict(async function () {
      const row = await store.getCode(email);
      const codeId = row && (row.codeId || "legacy");
      if (verifying && verifying !== codeId) return send(400, { error: "验证码已更新" }, req.origin, req);
      verifying = codeId;
      if (!row || row.expiresAt <= now()) {
        if (row) await store.deleteCode(email, row);
        return send(400, { error: "验证码已过期，请重新获取" }, req.origin, req);
      }
      if (row.attempts < MAX_ATTEMPTS) {
        if (safeEqual(row.hash, hashCode(email, code))) {
          await store.deleteCode(email, row);
          return null;
        }
        const attempts = row.attempts + 1;
        await store.putCode(email, { ...row, attempts }, row);
        if (attempts < MAX_ATTEMPTS) return send(400, { error: "验证码不正确" }, req.origin, req);
      }
      return send(429, { error: "尝试次数过多，请重新获取验证码" }, req.origin, req);
    });
    if (failure) return failure;
    return send(200, await openSession(email), req.origin, req);
  }

  async function logout(req) {
    const auth = await userFromToken(req.headers);
    if (!auth) return send(401, { error: "请先登录" }, req.origin, req);
    await closeSession(auth.user.email, auth.tokenHash);
    return send(200, { ok: true }, req.origin, req);
  }

  async function removeAccount(req) {
    const auth = await userFromToken(req.headers);
    if (!auth) return send(401, { error: "请先登录" }, req.origin, req);
    await store.deleteEventsForUser(auth.user.userId);
    const hashes = await retryConflict(async function () {
      const user = await store.getUser(auth.user.email);
      if (!user || !user.sessionHashes.includes(auth.tokenHash)) return null;
      await store.deleteUser(user.email, user);
      return user.sessionHashes;
    });
    if (!hashes) return send(401, { error: "请先登录" }, req.origin, req);
    for (const hash of hashes) await store.deleteSession(hash);
    await store.deleteCode(auth.user.email);
    await store.deleteState(auth.user.userId);
    await store.deleteLimit("email:" + auth.user.email);
    await store.deleteLimit("stuser:" + auth.user.userId);
    await store.deleteLimit("evuser:" + auth.user.userId);
    return send(200, { ok: true }, req.origin, req);
  }

  async function me(req) {
    const auth = await userFromToken(req.headers);
    if (!auth) return send(401, { error: "请先登录" }, req.origin, req);
    return send(200, { email: auth.user.email, userId: auth.user.userId }, req.origin, req);
  }

  async function postEvents(req, body) {
    if (body.__tooBig) return send(413, { error: "事件太大" }, req.origin, req);
    const auth = await userFromToken(req.headers);
    if (!auth) return send(401, { error: "请先登录" }, req.origin, req);
    const list = Array.isArray(body.events) ? body.events : null;
    if (!list || !list.length || list.length > MAX_EVENTS) return send(400, { error: "事件格式不正确" }, req.origin, req);
    const nowMs = now();
    const cleaned = [];
    for (let i = 0; i < list.length; i += 1) {
      const item = cleanEvent(list[i], nowMs);
      if (!item) return send(400, { error: "事件格式不正确" }, req.origin, req);
      cleaned.push(item);
    }
    const userId = auth.user.userId;
    const ipLimit = await loadLimit("evip:" + req.ip, nowMs);
    const actorLimit = await loadLimit("evuser:" + userId, nowMs);
    if (ipLimit.hourCount + cleaned.length > IP_EVENTS_HOUR || actorLimit.hourCount + cleaned.length > USER_EVENTS_HOUR) {
      return send(429, { error: "记录太频繁，请稍后再试" }, req.origin, req);
    }
    const nonce = randomEventNonce();
    const rows = cleaned.map(function (item, index) {
      return {
        userId: userId,
        ts: String(nowMs).padStart(13, "0") + "-" + String(index).padStart(2, "0") + "-" + nonce,
        type: item.type,
        pieceId: item.pieceId,
        payload: JSON.stringify(item.payload),
        deviceHash: "",
        clientTs: item.clientTs,
      };
    });
    await store.putEvents(rows);
    ipLimit.hourCount += cleaned.length;
    actorLimit.hourCount += cleaned.length;
    await store.putLimit("evip:" + req.ip, ipLimit);
    await store.putLimit("evuser:" + userId, actorLimit);
    return send(200, { ok: true, accepted: cleaned.length }, req.origin, req);
  }

  async function readState(req) {
    const auth = await userFromToken(req.headers);
    if (!auth) return send(401, { error: "请先登录" }, req.origin, req);
    const saved = await store.getState(auth.user.userId);
    return send(200, saved || { recent: [], read: {} }, req.origin, req);
  }

  async function writeState(req, body) {
    const auth = await userFromToken(req.headers);
    if (!auth) return send(401, { error: "请先登录" }, req.origin, req);
    if (body.__tooBig) return send(413, { error: "阅读记录太大" }, req.origin, req);
    const nowMs = now();
    const userKey = "stuser:" + auth.user.userId;
    const userLimit = await loadLimit(userKey, nowMs);
    const ipLimit = await loadLimit("stip:" + req.ip, nowMs);
    if ((userLimit.lastSent && nowMs - userLimit.lastSent < STATE_GAP) || userLimit.hourCount >= STATE_HOUR || ipLimit.hourCount >= STATE_IP_HOUR) {
      return send(429, { error: "同步太频繁，请稍后再试" }, req.origin, req);
    }
    const saved = (await store.getState(auth.user.userId)) || { recent: [], read: {} };
    const merged = mergeHistory(body, saved, nowMs);
    await store.putState(auth.user.userId, merged);
    userLimit.hourCount += 1;
    userLimit.lastSent = nowMs;
    ipLimit.hourCount += 1;
    await store.putLimit(userKey, userLimit);
    await store.putLimit("stip:" + req.ip, ipLimit);
    return send(200, merged, req.origin, req);
  }

  return async function handle(raw) {
    const headers = lowerHeaders(raw.headers);
    const origin = String(raw.origin || headers.origin || "").trim();
    const req = {
      method: raw.method,
      path: raw.path,
      headers: headers,
      body: raw.body,
      origin: origin,
      ip: raw.ip || clientIp(headers, raw.sourceIp),
      domainName: raw.domainName || "",
    };
    if (!authSecret || authSecret.length < 16) return send(500, { error: "服务未配置完成" }, origin, req);
    if (origin && !allowed.has(origin)) return send(403, { error: "这个网站不能调用账号接口" }, origin, req);
    const method = String(req.method || "GET").toUpperCase();
    const path = String(req.path || "/").split("?")[0].replace(/\/+$/, "") || "/";
    if (method === "OPTIONS") {
      if (origin && !allowed.has(origin)) return send(403, { error: "这个网站不能调用账号接口" }, origin, req);
      return {
        status: 204,
        headers: Object.assign({ "cache-control": "no-store" }, cors(origin, req)),
        body: "",
      };
    }
    const body = method === "GET" || method === "DELETE" ? {} : readJson(req.body);
    if (body == null) return send(400, { error: "请求格式不正确" }, origin, req);
    try {
      if (method === "GET" && path === "/health") return send(200, { ok: true }, origin, req);
      if (method === "POST" && path === "/auth/request-code") return await requestCode(Object.assign({ origin: origin }, req), body);
      if (method === "POST" && path === "/auth/verify") return await verify(Object.assign({ origin: origin }, req), body);
      if (method === "POST" && path === "/auth/logout") return await logout(Object.assign({ origin: origin }, req));
      if (method === "DELETE" && path === "/account") return await removeAccount(Object.assign({ origin: origin }, req));
      if (method === "GET" && path === "/me") return await me(Object.assign({ origin: origin }, req));
      if (method === "GET" && path === "/state") return await readState(Object.assign({ origin: origin }, req));
      if (method === "PUT" && path === "/state") return await writeState(Object.assign({ origin: origin }, req), body);
      if (method === "POST" && path === "/events") return await postEvents(Object.assign({ origin: origin }, req), body);
      return send(404, { error: "没有这个接口" }, origin);
    } catch (err) {
      console.error(err);
      return send(500, { error: "服务暂时不可用" }, origin);
    }
  };
}

module.exports = {
  DEFAULT_ORIGINS: DEFAULT_ORIGINS,
  createApp: createApp,
  normalizeEmail: normalizeEmail,
  clientIp: clientIp,
  lowerHeaders: lowerHeaders,
};
