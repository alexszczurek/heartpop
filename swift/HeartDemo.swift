// HeartDemo — like-button animation
// Squash tracks the press; on release the heart fills red with a spring
// pop and bursts particles around it.
//
// Run with:  swift HeartDemo.swift

import SwiftUI
import AppKit

// MARK: - Particle model

struct Particle: Identifiable {
    let id = UUID()
    let angle: Double        // radians, direction of travel
    let distance: CGFloat    // how far it flies
    let size: CGFloat
    let color: Color
    let isHeart: Bool
    let flight: Double       // per-particle duration — jitter breaks uniformity
    let fall: CGFloat        // gravity drift once momentum dies
    let spin: Double         // degrees of tumble over the flight

    static func burst(count: Int = 14) -> [Particle] {
        let palette: [Color] = [.red, .pink, .orange,
                                Color(red: 1.0, green: 0.35, blue: 0.55),
                                Color(red: 1.0, green: 0.6, blue: 0.3)]
        return (0..<count).map { i in
            let baseAngle = (Double(i) / Double(count)) * 2 * .pi
            return Particle(
                angle: baseAngle + Double.random(in: -0.25...0.25),
                distance: CGFloat.random(in: 55...95),
                size: CGFloat.random(in: 5...10),
                color: palette.randomElement()!,
                isHeart: Bool.random(),
                flight: Double.random(in: 0.45...0.7),
                fall: CGFloat.random(in: 18...40),
                spin: Double.random(in: -70...70)
            )
        }
    }
}

struct ParticleView: View {
    let particle: Particle
    @State private var flown = false
    @State private var entered = false
    @State private var fallen = false
    @State private var faded = false

    // launch from the heart's rim, not its dead center
    private let spawnRadius: CGFloat = 24

    var body: some View {
        Group {
            if particle.isHeart {
                Image(systemName: "heart.fill")
                    .font(.system(size: particle.size))
            } else {
                Circle()
                    .frame(width: particle.size, height: particle.size)
            }
        }
        .foregroundStyle(particle.color)
        .rotationEffect(.degrees(flown ? particle.spin : 0))
        .offset(x: cos(particle.angle) * (flown ? particle.distance : spawnRadius),
                y: sin(particle.angle) * (flown ? particle.distance : spawnRadius)
                    + (fallen ? particle.fall : 0))
        .scaleEffect(entered ? (faded ? 0.3 : 1.0) : 0.4)
        .opacity(faded ? 0 : 1)
        .onAppear {
            let flight = particle.flight
            // momentum: strong expo fling outward, per-particle duration
            withAnimation(.timingCurve(0.19, 1, 0.22, 1, duration: flight)) { flown = true }
            // pop up to full size right out of the gate
            withAnimation(.easeOut(duration: 0.12)) { entered = true }
            // gravity accelerates in as the fling decays — no dead stop in mid-air
            withAnimation(.easeIn(duration: flight * 0.8).delay(flight * 0.3)) { fallen = true }
            // fade out while still falling, never while frozen
            withAnimation(.easeOut(duration: 0.3).delay(flight * 0.45)) { faded = true }
        }
        .allowsHitTesting(false)
    }
}

// MARK: - Heart buttons

private let outlineGray = Color(red: 0.82, green: 0.82, blue: 0.82)
private let heartRed = Color(red: 0.98, green: 0.20, blue: 0.16)

/// Squash tracks the press, spring pop + particle burst on release.
struct JuicyHeart: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var liked = false
    @State private var scale = 1.0
    @State private var pressed = false
    @State private var hovering = false
    @State private var particles: [Particle] = []

    var body: some View {
        ZStack {
            ForEach(particles) { p in
                ParticleView(particle: p)
            }
            Image(systemName: liked ? "heart.fill" : "heart")
                .font(.system(size: 76, weight: .medium))
                .foregroundStyle(liked ? heartRed : outlineGray)
                .scaleEffect(scale * (hovering && !pressed ? 1.02 : 1.0))
                .contentShape(Rectangle())
                .gesture(
                    DragGesture(minimumDistance: 0)
                        .onChanged { _ in
                            guard !pressed else { return }
                            pressed = true
                            press()
                        }
                        .onEnded { _ in
                            pressed = false
                            release()
                        }
                )
                .onHover { over in
                    withAnimation(.easeOut(duration: 0.12)) {
                        hovering = over && !reduceMotion
                    }
                    if over { NSCursor.pointingHand.push() } else { NSCursor.pop() }
                }
        }
    }

    private func press() {
        guard !reduceMotion else { return }
        // squash tracks the finger: deep when about to like, subtle when unliking
        withAnimation(.easeOut(duration: 0.12)) {
            scale = liked ? 0.95 : 0.72
        }
    }

    private func release() {
        if reduceMotion {
            // gentler, not zero: keep the fill change, drop movement and confetti
            withAnimation(.easeOut(duration: 0.15)) { liked.toggle() }
            return
        }
        if liked {
            // unliking is quiet — the spring retargets from wherever scale is now
            withAnimation(.easeOut(duration: 0.15)) {
                liked = false
                scale = 1.0
            }
            return
        }
        liked = true
        spawnBurst()
        // one clean overshoot (no bounce on the way up), then a single settle
        withAnimation(.snappy(duration: 0.2)) {
            scale = 1.28
        } completion: {
            withAnimation(.bouncy) { scale = 1.0 }
        }
    }

    private func spawnBurst() {
        // spawned at release, so the fling starts on the same frame as the pop
        let burst = Particle.burst()
        particles.append(contentsOf: burst)
        let ids = Set(burst.map(\.id))
        // cleanup only — every particle has faded out well before this
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) {
            particles.removeAll { ids.contains($0.id) }
        }
    }
}

// MARK: - App

struct ContentView: View {
    var body: some View {
        JuicyHeart()
            .frame(width: 640, height: 640)
            .background(Color.white)
            .environment(\.colorScheme, .light)
    }
}

struct HeartDemoApp: App {
    init() {
        NSApplication.shared.setActivationPolicy(.regular)
        DispatchQueue.main.async {
            NSApp.activate(ignoringOtherApps: true)
        }
    }

    var body: some Scene {
        WindowGroup("Heart Demo") {
            ContentView()
        }
        .windowResizability(.contentSize)
    }
}

HeartDemoApp.main()
