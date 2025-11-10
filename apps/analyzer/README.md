## Analyzer Service

Flask 3.0 blueprint service that ingests blueprint measurements or source PDFs and returns takeoff metrics and epoxy estimates. The service adapts structure from `ozturkoktay/floor-plan-segmentation-api` and integrates utilities from the other upstream repos referenced in the root README.

### Local development

```bash
python -m venv .venv
source .venv/bin/activate
pip install -e .
python -m plans_estimate_analyzer.main  # http://localhost:8000/api/health
```

The service requires Poppler and Tesseract on the host. The provided Dockerfile installs them automatically.

### Key endpoints

- `POST /api/analyze` – geometry/PDF analysis
- `POST /api/estimate` – epoxy + cove calculations
- `POST /api/export/csv` and `/api/export/pdf` – export utilities
- `POST /api/bc/attach` – BuildingConnected stub (pass `api_key` to override env credentials)

See `examples/sample-measurement.json` for a payload template.
