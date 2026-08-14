# heartpop

A like button with feel — press-tracked squash, one-overshoot spring pop, and a particle burst with actual physics. Built twice: **SwiftUI** and **vanilla JS** (zero dependencies).

**[Live demo →](https://alexszczurek.github.io/heartpop/)**

## Why it feels right

- **Squash tracks your press.** The heart compresses the moment you press down and stays compressed while you hold — the pop and confetti fire on release. Feedback belongs to the finger; response belongs to the system.
- **One overshoot, not a wobble.** Scale travels 0.72 → 1.28 → 1.0: no bounce on the way up, a single bouncy settle at the end.
- **Particles behave like debris, not a diagram.** Per-particle duration jitter (0.45–0.7s), gravity easing in as momentum decays (no dead stops in mid-air), launch from the heart's rim, tumble, and a fade that always finishes while they're still moving.
- **Unliking is quiet.** A 150ms fade, nothing else. The contrast is what makes the like feel celebratory.
- **Interruptible.** Springs and CSS transitions retarget from their current state — mash the button as fast as you like.
- **Reduced motion respected.** The fill still fades (state stays legible); squash, pop, and particles are dropped.
- Only `transform` and `opacity` animate. 60fps with everything flying.

## Use it

| Version | File | Run |
| --- | --- | --- |
| Web | [`web/heart.html`](web/heart.html) | Open it in a browser — single self-contained file |
| SwiftUI (macOS) | [`swift/HeartDemo.swift`](swift/HeartDemo.swift) | `swift HeartDemo.swift` |

Copy either file into your project and tweak. The knobs that matter: squash depth (`0.72`), overshoot (`1.28`), particle count (`14`), flight distance (`55–95`), and flight-time jitter (`0.45–0.7s`).

## Credit

Inspired by [Emil Kowalski](https://animations.dev)'s "Meh vs Yay" like-button demo. The principles baked in here — press feedback, spring restraint, interruptibility — are from his *Animations on the Web* course.

## License

MIT — take it, ship it.
