# VastuLens — Live Object Identification

VastuLens is a browser-based computer vision app that identifies objects through a live camera feed. It draws bounding boxes and labels over the video and lists detected objects in a sidebar. When live detection misses an object or gives it an uncertain label, users can try **Deep Scan** for a second analysis.

## Features

- **Live detection** — Detects supported objects as they appear in the camera feed.
- **Bounding boxes and counts** — Shows each detected object's location and groups the results by label in the sidebar.
- **Label review** — Reviews the detector's initial labels and can show **Unidentified object** when the evidence is uncertain.
- **Deep Scan** — Analyzes one camera frame and shows its results in a separate panel.
- **On-device processing** — The AI models analyze frames in the browser. Camera frames are not uploaded to a server for inference.

## How It Works

### Live mode

1. The browser requests camera access and reads frames from the live video.
2. **COCO-SSD** finds object regions and predicts an initial label for each region.
3. **CLIP** reviews the image inside each detected box against the app's vocabulary.
4. The interface displays the boxes, labels, and counts.

### Deep Scan

Clicking **Deep Scan** sends a single frame to **Florence-2** for on-device analysis. The result panel shows that frozen frame with Florence-2's own boxes and labels. The scan may take 15–20 seconds or longer, depending on the device and initial model loading time.

## Tech Stack

| Technology | Role in VastuLens |
| --- | --- |
| React | Renders the camera interface, detection sidebar, and Deep Scan panel. |
| TypeScript | Checks data types for detection results, box coordinates, and application state. |
| Tailwind CSS | Styles the interface and adapts the layout to different screen sizes. |
| Vite | Runs the local development server and builds the production app. |
| TensorFlow.js + COCO-SSD | Runs live object detection in the browser using the Lite MobileNet V2 model. |
| Transformers.js + CLIP | Reviews labels for regions found by the live detector. |
| Transformers.js + Florence-2 | Analyzes a full camera frame when Deep Scan is requested. |

The detection pipeline runs in the browser and requires no separate inference backend.

## Run Locally

### Requirements

- Node.js 22.12+ or Node.js 20.19+ within the 20.x series
- npm and a browser with camera access
- An internet connection for installing dependencies and downloading model files on first use

Clone the repository and start the development server:

```bash
git clone https://github.com/ErAmanRao/VastuLens.git
cd VastuLens
npm install
npm run dev
```

If you already have the project folder, open it in VS Code and run the npm commands from the folder containing `package.json`.

Open the **Local** URL shown in the terminal. Select **Start Camera** and allow camera access.

## Demo Walkthrough

1. Show a **cup and a bottle together**. Check the boxes and counts in the sidebar.
2. Show a **small handheld object**, such as a pen, to see how live detection handles it.
3. Click **Deep Scan** and compare its result with the live label.
4. Click **Stop Camera** to release the webcam.

## Key Source Files

| File or folder | What it contains |
| --- | --- |
| `src/App.tsx` | Main layout and integration of the app components. |
| `src/components/` | Camera controls, detection sidebar, and Deep Scan result panel. |
| `src/hooks/useObjectDetection.ts` | Camera lifecycle, live detection loop, and scan state. |
| `src/lib/model.ts` | COCO-SSD model loading. |
| `src/lib/clip.ts` | CLIP-based label review. |
| `src/lib/vocabulary.ts` | Candidate labels used for live label review. |
| `src/lib/florence.ts` | Florence-2 model loading and parsing of Deep Scan results. |

## Checks and Production Build

```bash
npm run typecheck
npm run lint
npm run build
```

The production build is written to `dist/`. Run `npm run preview` after building to preview it locally.

## Current Limitations

- Live label review only runs on regions found by COCO-SSD. An object that the detector misses may have no box in live mode.
- Small, partially hidden, or poorly lit objects can be missed or mislabeled.
- Deep Scan operates on one frame at a time and can still return incorrect or incomplete results.
- VastuLens uses pretrained models. Their outputs depend on the scene and the device running them.