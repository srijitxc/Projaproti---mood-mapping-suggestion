"""Fetch movie recommendations from TMDB based on mapped emotion genres."""

import argparse
import csv
import heapq
import json
import socket
import sys
from pathlib import Path
from typing import Any, Dict, List
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

TMDB_BASE_URL = "https://api.themoviedb.org/3"
TMDB_GENRES_PATH = "/genre/movie/list"
TMDB_DISCOVER_PATH = "/discover/movie"
DEFAULT_DATASET_PATH = (
    Path(__file__).resolve().parent
    / "datasets"
    / "movies.csv"
)
DEFAULT_POSTER_DATASET_PATH = (
    Path(__file__).resolve().parent
    / "datasets"
    / "poster.csv"
)


class MovieDatabaseError(RuntimeError):
    """Raised when TMDB configuration or requests fail."""


def load_api_key(env_path: Path) -> str:
    """Load TMDB_API_KEY from .env, also accepting the current JSON-style format."""
    if not env_path.exists():
        raise MovieDatabaseError(f"Environment file not found: {env_path}")

    content = env_path.read_text(encoding="utf-8").strip()
    for line in content.splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        name, value = line.split("=", 1)
        if name.strip() == "TMDB_API_KEY":
            key = value.strip().strip("\"'")
            if key:
                return key

    try:
        configuration = json.loads(content)
    except json.JSONDecodeError:
        configuration = {}

    if isinstance(configuration, dict):
        for name in ("tmdb_key", "TMDB_API_KEY"):
            value = configuration.get(name)
            if isinstance(value, str) and value.strip():
                return value.strip()

    raise MovieDatabaseError(
        "TMDB API key not found. Add TMDB_API_KEY=your_key to .env."
    )


def tmdb_request(path: str, api_key: str, params: Dict[str, Any]) -> Dict[str, Any]:
    """Make an authenticated TMDB request and return its JSON response."""
    query = {"api_key": api_key, **params}
    request = Request(f"{TMDB_BASE_URL}{path}?{urlencode(query)}")
    try:
        with urlopen(request, timeout=30) as response:
            data = json.load(response)
    except HTTPError as error:
        if error.code in (401, 403):
            raise MovieDatabaseError("TMDB rejected the API key.") from error
        raise MovieDatabaseError(
            f"TMDB returned HTTP {error.code} while requesting {path}."
        ) from error
    except URLError as error:
        if isinstance(error.reason, (TimeoutError, socket.timeout)):
            raise MovieDatabaseError(
                "TMDB connection timed out after 30 seconds. "
                "Check your internet connection, firewall, or VPN."
            ) from error
        raise MovieDatabaseError(
            f"Could not connect to TMDB: {error.reason}"
        ) from error
    except (TimeoutError, json.JSONDecodeError) as error:
        raise MovieDatabaseError(f"Invalid response received from TMDB: {error}") from error

    if not isinstance(data, dict):
        raise MovieDatabaseError("TMDB returned an unexpected response.")
    return data


def get_genre_ids(api_key: str) -> Dict[str, int]:
    """Return TMDB genre IDs indexed by case-insensitive genre name."""
    data = tmdb_request(TMDB_GENRES_PATH, api_key, {"language": "en-US"})
    genres = data.get("genres")
    if not isinstance(genres, list):
        raise MovieDatabaseError("TMDB genre response did not contain a genre list.")

    result: Dict[str, int] = {}
    for genre in genres:
        if isinstance(genre, dict) and isinstance(genre.get("name"), str):
            genre_id = genre.get("id")
            if isinstance(genre_id, int):
                result[genre["name"].casefold()] = genre_id
    return result


def recommend_movies(
    genres: List[str],
    api_key: str,
    limit: int = 10,
) -> List[Dict[str, Any]]:
    """Return ranked movie recommendations for the supplied genre names."""
    if not genres:
        raise ValueError("At least one movie genre is required.")
    if limit < 1:
        raise ValueError("limit must be at least 1.")

    genre_ids = get_genre_ids(api_key)
    selected_ids = [
        str(genre_ids[genre.casefold()])
        for genre in genres
        if genre.casefold() in genre_ids
    ]
    if not selected_ids:
        raise MovieDatabaseError("None of the supplied genres were found in TMDB.")

    data = tmdb_request(
        TMDB_DISCOVER_PATH,
        api_key,
        {
            "language": "en-US",
            "sort_by": "vote_average.desc",
            "vote_count.gte": 50,
            "include_adult": "false",
            "with_genres": "|".join(selected_ids),
            "page": 1,
        },
    )
    results = data.get("results")
    if not isinstance(results, list):
        raise MovieDatabaseError("TMDB movie response did not contain results.")

    return [movie for movie in results[:limit] if isinstance(movie, dict)]


