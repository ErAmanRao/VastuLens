<p align="center">
  <img src="./public/favicon.svg" alt="VastuLens logo" width="80">
</p>

<h1 align="center">VastuLens</h1>

<p align="center">
  <strong>Live Object Identification</strong><br>
  Real-time webcam object detection with on-device AI and an optional Deep Scan mode.
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#how-it-works">How It Works</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#run-locally">Run Locally</a> ·
  <a href="#project-structure">Project Structure</a>
</p>

---

## Overview

VastuLens is a browser-based computer vision app that identifies objects through a live camera feed. It draws bounding boxes and labels over the video and groups detected objects by name in a sidebar. When live detection misses an object or gives it an uncertain label, **Deep Scan** offers a second analysis of a single camera frame.

## Features

- **Live object detection** — Detects supported objects as they enter the camera view.
- **Bounding boxes and counts** — Shows where each detected object is and lists counts by label in the sidebar.
- **Label review** — Reviews initial predictions and can show **Unidentified object** when the evidence is uncertain.
- **Deep Scan** — Analyzes one frame and displays the frozen image with its own boxes and labels.
- **On-device processing** — The models analyze camera frames in the browser without uploading them to an inference server.

## How It Works

```mermaid
flowchart TD
    A["Camera frame"] --> B["COCO-SSD finds object boxes"]
    B --> C["CLIP reviews labels"]
    C --> D["Live boxes, labels, and counts"]
    A --> E["User clicks Deep Scan"]
    E --> F["Florence-2 analyzes one frame"]
    F --> G["Separate Deep Scan result"]
```

### Live Mode

1. The browser requests camera access and reads frames from the live video.
2. **COCO-SSD** finds object regions and predicts an initial label for each region.
3. **CLIP** reviews the image inside detected boxes against the app's vocabulary.
4. The interface displays the boxes, labels, and counts.

### Deep Scan

Clicking **Deep Scan** captures the current frame in memory and runs **Florence-2** on it. The result panel shows that frozen frame with Florence-2's own boxes and labels. A scan may take **15–20 seconds or longer**, depending on the device and initial model loading time.

## Tech Stack

| Technology | Role in VastuLens |
| --- | --- |
| React | Renders the camera controls, live overlay, detection sidebar, and Deep Scan panel. |
| TypeScript | Checks types for detection results, box coordinates, and application state. |
| Tailwind CSS | Styles the interface and adapts the layout to different screen sizes. |
| Vite | Runs the development server and creates the production build. |
| TensorFlow.js | Runs the COCO-SSD detector in the browser. |
| COCO-SSD | Uses the Lite MobileNet V2 variant to find live object regions and predict initial labels. |
| Transformers.js | Loads and runs CLIP and Florence-2 in the browser. |
| CLIP | Reviews labels for regions found by the live detector. |
| Florence-2 | Analyzes a full camera frame and returns bounding boxes and labels for Deep Scan. |

The detection pipeline runs in the browser and requires no separate inference backend.

## Run Locally

### Requirements

- Node.js 22.12 or newer, or Node.js 20.19 or newer within the 20.x series
- npm, a browser, and a webcam
- Internet access to install dependencies and download model files on first use

```bash
git clone https://github.com/ErAmanRao/VastuLens.git
cd VastuLens
npm install
npm run dev
```

If you already have the project folder, open it in VS Code and run `npm install` and `npm run dev` from the folder containing `package.json`.

Open the **Local** URL printed in the terminal. Click **Start Camera** and allow camera access.

## Demo Walkthrough

1. Start the camera and show a **cup and a bottle together**. Look for separate boxes and counts in the sidebar.
2. Show a **small handheld object**, such as a pen, and observe the live result.
3. Click **Deep Scan** and compare the label in its result panel with the live label.
4. Click **Stop Camera** to release the webcam.

## Project Structure

```text
VastuLens/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── CameraPanel.tsx
│   │   ├── DeepScanPanel.tsx
│   │   ├── DetectionPanel.tsx
│   │   ├── Header.tsx
│   │   └── ScannerIcon.tsx
│   ├── hooks/
│   │   └── useObjectDetection.ts
│   ├── lib/
│   │   ├── classifier.ts
│   │   ├── clip.ts
│   │   ├── detections.ts
│   │   ├── florence.ts
│   │   ├── model.ts
│   │   └── vocabulary.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── package.json
├── package-lock.json
├── vite.config.mjs
└── README.md
```

### Key Source Files

| File or folder | What it contains |
| --- | --- |
| [`src/App.tsx`](./src/App.tsx) | Main layout and integration of the app components. |
| [`src/components/`](./src/components/) | Camera controls, detection sidebar, and Deep Scan result panel. |
| [`src/hooks/useObjectDetection.ts`](./src/hooks/useObjectDetection.ts) | Camera lifecycle, live detection loop, and scan state. |
| [`src/lib/model.ts`](./src/lib/model.ts) | COCO-SSD model loading. |
| [`src/lib/clip.ts`](./src/lib/clip.ts) | CLIP-based label review. |
| [`src/lib/classifier.ts`](./src/lib/classifier.ts) | Prompts and label mapping for classification. |
| [`src/lib/vocabulary.ts`](./src/lib/vocabulary.ts) | Candidate labels used for live label review. |
| [`src/lib/detections.ts`](./src/lib/detections.ts) | Detection data types and utilities. |
| [`src/lib/florence.ts`](./src/lib/florence.ts) | Florence-2 model loading and parsing of Deep Scan results. |

## Checks and Production Build

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server. |
| `npm run typecheck` | Check TypeScript types. |
| `npm run lint` | Check source code with ESLint. |
| `npm run build` | Create the production build in `dist/`. |
| `npm run preview` | Preview the production build locally after building. |

```bash
npm run typecheck
npm run lint
npm run build
npm run preview
```

## Current Limitations

- CLIP can review only the regions that COCO-SSD finds. An object missed by COCO-SSD may have no box in live mode.
- Small, partially hidden, unfamiliar, or poorly lit objects can be missed or mislabeled.
- Deep Scan analyzes one frame per click and can still return incorrect or incomplete results.
- Both modes use pretrained models. Recognition depends on the scene, and processing speed depends on the device.

## Troubleshooting

- **Vite is not recognized** — Run `npm install` in the folder containing `package.json` and wait for it to finish successfully.
- **ECONNRESET during installation** — Retry on a stable connection. Run `npm install --verbose` to see which download fails.
- **Camera does not start** — Check browser camera permissions and close any other app using the webcam. Use the local Vite URL or an HTTPS deployment.