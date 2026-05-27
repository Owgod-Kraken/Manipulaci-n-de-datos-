import pandas as pd
import numpy as np
from services.data_service import load_dataframe


def analyze_nulls(df):
    results = []
    total_cells = len(df) * len(df.columns)
    total_nulls = 0
    for col in df.columns:
        null_count = int(df[col].isnull().sum())
        if null_count > 0:
            total_nulls += null_count
            results.append({
                "column": col,
                "count": null_count,
                "percentage": round(null_count / len(df) * 100, 2),
            })
    return {
        "details": results,
        "total": total_nulls,
        "total_cells": total_cells,
    }


def analyze_duplicates(df):
    dup_mask = df.duplicated(keep="first")
    dup_count = int(dup_mask.sum())
    dup_indices = df.index[dup_mask].tolist()
    return {
        "count": dup_count,
        "indices": dup_indices[:100],
        "percentage": round(dup_count / len(df) * 100, 2) if len(df) > 0 else 0,
    }


def analyze_data_types(df):
    issues = []
    for col in df.columns:
        col_data = df[col].dropna()
        if col_data.empty:
            continue
        if df[col].dtype == object:
            numeric_count = 0
            for val in col_data:
                try:
                    float(str(val))
                    numeric_count += 1
                except (ValueError, TypeError):
                    pass
            ratio = numeric_count / len(col_data) if len(col_data) > 0 else 0
            if 0.3 < ratio < 0.95:
                non_numeric = col_data[~col_data.apply(
                    lambda x: _is_numeric(x)
                )]
                for idx, val in non_numeric.head(5).items():
                    issues.append({
                        "column": col,
                        "row": int(idx),
                        "value": str(val),
                        "expected_type": "numérico",
                        "actual_type": "texto",
                    })
        elif pd.api.types.is_numeric_dtype(df[col]):
            str_vals = col_data[col_data.apply(lambda x: isinstance(x, str))]
            for idx, val in str_vals.head(5).items():
                issues.append({
                    "column": col,
                    "row": int(idx),
                    "value": str(val),
                    "expected_type": "numérico",
                    "actual_type": "texto",
                })
    return {"issues": issues, "count": len(issues)}


def _is_numeric(val):
    try:
        float(str(val))
        return True
    except (ValueError, TypeError):
        return False


def analyze_outliers(df):
    results = []
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    for col in numeric_cols:
        col_data = df[col].dropna()
        if len(col_data) < 4:
            continue
        q1 = float(col_data.quantile(0.25))
        q3 = float(col_data.quantile(0.75))
        iqr = q3 - q1
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr

        mean_val = float(col_data.mean())
        std_val = float(col_data.std())

        outlier_mask = (col_data < lower) | (col_data > upper)
        outlier_vals = col_data[outlier_mask]
        for idx, val in outlier_vals.head(10).items():
            z_score = (float(val) - mean_val) / std_val if std_val > 0 else 0
            severity = "alto" if abs(z_score) > 3 else "medio" if abs(z_score) > 2 else "bajo"
            results.append({
                "column": col,
                "row": int(idx),
                "value": round(float(val), 4),
                "z_score": round(z_score, 4),
                "iqr_lower": round(lower, 4),
                "iqr_upper": round(upper, 4),
                "severity": severity,
            })

    boxplot_data = {}
    for col in numeric_cols:
        col_data = df[col].dropna()
        if len(col_data) < 4:
            continue
        q1 = float(col_data.quantile(0.25))
        q3 = float(col_data.quantile(0.75))
        iqr = q3 - q1
        whisker_low = float(col_data[col_data >= q1 - 1.5 * iqr].min())
        whisker_high = float(col_data[col_data <= q3 + 1.5 * iqr].max())
        outliers_list = col_data[(col_data < q1 - 1.5 * iqr) | (col_data > q3 + 1.5 * iqr)].tolist()
        boxplot_data[col] = {
            "min": whisker_low,
            "q1": round(q1, 4),
            "median": round(float(col_data.median()), 4),
            "q3": round(q3, 4),
            "max": whisker_high,
            "outliers": [round(float(o), 4) for o in outliers_list[:20]],
        }

    return {
        "details": results,
        "count": len(results),
        "boxplot_data": boxplot_data,
    }


