export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  shoot: boolean;
  jump: boolean;
  jumpPressed: boolean;
  dashPressed: boolean;
  aimLock: boolean;
  pausePressed: boolean;
}

const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA',
];

export interface VirtualTouchInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  shoot: boolean;
  jump: boolean;
  dash: boolean;
}

export class InputManager {
  private keys = new Set<string>();
  private prevJump = false;
  private prevDash = false;
  private prevPause = false;
  private konamiIndex = 0;
  private onKonamiCallback?: () => void;
  public readonly touch: VirtualTouchInput = {
    left: false,
    right: false,
    up: false,
    down: false,
    shoot: false,
    jump: false,
    dash: false,
  };

  constructor(onKonami?: () => void) {
    this.onKonamiCallback = onKonami;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
    ) {
      e.preventDefault();
    }
    this.keys.add(e.code);

    // Konami code detector
    if (e.code === KONAMI_SEQUENCE[this.konamiIndex]) {
      this.konamiIndex++;
      if (this.konamiIndex === KONAMI_SEQUENCE.length) {
        this.konamiIndex = 0;
        this.onKonamiCallback?.();
      }
    } else if (e.code === KONAMI_SEQUENCE[0]) {
      this.konamiIndex = 1;
    } else {
      this.konamiIndex = 0;
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleBlur = () => {
    this.keys.clear();
  };

  public poll(): InputState {
    let left = this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touch.left;
    let right = this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touch.right;
    let up = this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.touch.up;
    let down = this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.touch.down;
    let shoot =
      this.keys.has('KeyJ') ||
      this.keys.has('KeyZ') ||
      this.keys.has('KeyF') ||
      this.keys.has('Enter') ||
      this.touch.shoot;
    let jump =
      this.keys.has('KeyK') ||
      this.keys.has('KeyX') ||
      this.keys.has('Space') ||
      this.touch.jump;
    let dash =
      this.keys.has('KeyC') ||
      this.keys.has('KeyE') ||
      this.keys.has('ControlLeft') ||
      this.touch.dash;
    let aimLock =
      this.keys.has('KeyL') ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight');
    let pause = this.keys.has('KeyP') || this.keys.has('Escape');

    // Gamepad API support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      const axX = pad.axes[0] ?? 0;
      const axY = pad.axes[1] ?? 0;
      if (axX < -0.35 || pad.buttons[14]?.pressed) left = true;
      if (axX > 0.35 || pad.buttons[15]?.pressed) right = true;
      if (axY < -0.35 || pad.buttons[12]?.pressed) up = true;
      if (axY > 0.35 || pad.buttons[13]?.pressed) down = true;
      if (pad.buttons[2]?.pressed || pad.buttons[5]?.pressed) shoot = true;
      if (pad.buttons[0]?.pressed) jump = true;
      if (pad.buttons[1]?.pressed || pad.buttons[7]?.pressed) dash = true;
      if (pad.buttons[4]?.pressed || pad.buttons[6]?.pressed) aimLock = true;
      if (pad.buttons[9]?.pressed) pause = true;
    }

    const jumpPressed = jump && !this.prevJump;
    const dashPressed = dash && !this.prevDash;
    const pausePressed = pause && !this.prevPause;
    this.prevJump = jump;
    this.prevDash = dash;
    this.prevPause = pause;

    return {
      left,
      right,
      up,
      down,
      shoot,
      jump,
      jumpPressed,
      dashPressed,
      aimLock,
      pausePressed,
    };
  }

  public destroy() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
