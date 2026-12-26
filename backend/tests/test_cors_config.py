"""Tests for environment-configurable CORS origins in backend/main.py."""

import unittest

import main


class CorsConfigTests(unittest.TestCase):
    def test_empty_or_none_falls_back_to_defaults(self):
        self.assertEqual(main.parse_allowed_origins(None), main.DEFAULT_ALLOWED_ORIGINS)
        self.assertEqual(main.parse_allowed_origins(""), main.DEFAULT_ALLOWED_ORIGINS)
        self.assertEqual(main.parse_allowed_origins(" ,  , "), main.DEFAULT_ALLOWED_ORIGINS)

    def test_parses_comma_separated_origins_and_strips_trailing_slash(self):
        parsed = main.parse_allowed_origins(
            " https://health.example.org/ , http://localhost:5173 , https://preview.example.org "
        )
        self.assertEqual(
            parsed,
            [
                "https://health.example.org",
                "http://localhost:5173",
                "https://preview.example.org",
            ],
        )


if __name__ == "__main__":
    unittest.main()
