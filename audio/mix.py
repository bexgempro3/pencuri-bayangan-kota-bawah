#!/usr/bin/env python3
"""
Hybrid event-synced 3-stem audio mix for "Pencuri Bayangan Kota Bawah".
Combines real CC0 Freesound recordings + custom physical-modeling DSP foley + living ducked ambience.
"""

import json
import os
import sys
import numpy as np

sys.path.insert(0, os.path.abspath("tools/cinecode"))
from dsp import (
    SR,
    add,
    bp,
    brown,
    bus,
    compress,
    duck,
    env_ar,
    env_exp,
    fade,
    hp,
    limit,
    load_wav,
    lp,
    make_rng,
    modal,
    noise,
    norm,
    pink,
    plucked,
    room,
    saturate,
    save_wav,
    stereo_wide,
    sweep,
    swept_bp,
)

LEAD_IN = 0.35  # Matches --offset-sec passed to vtt.mjs


def safe_wav(name, pitch=1.0, mono=True):
    path = os.path.join("assets/sfx", name)
    if os.path.exists(path):
        return load_wav(path, mono=mono, pitch=pitch)
    return None


def mix_layers(*pairs):
    valid = [(np.asarray(arr, dtype=np.float64), float(g)) for arr, g in pairs if arr is not None and len(arr) > 0]
    if not valid:
        return np.zeros(1, dtype=np.float64)
    n_max = max(len(a) for a, _ in valid)
    out = np.zeros(n_max, dtype=np.float64)
    for a, g in valid:
        out[: len(a)] += a * g
    return out