def analyze_inconsistencies(df):
    issues = []
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    for col in numeric_cols:
        col_data = df[col].dropna()
        if len(col_data) == 0:
            continue
        col_lower = col.lower()
        if any(k in col_lower for k in ["edad", "age"]):
            bad = col_data[(col_data < 0) | (col_data > 120)]
            for idx, val in bad.head(5).items():
                issues.append({
                    "column": col,
                    "row": int(idx),
                    "value": str(val),
                    "reason": f"Edad fuera de rango válido (0-120): {val}",
                })
        elif any(k in col_lower for k in ["semestre", "semester"]):
            bad = col_data[(col_data < 1) | (col_data > 14)]
            for idx, val in bad.head(5).items():
                issues.append({
                    "column": col,
                    "row": int(idx),
                    "value": str(val),
                    "reason": f"Semestre fuera de rango válido (1-14): {val}",
                })
        elif any(k in col_lower for k in ["calificacion", "nota", "grade", "score"]):
            bad = col_data[(col_data < 0) | (col_data > 100)]
            for idx, val in bad.head(5).items():
                issues.append({
                    "column": col,
                    "row": int(idx),
                    "value": str(val),
                    "reason": f"Calificación fuera de rango válido (0-100): {val}",
                })
        negative = col_data[col_data < 0]
        if len(negative) > 0 and not any(k in col_lower for k in ["temperatura", "temp", "latitud", "longitud"]):
            for idx, val in negative.head(3).items():
                already = any(
                    i["column"] == col and i["row"] == int(idx) for i in issues
                )
                if not already:
                    issues.append({
                        "column": col,
                        "row": int(idx),
                        "value": str(val),
                        "reason": f"Valor negativo inesperado: {val}",
                    })
    return {"issues": issues, "count": len(issues)}


def analyze_empty_columns(df):
    results = []
    for col in df.columns:
        null_pct = df[col].isnull().sum() / len(df) * 100 if len(df) > 0 else 0
        if null_pct >= 80:
            results.append({
                "column": col,
                "null_percentage": round(null_pct, 2),
                "recommendation": "Eliminar" if null_pct == 100 else "Revisar o eliminar",
            })
    return {"columns": results, "count": len(results)}


def calculate_quality_score(df):
    total_cells = len(df) * len(df.columns)
    if total_cells == 0:
        return 100
    null_penalty = df.isnull().sum().sum() / total_cells * 40
    dup_penalty = df.duplicated().sum() / len(df) * 20 if len(df) > 0 else 0

    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    outlier_count = 0
    for col in numeric_cols:
        col_data = df[col].dropna()
        if len(col_data) < 4:
            continue
        q1 = col_data.quantile(0.25)
        q3 = col_data.quantile(0.75)
        iqr = q3 - q1
        outlier_count += int(((col_data < q1 - 1.5 * iqr) | (col_data > q3 + 1.5 * iqr)).sum())
    outlier_penalty = min(outlier_count / total_cells * 30, 15)

    empty_cols = sum(1 for col in df.columns if df[col].isnull().sum() / len(df) >= 0.8) if len(df) > 0 else 0
    empty_penalty = empty_cols / len(df.columns) * 10 if len(df.columns) > 0 else 0

    score = max(0, 100 - null_penalty - dup_penalty - outlier_penalty - empty_penalty)
    return round(score, 1)


def get_quality_level(score):
    if score >= 90:
        return {"level": "excellent", "label": "Excelente", "color": "#10b981"}
    elif score >= 70:
        return {"level": "acceptable", "label": "Aceptable", "color": "#f59e0b"}
    else:
        return {"level": "deficient", "label": "Deficiente", "color": "#ef4444"}


def generate_recommendations(nulls, duplicates, outliers, inconsistencies, empty_cols, df):
    recs = []
    if nulls["total"] > 0:
        worst = max(nulls["details"], key=lambda x: x["percentage"]) if nulls["details"] else None
        if worst:
            recs.append(
                f"La columna '{worst['column']}' presenta un {worst['percentage']}% "
                f"de datos faltantes. Considere completar la información antes de "
                f"aplicar modelos predictivos."
            )
    if duplicates["count"] > 0:
        recs.append(
            f"Se encontraron {duplicates['count']} registros duplicados "
            f"({duplicates['percentage']}% del total). Se recomienda eliminarlos "
            f"para evitar sesgos en el análisis."
        )
    if outliers["count"] > 0:
        cols_with_outliers = list({o["column"] for o in outliers["details"]})
        if cols_with_outliers:
            recs.append(
                f"Se detectaron valores atípicos en las columnas: "
                f"{', '.join(cols_with_outliers[:5])}. Revise estos valores "
                f"antes de ejecutar algoritmos de minería de datos."
            )
    if inconsistencies["count"] > 0:
        sample = inconsistencies["issues"][:2]
        for s in sample:
            recs.append(
                f"Se detectó que la columna '{s['column']}' contiene valores fuera "
                f"del rango esperado. Se recomienda revisar el registro {s['row']}."
            )
    if empty_cols["count"] > 0:
        cols = [c["column"] for c in empty_cols["columns"]]
        recs.append(
            f"Las columnas {', '.join(cols)} tienen más del 80% de datos faltantes. "
            f"Considere eliminarlas del análisis."
        )
    if not recs:
        recs.append(
            "El dataset presenta una buena calidad general. "
            "Se puede proceder con el análisis de minería de datos."
        )
    return recs