def recommend_movies_from_csv(
    genres: List[str],
    dataset_path: Path,
    limit: int = 10,
    poster_dataset_path: Path = DEFAULT_POSTER_DATASET_PATH,
) -> List[Dict[str, Any]]:
    """Return highly rated, poster-backed movies matching the supplied genres."""
    if not genres:
        raise ValueError("At least one movie genre is required.")
    if limit < 1:
        raise ValueError("limit must be at least 1.")
    if not dataset_path.exists():
        raise MovieDatabaseError(f"Movie dataset not found: {dataset_path}")
    if not poster_dataset_path.exists():
        raise MovieDatabaseError(f"Poster dataset not found: {poster_dataset_path}")

    posters: Dict[str, str] = {}
    try:
        with poster_dataset_path.open(
            "r", encoding="utf-8-sig", newline=""
        ) as file:
            reader = csv.DictReader(file)
            required_columns = {"title", "poster"}
            if not reader.fieldnames or not required_columns.issubset(reader.fieldnames):
                missing = sorted(required_columns - set(reader.fieldnames or []))
                raise MovieDatabaseError(
                    f"Poster dataset is missing required columns: {', '.join(missing)}"
                )
            for row in reader:
                title = (row.get("title") or "").strip().casefold()
                poster_url = (row.get("poster") or "").strip()
                if title and poster_url:
                    posters.setdefault(title, poster_url)
    except UnicodeDecodeError as error:
        raise MovieDatabaseError(
            f"Could not read poster dataset as UTF-8: {poster_dataset_path}"
        ) from error
    except OSError as error:
        raise MovieDatabaseError(f"Could not read poster dataset: {error}") from error

    requested_genres = {genre.casefold() for genre in genres}
    best_movies: List[tuple[float, int, str, Dict[str, Any]]] = []

    try:
        with dataset_path.open("r", encoding="utf-8-sig", newline="") as file:
            reader = csv.DictReader(file)
            required_columns = {"title", "genres", "vote_average"}
            if not reader.fieldnames or not required_columns.issubset(reader.fieldnames):
                missing = sorted(required_columns - set(reader.fieldnames or []))
                raise MovieDatabaseError(
                    f"Dataset is missing required columns: {', '.join(missing)}"
                )

            for movie in reader:
                raw_genres = movie.get("genres") or ""
                try:
                    genre_data = json.loads(raw_genres)
                except json.JSONDecodeError:
                    genre_data = None
                if isinstance(genre_data, list):
                    movie_genres = {
                        item["name"].strip().casefold()
                        for item in genre_data
                        if isinstance(item, dict)
                        and isinstance(item.get("name"), str)
                        and item["name"].strip()
                    }
                else:
                    movie_genres = {
                        item.strip().casefold()
                        for item in raw_genres.split(",")
                        if item.strip()
                    }
                if not requested_genres.intersection(movie_genres):
                    continue

                try:
                    rating = float(movie.get("vote_average") or 0)
                    vote_count = int(float(movie.get("vote_count") or 0))
                except ValueError:
                    continue

                title = (movie.get("title") or "").strip()
                poster_url = posters.get(title.casefold()) or (
                    movie.get("poster_path") or ""
                ).strip()
                if not title or rating <= 0 or not poster_url:
                    continue

                ranked_movie = (
                    rating,
                    vote_count,
                    title,
                    {
                        "title": title,
                        "vote_average": rating,
                        "vote_count": vote_count,
                        "release_date": movie.get("release_date") or "",
                        "overview": movie.get("overview") or "",
                        "genres": movie.get("genres") or "",
                        "poster_url": poster_url,
                    },
                )
                if len(best_movies) < limit:
                    heapq.heappush(best_movies, ranked_movie)
                elif ranked_movie[:3] > best_movies[0][:3]:
                    heapq.heapreplace(best_movies, ranked_movie)
    except UnicodeDecodeError as error:
        raise MovieDatabaseError(
            f"Could not read dataset as UTF-8: {dataset_path}"
        ) from error
    except OSError as error:
        raise MovieDatabaseError(f"Could not read movie dataset: {error}") from error

    best_movies.sort(key=lambda item: item[:3], reverse=True)
    return [movie for _, _, _, movie in best_movies]


