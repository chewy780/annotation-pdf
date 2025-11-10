"""Export utilities for CSV and PDF outputs."""

from __future__ import annotations

import csv
import io
from pathlib import Path

import pandas as pd
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

from ..models.estimate import EstimateSummary


def export_estimate_to_csv(estimate: EstimateSummary) -> bytes:
    """Serialize estimate summary to CSV."""

    rows: list[dict[str, object]] = []

    for room in estimate.rooms:
        for item in room.line_items:
            rows.append(
                {
                    "type": "room",
                    "id": room.room_id,
                    "label": room.label,
                    "name": item.name,
                    "quantity": item.quantity,
                    "unit": item.unit,
                    "material_cost": item.material_cost,
                    "labor_hours": item.labor_hours,
                    "labor_cost": item.labor_cost,
                    "total_cost": item.total_cost,
                }
            )

    for cove in estimate.coves:
        for item in cove.line_items:
            rows.append(
                {
                    "type": "cove",
                    "id": cove.cove_id,
                    "label": cove.label,
                    "name": item.name,
                    "quantity": item.quantity,
                    "unit": item.unit,
                    "material_cost": item.material_cost,
                    "labor_hours": item.labor_hours,
                    "labor_cost": item.labor_cost,
                    "total_cost": item.total_cost,
                }
            )

    df = pd.DataFrame(rows)
    buffer = io.StringIO()
    df.to_csv(buffer, index=False)
    return buffer.getvalue().encode("utf-8")


def export_estimate_to_pdf(estimate: EstimateSummary) -> bytes:
    """Render estimate summary to a basic PDF using reportlab."""

    buffer = io.BytesIO()
    pdf_canvas = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    y_position = height - 72

    pdf_canvas.setFont("Helvetica-Bold", 16)
    pdf_canvas.drawString(72, y_position, "Epoxy Flooring Estimate")
    y_position -= 36

    def draw_line(text: str, font: str = "Helvetica", size: int = 10) -> None:
        nonlocal y_position
        if y_position < 72:
            pdf_canvas.showPage()
            pdf_canvas.setFont(font, size)
            y_position = height - 72
        pdf_canvas.setFont(font, size)
        pdf_canvas.drawString(72, y_position, text)
        y_position -= 18

    draw_line(f"Material Cost: ${estimate.totals['materialCost']:.2f}")
    draw_line(f"Labor Cost: ${estimate.totals['laborCost']:.2f}")
    draw_line(f"Subtotal: ${estimate.totals['subtotal']:.2f}")
    y_position -= 12

    for room in estimate.rooms:
        draw_line(f"Room: {room.label}", font="Helvetica-Bold", size=12)
        for item in room.line_items:
            draw_line(
                f"  - {item.name}: {item.quantity:.2f} {item.unit} | "
                f"Material ${item.material_cost:.2f} | Labor ${item.labor_cost:.2f}"
            )
        y_position -= 6

    for cove in estimate.coves:
        draw_line(f"Cove: {cove.label}", font="Helvetica-Bold", size=12)
        for item in cove.line_items:
            draw_line(
                f"  - {item.name}: {item.quantity:.2f} {item.unit} | "
                f"Material ${item.material_cost:.2f} | Labor ${item.labor_cost:.2f}"
            )
        y_position -= 6

    pdf_canvas.save()
    buffer.seek(0)
    return buffer.read()
