import { VirtualTouchInput } from './input';

export class TouchControls {
  private root: HTMLDivElement;
  private stickBase: HTMLDivElement;
  private stickKnob: HTMLDivElement;
  private stickTouchId: number | null = null;
  private input: VirtualTouchInput;
  private visible = false;

  constructor(parent: HTMLElement, input: VirtualTouchInput) {
    this.input = input;

    this.root = document.createElement('div');
    this.root.className = 'touch-controls hidden';
    this.root.innerHTML = `
      <div class="touch-stick-zone" id="touch-stick-zone">
        <div class="touch-stick-base" id="touch-stick-base">
          <div class="touch-stick-knob" id="touch-stick-knob"></div>
        </div>
      </div>
      <div class="touch-buttons-zone">
        <button class="touch-btn touch-dash" data-btn="dash" type="button">DASH</button>
        <div class="touch-btn-row">
          <button class="touch-btn touch-jump" data-btn="jump" type="button">JUMP</button>
          <button class="touch-btn touch-fire" data-btn="shoot" type="button">FIRE</button>
        </div>
      </div>
    `;
    parent.appendChild(this.root);

    this.stickBase = this.root.querySelector('#touch-stick-base')!;
    this.stickKnob = this.root.querySelector('#touch-stick-knob')!;

    this.bindJoystick();
    this.bindButtons();

    // Auto-enable on coarse-pointer / Android / touch devices
    const isTouch =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      /Android|iPhone|iPad/i.test(navigator.userAgent);
    this.setVisible(isTouch);
  }

  public setVisible(show: boolean) {
    this.visible = show;
    this.root.classList.toggle('hidden', !show);
    if (!show) {
      this.resetAll();
    }
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public setGameplayActive(active: boolean) {
    this.root.classList.toggle('gameplay-active', active);
    if (!active) {
      this.resetAll();
    }
  }

  private resetAll() {
    this.stickTouchId = null;
    this.input.left = false;
    this.input.right = false;
    this.input.up = false;
    this.input.down = false;
    this.input.shoot = false;
    this.input.jump = false;
    this.input.dash = false;
    this.stickKnob.style.transform = 'translate(0px, 0px)';
    this.root.querySelectorAll('.touch-btn.pressed').forEach((el) => el.classList.remove('pressed'));
  }

  private bindJoystick() {
    const zone = this.root.querySelector('#touch-stick-zone') as HTMLDivElement;

    const updateFromPoint = (clientX: number, clientY: number) => {
      const rect = this.stickBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const maxR = rect.width * 0.42;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(dist, maxR);
      const ang = Math.atan2(dy, dx);

      const kx = Math.cos(ang) * clampedDist;
      const ky = Math.sin(ang) * clampedDist;
      this.stickKnob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;

      // 8-way deadzone & directional thresholds
      const dead = maxR * 0.24;
      if (dist < dead) {
        this.input.left = false;
        this.input.right = false;
        this.input.up = false;
        this.input.down = false;
      } else {
        const nx = dx / dist;
        const ny = dy / dist;
        this.input.left = nx < -0.38;
        this.input.right = nx > 0.38;
        this.input.up = ny < -0.38;
        this.input.down = ny > 0.38;
      }
    };

    zone.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        if (this.stickTouchId === null && e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          this.stickTouchId = t.identifier;
          updateFromPoint(t.clientX, t.clientY);
        }
      },
      { passive: false }
    );

    zone.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.stickTouchId) {
            updateFromPoint(t.clientX, t.clientY);
            break;
          }
        }
      },
      { passive: false }
    );

    const endStick = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.stickTouchId) {
          this.stickTouchId = null;
          this.input.left = false;
          this.input.right = false;
          this.input.up = false;
          this.input.down = false;
          this.stickKnob.style.transform = 'translate(0px, 0px)';
          break;
        }
      }
    };

    zone.addEventListener('touchend', endStick, { passive: false });
    zone.addEventListener('touchcancel', endStick, { passive: false });
  }

  private bindButtons() {
    const buttons = this.root.querySelectorAll<HTMLButtonElement>('.touch-btn');
    buttons.forEach((btn) => {
      const key = btn.dataset.btn as 'shoot' | 'jump' | 'dash';
      let activeTouchId: number | null = null;

      btn.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          if (activeTouchId === null && e.changedTouches.length > 0) {
            activeTouchId = e.changedTouches[0].identifier;
            this.input[key] = true;
            btn.classList.add('pressed');
          }
        },
        { passive: false }
      );

      const release = (e: TouchEvent) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === activeTouchId) {
            activeTouchId = null;
            this.input[key] = false;
            btn.classList.remove('pressed');
            break;
          }
        }
      };

      btn.addEventListener('touchend', release, { passive: false });
      btn.addEventListener('touchcancel', release, { passive: false });
    });
  }
}
