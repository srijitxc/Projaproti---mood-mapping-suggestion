"""Analyze emotion detections recorded by Main.py."""

import argparse
import csv
from collections import Counter
from pathlib import Path
from typing import Dict, Tuple


def analyze_csv(csv_path: Path) -> Tuple[Counter[str], Dict[str, float], Dict[str, float]]:
    """Return counts, detection percentages, and confidence-weighted percentages."""
    counts: Counter[str] = Counter()
    confidence_totals: Counter[str] = Counter()

    try:
        with csv_path.open("r", newline="", encoding="utf-8-sig") as file:
            reader = csv.DictReader(file)
            required_columns = {"Emotion", "Confidence"}
            if not reader.fieldnames or not required_columns.issubset(reader.fieldnames):
                raise ValueError("CSV must contain Emotion and Confidence columns.")

            for line_number, row in enumerate(reader, start=2):
                emotion = (row.get("Emotion") or "").strip()
                confidence_text = (row.get("Confidence") or "").strip()
                if not emotion or not confidence_text:
                    raise ValueError(f"Missing emotion or confidence on line {line_number}.")

                try:
                    confidence = float(confidence_text)
                except ValueError as error:
                    raise ValueError(
                        f"Invalid confidence on line {line_number}: {confidence_text!r}."
                    ) from error

                if confidence < 0 or confidence > 100:
                    raise ValueError(
                        f"Confidence must be between 0 and 100 on line {line_number}."
                    )

                counts[emotion] += 1
                confidence_totals[emotion] += confidence
    except FileNotFoundError as error:
        raise FileNotFoundError(f"CSV file not found: {csv_path}") from error

    total_detections = sum(counts.values())
    if total_detections == 0:
        raise ValueError(f"No emotion records found in {csv_path}.")

    total_confidence = sum(confidence_totals.values())
    detection_percentages = {
        emotion: count / total_detections * 100
        for emotion, count in counts.items()
    }
    weighted_percentages = {
        emotion: confidence / total_confidence * 100
        for emotion, confidence in confidence_totals.items()
    }
    return counts, detection_percentages, weighted_percentages


def print_report(
    csv_path: Path,
    counts: Counter[str],
    detection_percentages: Dict[str, float],
    weighted_percentages: Dict[str, float],
) -> None:
    """Print the analysis in descending detection-frequency order."""
    print(f"\nEmotion analysis: {csv_path.name}")
    print(f"Total detections: {sum(counts.values())}\n")
    print(f"{'Emotion':<12}{'Count':>8}{'Level':>12}{'Weighted':>14}")
    print("-" * 46)

    for emotion, count in counts.most_common():
        print(
            f"{emotion:<12}{count:>8}"
            f"{detection_percentages[emotion]:>11.2f}%"
            f"{weighted_percentages[emotion]:>13.2f}%"
        )

    dominant_emotion = counts.most_common(1)[0][0]
    weighted_dominant = max(weighted_percentages, key=weighted_percentages.get)
    print(f"\nDominant mood level: {dominant_emotion}")
    print(f"Confidence-weighted mood: {weighted_dominant}")


def main() -> None:
    default_csv = Path(__file__).resolve().parent / "mix.csv"
    parser = argparse.ArgumentParser(
        description="Calculate emotion mood levels from a scanner CSV file."
    )
    parser.add_argument(
        "csv_file",
        nargs="?",
        type=Path,
        default=default_csv,
        help=f"CSV file to analyze (default: {default_csv.name})",
    )
    args = parser.parse_args()

    try:
        results = analyze_csv(args.csv_file)
    except (FileNotFoundError, ValueError) as error:
        parser.error(str(error))

    print_report(args.csv_file, *results)


if __name__ == "__main__":
    main()