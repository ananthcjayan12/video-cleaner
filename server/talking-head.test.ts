import assert from 'node:assert/strict';
import test from 'node:test';
import { FACE_WINDOW_SEC, faceWindow } from './talking-head.js';

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('a short face moment gets real speech on both sides, filling one window', () => {
  const w = faceWindow(36.78, 39.18, 50.9);
  close(w.end - w.start, FACE_WINDOW_SEC);
  close(w.pre, (FACE_WINDOW_SEC - 2.4) / 2);
  close(w.start + w.pre, 36.78);
});

test('a moment at the end of the narration takes its spare speech from before', () => {
  const w = faceWindow(48.38, 50.9, 50.9);
  close(w.end, 50.9);
  close(w.end - w.start, FACE_WINDOW_SEC);
  close(w.start + w.pre, 48.38);
});

test('a moment at the start takes its spare speech from after', () => {
  const w = faceWindow(0.2, 2.2, 50);
  close(w.start, 0);
  close(w.pre, 0.2);
  close(w.end, FACE_WINDOW_SEC);
});

test('a long moment, or an unknown narration length, is used as it is', () => {
  assert.deepEqual(faceWindow(10, 14, 50), { start: 10, end: 14, pre: 0 });
  assert.deepEqual(faceWindow(10, 12, 0), { start: 10, end: 12, pre: 0 });
});

test('a narration shorter than one window is used whole', () => {
  const w = faceWindow(0.5, 2, 2.5);
  close(w.start, 0); close(w.end, 2.5); close(w.pre, 0.5);
});
