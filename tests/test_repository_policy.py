from scripts.check_tracked_data import find_forbidden_paths


def test_allows_fictional_test_fixture_and_source_files() -> None:
    assert find_forbidden_paths(
        [
            "tests/fixtures/fictional_qzss.sp3",
            "scripts/sp3.py",
            "src/types/data.ts",
        ]
    ) == []


def test_rejects_source_and_generated_orbit_data() -> None:
    assert find_forbidden_paths(
        [
            "archive/latest.SP3",
            "data/qzu.orbit",
            "public/data/metadata.json",
            "public/data/qzss.czml",
        ]
    ) == [
        "archive/latest.SP3",
        "data/qzu.orbit",
        "public/data/metadata.json",
        "public/data/qzss.czml",
    ]
