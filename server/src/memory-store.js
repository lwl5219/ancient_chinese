"use strict";

const { randomUUID } = require("node:crypto");

function write(map, key, row, previous) {
  const current = map.get(key);
  if (previous !== undefined) {
    if (previous ? !current || current.revision !== previous.revision : current) {
      throw Object.assign(new Error("Concurrent write"), { code: "OTSConditionCheckFail" });
    }
    if (row) row = { ...row, revision: randomUUID() };
  }
  if (row) map.set(key, clone(row));
  else map.delete(key);
}

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function createMemoryStore() {
  const users = new Map();
  const codes = new Map();
  const limits = new Map();
  const sessions = new Map();
  const events = [];
  const states = new Map();
  return {
    async getUser(email) {
      const user = clone(users.get(email) || null);
      if (user && !Array.isArray(user.sessionHashes)) user.sessionHashes = [];
      return user;
    },
    async putUser(user, previous) { write(users, user.email, user, previous); },
    async deleteUser(email, previous) { write(users, email, null, previous); },
    async getCode(email) { return clone(codes.get(email) || null); },
    async putCode(email, row, previous) { write(codes, email, row, previous); },
    async deleteCode(email, previous) { write(codes, email, null, previous); },
    async getLimit(id) { return clone(limits.get(id) || null); },
    async putLimit(id, row, previous) { write(limits, id, row, previous); },
    async deleteLimit(id) { limits.delete(id); },
    async getSession(tokenHash) { return clone(sessions.get(tokenHash) || null); },
    async putSession(tokenHash, row) { sessions.set(tokenHash, clone(row)); },
    async deleteSession(tokenHash) { sessions.delete(tokenHash); },
    async putEvents(rows) { rows.forEach(function (row) { events.push(clone(row)); }); },
    async deleteEventsForUser(userId) {
      for (let i = events.length - 1; i >= 0; i -= 1) {
        if (events[i].userId === userId) events.splice(i, 1);
      }
    },
    async getState(userId) { return clone(states.get(userId) || null); },
    async putState(userId, row) { states.set(userId, clone(row)); },
    async deleteState(userId) { states.delete(userId); },
    dump() {
      return { users: users, codes: codes, limits: limits, sessions: sessions, events: events, states: states };
    },
  };
}

module.exports = { createMemoryStore };
