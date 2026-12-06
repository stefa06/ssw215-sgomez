from unittest.mock import MagicMock, patch

from github_service import fetch_readme


@patch("github_service.requests.get")
def test_fetch_readme_limits_response_to_4000_characters(mock_get):
    fake_readme = "x" * 4001
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.text = fake_readme
    mock_get.return_value = mock_response

    result = fetch_readme("octocat", "hello-world")

    assert len(result) == 4000