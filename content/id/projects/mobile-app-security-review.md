+++
date = '2026-08-20T10:00:00+07:00'
draft = false
title = 'YouTube Clipper — Aplikasi Desktop Berbantuan AI untuk Analisis Video'
description = 'Aplikasi desktop Linux untuk menganalisis video panjang dan membuat klip pendek. Dibuat dengan Python, FastAPI, FFmpeg, Faster-Whisper, dan integrasi LLM. Saya menyusun kebutuhan, menggunakan tools AI untuk pemrograman, dan menguji hasilnya.'
type = 'project'
layout = 'single'
image = '/images/project-mobile-review.webp'
tags = ['Python', 'FastAPI', 'FFmpeg', 'Faster-Whisper', 'LLM', 'Berbantuan AI', 'Aplikasi Desktop']
categories = ['Pemrograman', 'Pengembangan Berbantuan AI']
+++

## Ringkasan

**YouTube Clipper** adalah aplikasi desktop Linux yang saya buat untuk menganalisis video berdurasi panjang dan menghasilkan klip pendek secara otomatis. Saya menyusun kebutuhan, menggunakan tools AI untuk pemrograman (9Router/Copilot, Codex, Antigravity), lalu menguji dan menyempurnakan hasilnya.

**Teknologi**: Python, FastAPI, HTML/CSS/JavaScript, FFmpeg, Faster-Whisper, integrasi LLM

## Fitur

- **Analisis Video** — Masukkan URL YouTube atau berkas lokal; audio diekstrak dan ditranskripsikan dengan Faster-Whisper
- **Pemotongan Cerdas** — LLM mengidentifikasi bagian menarik berdasarkan analisis konten
- **Pembuatan Klip Otomatis** — FFmpeg memotong segmen berdasarkan timestamp dan menambahkan teks
- **Antarmuka Desktop** — Antarmuka web lokal (FastAPI + vanilla JS) yang mudah digunakan
- **Opsi Ekspor** — Klip MP4 siap untuk TikTok/Reels/Shorts (mendukung format vertikal)

## Arsitektur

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

## Implementasi Teknis

### 1. Pemrosesan Video/Audio (FFmpeg)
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

### 2. Transkripsi (Faster-Whisper)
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

### 3. Deteksi Bagian Menarik dengan LLM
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

### 4. Backend FastAPI + Frontend Vanilla JS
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

## Alur Pengembangan Berbantuan AI

| Tahap | Tool | Cara Penggunaan |
|-------|------|---------------|
| **Kebutuhan** | Manual | Menentukan fitur, alur pengguna, dan teknologi |
| **Arsitektur** | 9Router/Copilot | Membuat struktur proyek dan berkas konfigurasi |
| **Logika Inti** | Codex | Perintah FFmpeg, integrasi Whisper, rute FastAPI |
| **Frontend** | Antigravity | HTML/CSS/JS untuk unggah, progres, dan pratinjau klip |
| **Debugging** | Copilot Chat | Menjelaskan error, menyarankan perbaikan, dan mengoptimalkan perintah |
| **Pengujian** | Manual | Memastikan klip dapat diputar, timestamp akurat, dan UI responsif |

## Pelajaran Utama

1. **Prompt engineering penting** — Instruksi yang spesifik dan kontekstual menghasilkan kode yang lebih sesuai; instruksi yang samar memerlukan banyak iterasi
2. **AI menghasilkan, manusia memvalidasi** — Setiap fungsi buatan AI perlu diuji; filter FFmpeg khususnya cukup rumit
3. **Prompt modular lebih efektif** — Bagi pekerjaan kompleks menjadi prompt kecil dan terarah (satu fungsi setiap kali)
4. **Model lokal dapat digunakan** — Faster-Whisper berjalan secara offline di CPU; transkripsi tidak memerlukan biaya API
5. **FFmpeg canggih tetapi kompleks** — Filter graph untuk video vertikal dan teks membutuhkan sebagian besar waktu debugging

## Tantangan & Solusi

| Tantangan | Solusi |
|-----------|----------|
| Akurasi timestamp Whisper | Menggunakan `word_timestamps=True` dan penyelarasan pascapemrosesan |
| Pemotongan video vertikal (16:9 → 9:16) | Filter `crop=ih:ih:(iw-ih)/2:0,scale=1080:1920` |
| Kegagalan parsing JSON LLM | Menambahkan skema JSON yang ketat dan logika percobaan ulang dengan umpan balik error |
| Penggunaan memori video yang besar | Pemrosesan stream dan operasi FFmpeg secara bertahap |
| Path lintas platform | Menggunakan `pathlib.Path` untuk semua operasi berkas |

## Pengembangan Berikutnya

- [ ] Menambahkan akselerasi GPU (CUDA) untuk Whisper
- [ ] Mendukung beberapa penyedia LLM (Ollama lokal, OpenAI, Anthropic)
- [ ] Menambahkan antrean pemrosesan batch untuk banyak video
- [ ] Mengunggah otomatis melalui API TikTok/Instagram/YouTube
- [ ] Membuat wrapper Electron/Tauri agar terasa seperti aplikasi desktop native
- [ ] Menerjemahkan subtitle (Whisper + LLM)

## Sumber Belajar

- [Faster-Whisper](https://github.com/SYSTRAN/faster-whisper) — Fast local transcription
- [FFmpeg Filters](https://ffmpeg.org/ffmpeg-filters.html) — Video manipulation reference
- [FastAPI](https://fastapi.tiangolo.com/) — Modern Python web framework
- [9Router/Copilot](https://github.com/9router) — AI coding in VS Code

---

*Terkait: [DILZTOOLS — Utilitas SQL Injection dengan Python](../sample-project/)*