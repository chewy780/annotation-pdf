# Plans → Estimate Monorepo

This repository combines an interactive blueprint takeoff UI with an automated Flask analyzer that generates epoxy flooring and cove base estimates. The implementation fuses features from several open-source projects:

- [`elstruck/pdf-takeoff`](https://github.com/elstruck/pdf-takeoff) inspires the Next.js measurement canvas, scale calibration workflow, and Tailwind styling.
- [`ozturkoktay/floor-plan-segmentation-api`](https://github.com/ozturkoktay/floor-plan-segmentation-api) informs the Flask service structure and segmentation-ready architecture.
- [`Bakkopi/engineering-drawing-extractor`](https://github.com/Bakkopi/engineering-drawing-extractor) provides OCR patterns for sheet text extraction.
- [`DynMEP/YOLOplan`](https://github.com/DynMEP/YOLOplan) is wired in as a future-ready detection stub.
- [`opendatalab/PDF-Extract-Kit`](https://github.com/opendatalab/PDF-Extract-Kit) influences the PDF metadata & layout parsing utilities.

## Monorepo layout

```
apps/
  analyzer/       # Flask 3.0 service (Python 3.11) with estimation & export endpoints
  ui/             # Next.js 14 app with pdf-takeoff inspired measurement UI
config/           # Reserved for future shared configs
data/, examples/  # Sample payloads & fixtures for testing
external/         # Upstream repositories (cloned for reference)
```

Key backend modules live in `apps/analyzer/src/plans_estimate_analyzer`:

- `api/` – Flask blueprints for `/analyze`, `/estimate`, `/export/*`, and `/bc/attach`
- `services/geometry.py` – converts polygon/polyline inputs to feet using shapely
- `services/pdf_processing.py` – pdf2image rendering + pdfplumber layout extraction (inspired by PDF-Extract-Kit)
- `services/ocr.py` – EasyOCR/Tesseract utilities adapted from engineering-drawing-extractor
- `services/estimation.py`, `services/exporters.py` – epoxy pricing logic and CSV/PDF exporters
- `integrations/building_connected.py` – upload stub ready for BuildingConnected API
- `services/yolo.py` – YOLOplan hook placeholder

The Next.js UI (`apps/ui`) exposes four pages:

- `/` – Upload blueprint, resets/calibrates a project
- `/measure` – Draw room polygons & cove polylines (measurement stored in feet after calibration)
- `/estimate` – Run analyzer summaries, apply pricing, export CSV/PDF, optional BuildingConnected upload
- `/settings` – Adjust pricing JSON and BuildingConnected key

State is handled via a small Zustand store (`src/store/projectStore.ts`).

## Prerequisites

- Docker (or Podman) for the recommended workflow
- If running services directly:
  - Python 3.11 with `poppler-utils`, `tesseract-ocr`, `libgl1`, `libsm6`, `libxext6`
  - Node.js 20+ for the Next.js app

## Quick start (Docker)

```bash
docker-compose up --build
```

Services:
- UI at [http://localhost:3000](http://localhost:3000)
- Analyzer API at [http://localhost:8000/api](http://localhost:8000/api)

Environment variables:
- `NEXT_PUBLIC_ANALYZER_URL` (UI) defaults to `http://analyzer:8000/api` inside compose.
- Set `BUILDING_CONNECTED_API_KEY` in the analyzer container or provide it per-request from the UI.

## Running manually

### Analyzer (Flask)

```bash
cd apps/analyzer
python -m venv .venv
source .venv/bin/activate
pip install -e .
export BUILDING_CONNECTED_API_KEY=your_key_here  # optional
python -m plans_estimate_analyzer.main
# service listens on 0.0.0.0:8000
```

### UI (Next.js)

```bash
cd apps/ui
npm install
export NEXT_PUBLIC_ANALYZER_URL=http://localhost:8000/api
npm run dev    # http://localhost:3000
```

## API snapshot

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/analyze` | POST | Accepts measurement payload or PDF input, returns SF/LF, OCR, layout metadata |
| `/api/estimate` | POST | Applies configurable epoxy pricing to measurement payload |
| `/api/export/csv` | POST | Generates CSV export of the estimate summary |
| `/api/export/pdf` | POST | Generates PDF export of the estimate summary |
| `/api/bc/attach` | POST | Stubs upload to BuildingConnected with optional API key override |

Pydantic models enforce payload formats; see `examples/sample-measurement.json` for a ready-to-use request body.

## Sample flow

1. Upload a plan on `/` and calibrate scale using a known dimension.
2. Draw room polygons and cove polylines on `/measure` (coordinates stored in feet).
3. Run “Sync with analyzer” to populate totals / OCR hints.
4. Tweak pricing or BuildingConnected configuration in `/settings`.
5. Generate an estimate on `/estimate`, export CSV/PDF, and optionally attach to a BuildingConnected project.

## Development notes

- Python typing is enforced via `pyproject.toml` (strict mypy/Ruff ready).
- TypeScript paths (`@/*`) target `src/` within the Next app.
- YOLOplan hooks live in `services/yolo.py` to simplify future model drops—extend instead of replacing.
- Example payloads and fixtures should live under `examples/` or `data/` to keep the flow reproducible.

Contributions should document major changes and keep the traceability comments that note which upstream repo inspired each module. This makes it easy to reason about upgrades and licensing requirements.