def tile_bed(sig, target_dur, fade_sec=1.0):
    n_target = int(round(target_dur * SR))
    if sig.ndim == 1:
        sig = stereo_wide(sig, 11.0)
    out = np.zeros((n_target, 2), dtype=np.float64)
    n_seg = len(sig)
    olap = min(int(fade_sec * SR), n_seg // 3)
    step = max(1, n_seg - olap)
    w = fade(sig, fade_sec, fade_sec)
    pos = 0
    while pos < n_target:
        end = min(n_target, pos + len(w))
        out[pos:end] += w[: end - pos]
        pos += step
    return out


def build_event_sound(e, rng):
    t_name = e.get("type", "")
    p_var = float(rng.uniform(0.92, 1.09))

    if t_name == "bell_toll":
        w = safe_wav("bell.wav", pitch=0.88 * p_var)
        res = modal(noise(0.02, rng) * env_exp(0.02, 0.004), [(196.0, 2.4, 1.0), (392.0, 1.4, 0.6), (588.0, 0.8, 0.35)])
        w_lp = lp(w[: len(res)], 1600) if w is not None else None
        sig = norm(mix_layers((norm(w_lp) if w_lp is not None else None, 0.6), (norm(res), 0.55)))
        return fade(sig, 0.02, 0.6) * 0.65

    if t_name == "lamp_hum":
        dur = 1.9
        t = np.arange(int(dur * SR)) / SR
        hum = (0.65 * np.sin(2 * np.pi * 120 * t) + 0.35 * np.sin(2 * np.pi * 240 * t)) * env_ar(dur, 0.3, 0.5)
        buzz = bp(pink(dur, rng), 400, 1400) * env_ar(dur, 0.25, 0.5) * 0.18
        return fade(norm(hum + buzz), 0.1, 0.4) * 0.32

    if t_name in ("footstep_stone", "footstep_roof"):
        src = "footstep_stone.wav" if t_name == "footstep_stone" else "footstep_concrete.wav"
        w = safe_wav(src, pitch=p_var)
        thud = lp(noise(0.06, rng) * env_exp(0.06, 0.015), 420)
        if t_name == "footstep_roof":
            tin = modal(noise(0.02, rng) * env_exp(0.02, 0.003), [(210.0, 0.11, 0.8), (470.0, 0.07, 0.5)])
            base = norm(mix_layers((norm(w), 0.7), (norm(tin), 0.35)))
        else:
            base = norm(mix_layers((norm(w), 0.8), (norm(thud), 0.25)))
        return fade(base, 0.003, 0.04) * 0.55

    if t_name == "footstep_burst":
        out = np.zeros(int(1.2 * SR), dtype=np.float64)
        for i, off in enumerate([0.0, 0.21, 0.41, 0.63]):
            w = norm(safe_wav("footstep_concrete.wav", pitch=0.95 + i * 0.04))
            s = int(off * SR)
            e_idx = min(len(out), s + len(w))
            out[s:e_idx] += w[: e_idx - s] * (0.9 - i * 0.12)
        return fade(out, 0.005, 0.1) * 0.60

    if t_name in ("servo_click", "servo_lock"):
        exc = hp(noise(0.03, rng), 1800) * env_exp(0.03, 0.003)
        mech = modal(exc, [(1820 * p_var, 0.045, 1.0), (3350 * p_var, 0.032, 0.75), (5200, 0.018, 0.4)])
        if t_name == "servo_lock":
            latch = modal(exc, [(940, 0.08, 0.9), (1480, 0.05, 0.6)])
            mech[: len(latch)] += latch * 0.7
        return fade(norm(mech), 0.002, 0.03) * 0.52

    if t_name == "match_strike":
        scrape = bp(noise(0.09, rng), 2100, 7400) * env_ar(0.09, 0.005, 0.03)
        flare = lp(pink(0.45, rng), 1150) * env_ar(0.45, 0.03, 0.25)
        sig = np.zeros(int(0.55 * SR))
        sig[: len(scrape)] += norm(scrape) * 0.85
        sig[int(0.04 * SR) : int(0.04 * SR) + len(flare)] += norm(flare) * 0.65
        return fade(norm(sig), 0.003, 0.12) * 0.68

    if t_name == "shear_snip":
        exc1 = hp(noise(0.025, rng), 2400) * env_exp(0.025, 0.0025)
        snip = modal(exc1, [(3150 * p_var, 0.065, 1.0), (5420 * p_var, 0.042, 0.82), (8100, 0.025, 0.45)])
        out = np.zeros(int(0.42 * SR))
        out[: len(snip)] += norm(snip)
        off = int(0.16 * SR)
        snip2 = modal(exc1, [(3280 * p_var, 0.055, 1.0), (5620 * p_var, 0.035, 0.75)])
        end = min(len(out), off + len(snip2))
        out[off:end] += norm(snip2[: end - off]) * 0.82
        return fade(out, 0.002, 0.05) * 0.62

    if t_name == "paper_peel":
        dur = 1.5
        rip = swept_bp(pink(dur, rng), (650, 2650), bw_ratio=0.45) * env_ar(dur, 0.08, 0.35)
        fibers = bp(noise(dur, rng), 1800, 5200) * (0.4 + 0.6 * np.abs(np.sin(np.linspace(0, 18, len(rip))))) * env_ar(dur, 0.08, 0.3)
        return fade(norm(rip * 0.75 + fibers * 0.45), 0.02, 0.25) * 0.60

    if t_name == "nala_land_tin":
        w = norm(safe_wav("metal_hit.wav", pitch=0.92 * p_var))
        exc = hp(noise(0.035, rng), 900) * env_exp(0.035, 0.005)
        tin = norm(modal(exc, [(175, 0.52, 1.0), (365, 0.36, 0.75), (790, 0.22, 0.5), (1420, 0.14, 0.35)]))
        thump = norm(sweep(np.linspace(145, 42, int(0.28 * SR)))) * env_exp(0.28, 0.09)
        out = mix_layers((w, 0.55), (tin, 0.62), (thump, 0.75))
        return fade(saturate(norm(out), 1.4), 0.003, 0.2) * 0.85

    if t_name == "cloth_whip":
        w = norm(safe_wav("cloth.wav", pitch=1.12 * p_var))
        whoosh = norm(swept_bp(pink(0.55, rng), (380, 2400), bw_ratio=0.5)) * env_ar(0.55, 0.04, 0.22)
        out = mix_layers((w, 0.68), (whoosh, 0.65))
        return fade(norm(out), 0.01, 0.15) * 0.72

    if t_name in ("grappling_clack", "metal_rung"):
        w = norm(safe_wav("metal_hit.wav", pitch=1.15 * p_var))
        exc = hp(noise(0.02, rng), 1500) * env_exp(0.02, 0.002)
        clang = norm(modal(exc, [(680 * p_var, 0.25, 0.9), (1380 * p_var, 0.16, 0.65), (2740, 0.09, 0.4)]))
        out = mix_layers((w, 0.45), (clang, 0.70))
        return fade(norm(out), 0.002, 0.12) * 0.60

    if t_name in ("shadow_scurry", "shadow_flutter", "petal_drift"):
        dur = 1.2 if t_name != "petal_drift" else 2.4
        f_hi = 2600 if t_name == "shadow_scurry" else 1450
        air = swept_bp(pink(dur, rng), (700, f_hi), bw_ratio=0.4) * env_ar(dur, 0.12, 0.45)
        return fade(norm(air), 0.04, 0.35) * 0.45

    if t_name == "monocle_whir":
        dur = 0.65
        whir = swept_bp(pink(dur, rng), (750, 2150), bw_ratio=0.25) * env_ar(dur, 0.08, 0.25)
        tone = sweep(np.linspace(520, 880, int(dur * SR))) * env_ar(dur, 0.1, 0.25) * 0.28
        return fade(norm(whir + tone), 0.02, 0.18) * 0.48

    if t_name in ("wind_rise", "kite_flutter"):
        w = norm(safe_wav("wind.wav", pitch=1.06 * p_var))
        gust = norm(swept_bp(pink(2.2, rng), (300, 1450), bw_ratio=0.45)) * env_ar(2.2, 0.4, 0.7)
        n = min(len(w), len(gust))
        return fade(norm(w[:n] * 0.6 + gust[:n] * 0.65), 0.1, 0.5) * 0.62

    if t_name == "tower_creak":
        dur = 1.3
        groan = sweep(np.linspace(112, 74, int(dur * SR))) * env_ar(dur, 0.2, 0.45)
        grit = bp(brown(dur, rng), 140, 460) * env_ar(dur, 0.15, 0.4)
        return fade(saturate(norm(groan * 0.7 + grit * 0.6), 1.6), 0.05, 0.3) * 0.58

    if t_name in ("thunder_distant", "thunder_crack"):
        w = norm(safe_wav("thunder.wav", pitch=0.95 * p_var))
        sub = norm(lp(brown(2.8, rng), 145)) * env_ar(2.8, 0.05, 1.6)
        n = min(len(w), len(sub))
        mix = w[:n] * 0.72 + sub[:n] * 0.75
        if t_name == "thunder_crack":
            crack = norm(hp(noise(0.18, rng), 700) * env_exp(0.18, 0.035))
            mix[: len(crack)] += crack * 0.65
        return fade(norm(mix), 0.01, 0.7) * (0.85 if t_name == "thunder_crack" else 0.62)

    if t_name == "hush_pause":
        return fade(norm(lp(pink(0.5, rng), 600)) * env_ar(0.5, 0.1, 0.25), 0.05, 0.2) * 0.14

    if t_name in ("needle_shimmer", "thread_pull", "final_stitch"):
        freq = 587.33 if t_name == "needle_shimmer" else (739.99 if t_name == "thread_pull" else 880.0)
        p1 = plucked(1.4, freq * p_var, decay=0.996, brightness=0.65, rng=rng)
        p2 = plucked(1.4, freq * 1.5 * p_var, decay=0.994, brightness=0.7, rng=rng) * 0.45
        silk = swept_bp(pink(0.45, rng), (1800, 4200), bw_ratio=0.3) * env_ar(0.45, 0.03, 0.2)
        out = norm(p1 + p2) * 0.72
        out[: len(silk)] += norm(silk) * 0.32
        return fade(norm(out), 0.008, 0.35) * 0.55

    if t_name == "shadow_peel_nala":
        dur = 2.0
        peel = swept_bp(pink(dur, rng), (450, 1950), bw_ratio=0.45) * env_ar(dur, 0.2, 0.5)
        shimmer = plucked(dur, 440.0, decay=0.997, brightness=0.55, rng=rng) * 0.55
        return fade(norm(peel * 0.7 + shimmer * 0.65), 0.05, 0.45) * 0.68

    if t_name in ("kite_launch", "sail_snap"):
        cloth = norm(safe_wav("cloth.wav", pitch=0.95))
        wind_g = norm(safe_wav("wind.wav", pitch=1.18))
        whoosh = norm(swept_bp(pink(2.4, rng), (220, 2100), bw_ratio=0.5)) * env_ar(2.4, 0.12, 0.8)
        sub = norm(sweep(np.linspace(115, 42, int(0.6 * SR)))) * env_exp(0.6, 0.18)
        out = mix_layers((cloth, 0.65), (wind_g[: len(whoosh)], 0.55), (whoosh, 0.75), (sub, 0.65))
        return fade(norm(out), 0.02, 0.6) * 0.85

    if t_name == "smog_shatter":
        th = norm(safe_wav("thunder.wav", pitch=0.88))
        sub = norm(sweep(np.linspace(130, 30, int(1.4 * SR)))) * env_exp(1.4, 0.42)
        air = norm(swept_bp(pink(3.2, rng), (1800, 320), bw_ratio=0.55)) * env_ar(3.2, 0.06, 1.4)
        bloom = modal(
            noise(0.05, rng) * env_exp(0.05, 0.01),
            [(293.66, 1.8, 0.8), (440.0, 1.6, 0.75), (587.33, 1.4, 0.65), (880.0, 1.1, 0.45)],
        )
        out = np.zeros(int(3.6 * SR))
        out[: len(th[: len(out)])] += th[: len(out)] * 0.65
        out[: len(sub)] += sub * 0.85
        out[: len(air)] += air * 0.70
        out[: len(bloom[: len(out)])] += norm(bloom[: len(out)]) * 0.55
        return fade(saturate(norm(out), 1.3), 0.01, 0.9) * 0.95

    if t_name == "shadow_snap":
        exc = lp(noise(0.04, rng), 1800) * env_exp(0.04, 0.008)
        pop = modal(exc, [(240 * p_var, 0.09, 1.0), (520 * p_var, 0.06, 0.7), (980, 0.04, 0.4)])
        return fade(norm(pop), 0.002, 0.05) * 0.58

    if t_name in ("city_awaken", "kite_hum_warm", "chime_resolve"):
        chime = safe_wav("chime_wind.wav", pitch=1.0 * p_var)
        chord = (
            plucked(3.2, 293.66, decay=0.998, brightness=0.55, rng=rng) * 0.5
            + plucked(3.2, 440.0, decay=0.998, brightness=0.60, rng=rng) * 0.45
            + plucked(3.2, 587.33, decay=0.998, brightness=0.65, rng=rng) * 0.4
        )
        out = norm(chord) * 0.62
        if chime is not None:
            n = min(len(out), len(chime))
            out[:n] += norm(chime[:n]) * 0.48
        return fade(norm(out), 0.08, 1.1) * 0.65

    return None


def build_living_ambience(dur, rng):
    bed = bus(dur)
    n_total = len(bed)
    t_axis = np.arange(n_total, dtype=np.float64) / SR

    # 1. Steady City Rain Bed (0 -> 111s)
    rain_a = safe_wav("rain.wav")
    rain_b = safe_wav("storm_rain.wav")
    if rain_a is not None:
        r_bed = tile_bed(hp(rain_a, 80), dur, 1.2)
    else:
        r_bed = stereo_wide(hp(pink(dur, rng), 90), 12.0) * 0.4
    if rain_b is not None:
        r_bed = r_bed * 0.65 + tile_bed(hp(rain_b, 85), dur, 1.4) * 0.45

    rain_env = np.where(t_axis < 107.0, 1.0, np.clip(1.0 - (t_axis - 107.0) / 5.5, 0.0, 1.0))
    # Intentional silence hush at S8 (80.4 - 81.4s) & pre-launch breath (102.9 - 103.6s)
    hush1 = 1.0 - 0.80 * np.exp(-((t_axis - 80.9) / 0.45) ** 2)
    hush2 = 1.0 - 0.72 * np.exp(-((t_axis - 103.2) / 0.35) ** 2)
    bed += r_bed * (rain_env * hush1 * hush2)[:, None] * 0.72

    # 2. High-Altitude Wind Bed (58 -> 112s)
    wind_src = safe_wav("wind.wav")
    w_bed = tile_bed(hp(wind_src, 65), dur, 1.0) if wind_src is not None else stereo_wide(bp(pink(dur, rng), 200, 1200), 14.0)
    w_in = np.clip((t_axis - 57.0) / 5.0, 0.0, 1.0)
    w_out = np.clip(1.0 - (t_axis - 109.0) / 3.5, 0.0, 1.0)
    bed += w_bed * (w_in * w_out * hush1 * hush2)[:, None] * 0.52

    # 3. Morning City Light Air & Warm Harmonic (107 -> 132s)
    morn_air = stereo_wide(lp(pink(dur, rng), 1100), 16.0) * 0.25
    m_in = np.clip((t_axis - 107.0) / 3.0, 0.0, 1.0)
    m_out = np.clip(1.0 - (t_axis - 129.0) / 3.0, 0.0, 1.0)
    bed += morn_air * (m_in * m_out)[:, None]

    return fade(bed, 0.4, 1.4)


def main():
    ev_data = json.load(open("audio/events.json"))
    dur = float(ev_data["dur"])
    ev_list = ev_data["ev"]
    rng = make_rng(7)

    vo = bus(dur)
    fx = bus(dur)

    narr = compress(load_wav("audio/narration.wav", mono=True), threshold=0.28, ratio=3.0)
    add(vo, narr, at_sec=LEAD_IN, gain=0.96, pan=0.0)

    matched = 0
    for e in ev_list:
        sig = build_event_sound(e, rng)
        if sig is not None:
            matched += 1
            add(
                fx,
                sig,
                at_sec=float(e["t"]),
                gain=float(e.get("v", 1.0)) * 0.64,
                pan=float(e.get("pan", rng.uniform(-0.28, 0.28))),
            )

    fx = room(fx, size=0.48, mix=0.22, damp=0.52)

    amb_bed = build_living_ambience(dur, rng)
    amb = duck(amb_bed * 0.26, vo, amount=0.52, threshold=0.018, hold=0.22, smooth=0.18)

    mix = limit(vo + fx + amb, ceiling=0.94)
    save_wav("audio/mix.wav", mix, SR)

    db = lambda b: 20.0 * np.log10(np.sqrt(np.mean(b ** 2)) + 1e-9)
    print(f"events {matched}/{len(ev_list)} | vo {db(vo):.1f}dB | fx {db(fx):.1f}dB | amb {db(amb):.1f}dB")


if __name__ == "__main__":
    main()
