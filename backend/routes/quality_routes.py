import os
import json
from flask import Blueprint, request, jsonify, send_file
from models import SessionLocal
from models.archivo import Archivo
from services.data_service import load_dataframe, get_preview
from services.quality_service import full_quality_analysis, auto_correct
from services.report_service import generate_quality_pdf_report

quality_bp = Blueprint("quality", __name__)

UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
DATASET_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), "dataset")


def get_filepath(archivo_id):
    if archivo_id == 0:
        return os.path.join(DATASET_FOLDER, "encuesta_servicio_social.csv")
    db = SessionLocal()
    archivo = db.query(Archivo).filter(Archivo.id == archivo_id).first()
    db.close()
    if not archivo:
        return None
    return os.path.join(UPLOAD_FOLDER, archivo.nombre)


@quality_bp.route("/api/quality/<int:archivo_id>/analyze", methods=["GET"])
def quality_analysis(archivo_id):
    filepath = get_filepath(archivo_id)
    if not filepath or not os.path.exists(filepath):
        return jsonify({"error": "Archivo no encontrado"}), 404
    df = load_dataframe(filepath)
    result = full_quality_analysis(df)
    return jsonify(result)


@quality_bp.route("/api/quality/<int:archivo_id>/correct", methods=["POST"])
def quality_correct(archivo_id):
    filepath = get_filepath(archivo_id)
    if not filepath or not os.path.exists(filepath):
        return jsonify({"error": "Archivo no encontrado"}), 404

    df = load_dataframe(filepath)
    body = request.get_json() or {}
    operations = body.get("operations", ["duplicates", "nulls", "types", "empty_columns"])

    original_preview = get_preview(df)
    df_corrected, messages, changes = auto_correct(df, operations)

    if filepath.endswith(".csv"):
        df_corrected.to_csv(filepath, index=False)
    else:
        df_corrected.to_excel(filepath, index=False)

    new_analysis = full_quality_analysis(df_corrected)
    processed_preview = get_preview(df_corrected)

    return jsonify({
        "messages": messages,
        "changes": changes,
        "original_preview": original_preview,
        "processed_preview": processed_preview,
        "new_analysis": new_analysis,
    })


@quality_bp.route("/api/quality/<int:archivo_id>/report/pdf", methods=["GET"])
def quality_report_pdf(archivo_id):
    filepath = get_filepath(archivo_id)
    if not filepath or not os.path.exists(filepath):
        return jsonify({"error": "Archivo no encontrado"}), 404
    df = load_dataframe(filepath)
    analysis = full_quality_analysis(df)
    report_path = generate_quality_pdf_report(df, analysis, f"calidad_{archivo_id}.pdf")
    return send_file(
        report_path,
        as_attachment=True,
        download_name=f"reporte_calidad_{archivo_id}.pdf",
        mimetype="application/pdf",
    )
