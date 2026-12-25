#!/usr/bin/env python3
"""Gera os efeitos e a trilha originais de Protocolo Aurora."""

from __future__ import annotations

import math
import os
import struct
import wave

SR = 22050
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "audio")


def clamp(value: float) -> int:
    return max(-32767, min(32767, int(value * 32767)))


def write_wav(name: str, samples: list[float]) -> None:
    path = os.path.join(OUT, name)
    with wave.open(path, "w") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(SR)
        wav.writeframes(b"".join(struct.pack("<h", clamp(s)) for s in samples))
    print(f"gerado {path} ({len(samples) / SR:.2f}s)")


def envelope(i: int, n: int, attack: float = 0.01, release: float = 0.08) -> float:
    t = i / SR
    dur = n / SR
    if t < attack:
        return t / max(attack, 1e-6)
    if t > dur - release:
        return max(0.0, (dur - t) / max(release, 1e-6))
    return 1.0


def osc(kind: str, freq: float, t: float) -> float:
    phase = (t * freq) % 1.0
    if kind == "square":
        return 1.0 if phase < 0.5 else -1.0
    if kind == "tri":
        return 4.0 * abs(phase - 0.5) - 1.0
    if kind == "saw":
        return 2.0 * phase - 1.0
    return math.sin(2.0 * math.pi * freq * t)


def tone(
    freq: float,
    dur: float,
    vol: float = 0.28,
    kind: str = "square",
    attack: float = 0.008,
    release: float = 0.06,
) -> list[float]:
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        out.append(osc(kind, freq, t) * vol * envelope(i, n, attack, release))
    return out


def silence(dur: float) -> list[float]:
    return [0.0] * int(SR * dur)


def mix(*tracks: list[float]) -> list[float]:
    length = max(len(t) for t in tracks)
    out = [0.0] * length
    for track in tracks:
        for i, sample in enumerate(track):
            out[i] += sample
    peak = max((abs(s) for s in out), default=1.0)
    if peak > 0.95:
        out = [s * 0.95 / peak for s in out]
    return out


def concat(*parts: list[float]) -> list[float]:
    out: list[float] = []
    for part in parts:
        out.extend(part)
    return out


def noise_burst(dur: float, vol: float = 0.12) -> list[float]:
    n = int(SR * dur)
    seed = 1337
    out = []
    for i in range(n):
        seed = (1103515245 * seed + 12345) & 0x7FFFFFFF
        raw = (seed / 0x7FFFFFFF) * 2.0 - 1.0
        out.append(raw * vol * envelope(i, n, 0.002, dur * 0.7))
    return out


def melody(notes: list[tuple[float, float]], kind: str = "square", vol: float = 0.18) -> list[float]:
    parts = []
    for freq, dur in notes:
        if freq <= 0:
            parts.append(silence(dur))
        else:
            parts.append(tone(freq, dur, vol=vol, kind=kind, release=min(0.08, dur * 0.4)))
    return concat(*parts)


def bassline(notes: list[tuple[float, float]], vol: float = 0.16) -> list[float]:
    return melody(notes, kind="tri", vol=vol)


