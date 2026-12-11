# Project memory

## Product intent & audience

- **VastuLens — "Live Object Recognition"**: camera-first web app performing real-time, on-device open-vocabulary object recognition. Point the camera; no typing, categories, or uploads; no backend — privacy is core (frames never leave the device).
- Must handle broad everyday/unfamiliar objects (pen, watch, diary were key failing cases), multiple objects per frame, repeated instances, and small/edge-of-frame items.
- Honest uncertainty is a product requirement: never invent a specific name or confidence percentages; uncertain regions show "Unidentified object".
- Users: anyone with a webcam or phone camera; mobile support with rear-camera preference.
- Primary goal (user-confirmed): accurate labels in automatic live mode alone, without needing Deep Scan.

## Brand personality & voice

- Premium, calm, technical — short plain instructions and error copy, no marketing.
- Custom icon: isometric cube in four scanner corners, electric mint + soft violet on dark; used as header logo and favicon.

## Visual design & UX direction

- Deep navy background, high-contrast text, clean borders, subtle mint accents; readable labels on mint bounding boxes.
- Desktop: camera panel left, detected-objects panel right. Mobile: stacked, camera first.
- Pre-start: scanner icon + Start Camera button + one instruction. Live: subtle "Camera on" indicator; loading/error states shown inside relevant panels.
- Sidebar shows per-label counts; every instance gets its own box (duplicates and overlapping instances included).
- Deep Scan: button in camera panel, enabled only when camera is live and a frame is ready; "Loading model…" and "Scanning…" states each with the 15–20 s duration notice. Results render in a separate "Deep Scan result" panel showing the frozen scanned frame with its boxes — never overlaid on live video or merged into the live sidebar.
- Accessibility: accessible labels, visible focus rings, subtle motion only. Avoid decorative metrics or non-functional controls.

## Decisions, constraints & rationale

- Stack: Vite + React + TypeScript; `@tensorflow/tfjs` + `@tensorflow-models/coco-ssd` (lite_mobilenet_v2) + Transformers.js CLIP ViT-B/16 (quantized). Lucide icons only per `.bolt/prompt`; `@/` path alias.
- **Two-stage pipeline**: COCO-SSD proposes up to 20 regions/frame; non-COCO regions named by CLIP against a ~250-entry everyday vocabulary via cosine similarity with ~12% crop margin and prompt ensembling (three phrasings per label, best wins).
- **Label review mechanism**: every COCO label is re-reviewed against the everyday vocabulary on the region's pixels; COCO name survives only if no vocabulary label clearly beats it; close calls → "Unidentified object". General mechanism — no hardcoded substitutions.
- **Person review exception (user-reported regression, fixed)**: review step dropped confident COCO `person` boxes to "Unidentified object" because person crops score noisily in CLIP. Fix: when the reviewer corrects the COCO guess but is itself uncertain, a confident COCO `person` box (score ≥ 0.5) keeps "Person". Low-confidence person boxes and all other classes keep the original path (uncertain review → "Unidentified object"). No person inference from hand-only frames or arbitrary unknown boxes. Minimal change; Deep Scan, thresholds, models, UI, camera controls untouched.
- Review pass frequency roughly tripled; corrected labels land within ~1 s. First box <1 s, names update after recognizer pass; naming prioritizes new/changed regions.
- **Faster-detector evaluation**: candidates that only rename boxes cannot recover objects the live detector misses; current two-stage + review fix remains the measured best live option.
- Florence-2-base-ft (`<OD>`, Transformers.js) remains opt-in "Deep Scan" manual fallback: lazy one-time load, custom box parser (built-in returns broken coordinates), no confidence percentages. One in-memory frame copy per click, one scan at a time, on-device only. Stop Camera stays responsive, clears result, discards late responses; failure → error + Retry; no detections → "No clear objects found."
- Live detection and Deep Scan run fully independently; slow deep scans never block the live loop.
- Lazy-load CLIP recognizer in background; degrades to "Extended recognizer unavailable" + Retry — COCO detection runs either way.
- Multi-object guarantee: no top-1 filtering; person in frame doesn't suppress other detections.
- Tracking: stable labels between passes, stale boxes removed, overlay alignment accounts for letterboxing, re-syncs on resize/rotation.
- Camera: `getUserMedia` video-only, muted inline `<video>`, one live inference at a time, session-token guards, tracks released on Stop/page exit. Error states with Retry; embedded-preview guidance to open own HTTPS tab.
- Build: TypeScript check, ESLint, production build clean (re-verified after person-review fix). Large bundle from models is expected.
- Measured: Florence-2 CPU scan ≈16.5 s; parser validation tests pass.

## Open questions & assumptions

- Real-webcam verification pending for: person label fix in live view (box + sidebar), pen/cap relabeling, click-to-result, stopping camera mid-scan, repeated scans, WebGPU speedup (sandbox CPU-only), person holding small object, cluttered scenes, small/edge objects, multiple same-label instances.
- CLIP vocabulary tuning may be needed after device testing; on-device miss/wrong-label rates unknown.
- Retry flow for "Extended recognizer unavailable" needs real-device confirmation.
- GPU/WebGL availability on target devices assumed sufficient; low-end phone CPU fallback unverified.
- Prompt-ensembling gains beyond sample images untested.