def load_movie_catalog(
    dataset_path: Path = DEFAULT_DATASET_PATH,
    poster_dataset_path: Path = DEFAULT_POSTER_DATASET_PATH,
) -> List[Dict[str, Any]]:
    """Load poster-backed movies from the local datasets for the browse catalog."""
    if not dataset_path.exists():
        raise MovieDatabaseError(f"Movie dataset not found: {dataset_path}")
    if not poster_dataset_path.exists():
        raise MovieDatabaseError(f"Poster dataset not found: {poster_dataset_path}")

    posters: Dict[str, str] = {}
    try:
        with poster_dataset_path.open(
            "r", encoding="utf-8-sig", newline=""
        ) as file:
            reader = csv.DictReader(file)
            required_columns = {"title", "poster"}
            if not reader.fieldnames or not required_columns.issubset(reader.fieldnames):
                missing = sorted(required_columns - set(reader.fieldnames or []))
                raise MovieDatabaseError(
                    f"Poster dataset is missing required columns: {', '.join(missing)}"
                )
            for row in reader:
                title = (row.get("title") or "").strip().casefold()
                poster_url = (row.get("poster") or "").strip()
                if title and poster_url:
                    posters.setdefault(title, poster_url)
    except UnicodeDecodeError as error:
        raise MovieDatabaseError(
            f"Could not read poster dataset as UTF-8: {poster_dataset_path}"
        ) from error
    except OSError as error:
        raise MovieDatabaseError(f"Could not read poster dataset: {error}") from error

    movies: List[Dict[str, Any]] = []
    try:
        with dataset_path.open("r", encoding="utf-8-sig", newline="") as file:
            reader = csv.DictReader(file)
            required_columns = {
                "id",
                "title",
                "genres",
                "release_date",
                "runtime",
                "vote_average",
                "vote_count",
                "popularity",
                "overview",
            }
            if not reader.fieldnames or not required_columns.issubset(reader.fieldnames):
                missing = sorted(required_columns - set(reader.fieldnames or []))
                raise MovieDatabaseError(
                    f"Dataset is missing required columns: {', '.join(missing)}"
                )

            for row in reader:
                title = (row.get("title") or "").strip()
                poster_url = posters.get(title.casefold())
                if not title or not poster_url:
                    continue
                try:
                    movie_id = int(row.get("id") or "")
                    vote_average = float(row.get("vote_average") or 0)
                    vote_count = int(float(row.get("vote_count") or 0))
                    popularity = float(row.get("popularity") or 0)
                    runtime = int(float(row.get("runtime") or 0))
                except ValueError:
                    continue

                raw_genres = row.get("genres") or ""
                try:
                    genre_data = json.loads(raw_genres)
                except json.JSONDecodeError:
                    genre_data = None
                if isinstance(genre_data, list):
                    genres = [
                        item["name"].strip()
                        for item in genre_data
                        if isinstance(item, dict)
                        and isinstance(item.get("name"), str)
                        and item["name"].strip()
                    ]
                else:
                    genres = [
                        genre.strip()
                        for genre in raw_genres.split(",")
                        if genre.strip()
                    ]

                movies.append(
                    {
                        "id": movie_id,
                        "title": title,
                        "genres": genres,
                        "release_date": row.get("release_date") or "",
                        "runtime": runtime,
                        "vote_average": vote_average,
                        "vote_count": vote_count,
                        "popularity": popularity,
                        "overview": row.get("overview") or "",
                        "poster_url": poster_url,
                    }
                )
    except UnicodeDecodeError as error:
        raise MovieDatabaseError(
            f"Could not read movie dataset as UTF-8: {dataset_path}"
        ) from error
    except OSError as error:
        raise MovieDatabaseError(f"Could not read movie dataset: {error}") from error

    movies.sort(
        key=lambda movie: (
            movie["popularity"],
            movie["vote_count"],
            movie["title"].casefold(),
        ),
        reverse=True,
    )
    return movies


def print_movies(movies: List[Dict[str, Any]]) -> None:
    """Print the fields useful for a first recommendation display."""
    if not movies:
        print("No matching movies were found.")
        return

    for index, movie in enumerate(movies, start=1):
        title = movie.get("title", "Unknown title")
        rating = movie.get("vote_average", "N/A")
        release_date = movie.get("release_date") or "Unknown release date"
        overview = movie.get("overview") or "No description available."
        print(
            f"\n{index}. {title}".encode(
                sys.stdout.encoding or "utf-8", errors="replace"
            ).decode(sys.stdout.encoding or "utf-8")
        )
        print(f"   Rating: {rating} | Release date: {release_date}")
        print(
            f"   {overview}".encode(
                sys.stdout.encoding or "utf-8", errors="replace"
            ).decode(sys.stdout.encoding or "utf-8")
        )


def main() -> None:
    project_dir = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(
        description="Recommend movies from a local TMDB CSV export."
    )
    parser.add_argument(
        "--genres",
        nargs="+",
        required=True,
        help="Movie genres, for example Drama Comedy Horror.",
    )
    parser.add_argument("--limit", type=int, default=10)
    parser.add_argument(
        "--dataset",
        type=Path,
        default=DEFAULT_DATASET_PATH,
        help="Local movies and ratings CSV file (default: datasets/movies.csv)",
    )
    parser.add_argument(
        "--poster-dataset",
        type=Path,
        default=DEFAULT_POSTER_DATASET_PATH,
        help="Local movie poster URL CSV file (default: datasets/poster.csv)",
    )
    parser.add_argument("--env-file", type=Path, default=project_dir / ".env")
    args = parser.parse_args()

    try:
        movies = recommend_movies_from_csv(
            args.genres,
            args.dataset,
            args.limit,
            poster_dataset_path=args.poster_dataset,
        )
    except (MovieDatabaseError, ValueError) as error:
        parser.error(str(error))

    print_movies(movies)


if __name__ == "__main__":
    main()
