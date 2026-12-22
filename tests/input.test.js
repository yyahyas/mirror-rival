import { describe, expect, it } from 'vitest';
import { createPlayerInput } from '../src/input/playerInput.js';

describe('player input', () => {
  it('counts a tap that starts and ends between two steps', () => {
    const input = createPlayerInput();
    input.setHeld('keyboard', new Set(['punch']));
    input.setHeld('keyboard', new Set());
    expect(input.readCommand().punch).toBe(true);
    expect(input.readCommand().punch).toBe(false);
  });

  it('does not repeat a held punch or jump', () => {
    const input = createPlayerInput();
    input.setHeld('touch', new Set(['punch', 'jump']));
    input.readCommand();
    input.setHeld('touch', new Set(['punch', 'jump']));
    expect(input.readCommand()).toMatchObject({ punch: false, jump: false });
  });

  it('allows moving and punching together', () => {
    const input = createPlayerInput();
    input.setHeld('touch', new Set(['right', 'punch']));
    expect(input.readCommand()).toMatchObject({ move: 1, punch: true });
  });

  it('follows the newest direction when both are held', () => {
    const input = createPlayerInput();
    input.setHeld('keyboard', new Set(['left']));
    input.setHeld('keyboard', new Set(['left', 'right']));
    expect(input.readCommand().move).toBe(1);
    input.setHeld('keyboard', new Set(['left']));
    expect(input.readCommand().move).toBe(-1);
  });

  it('lets go of everything on request', () => {
    const input = createPlayerInput();
    input.setHeld('touch', new Set(['left', 'block']));
    input.releaseAll();
    expect(input.readCommand()).toEqual({ move: 0, block: false, jump: false, punch: false });
  });
});
