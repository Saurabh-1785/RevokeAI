"""In-memory eSpeak NG rendering of approved, server-authored Spanish templates."""

import ctypes as ct
import io
import threading
import wave
from functools import lru_cache
from pathlib import Path

import espeakng_loader

_lock = threading.Lock()
Callback = ct.CFUNCTYPE(ct.c_int, ct.c_void_p, ct.c_int, ct.c_void_p)


@lru_cache(maxsize=1)
def engine():
    lib = ct.CDLL(espeakng_loader.get_library_path())
    path = str(Path(espeakng_loader.get_data_path()).parent).encode()
    rate = lib.espeak_Initialize(2, 0, path, 0)  # synchronous output
    if rate <= 0 or lib.espeak_SetVoiceByName(b"es") != 0:
        raise RuntimeError
    lib.espeak_Synth.argtypes = [
        ct.c_char_p,
        ct.c_size_t,
        ct.c_uint,
        ct.c_int,
        ct.c_uint,
        ct.c_uint,
        ct.c_void_p,
        ct.c_void_p,
    ]
    return lib, rate


def render(text):
    with _lock:
        lib, rate = engine()
        out = io.BytesIO()
        with wave.open(out, "wb") as audio:
            audio.setparams((1, 2, rate, 0, "NONE", ""))

            @Callback
            def receive(ptr, count, _events):
                if ptr and count:
                    audio.writeframesraw(ct.string_at(ptr, count * 2))
                return 0

            lib.espeak_SetSynthCallback(receive)
            data = text.replace("06:00", "seis de la mañana").encode()
            if lib.espeak_Synth(data, len(data) + 1, 0, 1, 0, 1, None, None) != 0:
                raise RuntimeError
        return out.getvalue()