def build_title() -> list[float]:
    # Tema em lá menor, 8 compassos, pensado para loop.
    lead = melody(
        [
            (440.00, 0.22),
            (523.25, 0.22),
            (659.25, 0.22),
            (523.25, 0.22),
            (587.33, 0.22),
            (659.25, 0.22),
            (783.99, 0.44),
            (659.25, 0.22),
            (587.33, 0.22),
            (523.25, 0.22),
            (440.00, 0.22),
            (392.00, 0.22),
            (440.00, 0.44),
            (0.0, 0.22),
            (329.63, 0.22),
            (392.00, 0.22),
            (440.00, 0.22),
            (523.25, 0.22),
            (493.88, 0.22),
            (440.00, 0.22),
            (392.00, 0.44),
            (440.00, 0.66),
            (0.0, 0.22),
        ],
        kind="square",
        vol=0.14,
    )
    bass = bassline(
        [
            (110.00, 0.44),
            (110.00, 0.44),
            (146.83, 0.44),
            (146.83, 0.44),
            (130.81, 0.44),
            (130.81, 0.44),
            (98.00, 0.44),
            (110.00, 0.44),
            (110.00, 0.44),
            (110.00, 0.44),
            (146.83, 0.44),
            (164.81, 0.44),
            (130.81, 0.44),
            (98.00, 0.44),
            (110.00, 0.88),
        ]
    )
    pulse = []
    beat = 0.22
    for i in range(32):
        freq = 880.0 if i % 4 == 0 else 0.0
        pulse.extend(tone(freq, beat, vol=0.05, kind="tri") if freq else silence(beat))
    length = max(len(lead), len(bass), len(pulse))
    lead += [0.0] * (length - len(lead))
    bass += [0.0] * (length - len(bass))
    pulse += [0.0] * (length - len(pulse))
    return mix(lead, bass, pulse)


def build_ambiente() -> list[float]:
    n = int(SR * 6.0)
    seed = 99
    rain = []
    hum = []
    for i in range(n):
        t = i / SR
        seed = (1664525 * seed + 1013904223) & 0xFFFFFFFF
        raw = ((seed >> 8) / 0xFFFFFF) * 2.0 - 1.0
        rain.append(raw * 0.035)
        hum.append(
            0.03 * math.sin(2 * math.pi * 55 * t)
            + 0.018 * math.sin(2 * math.pi * 82.5 * t)
            + 0.01 * math.sin(2 * math.pi * 110 * t + 0.4)
        )
    # fade nas pontas para o loop ficar menos seco
    fade = int(SR * 0.25)
    for i in range(fade):
        g = i / fade
        rain[i] *= g
        hum[i] *= g
        rain[-1 - i] *= g
        hum[-1 - i] *= g
    return mix(rain, hum)


def build_final() -> list[float]:
    lead = melody(
        [
            (523.25, 0.18),
            (659.25, 0.18),
            (783.99, 0.18),
            (1046.50, 0.36),
            (783.99, 0.18),
            (880.00, 0.18),
            (1046.50, 0.54),
            (0.0, 0.12),
            (659.25, 0.18),
            (783.99, 0.18),
            (987.77, 0.18),
            (1174.66, 0.72),
        ],
        kind="square",
        vol=0.16,
    )
    bass = bassline(
        [
            (130.81, 0.36),
            (164.81, 0.36),
            (196.00, 0.36),
            (261.63, 0.54),
            (196.00, 0.36),
            (246.94, 0.36),
            (261.63, 0.90),
        ]
    )
    return mix(lead, bass)


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    write_wav("tema_titulo.wav", build_title())
    write_wav("ambiente.wav", build_ambiente())
    write_wav("clique.wav", tone(740.0, 0.06, vol=0.22, kind="square", release=0.03))
    write_wav("sucesso.wav", concat(tone(523.25, 0.09, vol=0.22), tone(659.25, 0.09, vol=0.22), tone(783.99, 0.16, vol=0.24)))
    write_wav("falha.wav", concat(tone(196.00, 0.12, vol=0.22, kind="saw"), tone(146.83, 0.18, vol=0.2, kind="saw")))
    write_wav("pulso.wav", concat(tone(880.0, 0.05, vol=0.18, kind="tri"), tone(1174.7, 0.07, vol=0.16, kind="tri")))
    write_wav("alarme.wav", concat(tone(620.0, 0.08, vol=0.18), tone(420.0, 0.08, vol=0.18), tone(620.0, 0.08, vol=0.18)))
    write_wav("final.wav", build_final())
    write_wav("chuva_curta.wav", noise_burst(0.2, vol=0.08))


if __name__ == "__main__":
    main()
