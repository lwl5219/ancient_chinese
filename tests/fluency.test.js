"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

async function island() {
  const html = fs.readFileSync(path.join(__dirname, "../www/pinyin-fluency/index.html"), "utf8");
  const textContent = html.split('id="curriculum" type="application/json">')[1].split("</script>")[0];
  const src = html.split('<script type="module">')[1].split("</script>")[0];
  const frames = new Set(), elements = new Map();
  function element() {
    return { style: {}, listeners: {}, dataset: {}, append() {}, remove() {}, setAttribute() {},
      addEventListener(type, fn) { this.listeners[type] = fn; },
      setPointerCapture(id) { this.capture = id; },
    };
  }
  function get(selector) {
    if (selector === "#modal.open") return get("#modal").open ? get("#modal") : null;
    if (selector === "#modal .panel") return null;
    if (!elements.has(selector)) elements.set(selector, element());
    return elements.get(selector);
  }
  get("#modal").classList = { toggle(key, on) { get("#modal")[key] = on; } };
  const buttons = Array.from(html.matchAll(/<button data-move="(\w+)"/g),
    ([, move]) => ({ ...element(), dataset: { move } }));
  get("#movePad").querySelectorAll = () => buttons;
  const document = { ...element(), getElementById: () => ({ textContent }), querySelector: get, createElement: element };
  const window = element();
  // Exercise the shipped scene, camera, stations and collision code without a GPU.
  const THREE = await import("../www/shared/three/three.module.js");
  class WebGLRenderer {
    shadowMap = {};
    count = 0;
    setSize() {}
    setPixelRatio() {}
    render() { this.count++; }
  }
  const context = { window, document, performance, innerWidth: 390, innerHeight: 844, devicePixelRatio: 2,
    localStorage: { getItem() {}, setItem() {} }, THREE: { ...THREE, WebGLRenderer },
    requestAnimationFrame(fn) { frames.add(fn); return fn; }, cancelAnimationFrame(fn) { frames.delete(fn); },
  };
  vm.runInNewContext(src.slice(0, src.indexOf("\nrenderHUD();")) + `
    world = new IslandWorld(THREE);
    globalThis.app = { world, UI, showPage, closePanel, setModalOpen };
  `, context);
  context.app.world.clock.getDelta = () => 0.04;
  function tick() {
    for (const fn of [...frames]) { frames.delete(fn); fn(); }
  }
  return { ...context.app, document, window, get, frames, tick, up: buttons.find(b => b.dataset.move === "ArrowUp") };
}

test("touch movement reaches the quest station and releases independently of the keyboard", async () => {
  const { world, tick, up, get, window } = await island();
  const station = world.interactives.find(obj => obj.userData.action === "begin");
  assert.equal(world.player.distanceTo(station.position), 10);
  const pointer = { pointerId: 4, button: 0 };
  up.listeners.pointerdown(pointer);
  assert.equal(up.capture, 4);
  for (let i = 0; i < 7; i++) tick();
  up.listeners.pointerup(pointer);
  const stopped = world.player.clone();
  tick();
  assert.ok(stopped.equals(world.player));
  let action;
  world.act = name => { action = name; };
  assert.equal(get("#useNearby").disabled, false);
  get("#useNearby").listeners.click();
  assert.equal(action, "begin");
  for (const type of ["pointercancel", "lostpointercapture"]) {
    up.listeners.pointerdown(pointer);
    up.listeners[type](pointer);
    tick();
    assert.ok(stopped.equals(world.player));
  }
  window.listeners.keydown({ code: "KeyW", target: {}, preventDefault() {} });
  up.listeners.pointerdown(pointer);
  up.listeners.pointerup(pointer);
  tick();
  assert.ok(world.player.z < stopped.z);
  window.listeners.keyup({ code: "KeyW" });

  // The map is now slightly closer, but directly tapping the station still works.
  action = null;
  world.scene.updateMatrixWorld();
  world.camera.updateMatrixWorld();
  const center = station.children[0].getWorldPosition(new world.T.Vector3()).project(world.camera);
  const tap = { ...pointer, clientX: (center.x + 1) * 195, clientY: (1 - center.y) * 422 };
  world.canvas.releasePointerCapture = () => {};
  world.canvas.listeners.pointerdown(tap);
  world.canvas.listeners.pointerup(tap);
  assert.equal(action, "begin");
});

test("modal and hidden pages stop rendering, but delivery and returning to the world resume once", async () => {
  const { world, UI, document, tick, frames, showPage, closePanel, setModalOpen, up, get } = await island();
  tick();
  up.listeners.pointerdown({ pointerId: 3, button: 0 });
  showPage("fluency");
  tick();
  assert.equal(world.renderer.count, 1);
  assert.equal(frames.size, 0);
  assert.equal(world.touchKeys.size, 0);
  document.hidden = true;
  document.listeners.visibilitychange();
  closePanel();
  assert.equal(frames.size, 0);
  document.hidden = false;
  document.listeners.visibilitychange();
  document.listeners.visibilitychange();
  tick();
  assert.equal(world.renderer.count, 2);
  assert.equal(frames.size, 1);
  document.hidden = true;
  document.listeners.visibilitychange();
  assert.equal(frames.size, 0);
  showPage("settings");
  document.hidden = false;
  document.listeners.visibilitychange();
  tick();
  assert.equal(world.renderer.count, 2);
  UI.page = "quest";
  UI.delivery = true;
  setModalOpen(false);
  tick();
  assert.equal(get("#movePad").hidden, true);
  assert.equal(world.renderer.count, 3);
});
