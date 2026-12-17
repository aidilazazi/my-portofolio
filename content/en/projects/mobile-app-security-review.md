+++
date = '2026-08-20T10:00:00+07:00'
draft = false
title = 'YouTube Clipper — AI-Assisted Desktop App for Video Analysis'
description = 'Linux desktop application for analyzing long videos and generating short clips. Built with Python, FastAPI, FFmpeg, Faster-Whisper, and LLM integration. Defined requirements, prompted AI coding tools, tested results.'
type = 'project'
layout = 'single'
image = '/images/project-mobile-review.webp'
tags = ['Python', 'FastAPI', 'FFmpeg', 'Faster-Whisper', 'LLM', 'AI-Assisted', 'Desktop App']
categories = ['Programming', 'AI-Assisted Development']
+++

## Overview

**YouTube Clipper** is a Linux desktop application I built to analyze long-form videos and automatically generate short clips. I defined the requirements, used AI coding tools (9Router/Copilot, Codex, Antigravity) to generate code, and tested/iterated on the results.

**Stack**: Python, FastAPI, HTML/CSS/JavaScript, FFmpeg, Faster-Whisper, LLM integration

## Features

- **Video Analysis** — Input YouTube URL or local file; extract audio, transcribe with Faster-Whisper
- **Smart Clipping** — LLM identifies highlight moments based on content analysis
- **Auto-Generate Clips** — FFmpeg cuts segments with timestamps, adds captions
- **Desktop UI** — Local web interface (FastAPI + vanilla JS) for easy interaction
- **Export Options** — MP4 clips ready for TikTok/Reels/Shorts (vertical format support)

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        YOUTUBE CLIPPER                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐  │
│  │  Input   │───►│  Audio   │───►│Transcribe│───►│  LLM     │  │
│  │  (URL/   │    │  Extract │    │(Whisper) │    │ Analysis │  │
│  │  File)   │    │ (FFmpeg) │    │          │    │          │  │
│  └──────────┘    └──────────┘    └──────────┘    └────┬─────┘  │
│                                                        │        │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌────┴─────┐  │
│  │  Output  │◄───│  Clip    │◄───│  Segment │◄───│ Highlight│  │
│  │  Clips   │    │  Generate│    │  Select  │    │  Detect  │  │
│  │ (MP4)    │    │ (FFmpeg) │    │          │    │          │  │
│  └──────────┘    └──────────┘    └──────────┘    └──────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Technical Implementation

### 1. Video/Audio Processing (FFmpeg)
```python
# Extract audio from video
def extract_audio(video_path, output_path):
    cmd = [
        "ffmpeg", "-i", video_path,
        "-vn", "-acodec", "pcm_s16le",
        "-ar", "16000", "-ac", "1",
        output_path
    ]
    subprocess.run(cmd, check=True)

# Generate vertical clip with captions
def create_clip(input_path, start, end, output_path, caption_text):
    filter_complex = (
        f"[0:v]crop=ih:ih:(iw-ih)/2:0,scale=1080:1920[v];"
        f"[v]drawtext=text='{caption_text}':fontsize=48:fontcolor=white:"
        f"x=(w-text_w)/2:y=h-100:box=1:boxcolor=black@0.5[vout]"
    )
    cmd = [
        "ffmpeg", "-ss", str(start), "-to", str(end), "-i", input_path,
        "-filter_complex", filter_complex,
        "-map", "[vout]", "-map", "0:a", "-c:v", "libx264", "-c:a", "aac",
        output_path
    ]
    subprocess.run(cmd, check=True)
```

### 2. Transcription (Faster-Whisper)
```python
from faster_whisper import WhisperModel

model = WhisperModel("base", device="cpu", compute_type="int8")

def transcribe(audio_path):
    segments, info = model.transcribe(audio_path, beam_size=5, word_timestamps=True)
    return [
        {"start": seg.start, "end": seg.end, "text": seg.text, "words": seg.words}
        for seg in segments
    ]
```

### 3. LLM Highlight Detection
```python
# Prompt for highlight detection
HIGHLIGHT_PROMPT = """
Analyze this transcript and identify the top 3 most engaging segments 
for short-form content (30-60 seconds each). Return JSON:
{
  "highlights": [
    {"start": 120.5, "end": 175.2, "reason": "Key insight about X", "title": "Why X Matters"},
    ...
  ]
}
Transcript: {transcript}
"""
```

### 4. FastAPI Backend + Vanilla JS Frontend
```python
# main.py
from fastapi import FastAPI, File, UploadFile
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.post("/api/process")
async def process_video(url: str = Form(...), file: UploadFile = File(None)):
    # Download/process video → transcribe → LLM → generate clips
    return {"clips": clip_paths, "transcript": transcript}
```

## AI-Assisted Development Workflow

| Phase | Tool | How I Used It |
|-------|------|---------------|
| **Requirements** | Manual | Defined features, user flow, tech stack |
| **Architecture** | 9Router/Copilot | Generated project structure, config files |
| **Core Logic** | Codex | FFmpeg commands, Whisper integration, FastAPI routes |
| **Frontend** | Antigravity | HTML/CSS/JS for upload, progress, clip preview |
| **Debugging** | Copilot Chat | Explained errors, suggested fixes, optimized commands |
| **Testing** | Manual | Verified clips play, timestamps accurate, UI responsive |

## Key Learnings

1. **Prompt engineering matters** — Specific, contextual prompts produce working code; vague prompts need heavy iteration
2. **AI generates, human validates** — Every AI-generated function needed testing; FFmpeg filters especially tricky
3. **Modular prompts work best** — Break complex tasks into small, focused prompts (one function at a time)
4. **Local models viable** — Faster-Whisper runs offline on CPU; no API costs for transcription
5. **FFmpeg is powerful but complex** — Filter graphs for vertical video + captions took most debugging time

## Challenges & Solutions

| Challenge | Solution |
|-----------|----------|
| Whisper timestamp accuracy | Used `word_timestamps=True` + post-processing alignment |
| Vertical video crop (16:9 → 9:16) | `crop=ih:ih:(iw-ih)/2:0,scale=1080:1920` filter |
| LLM JSON parsing failures | Added strict JSON schema + retry logic with error feedback |
| Large video memory usage | Stream processing; chunked FFmpeg operations |
| Cross-platform paths | `pathlib.Path` for all file operations |

## Future Improvements

- [ ] Add GPU acceleration (CUDA) for Whisper
- [ ] Support multiple LLM providers (Ollama local, OpenAI, Anthropic)
- [ ] Batch processing queue for multiple videos
- [ ] Auto-upload to TikTok/Instagram/YouTube APIs
- [ ] Electron/Tauri wrapper for native desktop feel
- [ ] Subtitle translation (Whisper + LLM)

## Resources

- [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper) — Fast local transcription
- [FFmpeg Filters](https://ffmpeg.org/ffmpeg-filters.html) — Video manipulation reference
- [FastAPI](https://fastapi.tiangolo.com/) — Modern Python web framework
- [9Router/Copilot](https://github.com/9router) — AI coding in VS Code

---

*Related: [DILZTOOLS — Python SQL Injection Utility](/projects/sample-project/)*