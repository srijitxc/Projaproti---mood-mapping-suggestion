import csv
import json
import tempfile
import unittest
from pathlib import Path

from movie_database import load_movie_catalog, recommend_movies_from_csv


class RecommendMoviesFromCsvTests(unittest.TestCase):
    def test_reads_json_genres_and_joins_poster_urls_by_title(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            directory = Path(temporary_directory)
            movies_path = directory / "movies.csv"
            posters_path = directory / "poster.csv"

            with movies_path.open("w", encoding="utf-8", newline="") as file:
                writer = csv.DictWriter(
                    file,
                    fieldnames=[
                        "title",
                        "genres",
                        "vote_average",
                        "vote_count",
                        "release_date",
                        "overview",
                        "poster_path",
                    ],
                )
                writer.writeheader()
                writer.writerow(
                    {
                        "title": "Rated Movie",
                        "genres": json.dumps([{"id": 18, "name": "Drama"}]),
                        "vote_average": "8.5",
                        "vote_count": "100",
                        "release_date": "2024-01-01",
                        "overview": "A story.",
                    }
                )
                writer.writerow(
                    {
                        "title": "Legacy Genre Movie",
                        "genres": "Drama, Comedy",
                        "vote_average": "7.0",
                        "vote_count": "50",
                        "poster_path": "/legacy-poster.jpg",
                    }
                )
                writer.writerow(
                    {
                        "title": "Missing Poster",
                        "genres": json.dumps([{"id": 18, "name": "Drama"}]),
                        "vote_average": "9.0",
                        "vote_count": "200",
                    }
                )

            with posters_path.open("w", encoding="utf-8", newline="") as file:
                writer = csv.DictWriter(file, fieldnames=["title", "poster"])
                writer.writeheader()
                writer.writerow(
                    {
                        "title": "rated movie",
                        "poster": "https://image.tmdb.org/t/p/original/poster.jpg",
                    }
                )

            movies = recommend_movies_from_csv(
                ["Drama"],
                movies_path,
                poster_dataset_path=posters_path,
            )

        self.assertEqual(
            [movie["title"] for movie in movies],
            ["Rated Movie", "Legacy Genre Movie"],
        )
        self.assertEqual(
            movies[0]["poster_url"],
            "https://image.tmdb.org/t/p/original/poster.jpg",
        )
        self.assertEqual(movies[1]["poster_url"], "/legacy-poster.jpg")


class LoadMovieCatalogTests(unittest.TestCase):
    def test_returns_poster_backed_movies_with_parsed_genres(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            directory = Path(temporary_directory)
            movies_path = directory / "movies.csv"
            posters_path = directory / "poster.csv"
            fields = [
                "id",
                "title",
                "genres",
                "release_date",
                "runtime",
                "vote_average",
                "vote_count",
                "popularity",
                "overview",
            ]
            with movies_path.open("w", encoding="utf-8", newline="") as file:
                writer = csv.DictWriter(file, fieldnames=fields)
                writer.writeheader()
                writer.writerow(
                    {
                        "id": "42",
                        "title": "Popular Film",
                        "genres": json.dumps([{"name": "Drama"}]),
                        "release_date": "2022-01-02",
                        "runtime": "100",
                        "vote_average": "8.0",
                        "vote_count": "300",
                        "popularity": "20.5",
                        "overview": "A story.",
                    }
                )
                writer.writerow(
                    {
                        "id": "43",
                        "title": "No Poster",
                        "genres": "Comedy",
                        "vote_average": "9.0",
                        "popularity": "100.0",
                    }
                )

            with posters_path.open("w", encoding="utf-8", newline="") as file:
                writer = csv.DictWriter(file, fieldnames=["title", "poster"])
                writer.writeheader()
                writer.writerow(
                    {
                        "title": "popular film",
                        "poster": "https://image.test/popular.jpg",
                    }
                )

            movies = load_movie_catalog(movies_path, posters_path)

        self.assertEqual(len(movies), 1)
        self.assertEqual(movies[0]["id"], 42)
        self.assertEqual(movies[0]["genres"], ["Drama"])
        self.assertEqual(movies[0]["poster_url"], "https://image.test/popular.jpg")


if __name__ == "__main__":
    unittest.main()
