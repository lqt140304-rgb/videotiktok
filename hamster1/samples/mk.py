import sys, subprocess, numpy as np; sys.path.insert(0, '..'); from vibi import tts, SR
from concurrent.futures import ThreadPoolExecutor
SEN = "[gasps] Ơ… Bánh Bao? Sao má con to thế kia? [panicked] Con bị sưng má à?!"
BB = "[proud] Tớ là Bánh Bao. Tớ không béo. [whispers] Tớ đang chở hàng."
jobs = [("sen_quynhchau", "4Da3f5bM6ljtHx4eGQao", SEN, 1.1), ("sen_thuyduong", "MfXXiGR0HCVHHuMqcUJM", SEN, 1.1), ("sen_nhi", "nZXJFy3mo8a8DY9hmPaQ", SEN, 1.1),
        ("bb_ngan", "egoqgJFCCkRkTdGywhBM", BB, .95), ("bb_quocthinh", "BGS4eoyHvZl8Q64iv09T", BB, .95), ("bb_meocu", "0LaAsXsT37yFLfYl1fZr", BB, .95)]
def go(j):
    n, v, t, s = j; a = tts(v, t, s)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "128k", f"{n}.mp3"], input=a.tobytes(), check=True); print(n, len(a) / SR)
list(ThreadPoolExecutor(6).map(go, jobs))