def full_quality_analysis(df):
    nulls = analyze_nulls(df)
    duplicates = analyze_duplicates(df)
    data_types = analyze_data_types(df)
    outliers = analyze_outliers(df)
    inconsistencies = analyze_inconsistencies(df)
    empty_cols = analyze_empty_columns(df)
    score = calculate_quality_score(df)
    level = get_quality_level(score)
    recommendations = generate_recommendations(
        nulls, duplicates, outliers, inconsistencies, empty_cols, df
    )

    total_errors = (
        nulls["total"]
        + duplicates["count"]
        + outliers["count"]
        + data_types["count"]
        + inconsistencies["count"]
    )

    error_table = []
    for item in nulls["details"]:
        for i in range(min(item["count"], 5)):
            null_rows = df.index[df[item["column"]].isnull()].tolist()
            if i < len(null_rows):
                error_table.append({
                    "type": "Nulo",
                    "column": item["column"],
                    "row": null_rows[i],
                    "description": "Campo vacío",
                })
    for idx in duplicates["indices"][:10]:
        error_table.append({
            "type": "Duplicado",
            "column": "Registro completo",
            "row": idx,
            "description": "Registro repetido",
        })
    for item in outliers["details"][:10]:
        error_table.append({
            "type": "Outlier",
            "column": item["column"],
            "row": item["row"],
            "description": f"Valor fuera de rango: {item['value']} (Z-Score: {item['z_score']})",
        })
    for item in data_types["issues"][:10]:
        error_table.append({
            "type": "Tipo incorrecto",
            "column": item["column"],
            "row": item["row"],
            "description": f"Se esperaba {item['expected_type']}, se encontró {item['actual_type']}: {item['value']}",
        })
    for item in inconsistencies["issues"][:10]:
        error_table.append({
            "type": "Inconsistencia",
            "column": item["column"],
            "row": item["row"],
            "description": item["reason"],
        })

    return {
        "score": score,
        "level": level,
        "total_errors": total_errors,
        "nulls": nulls,
        "duplicates": duplicates,
        "data_types": data_types,
        "outliers": outliers,
        "inconsistencies": inconsistencies,
        "empty_columns": empty_cols,
        "error_table": error_table,
        "recommendations": recommendations,
        "summary": {
            "total_registros": len(df),
            "total_columnas": len(df.columns),
            "total_errors": total_errors,
            "null_count": nulls["total"],
            "duplicate_count": duplicates["count"],
            "outlier_count": outliers["count"],
            "type_issues": data_types["count"],
            "inconsistency_count": inconsistencies["count"],
            "empty_column_count": empty_cols["count"],
        },
    }


def auto_correct(df, operations):
    messages = []
    changes = {
        "duplicates_removed": 0,
        "nulls_filled": 0,
        "types_converted": 0,
        "columns_removed": 0,
    }

    if "duplicates" in operations:
        before = len(df)
        df = df.drop_duplicates()
        removed = before - len(df)
        changes["duplicates_removed"] = removed
        messages.append(f"Eliminados {removed} registros duplicados.")

    if "nulls" in operations:
        null_before = int(df.isnull().sum().sum())
        for col in df.columns:
            if df[col].isnull().sum() > 0:
                if pd.api.types.is_numeric_dtype(df[col]):
                    df[col] = df[col].fillna(df[col].median())
                else:
                    mode_val = df[col].mode()
                    if len(mode_val) > 0:
                        df[col] = df[col].fillna(mode_val[0])
                    else:
                        df[col] = df[col].fillna("Sin datos")
        null_after = int(df.isnull().sum().sum())
        changes["nulls_filled"] = null_before - null_after
        messages.append(f"Rellenados {null_before - null_after} valores nulos.")

    if "types" in operations:
        converted = 0
        for col in df.columns:
            if df[col].dtype == object:
                try:
                    df[col] = pd.to_numeric(df[col], errors="coerce")
                    if df[col].notna().sum() > 0:
                        converted += 1
                except Exception:
                    pass
        changes["types_converted"] = converted
        messages.append(f"Convertidas {converted} columnas a tipo numérico.")

    if "empty_columns" in operations:
        before_cols = len(df.columns)
        threshold = int(len(df) * 0.8)
        df = df.dropna(axis=1, thresh=len(df) - threshold)
        removed_cols = before_cols - len(df.columns)
        changes["columns_removed"] = removed_cols
        messages.append(f"Eliminadas {removed_cols} columnas vacías (>80% nulos).")

    if "normalize" in operations:
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        for col in numeric_cols:
            col_min = df[col].min()
            col_max = df[col].max()
            if col_max > col_min:
                df[col] = (df[col] - col_min) / (col_max - col_min)
        messages.append(f"Normalización aplicada a {len(numeric_cols)} columnas numéricas.")

    return df, messages, changes
