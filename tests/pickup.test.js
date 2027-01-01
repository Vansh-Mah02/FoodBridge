const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadFoodBridge() {
  const window = {};
  const context = vm.createContext({
    localStorage: { getItem: () => null, setItem() {} },
    document: { addEventListener() {} },
    window,
  });
  const source = fs.readFileSync(path.join(__dirname, "..", "script.js"), "utf8");
  vm.runInContext(source, context);
  vm.runInContext(`
    renderListings = () => {};
    openPickupModal = () => {};
    toast = (...args) => { window.lastToast = args; };
    simulatePickupProgress = () => {};
    updateDashboard = () => {};
  `, context);
  return { context, window };
}

test("expired and unavailable donations cannot receive pickup requests", () => {
  const { context, window } = loadFoodBridge();
  vm.runInContext(`
    State.donations = [
      { id: "expired", status: "available", availableUntil: new Date(Date.now() - 1).toISOString() },
      { id: "closed", status: "delivered", availableUntil: new Date(Date.now() + 60000).toISOString() }
    ];
    requestPickup("expired");
    requestPickup("closed");
  `, context);

  assert.equal(vm.runInContext("State.pickups.length", context), 0);
  assert.equal(window.lastToast[0], "Donation Unavailable");
});

test("a current available donation can receive a pickup request", () => {
  const { context } = loadFoodBridge();
  vm.runInContext(`
    State.donations = [
      { id: "fresh", status: "available", availableUntil: new Date(Date.now() + 60000).toISOString(), address: "Test address" }
    ];
    requestPickup("fresh");
  `, context);

  assert.equal(vm.runInContext("State.pickups.length", context), 1);
  assert.equal(vm.runInContext("State.pickups[0].donationId", context), "fresh");
});
