"""Map analyzed emotions to movie genres."""

import argparse
from pathlib import Path
from typing import Dict, List

from emotion_analyzer import analyze_csv


EMOTION_GENRES: Dict[str, List[str]] = {
    "Happy": ["Comedy", "Adventure", "Family"],
    "Sad": ["Comedy", "Romance", "Action"],
    "Angry": ["Action", "Thriller"],
    "Fear": ["Horror", "Mystery", "Thriller"],
    "Disgust": ["Dark Comedy", "Psychological Thriller"],
    "Surprise": ["Fantasy", "Science Fiction", "Adventure"],
    "Neutral": ["Drama", "Comedy", "Documentary"],
}


def map_emotions_to_genres(
    weighted_percentages: Dict[str, float],
    max_moods: int = 3,
) -> Dict[str, List[str]]:
    """Return genres grouped by the strongest detected moods."""
    if max_moods < 1:
        raise ValueError("max_moods must be at least 1.")

    selected_moods = sorted(
        weighted_percentages,
        key=weighted_percentages.get,
        reverse=True,
    )[:max_moods]
    return {
        mood: EMOTION_GENRES.get(mood, [])
        for mood in selected_moods
        if EMOTION_GENRES.get(mood)
    }


def unique_genres(mood_genres: Dict[str, List[str]]) -> List[str]:
    """Flatten grouped genres while preserving their priority order."""
    genres: List[str] = []
    for mood_list in mood_genres.values():
        for genre in mood_list:
            if genre not in genres:
                genres.append(genre)
    return genres


def main() -> None:
    default_csv = Path(__file__).resolve().parent / "mix.csv"
    parser = argparse.ArgumentParser(
        description="Map detected emotions to movie genres."
    )
    parser.add_argument(
        "csv_file",
        nargs="?",
        type=Path,
        default=default_csv,
        help=f"CSV file to analyze (default: {default_csv.name})",
    )
    parser.add_argument(
        "--max-moods",
        type=int,
        default=3,
        help="Number of strongest moods to use (default: 3)",
    )
    args = parser.parse_args()

    try:
        _, _, weighted_percentages = analyze_csv(args.csv_file)
        mood_genres = map_emotions_to_genres(
            weighted_percentages,
            max_moods=args.max_moods,
        )
    except (FileNotFoundError, ValueError) as error:
        parser.error(str(error))

    print(f"\nEmotion-to-genre mapping: {args.csv_file.name}")
    for mood, genres in mood_genres.items():
        print(f"- {mood} ({weighted_percentages[mood]:.2f}%): {', '.join(genres)}")

    genres = unique_genres(mood_genres)
    print(f"\nRecommended genres: {', '.join(genres)}")


if __name__ == "__main__":
    main()
