#!/usr/bin/env bash
# Cài môi trường: Blender (bpy 5.3.0) + add-on, VieNeu-TTS (giọng Kim Thanh)
set -e
uv venv -q -p 3.13 .venv-blender && uv pip install -q -p .venv-blender bpy==5.3.0
uv venv -q -p 3.12 .venv-tts && uv pip install -q -p .venv-tts vieneu==3.8.6
.venv-blender/bin/python -c "
import bpy,glob,os
for z in glob.glob('addons/*.zip'):
    bpy.ops.extensions.package_install_files(filepath=os.path.abspath(z), repo='user_default', enable_on_install=True)"
