const test = require("node:test")
const assert = require("node:assert/strict")

const {
  createInitialState,
  nextMode,
  transitionToNextMode,
  resetTimer,
  DEFAULT_CONFIG,
} = require("../.tmp-test/timer-machine.js")
const { formatRemainingTime } = require("../.tmp-test/format.js")

test("createInitialState starts in focus mode with correct total", () => {
  const state = createInitialState(DEFAULT_CONFIG)
  assert.equal(state.mode, "focus")
  assert.equal(state.status, "idle")
  assert.equal(state.totalMs, DEFAULT_CONFIG.focusMin * 60 * 1000)
  assert.equal(state.remainingMs, state.totalMs)
})

test("nextMode chooses break and longBreak at configured interval", () => {
  const cfg = { ...DEFAULT_CONFIG, longBreakInterval: 3 }
  const s1 = { mode: "focus", completedFocusSessions: 0 }
  const s2 = { mode: "focus", completedFocusSessions: 2 }
  const s3 = { mode: "break", completedFocusSessions: 2 }
  assert.equal(nextMode(s1, cfg), "break")
  assert.equal(nextMode(s2, cfg), "longBreak")
  assert.equal(nextMode(s3, cfg), "focus")
})

test("transitionToNextMode increments completed sessions only after focus", () => {
  const fromFocus = {
    status: "running",
    mode: "focus",
    remainingMs: 0,
    totalMs: 1000,
    completedFocusSessions: 1,
  }
  const nextFromFocus = transitionToNextMode(fromFocus, DEFAULT_CONFIG)
  assert.equal(nextFromFocus.completedFocusSessions, 2)

  const fromBreak = {
    ...fromFocus,
    mode: "break",
    completedFocusSessions: 2,
  }
  const nextFromBreak = transitionToNextMode(fromBreak, DEFAULT_CONFIG)
  assert.equal(nextFromBreak.completedFocusSessions, 2)
})

test("resetTimer restores remaining time for current mode", () => {
  const state = {
    status: "paused",
    mode: "longBreak",
    remainingMs: 1500,
    totalMs: 1500,
    completedFocusSessions: 4,
  }
  const reset = resetTimer(state, DEFAULT_CONFIG)
  assert.equal(reset.status, "idle")
  assert.equal(reset.totalMs, DEFAULT_CONFIG.longBreakMin * 60 * 1000)
  assert.equal(reset.remainingMs, reset.totalMs)
})

test("formatRemainingTime updates immediately when running", () => {
  assert.equal(formatRemainingTime(25 * 60 * 1000, "running"), "25:00")
  assert.equal(formatRemainingTime(25 * 60 * 1000 - 1, "running"), "24:59")
  assert.equal(formatRemainingTime(25 * 60 * 1000 - 1, "idle"), "25:00")
})
